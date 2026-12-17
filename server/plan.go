package main

import (
	"log"
	"net/http"
	"time"
)

// planWeeks es la duración del plan de fuerza y definición.
const planWeeks = 8

// checkin es el registro semanal del diario de progreso.
type checkin struct {
	ID     string   `json:"id"`
	Week   int      `json:"week"`
	Date   string   `json:"date"`
	Weight *float64 `json:"weight"`
	Waist  *float64 `json:"waist"`
	Knee   string   `json:"knee,omitempty"`
}

func (d diary) clone() diary {
	c := diary{
		Meals:           append([]meal{}, d.Meals...),
		Sets:            append([]series{}, d.Sets...),
		Checkins:        append([]checkin{}, d.Checkins...),
		PlanStart:       d.PlanStart,
		ActiveRoutine:   d.ActiveRoutine,
		CustomExercises: append([]exercise{}, d.CustomExercises...),
	}
	for _, rt := range d.Routines {
		rt.Days = cloneDays(rt.Days)
		c.Routines = append(c.Routines, rt)
	}
	if d.Profile != nil {
		p := *d.Profile
		p.History = append([]targetChange{}, d.Profile.History...)
		c.Profile = &p
	}
	return c
}

// planStart devuelve el inicio guardado o, si no existe, la fecha del primer
// registro de entrenamiento. Sin registros, el plan empieza hoy.
func planStart(d diary, now time.Time) string {
	if d.PlanStart != "" {
		return d.PlanStart
	}
	start := dayString(now)
	for _, set := range d.Sets {
		if set.Date < start {
			start = set.Date
		}
	}
	return start
}

// planWeek cuenta semanas desde el inicio. Puede superar planWeeks cuando el
// plan terminó; la app decide cómo mostrarlo.
func planWeek(start string, now time.Time) int {
	begin, err := time.ParseInLocation(time.DateOnly, start, now.Location())
	if err != nil {
		return 1
	}
	today, _ := time.ParseInLocation(time.DateOnly, dayString(now), now.Location())
	days := int(today.Sub(begin).Hours() / 24)
	if days < 0 {
		return 1
	}
	return days/7 + 1
}

func (s *server) setPlan(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Start string `json:"start"`
	}
	if !decode(w, r, 1024, &body) {
		return
	}
	now := s.today()
	if body.Start == "" {
		body.Start = dayString(now)
	}
	if !validDate(body.Start, now) {
		fail(w, 400, "Elegí una fecha de inicio válida que no sea futura.")
		return
	}
	if _, err := s.update(r.Context(), func(d *diary) bool { d.PlanStart = body.Start; return true }); err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo guardar el inicio del plan.")
		return
	}
	write(w, 200, map[string]any{"planStart": body.Start, "week": planWeek(body.Start, now), "planWeeks": planWeeks})
}

func validRange(v *float64, min, max float64) bool { return v == nil || (*v >= min && *v <= max) }

// addCheckin guarda o reemplaza el registro de la semana actual del plan.
func (s *server) addCheckin(w http.ResponseWriter, r *http.Request) {
	var c checkin
	if !decode(w, r, 2048, &c) {
		return
	}
	now := s.today()
	if c.Date == "" {
		c.Date = dayString(now)
	}
	validKnee := c.Knee == "" || c.Knee == "mejor" || c.Knee == "igual" || c.Knee == "peor"
	if c.ID != "" || !validDate(c.Date, now) || !validRange(c.Weight, 30, 300) || !validRange(c.Waist, 40, 200) || !validKnee || (c.Weight == nil && c.Waist == nil && c.Knee == "") {
		fail(w, 400, "Anotá peso entre 30 y 300 kg, cintura entre 40 y 200 cm o cómo sigue la rodilla.")
		return
	}
	var saved checkin
	_, err := s.update(r.Context(), func(d *diary) bool {
		start := planStart(*d, now)
		if d.PlanStart == "" {
			d.PlanStart = start
		}
		week := planWeek(start, now)
		if c.Week == 0 {
			c.Week = week
		}
		if c.Week < 1 || c.Week > week {
			return false
		}
		for i, old := range d.Checkins {
			if old.Week == c.Week {
				c.ID = old.ID
				d.Checkins[i] = c
				saved = c
				return true
			}
		}
		c.ID = id()
		d.Checkins = append(d.Checkins, c)
		saved = c
		return true
	})
	if err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo guardar el registro semanal.")
		return
	}
	if saved.ID == "" {
		fail(w, 400, "Solo podés registrar semanas que ya empezaron.")
		return
	}
	write(w, 201, saved)
}
