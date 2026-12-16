package main

import (
	"context"
	"crypto"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"math/big"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"
)

const (
	userA = "11111111-1111-4111-8111-111111111111"
	userB = "22222222-2222-4222-8222-222222222222"
)

type testIssuer struct {
	ec     *ecdsa.PrivateKey
	rsa    *rsa.PrivateKey
	server *httptest.Server
	hits   int
}

func newTestIssuer(t *testing.T) *testIssuer {
	t.Helper()
	ec, _ := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	rk, _ := rsa.GenerateKey(rand.Reader, 2048)
	ti := &testIssuer{ec: ec, rsa: rk}
	b64 := base64.RawURLEncoding.EncodeToString
	ti.server = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/auth/v1/.well-known/jwks.json" {
			http.NotFound(w, r)
			return
		}
		ti.hits++
		json.NewEncoder(w).Encode(map[string]any{"keys": []map[string]string{
			{"kty": "EC", "kid": "ec1", "crv": "P-256", "x": b64(ec.X.FillBytes(make([]byte, 32))), "y": b64(ec.Y.FillBytes(make([]byte, 32)))},
			{"kty": "RSA", "kid": "rsa1", "n": b64(rk.N.Bytes()), "e": b64(big.NewInt(int64(rk.E)).Bytes())},
		}})
	}))
	t.Cleanup(ti.server.Close)
	return ti
}

func (ti *testIssuer) token(t *testing.T, alg, kid string, claims map[string]any) string {
	t.Helper()
	enc := func(v any) string { raw, _ := json.Marshal(v); return base64.RawURLEncoding.EncodeToString(raw) }
	head := enc(map[string]string{"alg": alg, "kid": kid, "typ": "JWT"})
	body := enc(claims)
	digest := sha256.Sum256([]byte(head + "." + body))
	var sig []byte
	switch alg {
	case "ES256":
		r, s, _ := ecdsa.Sign(rand.Reader, ti.ec, digest[:])
		sig = append(r.FillBytes(make([]byte, 32)), s.FillBytes(make([]byte, 32))...)
	case "RS256":
		sig, _ = rsa.SignPKCS1v15(rand.Reader, ti.rsa, crypto.SHA256, digest[:])
	default:
		sig = []byte("x")
	}
	return head + "." + body + "." + base64.RawURLEncoding.EncodeToString(sig)
}

func (ti *testIssuer) claims(sub string) map[string]any {
	return map[string]any{
		"sub": sub, "iss": ti.server.URL + "/auth/v1", "aud": "authenticated",
		"role": "authenticated", "exp": time.Now().Add(time.Hour).Unix(),
	}
}

func TestVerifySupabaseToken(t *testing.T) {
	ti := newTestIssuer(t)
	a := newSupabaseAuth(ti.server.URL, ti.server.Client())
	ctx := context.Background()
	with := func(k string, v any) map[string]any { c := ti.claims(userA); c[k] = v; return c }

	if sub, err := a.verify(ctx, ti.token(t, "ES256", "ec1", ti.claims(userA))); err != nil || sub != userA {
		t.Fatalf("ES256 válido rechazado: %v", err)
	}
	bad := map[string]string{
		"vencido":           ti.token(t, "ES256", "ec1", with("exp", time.Now().Add(-time.Hour).Unix())),
		"otro emisor":       ti.token(t, "ES256", "ec1", with("iss", "https://evil.example/auth/v1")),
		"audiencia anon":    ti.token(t, "ES256", "ec1", with("aud", "anon")),
		"rol anon":          ti.token(t, "ES256", "ec1", with("role", "anon")),
		"sub inválido":      ti.token(t, "ES256", "ec1", with("sub", "../admin")),
		"alg none":          ti.token(t, "none", "ec1", ti.claims(userA)),
		"alg HS256":         ti.token(t, "HS256", "ec1", ti.claims(userA)),
		"alg cruzado":       ti.token(t, "RS256", "ec1", ti.claims(userA)),
		"RS256 válido":      ti.token(t, "RS256", "rsa1", ti.claims(userA)),
		"clave desconocida": ti.token(t, "ES256", "otra", ti.claims(userA)),
		"basura":            "no.es.jwt",
	}
	for name, tok := range bad {
		if _, err := a.verify(ctx, tok); err == nil {
			t.Errorf("%s: aceptado", name)
		}
	}
	// Tampered payload keeps the original signature.
	good := strings.Split(ti.token(t, "ES256", "ec1", ti.claims(userA)), ".")
	forged := strings.Split(ti.token(t, "ES256", "ec1", ti.claims(userB)), ".")
	if _, err := a.verify(ctx, good[0]+"."+forged[1]+"."+good[2]); err == nil {
		t.Error("payload alterado aceptado")
	}
	if ti.hits > 2 {
		t.Errorf("JWKS pedido %d veces; debería quedar en caché", ti.hits)
	}
}

// memStore is a per-user in-memory store for isolation tests.
type memStore struct {
	mu   sync.Mutex
	data map[string]diary
}

func (m *memStore) get(_ context.Context, u string) (diary, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.data[u].clone(), nil
}
func (m *memStore) update(_ context.Context, u string, fn func(*diary) bool) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	d := m.data[u].clone()
	if !fn(&d) {
		return false, nil
	}
	m.data[u] = d
	return true, nil
}
func (m *memStore) remove(_ context.Context, u string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	delete(m.data, u)
	return nil
}

func TestUsersAreIsolated(t *testing.T) {
	ti := newTestIssuer(t)
	var deleted []string
	admin := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "DELETE" && r.Header.Get("apikey") == "sb_secret_test" && r.Header.Get("Authorization") == "" {
			deleted = append(deleted, strings.TrimPrefix(r.URL.Path, "/auth/v1/admin/users/"))
			w.WriteHeader(200)
			return
		}
		w.WriteHeader(401)
	}))
	defer admin.Close()

	st := &memStore{data: map[string]diary{}}
	s, err := newServerWith(st)
	if err != nil {
		t.Fatal(err)
	}
	s.openAIKey = ""
	s.auth = newSupabaseAuth(ti.server.URL, ti.server.Client())
	s.admin = adminConfig{projectURL: admin.URL, secretKey: "sb_secret_test"}
	h := s.routes("")

	as := func(user, method, path, body string, want int) *httptest.ResponseRecorder {
		t.Helper()
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		if user != "" {
			req.Header.Set("Authorization", "Bearer "+ti.token(t, "ES256", "ec1", ti.claims(user)))
		}
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != want {
			t.Fatalf("%s %s %s: %d, want %d: %s", user, method, path, rec.Code, want, rec.Body)
		}
		return rec
	}
	as("", "GET", "/api/state", "", 401)
	as("", "GET", "/health", "", 200)
	meal := as(userA, "POST", "/api/meals", `{"name":"Yogur","amount":1,"unit":"porción","protein":12,"source":"manual"}`, 201)
	var created struct{ ID string }
	json.Unmarshal(meal.Body.Bytes(), &created)

	if body := as(userB, "GET", "/api/state", "", 200).Body.String(); strings.Contains(body, "Yogur") {
		t.Fatal("B ve las comidas de A")
	}
	as(userB, "DELETE", "/api/meals/"+created.ID, "", 404)
	if body := as(userA, "GET", "/api/state", "", 200).Body.String(); !strings.Contains(body, "Yogur") {
		t.Fatal("A perdió su comida")
	}

	as(userA, "DELETE", "/api/account", "", 204)
	if _, ok := st.data[userA]; ok || len(deleted) != 1 || deleted[0] != userA {
		t.Fatalf("cuenta no borrada: datos=%v admin=%v", st.data, deleted)
	}
}

func TestDailyLimit(t *testing.T) {
	l := newDailyLimit(2)
	day := time.Date(2026, 12, 16, 10, 0, 0, 0, time.UTC)
	for i, want := range []bool{true, true, false} {
		if got := l.allow(userA, day); got != want {
			t.Fatalf("llamada %d: %v, want %v", i+1, got, want)
		}
	}
	if !l.allow(userB, day) || !l.allow(userA, day.AddDate(0, 0, 1)) {
		t.Fatal("límite compartido entre usuarios o días")
	}
}

// TestPGStore runs against a real Postgres when TEST_DATABASE_URL is set
// (CI starts one); it applies the Supabase migration first.
func TestPGStore(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL no configurada")
	}
	ctx := context.Background()
	st, err := newPGStore(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer st.pool.Close()
	migration, err := os.ReadFile("../supabase/migrations/20261216000000_diaries.sql")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := st.pool.Exec(ctx, testAuthSchema+string(migration)); err != nil {
		t.Fatal(err)
	}
	for _, u := range []string{userA, userB} {
		if _, err := st.pool.Exec(ctx, `insert into auth.users (id) values ($1) on conflict do nothing`, u); err != nil {
			t.Fatal(err)
		}
		st.remove(ctx, u)
	}

	var wg sync.WaitGroup
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if _, err := st.update(ctx, userA, func(d *diary) bool {
				d.Sets = append(d.Sets, series{ID: id(), Day: 1, Exercise: "01", Load: 20, Quantity: 8})
				return true
			}); err != nil {
				t.Error(err)
			}
		}()
	}
	wg.Wait()
	a, _ := st.get(ctx, userA)
	b, _ := st.get(ctx, userB)
	if len(a.Sets) != 20 || len(b.Sets) != 0 {
		t.Fatalf("A=%d series (want 20), B=%d (want 0)", len(a.Sets), len(b.Sets))
	}
	if _, err := st.pool.Exec(ctx, `delete from auth.users where id = $1`, userA); err != nil {
		t.Fatal(err)
	}
	if a, _ = st.get(ctx, userA); len(a.Sets) != 0 {
		t.Fatal("borrar el usuario no borró su diario")
	}
}

// testAuthSchema stands in for the parts of Supabase the migration touches.
const testAuthSchema = `
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;
`
