package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sort"
	"strings"
)

type progressPoint struct {
	Date     string  `json:"date"`
	Load     float64 `json:"load"`
	Quantity float64 `json:"quantity"`
	Side     string  `json:"side,omitempty"`
}
type movement struct {
	ID     string          `json:"id"`
	Name   string          `json:"name"`
	Points []progressPoint `json:"points"`
}
type chatData struct {
	Today          string     `json:"today"`
	Goal           int        `json:"goal"`
	Protein        float64    `json:"loggedProtein"`
	ProteinMissing int        `json:"mealsWithoutProtein"`
	WeekSessions   int        `json:"workoutDaysLast7"`
	WeekSets       int        `json:"strengthSetsLast7"`
	Movements      []movement `json:"movements"`
}

func (s *server) chatStats(d diary) chatData {
	now := s.today()
	stats := chatData{Today: dayString(now), Goal: 160}
	if d.Profile != nil {
		stats.Goal = d.Profile.Protein
	}
	cutoff := dayString(now.AddDate(0, 0, -6))
	sessions := map[string]bool{}
	byMovement := map[string]map[string]progressPoint{}
	names := map[string]string{}
	for _, m := range d.Meals {
		if m.Date != stats.Today {
			continue
		}
		if m.Protein != nil {
			stats.Protein += *m.Protein
		} else {
			stats.ProteinMissing++
		}
	}
	stats.Protein = rounded(stats.Protein)
	for _, set := range d.Sets {
		e := s.exerciseByID(d, set.Exercise)
		if e == nil {
			continue
		}
		if set.Date >= cutoff && set.Date <= stats.Today {
			sessions[set.Date] = true
			if e.Unit == "reps" {
				stats.WeekSets++
			}
		}
		if e.Unit != "reps" {
			continue
		}
		if byMovement[e.ID] == nil {
			byMovement[e.ID] = map[string]progressPoint{}
		}
		names[e.ID] = e.Name
		key := set.Date + " " + set.Side
		old := byMovement[e.ID][key]
		if set.Load > old.Load || (set.Load == old.Load && set.Quantity > old.Quantity) {
			byMovement[e.ID][key] = progressPoint{set.Date, set.Load, set.Quantity, set.Side}
		}
	}
	stats.WeekSessions = len(sessions)
	for id, byDate := range byMovement {
		keys := make([]string, 0, len(byDate))
		for key := range byDate {
			keys = append(keys, key)
		}
		sort.Strings(keys)
		if len(keys) > 12 {
			keys = keys[len(keys)-12:]
		}
		m := movement{ID: id, Name: names[id]}
		for _, key := range keys {
			m.Points = append(m.Points, byDate[key])
		}
		stats.Movements = append(stats.Movements, m)
	}
	sort.Slice(stats.Movements, func(i, j int) bool { return stats.Movements[i].ID < stats.Movements[j].ID })
	return stats
}
func keyword(s string) string {
	return strings.NewReplacer("á", "a", "é", "e", "í", "i", "ó", "o", "ú", "u").Replace(strings.ToLower(s))
}
func localAnswer(question string, c chatData) string {
	q := keyword(question)
	if strings.Contains(q, "proteina") || strings.Contains(q, "macro") {
		suffix := ""
		if c.ProteinMissing > 0 {
			suffix = fmt.Sprintf(" Hay %d comidas sin dato de proteína.", c.ProteinMissing)
		}
		remaining := rounded(float64(c.Goal) - c.Protein)
		if remaining <= 0 {
			return fmt.Sprintf("Hoy registraste %g g de proteína. Alcanzaste tu objetivo de %d g.%s", c.Protein, c.Goal, suffix)
		}
		return fmt.Sprintf("Hoy registraste %g g de proteína. Te faltan %g g según lo anotado para llegar a %d g.%s", c.Protein, remaining, c.Goal, suffix)
	}
	if strings.Contains(q, "dominada") && (strings.Contains(q, "cans") || strings.Contains(q, "reempl") || strings.Contains(q, "altern")) {
		return "El lunes podés reemplazar las dominadas por jalón al pecho neutro, 3 × 8–12. Si llegás muy cansado, hacé 2 × 10–12 livianas."
	}
	var target string
	for _, tuple := range [][2]string{{"press inclinado", "01"}, {"rumano", "10"}, {"remo", "05"}, {"prensa", "13"}, {"dominada", "02"}, {"goblet", "09"}, {"hip thrust", "22"}, {"press plano", "26"}} {
		if strings.Contains(q, tuple[0]) {
			target = tuple[1]
			break
		}
	}
	if target == "" {
		for _, m := range c.Movements {
			if strings.Contains(q, keyword(m.Name)) {
				target = m.ID
				break
			}
		}
	}
	if target != "" {
		for _, m := range c.Movements {
			if m.ID == target {
				return compare(m)
			}
		}
		return "Todavía no hay series registradas de ese ejercicio. Guardá series de dos fechas para poder compararlas."
	}
	if strings.Contains(q, "semana") || strings.Contains(q, "progreso") || strings.Contains(q, "sesion") {
		answer := fmt.Sprintf("En los últimos 7 días registraste %d días de entrenamiento y %d series de fuerza.", c.WeekSessions, c.WeekSets)
		for _, m := range c.Movements {
			if m.ID == "01" || m.ID == "10" || m.ID == "05" {
				answer += "\n\n" + compare(m)
			}
		}
		return answer
	}
	return "En el modo local podés consultar tu proteína de hoy, tu semana o el progreso de un ejercicio. Probá «¿Mejoré en el press inclinado?»."
}
func compare(m movement) string {
	last := m.Points[len(m.Points)-1]
	output := fmt.Sprintf("%s. El %s registraste %g kg × %g reps", m.Name, last.Date, last.Load, last.Quantity)
	if last.Side != "" {
		output += " (" + last.Side + ")"
	}
	for i := len(m.Points) - 2; i >= 0; i-- {
		p := m.Points[i]
		if p.Date != last.Date && p.Side == last.Side {
			note := "Compará con el mismo recorrido y esfuerzo."
			if last.Load > p.Load && last.Quantity >= p.Quantity {
				note = "Subiste el peso manteniendo o mejorando las repeticiones."
			}
			if last.Load == p.Load && last.Quantity > p.Quantity {
				note = "Sumaste repeticiones con el mismo peso."
			}
			return fmt.Sprintf("%s. El %s habías hecho %g kg × %g reps. %s", output, p.Date, p.Load, p.Quantity, note)
		}
	}
	return output + ". Todavía falta otra fecha comparable para ver la tendencia."
}
func (s *server) chat(w http.ResponseWriter, r *http.Request) {
	var q struct {
		Question string `json:"question"`
	}
	if !decode(w, r, 8192, &q) {
		return
	}
	q.Question = strings.TrimSpace(q.Question)
	if q.Question == "" || len(q.Question) > 1500 {
		fail(w, 400, "Escribí una pregunta de hasta 1500 bytes.")
		return
	}
	data, err := s.get(r.Context())
	if err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo leer tu historial.")
		return
	}
	c := s.chatStats(data)
	mode, answer := "local", localAnswer(q.Question, c)
	if s.openAIKey != "" && s.aiLimit.allow(userFrom(r.Context()), s.today()) {
		var days []day
		if rt := s.activeRoutine(data); rt != nil {
			days = rt.Days
		}
		payload, _ := json.Marshal(map[string]any{"question": q.Question, "facts": c, "routine": days})
		reply, err := s.respond(r.Context(), string(payload), "Sos el asistente de Sumo. Respondé en español rioplatense. Usá exclusivamente las cifras y la rutina del contexto al hablar de su historial. Compará series por ejercicio y lado en días distintos. No inventes progresos si falta información. Aclará si hay comidas con proteína desconocida. Separá los consejos generales de lo registrado. No diagnostiques lesiones ni aconsejes entrenar con dolor. No hagas cambios en los registros. Sé conciso.", nil)
		if err == nil {
			mode, answer = "ai", reply
		} else {
			log.Printf("chat AI: %v", err)
			mode = "local-fallback"
		}
	}
	write(w, 200, map[string]string{"mode": mode, "answer": answer})
}
