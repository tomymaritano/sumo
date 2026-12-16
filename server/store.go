package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sync"
)

// store keeps one diary per user. Handlers never see how it is persisted.
type store interface {
	// get returns a copy of the user's diary; an unknown user gets an empty one.
	get(ctx context.Context, user string) (diary, error)
	// update applies fn to a copy and persists it only when fn returns true.
	update(ctx context.Context, user string, fn func(*diary) bool) (bool, error)
	// remove deletes every record of the user.
	remove(ctx context.Context, user string) error
}

type userKey struct{}

// localUser owns the diary when the server runs without Supabase auth.
const localUser = "local"

func withUser(ctx context.Context, user string) context.Context {
	return context.WithValue(ctx, userKey{}, user)
}

func userFrom(ctx context.Context) string {
	if u, ok := ctx.Value(userKey{}).(string); ok && u != "" {
		return u
	}
	return localUser
}

// fileStore is the single-user JSON file used for local development.
// It ignores the user: everyone who passes auth shares the one diary.
type fileStore struct {
	mu   sync.Mutex
	path string
	data diary
}

func newFileStore(path string) (*fileStore, error) {
	s := &fileStore{path: path}
	raw, err := os.ReadFile(path)
	if err == nil {
		if err = json.Unmarshal(raw, &s.data); err != nil {
			return nil, fmt.Errorf("leer historial: %w", err)
		}
	} else if !errors.Is(err, os.ErrNotExist) {
		return nil, err
	}
	return s, nil
}

func (s *fileStore) get(context.Context, string) (diary, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.data.clone(), nil
}

func (s *fileStore) update(_ context.Context, _ string, fn func(*diary) bool) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	next := s.data.clone()
	if !fn(&next) {
		return false, nil
	}
	if err := s.write(next); err != nil {
		return false, err
	}
	s.data = next
	return true, nil
}

func (s *fileStore) remove(context.Context, string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := s.write(diary{}); err != nil {
		return err
	}
	s.data = diary{}
	return nil
}

// write replaces the file atomically through a synced temp file.
func (s *fileStore) write(d diary) error {
	dir := filepath.Dir(s.path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	f, err := os.CreateTemp(dir, "diario-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	err = json.NewEncoder(f).Encode(d)
	if err == nil {
		err = f.Sync()
	}
	if closeErr := f.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	return os.Rename(f.Name(), s.path)
}
