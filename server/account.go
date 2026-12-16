package main

import (
	"log"
	"net/http"
	"os"
	"strconv"
	"sync"
	"time"
)

type adminConfig struct {
	projectURL string
	secretKey  string // Supabase secret (or legacy service_role) key
}

// deleteAccount erases the user's diary and, with Supabase, the auth user.
// App Store guideline 5.1.1(v) requires in-app account deletion.
func (s *server) deleteAccount(w http.ResponseWriter, r *http.Request) {
	user := userFrom(r.Context())
	if err := s.store.remove(r.Context(), user); err != nil {
		log.Print(err)
		fail(w, 500, "No se pudieron borrar tus datos. Probá de nuevo.")
		return
	}
	if s.auth != nil {
		if s.admin.secretKey == "" {
			log.Print("borrar cuenta: falta SUPABASE_SECRET_KEY")
			fail(w, 503, "Tus registros se borraron, pero la cuenta no. Escribinos desde Soporte para terminar.")
			return
		}
		if err := deleteSupabaseUser(r.Context(), s.client, s.admin.projectURL, s.admin.secretKey, user); err != nil {
			log.Print(err)
			fail(w, 502, "Tus registros se borraron, pero la cuenta no. Probá de nuevo en unos minutos.")
			return
		}
	}
	w.WriteHeader(http.StatusNoContent)
}

// dailyLimit caps paid AI calls per user and day. It lives in memory, which
// is enough for a single machine; a restart resets the counters.
type dailyLimit struct {
	mu    sync.Mutex
	limit int
	day   string
	count map[string]int
}

func newDailyLimit(limit int) *dailyLimit { return &dailyLimit{limit: limit, count: map[string]int{}} }

// allow records one call and reports whether the user is still under the cap.
func (l *dailyLimit) allow(user string, now time.Time) bool {
	if l == nil || l.limit <= 0 {
		return true
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	if today := now.Format(time.DateOnly); today != l.day {
		l.day, l.count = today, map[string]int{}
	}
	if l.count[user] >= l.limit {
		return false
	}
	l.count[user]++
	return true
}

func envInt(key string, fallback int) int {
	if v, err := strconv.Atoi(os.Getenv(key)); err == nil {
		return v
	}
	return fallback
}
