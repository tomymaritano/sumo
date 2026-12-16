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

func call(t *testing.T, handler http.Handler, method, path, body string, expected int) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer test")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != expected {
		t.Fatalf("%s %s: %d, want %d: %s", method, path, rec.Code, expected, rec.Body)
	}
	return rec
}

func TestPersonalDiary(t *testing.T) {
	path := filepath.Join(t.TempDir(), "diario.json")
	s, err := newServer(path)
	if err != nil {
		t.Fatal(err)
	}
	s.openAIKey = ""
	h := s.routes("test")
	unauth := httptest.NewRecorder()
	h.ServeHTTP(unauth, httptest.NewRequest("GET", "/api/state", nil))
	if unauth.Code != 401 {
		t.Fatal("diario accesible sin código")
	}
	if len(s.routine) != 5 || s.exercise(s.routine, 1, "jalon-neutro") == nil || s.exercise(s.routine, 4, "13") == nil {
		t.Fatal("plantilla incompleta")
	}
	call(t, h, "POST", "/api/sets", `{"day":2,"exercise":"01","load":22,"quantity":8}`, 400)
	call(t, h, "POST", "/api/sets", `{"day":1,"exercise":"01","load":22,"quantity":8.5}`, 400)
	old := s.today().AddDate(0, 0, -2)
	call(t, h, "POST", "/api/sets", fmt.Sprintf(`{"date":%q,"day":1,"exercise":"01","load":22,"quantity":8}`, dayString(old)), 201)
	call(t, h, "POST", "/api/sets", `{"day":1,"exercise":"01","load":24,"quantity":8}`, 201)
	call(t, h, "POST", "/api/sets", `{"day":1,"exercise":"jalon-neutro","load":35,"quantity":12}`, 201)
	call(t, h, "POST", "/api/meals", `{"name":"Torta de sarraceno","amount":2,"unit":"porción","protein":24,"source":"manual"}`, 201)
	result := call(t, h, "POST", "/api/chat", `{"question":"¿Mejoré en el press inclinado?"}`, 200).Body.String()
	if !strings.Contains(result, "22 kg × 8") || !strings.Contains(result, "24 kg × 8") {
		t.Fatal(result)
	}
	result = call(t, h, "POST", "/api/chat", `{"question":"¿Cuánta proteína falta?"}`, 200).Body.String()
	if !strings.Contains(result, "136 g") {
		t.Fatal(result)
	}
	call(t, h, "POST", "/api/scan", `{}`, 503)
	reopened, err := newServer(path)
	if err != nil {
		t.Fatal(err)
	}
	d, _ := reopened.get(context.Background())
	if len(d.Meals) != 1 || len(d.Sets) != 3 {
		t.Fatalf("historial incompleto: %+v", d)
	}
	call(t, reopened.routes("test"), "DELETE", "/api/meals/"+d.Meals[0].ID, "", 204)
	if d, _ := reopened.get(context.Background()); len(d.Meals) != 0 {
		t.Fatal("comida no eliminada")
	}
}

func TestProviderContracts(t *testing.T) {
	mock := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.Contains(r.URL.Path, "/api/v3/product/") {
			if r.Header.Get("User-Agent") == "" {
				t.Error("falta identificador de Open Food Facts")
			}
			if strings.HasSuffix(r.URL.Path, "00000000") {
				http.NotFound(w, r)
				return
			}
			fmt.Fprint(w, `{"product":{"product_name_es":"Yogur","nutrition":{"aggregated_set":{"preparation":"as_sold","per":"100g","nutrients":{"proteins":{"value":9.5,"unit":"g"},"energy-kcal":{"value":62,"unit":"kcal"}}}}}}`)
			return
		}
		if r.URL.Path != "/responses" || r.Header.Get("Authorization") != "Bearer fixture" {
			t.Error("integración no autenticada")
			http.NotFound(w, r)
			return
		}
		var request map[string]any
		if json.NewDecoder(r.Body).Decode(&request) != nil || request["store"] != false {
			t.Error("payload de Responses inválido")
		}
		answer := "Tu press subió según tus registros."
		if request["text"] != nil {
			if !strings.Contains(fmt.Sprint(request["input"]), "data:image/jpeg;base64,") {
				t.Error("falta la foto")
			}
			answer = `{"name":"Yogur","note":"Etiqueta","calories":62,"protein":9.5,"carbs":null,"fat":null}`
			if strings.Contains(fmt.Sprint(request["input"]), "Describí el plato") {
				answer = `{"name":"Pollo con arroz","note":"200 g de arroz","description":"arroz, pollo grillado","calories":620,"caloriesMin":700,"caloriesMax":500,"protein":40,"carbs":70,"fat":15}`
			}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"status": "completed", "output": []any{map[string]any{"content": []any{map[string]string{"type": "output_text", "text": answer}}}}})
	}))
	defer mock.Close()
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	s.offBase, s.aiBase, s.openAIKey = mock.URL, mock.URL, "fixture"
	h := s.routes("test")
	product := call(t, h, "GET", "/api/products/3017620422003", "", 200).Body.String()
	if !strings.Contains(product, `"protein":9.5`) || !strings.Contains(product, `"carbs":null`) {
		t.Fatal(product)
	}
	call(t, h, "GET", "/api/products/00000000", "", 404)
	result := call(t, h, "POST", "/api/chat", `{"question":"¿Cómo voy?"}`, 200).Body.String()
	if !strings.Contains(result, `"mode":"ai"`) {
		t.Fatal(result)
	}
	photo := call(t, h, "POST", "/api/scan", `{"kind":"label","image":"/9j/4AAQSkZJRgABAQAAAQABAAD/2Q=="}`, 200).Body.String()
	if !strings.Contains(photo, `"source":"label"`) || !strings.Contains(photo, `"protein":9.5`) {
		t.Fatal(photo)
	}
	plate := call(t, h, "POST", "/api/scan", `{"kind":"plate","image":"/9j/4AAQSkZJRgABAQAAAQABAAD/2Q=="}`, 200).Body.String()
	if !strings.Contains(plate, `"caloriesMin":500`) || !strings.Contains(plate, `"caloriesMax":700`) || !strings.Contains(plate, `"description":"arroz, pollo grillado"`) || !strings.Contains(plate, `"unit":"porción"`) {
		t.Fatal(plate)
	}
	call(t, h, "POST", "/api/scan", `{"kind":"label","image":"aGVsbG8="}`, 400)
}

func TestWeeklyCheckins(t *testing.T) {
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	h := s.routes("test")
	start := dayString(s.today().AddDate(0, 0, -15))
	call(t, h, "POST", "/api/plan", `{"start":"2999-01-01"}`, 400)
	call(t, h, "POST", "/api/plan", fmt.Sprintf(`{"start":%q}`, start), 200)
	call(t, h, "POST", "/api/checkins", `{"weight":12}`, 400)
	call(t, h, "POST", "/api/checkins", `{"knee":"regular"}`, 400)
	call(t, h, "POST", "/api/checkins", `{}`, 400)
	call(t, h, "POST", "/api/checkins", `{"week":5,"weight":96}`, 400)
	first := call(t, h, "POST", "/api/checkins", `{"weight":96,"waist":101.5}`, 201)
	var c checkin
	if err := json.Unmarshal(first.Body.Bytes(), &c); err != nil || c.Week != 3 {
		t.Fatalf("semana esperada 3: %s", first.Body)
	}
	call(t, h, "POST", "/api/checkins", `{"weight":95.8,"knee":"igual"}`, 201)
	call(t, h, "POST", "/api/checkins", `{"week":1,"waist":102}`, 201)
	var state snapshot
	if err := json.Unmarshal(call(t, h, "GET", "/api/state", "", 200).Body.Bytes(), &state); err != nil {
		t.Fatal(err)
	}
	if state.Week != 3 || state.PlanWeeks != 8 || state.PlanStart != start || len(state.Checkins) != 2 {
		t.Fatalf("estado inesperado: %+v", state)
	}
	for _, got := range state.Checkins {
		if got.Week == 3 && (got.Waist != nil || *got.Weight != 95.8 || got.Knee != "igual") {
			t.Fatalf("la semana 3 no se reemplazó: %+v", got)
		}
	}
	call(t, h, "DELETE", "/api/checkins/"+state.Checkins[0].ID, "", 204)
	if d, _ := s.get(context.Background()); len(d.Checkins) != 1 {
		t.Fatal("registro semanal no eliminado")
	}
}

func TestPlanWeekFallsBackToFirstSet(t *testing.T) {
	s, err := newServer(filepath.Join(t.TempDir(), "diario.json"))
	if err != nil {
		t.Fatal(err)
	}
	now := s.today()
	d := diary{Sets: []series{{Date: dayString(now.AddDate(0, 0, -7))}}}
	if got := planWeek(planStart(d, now), now); got != 2 {
		t.Fatalf("semana %d, want 2", got)
	}
	if got := planWeek(planStart(diary{}, now), now); got != 1 {
		t.Fatalf("semana %d, want 1", got)
	}
}
