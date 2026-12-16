package main

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// pgStore keeps each user's diary as one JSONB row in public.diaries
// (see supabase/migrations). A row lock serializes concurrent writes.
type pgStore struct {
	pool *pgxpool.Pool
}

func newPGStore(ctx context.Context, url string) (*pgStore, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, err
	}
	// Supabase's transaction pooler does not keep prepared statements
	// between transactions, so use the simple protocol.
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, err
	}
	return &pgStore{pool: pool}, nil
}

func (s *pgStore) get(ctx context.Context, user string) (diary, error) {
	var raw []byte
	err := s.pool.QueryRow(ctx, `select data from public.diaries where user_id = $1`, user).Scan(&raw)
	if errors.Is(err, pgx.ErrNoRows) {
		return diary{}, nil
	}
	if err != nil {
		return diary{}, err
	}
	var d diary
	err = json.Unmarshal(raw, &d)
	return d, err
}

func (s *pgStore) update(ctx context.Context, user string, fn func(*diary) bool) (bool, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return false, err
	}
	defer tx.Rollback(ctx) //nolint:errcheck // no-op after commit
	if _, err = tx.Exec(ctx, `insert into public.diaries (user_id) values ($1) on conflict do nothing`, user); err != nil {
		return false, err
	}
	var raw []byte
	if err = tx.QueryRow(ctx, `select data from public.diaries where user_id = $1 for update`, user).Scan(&raw); err != nil {
		return false, err
	}
	var d diary
	if err = json.Unmarshal(raw, &d); err != nil {
		return false, err
	}
	if !fn(&d) {
		return false, nil
	}
	next, err := json.Marshal(d)
	if err != nil {
		return false, err
	}
	// Send JSON as text: under the simple protocol pgx encodes []byte as bytea.
	if _, err = tx.Exec(ctx, `update public.diaries set data = $2::jsonb, updated_at = now() where user_id = $1`, user, string(next)); err != nil {
		return false, err
	}
	return true, tx.Commit(ctx)
}

func (s *pgStore) remove(ctx context.Context, user string) error {
	_, err := s.pool.Exec(ctx, `delete from public.diaries where user_id = $1`, user)
	return err
}
