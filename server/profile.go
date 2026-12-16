package main

import (
	"context"
	"fmt"
	"log"
	"math"
	"net/http"
	"slices"
	"time"
)

// profile guarda el objetivo y las metas diarias de calorías y proteína.
type profile struct {
	Goal      string         `json:"goal"`
	Sex       string         `json:"sex"`
	BirthYear int            `json:"birthYear"`
	WeightKg  float64        `json:"weightKg"`
	HeightCm  float64        `json:"heightCm"`
	Calories  int            `json:"calories"`
	Protein   int            `json:"protein"`
	Adjusted  string         `json:"adjusted,omitempty"` // última revisión semanal
	History   []targetChange `json:"history,omitempty"`
}
type targetChange struct {
	Date     string `json:"date"`
	Calories int    `json:"calories"`
	Reason   string `json:"reason"`
}

var goals = []string{"bajar-grasa", "ganar-musculo", "ganar-fuerza", "empezar"}

// goalRate es el cambio de peso buscado por semana, en kg.
func goalRate(goal string) float64 {
	switch goal {
	case "bajar-grasa":
		return -0.4
	case "ganar-musculo":
		return 0.2
	case "ganar-fuerza":
		return 0.1
	}
	return 0
}

// 7700 kcal ≈ 1 kg de peso corporal; por día equivale a 1100 kcal por kg/semana.
const kcalPerKgWeek = 1100

func roundTo(v float64, step int) int { return int(math.Round(v/float64(step))) * step }

// initialTargets usa Mifflin-St Jeor con un factor de actividad de 1,5
// (entrenar de 3 a 5 días por semana) y suma o resta según el objetivo.
func initialTargets(p profile, year int) (int, int) {
	age := float64(year - p.BirthYear)
	bmr := 10*p.WeightKg + 6.25*p.HeightCm - 5*age
	if p.Sex == "f" {
		bmr -= 161
	} else {
		bmr += 5
	}
	cal := roundTo(bmr*1.5+goalRate(p.Goal)*kcalPerKgWeek, 10)
	perKg := 1.8
	switch p.Goal {
	case "bajar-grasa":
		perKg = 2.0
	case "empezar":
		perKg = 1.6
	}
	protein := min(roundTo(perKg*p.WeightKg, 5), 220)
	return max(cal, 1200), protein
}

func (s *server) saveProfile(w http.ResponseWriter, r *http.Request) {
	var in profile
	if !decode(w, r, 2048, &in) {
		return
	}
	now := s.today()
	if !slices.Contains(goals, in.Goal) || (in.Sex != "f" && in.Sex != "m") || in.BirthYear < now.Year()-100 || in.BirthYear > now.Year()-14 || in.WeightKg < 30 || in.WeightKg > 300 || in.HeightCm < 120 || in.HeightCm > 230 {
		fail(w, 400, "Revisá el objetivo, el año de nacimiento, el peso y la altura.")
		return
	}
	cal, protein := initialTargets(in, now.Year())
	var saved profile
	_, err := s.update(r.Context(), func(d *diary) bool {
		p := profile{Goal: in.Goal, Sex: in.Sex, BirthYear: in.BirthYear, WeightKg: in.WeightKg, HeightCm: in.HeightCm, Calories: cal, Protein: protein, Adjusted: dayString(now)}
		if d.Profile != nil {
			p.History = d.Profile.History
		}
		p.History = append(p.History, targetChange{dayString(now), cal, "Meta inicial calculada con tu peso, altura, edad y objetivo."})
		d.Profile = &p
		saved = p
		return true
	})
	if err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo guardar tu objetivo.")
		return
	}
	write(w, 200, saved)
}

// adjustTargets revisa la meta de calorías una vez por semana. Compara la
// tendencia del peso semanal con lo que comiste y estima el gasto real.
func (s *server) adjustTargets(ctx context.Context, now time.Time) {
	d, err := s.get(ctx)
	if err != nil || d.Profile == nil {
		return
	}
	next, ok := nextTarget(d, now)
	if !ok {
		return
	}
	if _, err := s.update(ctx, func(d *diary) bool {
		if d.Profile == nil {
			return false
		}
		d.Profile.Adjusted = dayString(now)
		if next.Calories != d.Profile.Calories {
			d.Profile.Calories = next.Calories
			d.Profile.History = append(d.Profile.History, next)
		}
		return true
	}); err != nil {
		log.Print(err)
	}
}

// nextTarget devuelve la meta nueva y ok=true cuando toca revisarla.
func nextTarget(d diary, now time.Time) (targetChange, bool) {
	p := d.Profile
	today := dayString(now)
	if last, err := time.ParseInLocation(time.DateOnly, p.Adjusted, now.Location()); err == nil && now.Sub(last) < 7*24*time.Hour {
		return targetChange{}, false
	}
	var weights []checkin
	for _, c := range d.Checkins {
		if c.Weight != nil {
			weights = append(weights, c)
		}
	}
	slices.SortFunc(weights, func(a, b checkin) int { return a.Week - b.Week })
	if len(weights) > 4 {
		weights = weights[len(weights)-4:]
	}
	keep := targetChange{Date: today, Calories: p.Calories}
	if len(weights) < 2 || weights[len(weights)-1].Week == weights[0].Week {
		return keep, true
	}
	first, last := weights[0], weights[len(weights)-1]
	rate := (*last.Weight - *first.Weight) / float64(last.Week-first.Week)
	// Calorías por día en las fechas con comidas cargadas dentro del período.
	from := first.Date
	days := map[string]float64{}
	for _, m := range d.Meals {
		if m.Date >= from && m.Date <= today && m.Calories != nil {
			days[m.Date] += *m.Calories
		}
	}
	if len(days) < 10 {
		return keep, true
	}
	total := 0.0
	for _, v := range days {
		total += v
	}
	intake := total / float64(len(days))
	spend := intake - rate*kcalPerKgWeek
	want := spend + goalRate(p.Goal)*kcalPerKgWeek
	target := roundTo(math.Max(float64(p.Calories-150), math.Min(float64(p.Calories+150), want)), 10)
	target = max(target, 1200)
	if abs(target-p.Calories) < 30 {
		return keep, true
	}
	expected := goalRate(p.Goal)
	trend := "subiste"
	if rate < 0 {
		trend = "bajaste"
	}
	speed := "más rápido"
	if math.Abs(rate) < math.Abs(expected) || (expected == 0 && math.Abs(rate) < 0.1) {
		speed = "más lento"
	}
	if expected == 0 {
		speed = "y buscás mantenerte"
	}
	reason := fmt.Sprintf("Antes era %d. En las últimas %d semanas %s %s kg por semana, %s de lo buscado.", p.Calories, last.Week-first.Week, trend, kg(math.Abs(rate)), speed)
	if expected == 0 {
		reason = fmt.Sprintf("Antes era %d. En las últimas %d semanas %s %s kg por semana y buscás mantenerte.", p.Calories, last.Week-first.Week, trend, kg(math.Abs(rate)))
	}
	return targetChange{Date: today, Calories: target, Reason: reason}, true
}
func abs(v int) int {
	if v < 0 {
		return -v
	}
	return v
}
func kg(v float64) string {
	s := fmt.Sprintf("%.1f", v)
	return s[:len(s)-2] + "," + s[len(s)-1:]
}
