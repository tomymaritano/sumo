package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
)

func mustGet(t *testing.T, s *server) diary {
	t.Helper()
	d, err := s.store.get(context.Background(), localUser)
	if err != nil {
		t.Fatal(err)
	}
	return d
}

func TestBuiltinRoutineOnlyForExistingDiaries(t *testing.T) {
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	if rt := s.activeRoutine(diary{}); rt == nil || rt.ID != builtinID {
		t.Fatal("el modo local sigue con la rutina de 5 días")
	}
	s.auth = &supabaseAuth{}
	if s.activeRoutine(diary{}) != nil {
		t.Fatal("una cuenta nueva no debería tener rutina hasta elegir una")
	}
	if rt := s.activeRoutine(diary{Sets: []series{{ID: "a"}}}); rt == nil || rt.ID != builtinID {
		t.Fatal("quien ya entrenaba conserva la rutina de 5 días")
	}
}

func TestRoutinesAndTemplates(t *testing.T) {
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	h := s.routes("test")
	list := call(t, h, "GET", "/api/routines", "", 200).Body.String()
	if !strings.Contains(list, `"active":"rutina-5-dias"`) || strings.Count(list, `"source":"template"`) != 4 {
		t.Fatal(list)
	}
	var rt routine
	json.Unmarshal(call(t, h, "POST", "/api/routines/cuerpo-completo/activate", "", 200).Body.Bytes(), &rt)
	if rt.Template != "cuerpo-completo" || len(rt.Days) != 3 || rt.Days[1].ID != 3 || rt.Days[0].Exercises[0].Name == "" {
		t.Fatalf("%+v", rt)
	}
	call(t, h, "POST", "/api/sets", `{"day":1,"exercise":"09","load":12,"quantity":10}`, 201)
	call(t, h, "POST", "/api/sets", `{"day":1,"exercise":"01","load":12,"quantity":10}`, 400) // no está en el día A
	// Activarla de nuevo reutiliza la copia.
	call(t, h, "POST", "/api/routines/cuerpo-completo/activate", "", 200)
	if n := len(mustGet(t, s).Routines); n != 1 {
		t.Fatalf("copias duplicadas: %d", n)
	}
	created := call(t, h, "POST", "/api/routines", `{"name":"Mi rutina","goal":"ganar-musculo","activate":true,"days":[{"label":"Torso","exercises":[{"id":"01","target":"4 × 8"},{"name":"Fondos en paralelas","target":"3 × 8"}]},{"label":"Piernas","exercises":[{"name":"sentadilla goblet","target":"4 × 10"}]}]}`, 201).Body.String()
	var mine routine
	json.Unmarshal([]byte(created), &mine)
	d := mustGet(t, s)
	if d.ActiveRoutine != mine.ID || len(d.CustomExercises) != 1 || mine.Days[1].Exercises[0].ID != "09" || mine.Days[1].ID != 4 {
		t.Fatal(created)
	}
	custom := d.CustomExercises[0].ID
	call(t, h, "POST", "/api/sets", `{"day":1,"exercise":"`+custom+`","load":0,"quantity":8}`, 201)
	call(t, h, "PUT", "/api/routines/"+mine.ID, `{"name":"Mi rutina 2","goal":"ganar-musculo","days":[{"label":"Todo","exercises":[{"id":"`+custom+`","target":"4 × 8"}]}]}`, 200)
	call(t, h, "POST", "/api/routines", `{"name":"","days":[]}`, 400)
	call(t, h, "POST", "/api/routines", `{"name":"x","goal":"volar","days":[{"exercises":[{"id":"01"}]}]}`, 400)
	call(t, h, "DELETE", "/api/routines/"+mine.ID, "", 204)
	if body := call(t, h, "GET", "/api/routine", "", 200).Body.String(); !strings.Contains(body, "Press inclinado") {
		t.Fatal("sin rutina activa el modo local vuelve a la rutina de 5 días: " + body)
	}
	if body := call(t, h, "GET", "/api/exercises", "", 200).Body.String(); !strings.Contains(body, "Fondos en paralelas") {
		t.Fatal(body)
	}
}

func TestProfileAndAdaptiveTarget(t *testing.T) {
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	h := s.routes("test")
	call(t, h, "POST", "/api/profile", `{"goal":"bajar-grasa","sex":"m","birthYear":1990,"weightKg":96,"heightCm":180}`, 200)
	call(t, h, "POST", "/api/profile", `{"goal":"bajar-grasa","sex":"m","birthYear":2020,"weightKg":96,"heightCm":180}`, 400)
	state := call(t, h, "GET", "/api/state", "", 200).Body.String()
	if !strings.Contains(state, `"goal":190`) || !strings.Contains(state, `"calorieGoal":2`) {
		t.Fatal(state)
	}
	// Tres semanas bajando 0,1 kg con 2400 kcal por día: va más lento de lo buscado.
	now := s.today()
	d := mustGet(t, s)
	w1, w3 := 96.0, 95.8
	d.Checkins = []checkin{{ID: "a", Week: 1, Date: dayString(now.AddDate(0, 0, -14)), Weight: &w1}, {ID: "b", Week: 3, Date: dayString(now), Weight: &w3}}
	for i := 0; i < 14; i++ {
		kcal := 2400.0
		d.Meals = append(d.Meals, meal{ID: fmt.Sprint(i), Date: dayString(now.AddDate(0, 0, -i)), macros: macros{Calories: &kcal}})
	}
	d.Profile.Adjusted = dayString(now.AddDate(0, 0, -8))
	next, ok := nextTarget(d, now)
	if !ok || next.Calories != d.Profile.Calories-150 || !strings.Contains(next.Reason, "más lento") {
		t.Fatalf("%+v desde %d", next, d.Profile.Calories)
	}
	d.Profile.Adjusted = dayString(now.AddDate(0, 0, -2))
	if _, ok := nextTarget(d, now); ok {
		t.Fatal("revisó antes de una semana")
	}
}

func TestFoodsAndDishMeals(t *testing.T) {
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	h := s.routes("test")
	body := call(t, h, "GET", "/api/foods?q=MILA", "", 200).Body.String()
	if strings.Count(body, `"id":"milanesa`) != 4 || !strings.Contains(body, "Sándwich de milanesa") {
		t.Fatal(body)
	}
	if body := call(t, h, "GET", "/api/foods?q=noquis", "", 200).Body.String(); !strings.Contains(body, "Ñoquis") {
		t.Fatal(body)
	}
	call(t, h, "POST", "/api/meals", `{"name":"Milanesa de carne al horno","amount":1.5,"unit":"porción","source":"dish","calories":495,"protein":49.5}`, 201)
}

func TestImportRoutine(t *testing.T) {
	mock := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req map[string]any
		json.NewDecoder(r.Body).Decode(&req)
		if !strings.Contains(fmt.Sprint(req["input"]), "Lunes: press de banca") {
			t.Error("falta el texto")
		}
		answer := `{"name":"Rutina del profe","days":[{"label":"Pecho","exercises":[{"name":"Press de banca","target":"4 x 10","unit":"reps"},{"name":"Fondos en paralelas","target":"3 × 8","unit":"reps"}]},{"label":"Cardio","exercises":[{"name":"Bici","target":"20 min","unit":"min"}]}]}`
		json.NewEncoder(w).Encode(map[string]any{"status": "completed", "output": []any{map[string]any{"content": []any{map[string]string{"type": "output_text", "text": answer}}}}})
	}))
	defer mock.Close()
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	h := s.routes("test")
	call(t, h, "POST", "/api/routines/import", `{"kind":"text","data":"hola"}`, 503)
	s.aiBase, s.openAIKey = mock.URL, "fixture"
	body := call(t, h, "POST", "/api/routines/import", `{"kind":"text","data":"Lunes: press de banca 4x10, fondos 3x8. Miércoles: bici 20 min"}`, 200).Body.String()
	if !strings.Contains(body, `"id":"26"`) || !strings.Contains(body, `"matched":false`) || !strings.Contains(body, `"id":"07"`) {
		t.Fatal(body)
	}
	call(t, h, "POST", "/api/routines/import", `{"kind":"pdf","data":"aGVsbG8="}`, 400)
	call(t, h, "POST", "/api/routines/import", `{"kind":"video","data":"x"}`, 400)
}
