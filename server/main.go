package main

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"strings"
	"time"
	_ "time/tzdata"
)

//go:embed routine.json
var routineJSON []byte

type exercise struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Target      string    `json:"target"`
	Note        string    `json:"note"`
	Unit        string    `json:"unit"`
	Optional    bool      `json:"optional"`
	Alternative *exercise `json:"alternative,omitempty"`
}
type day struct {
	ID        int        `json:"id"`
	Name      string     `json:"name"`
	Label     string     `json:"label"`
	Title     string     `json:"title"`
	Exercises []exercise `json:"exercises"`
}
type macros struct {
	Calories *float64 `json:"calories"`
	Protein  *float64 `json:"protein"`
	Carbs    *float64 `json:"carbs"`
	Fat      *float64 `json:"fat"`
}
type meal struct {
	ID      string  `json:"id"`
	Date    string  `json:"date"`
	Name    string  `json:"name"`
	Amount  float64 `json:"amount"`
	Unit    string  `json:"unit"`
	Source  string  `json:"source"`
	Barcode string  `json:"barcode,omitempty"`
	macros
}
type series struct {
	ID       string  `json:"id"`
	Date     string  `json:"date"`
	Day      int     `json:"day"`
	Exercise string  `json:"exercise"`
	Load     float64 `json:"load"`
	Quantity float64 `json:"quantity"`
	Side     string  `json:"side,omitempty"`
}
type diary struct {
	Meals           []meal     `json:"meals"`
	Sets            []series   `json:"sets"`
	Checkins        []checkin  `json:"checkins,omitempty"`
	PlanStart       string     `json:"planStart,omitempty"`
	Profile         *profile   `json:"profile,omitempty"`
	Routines        []routine  `json:"routines,omitempty"`
	ActiveRoutine   string     `json:"activeRoutine,omitempty"`
	CustomExercises []exercise `json:"customExercises,omitempty"`
}
type server struct {
	store     store
	auth      *supabaseAuth // nil: local mode with optional APP_TOKEN
	admin     adminConfig
	aiLimit   *dailyLimit
	routine   []day // rutina de 5 días original
	catalog   map[string]exercise
	templates []routine
	foods     []food
	zone      *time.Location
	client    *http.Client
	openAIKey string
	model     string
	offBase   string
	aiBase    string
	offAgent  string
}
type snapshot struct {
	Date         string    `json:"date"`
	Goal         int       `json:"goal"`
	CalorieGoal  *int      `json:"calorieGoal"`
	GoalNote     string    `json:"goalNote,omitempty"`
	Profile      *profile  `json:"profile"`
	Routine      *routine  `json:"routine"`
	PlanDay      int       `json:"planDay"`
	PhotoEnabled bool      `json:"photoEnabled"`
	AIEnabled    bool      `json:"aiEnabled"`
	Meals        []meal    `json:"meals"`
	Sets         []series  `json:"sets"`
	PlanStart    string    `json:"planStart"`
	Week         int       `json:"week"`
	PlanWeeks    int       `json:"planWeeks"`
	Checkins     []checkin `json:"checkins"`
}

// newServer builds a server around a local JSON file store.
func newServer(path string) (*server, error) {
	fs, err := newFileStore(path)
	if err != nil {
		return nil, err
	}
	return newServerWith(fs)
}

func newServerWith(st store) (*server, error) {
	zone, err := time.LoadLocation(env("APP_TIMEZONE", "America/Argentina/Buenos_Aires"))
	if err != nil {
		return nil, err
	}
	s := &server{
		store: st, zone: zone, client: &http.Client{Timeout: 30 * time.Second},
		openAIKey: os.Getenv("OPENAI_API_KEY"), model: env("OPENAI_MODEL", "gpt-4.1-mini"),
		offBase:  env("OFF_BASE_URL", "https://world.openfoodfacts.org"),
		aiBase:   env("OPENAI_BASE_URL", "https://api.openai.com/v1"),
		offAgent: env("OFF_USER_AGENT", "Sumo/0.1 (+https://github.com/tomymaritano/sumo)"),
		aiLimit:  newDailyLimit(envInt("AI_DAILY_LIMIT", 40)),
	}
	if err := json.Unmarshal(routineJSON, &s.routine); err != nil {
		return nil, err
	}
	if err := s.loadCatalog(); err != nil {
		return nil, err
	}
	if err := json.Unmarshal(foodsJSON, &s.foods); err != nil {
		return nil, err
	}
	return s, nil
}
func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
func (s *server) today() time.Time { return time.Now().In(s.zone) }
func write(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("respuesta JSON: %v", err)
	}
}
func fail(w http.ResponseWriter, status int, msg string) {
	write(w, status, map[string]string{"error": msg})
}
func decode(w http.ResponseWriter, r *http.Request, max int64, v any) bool {
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, max))
	d.DisallowUnknownFields()
	if err := d.Decode(v); err != nil {
		fail(w, 400, "El formulario está incompleto o supera el tamaño permitido.")
		return false
	}
	if d.Decode(new(any)) != io.EOF {
		fail(w, 400, "Enviá un solo objeto JSON.")
		return false
	}
	return true
}
func id() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b[:])
}
func (s *server) get(ctx context.Context) (diary, error) {
	return s.store.get(ctx, userFrom(ctx))
}
func (s *server) update(ctx context.Context, fn func(*diary) bool) (bool, error) {
	return s.store.update(ctx, userFrom(ctx), fn)
}
func dayString(t time.Time) string { return t.Format(time.DateOnly) }
func (s *server) state(w http.ResponseWriter, r *http.Request) {
	now := s.today()
	s.adjustTargets(r.Context(), now)
	data, err := s.get(r.Context())
	if err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo leer tu historial.")
		return
	}
	day := int(now.Weekday())
	if day == 6 {
		day = 0
	}
	start := planStart(data, now)
	checkins := data.Checkins
	if checkins == nil {
		checkins = []checkin{}
	}
	snap := snapshot{Date: dayString(now), Goal: 160, PlanDay: day, PhotoEnabled: s.openAIKey != "", AIEnabled: s.openAIKey != "", Meals: data.Meals, Sets: data.Sets, PlanStart: start, Week: planWeek(start, now), PlanWeeks: planWeeks, Checkins: checkins}
	if snap.Meals == nil {
		snap.Meals = []meal{}
	}
	if snap.Sets == nil {
		snap.Sets = []series{}
	}
	if p := data.Profile; p != nil {
		snap.Profile, snap.Goal = p, p.Protein
		cal := p.Calories
		snap.CalorieGoal = &cal
		if n := len(p.History); n > 0 {
			snap.GoalNote = p.History[n-1].Reason
		}
	}
	snap.Routine = s.activeRoutine(data)
	write(w, 200, snap)
}
func (s *server) exercise(days []day, dayID int, exID string) *exercise {
	for _, d := range days {
		if d.ID != dayID {
			continue
		}
		for _, e := range d.Exercises {
			if e.ID == exID {
				return &e
			}
			if e.Alternative != nil && e.Alternative.ID == exID {
				return e.Alternative
			}
		}
	}
	return nil
}
func validDate(input string, now time.Time) bool {
	d, err := time.ParseInLocation(time.DateOnly, input, now.Location())
	return err == nil && input >= "2000-01-01" && !d.After(now)
}
func validMacro(v *float64, max float64) bool { return v == nil || (*v >= 0 && *v <= max) }
func (s *server) addMeal(w http.ResponseWriter, r *http.Request) {
	var m meal
	if !decode(w, r, 8192, &m) {
		return
	}
	m.Name = strings.TrimSpace(m.Name)
	if m.Date == "" {
		m.Date = dayString(s.today())
	}
	validSource := m.Source == "manual" || m.Source == "barcode" || m.Source == "label" || m.Source == "plate" || m.Source == "dish"
	if !validDate(m.Date, s.today()) || m.Name == "" || len(m.Name) > 240 || m.Amount <= 0 || m.Amount > 10000 || (m.Unit != "g" && m.Unit != "ml" && m.Unit != "porción") || !validSource || !validMacro(m.Calories, 20000) || !validMacro(m.Protein, 2000) || !validMacro(m.Carbs, 2000) || !validMacro(m.Fat, 2000) || (m.Protein == nil && m.Calories == nil && m.Carbs == nil && m.Fat == nil) || (m.Barcode != "" && !barcodeFormat.MatchString(m.Barcode)) {
		fail(w, 400, "Ingresá nombre, cantidad y al menos un valor nutricional válido.")
		return
	}
	m.ID = id()
	if _, err := s.update(r.Context(), func(d *diary) bool { d.Meals = append(d.Meals, m); return true }); err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo guardar la comida.")
		return
	}
	write(w, 201, m)
}
func (s *server) addSet(w http.ResponseWriter, r *http.Request) {
	var set series
	if !decode(w, r, 8192, &set) {
		return
	}
	if set.Date == "" {
		set.Date = dayString(s.today())
	}
	data, err := s.get(r.Context())
	if err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo leer tu historial.")
		return
	}
	var days []day
	if rt := s.activeRoutine(data); rt != nil {
		days = rt.Days
	}
	e := s.exercise(days, set.Day, set.Exercise)
	if e == nil || !validDate(set.Date, s.today()) || set.Load < 0 || set.Load > 1500 || set.Quantity <= 0 || set.Quantity > 10000 || (e.Unit == "reps" && (set.Quantity > 1000 || set.Quantity != float64(int(set.Quantity)))) || (set.Side != "" && set.Side != "izquierda" && set.Side != "derecha" && set.Side != "ambos") {
		fail(w, 400, "Revisá el ejercicio, la carga y la cantidad de la serie.")
		return
	}
	set.ID = id()
	if _, err := s.update(r.Context(), func(d *diary) bool { d.Sets = append(d.Sets, set); return true }); err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo guardar la serie.")
		return
	}
	write(w, 201, set)
}
func (s *server) remove(w http.ResponseWriter, r *http.Request) {
	key := r.PathValue("id")
	found, err := s.update(r.Context(), func(d *diary) bool {
		if r.PathValue("kind") == "meals" {
			for i, m := range d.Meals {
				if m.ID == key {
					d.Meals = append(d.Meals[:i], d.Meals[i+1:]...)
					return true
				}
			}
		}
		if r.PathValue("kind") == "checkins" {
			for i, c := range d.Checkins {
				if c.ID == key {
					d.Checkins = append(d.Checkins[:i], d.Checkins[i+1:]...)
					return true
				}
			}
		}
		if r.PathValue("kind") == "sets" {
			for i, set := range d.Sets {
				if set.ID == key {
					d.Sets = append(d.Sets[:i], d.Sets[i+1:]...)
					return true
				}
			}
		}
		return false
	})
	if err != nil {
		log.Print(err)
		fail(w, 500, "No se pudo eliminar el registro.")
		return
	}
	if !found {
		fail(w, 404, "El registro ya no existe.")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
func (s *server) routes(token string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) { write(w, 200, map[string]bool{"ok": true}) })
	mux.HandleFunc("GET /api/routine", func(w http.ResponseWriter, r *http.Request) {
		data, err := s.get(r.Context())
		if err != nil {
			log.Print(err)
			fail(w, 500, "No se pudo leer tu historial.")
			return
		}
		days := []day{}
		if rt := s.activeRoutine(data); rt != nil {
			days = rt.Days
		}
		write(w, 200, days)
	})
	mux.HandleFunc("POST /api/profile", s.saveProfile)
	mux.HandleFunc("GET /api/foods", s.searchFoods)
	mux.HandleFunc("GET /api/exercises", s.exercises)
	mux.HandleFunc("GET /api/routines", s.listRoutines)
	mux.HandleFunc("POST /api/routines", s.createRoutine)
	mux.HandleFunc("POST /api/routines/import", s.importRoutine)
	mux.HandleFunc("PUT /api/routines/{id}", s.updateRoutine)
	mux.HandleFunc("DELETE /api/routines/{id}", s.deleteRoutine)
	mux.HandleFunc("POST /api/routines/{id}/activate", s.activateRoutine)
	mux.HandleFunc("GET /api/state", s.state)
	mux.HandleFunc("POST /api/meals", s.addMeal)
	mux.HandleFunc("POST /api/sets", s.addSet)
	mux.HandleFunc("DELETE /api/{kind}/{id}", s.remove)
	mux.HandleFunc("POST /api/plan", s.setPlan)
	mux.HandleFunc("POST /api/checkins", s.addCheckin)
	mux.HandleFunc("GET /api/products/{barcode}", s.product)
	mux.HandleFunc("POST /api/scan", s.scan)
	mux.HandleFunc("POST /api/chat", s.chat)
	mux.HandleFunc("DELETE /api/account", s.deleteAccount)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if origin := r.Header.Get("Origin"); origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		}
		if r.Method == "OPTIONS" {
			w.WriteHeader(204)
			return
		}
		if r.URL.Path == "/health" {
			mux.ServeHTTP(w, r)
			return
		}
		r, ok := s.authorize(w, r, token)
		if !ok {
			return
		}
		mux.ServeHTTP(w, r)
	})
}

const bearer = "Bearer "

// authorize checks the request's credentials. With Supabase it attaches the
// user to the context; otherwise it checks the optional APP_TOKEN.
func (s *server) authorize(w http.ResponseWriter, r *http.Request, token string) (*http.Request, bool) {
	header := r.Header.Get("Authorization")
	if s.auth == nil {
		if token != "" && subtle.ConstantTimeCompare([]byte(header), []byte(bearer+token)) != 1 {
			fail(w, 401, "Ingresá el código de acceso del servidor.")
			return r, false
		}
		return r, true
	}
	raw, found := strings.CutPrefix(header, bearer)
	user, err := s.auth.verify(r.Context(), raw)
	if !found || err != nil {
		if err != nil && !errors.Is(err, errToken) {
			log.Printf("auth: %v", err)
		}
		fail(w, 401, "Tu sesión venció. Volvé a iniciar sesión.")
		return r, false
	}
	return r.WithContext(withUser(r.Context(), user)), true
}

// listenAddr picks the address to serve on. APP_ADDR wins; otherwise a
// platform-provided PORT (Railway, Render) means listen on all interfaces;
// with neither, stay on loopback so a local run is never exposed.
func listenAddr(getenv func(string) string) string {
	if a := getenv("APP_ADDR"); a != "" {
		return a
	}
	if p := getenv("PORT"); p != "" {
		return net.JoinHostPort("0.0.0.0", p)
	}
	return "127.0.0.1:8080"
}

func main() {
	addr := listenAddr(os.Getenv)
	token := os.Getenv("APP_TOKEN")
	supabaseURL := os.Getenv("SUPABASE_URL")
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		log.Fatal(err)
	}
	loopback := host == "localhost" || (net.ParseIP(host) != nil && net.ParseIP(host).IsLoopback())
	if supabaseURL == "" && token == "" && !loopback {
		log.Fatal("Configurá SUPABASE_URL o APP_TOKEN para habilitar acceso desde otro dispositivo.")
	}
	ctx := context.Background()
	var st store
	if url := os.Getenv("DATABASE_URL"); url != "" {
		if supabaseURL == "" {
			log.Fatal("DATABASE_URL requiere SUPABASE_URL: sin login todos compartirían un diario.")
		}
		pg, err := newPGStore(ctx, url)
		if err != nil {
			log.Fatalf("conectar a Postgres: %v", err)
		}
		st = pg
	} else {
		fs, err := newFileStore(env("APP_DB", "data/diario.json"))
		if err != nil {
			log.Fatal(err)
		}
		st = fs
	}
	s, err := newServerWith(st)
	if err != nil {
		log.Fatal(err)
	}
	if supabaseURL != "" {
		s.auth = newSupabaseAuth(supabaseURL, s.client)
		s.admin = adminConfig{projectURL: supabaseURL, secretKey: os.Getenv("SUPABASE_SECRET_KEY")}
	}
	srv := &http.Server{Addr: addr, Handler: s.routes(token), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 45 * time.Second, WriteTimeout: 45 * time.Second, IdleTimeout: 60 * time.Second}
	log.Printf("Sumo en %s", addr)
	log.Fatal(srv.ListenAndServe())
}
