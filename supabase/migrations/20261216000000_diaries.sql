-- One diary per user, stored as JSONB and written only by the Sumo API.
create table if not exists public.diaries (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Clients never touch this table directly: RLS on with no policies, and no
-- grants for the anon/authenticated roles used by the Supabase Data API.
alter table public.diaries enable row level security;
revoke all on table public.diaries from anon, authenticated;
