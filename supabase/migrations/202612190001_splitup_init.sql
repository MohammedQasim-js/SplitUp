-- =============================================================================
-- SplitUp — Chunk 4 Initial Database Schema & Row Level Security (RLS)
-- Tables: profiles, simulation_runs, simulation_choices, learning_progress
-- Canonical versioned story definitions remain in the application repository.
-- =============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Utility trigger: maintain updated_at timestamps automatically
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles
-- Linked 1:1 to auth.users; stores only minimal display metadata.
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(trim(display_name)) <= 80),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically provision a minimal profile row when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. simulation_runs
-- Authoritative server-calculated run metadata for each story attempt.
-- Canonical story definitions stay in code (referenced by story_id + version).
-- -----------------------------------------------------------------------------
create table if not exists public.simulation_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  story_id text not null check (char_length(trim(story_id)) between 1 and 120),
  story_version text not null check (char_length(trim(story_version)) between 1 and 32),
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed', 'abandoned')),
  current_step_id text check (current_step_id is null or char_length(trim(current_step_id)) <= 120),
  initial_state jsonb not null,
  assumptions jsonb not null,
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  constraint chk_simulation_runs_completed_timestamp check (
    (status = 'completed' and completed_at is not null)
    or (status <> 'completed')
  )
);

create index if not exists idx_simulation_runs_user_id_started
  on public.simulation_runs (user_id, started_at desc);

create index if not exists idx_simulation_runs_story_lookup
  on public.simulation_runs (story_id, story_version);

-- -----------------------------------------------------------------------------
-- 3. simulation_choices
-- Ordered immutable choice history + server-calculated resulting snapshots.
-- -----------------------------------------------------------------------------
create table if not exists public.simulation_choices (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.simulation_runs(id) on delete cascade,
  step_id text not null check (char_length(trim(step_id)) between 1 and 120),
  choice_id text not null check (char_length(trim(choice_id)) between 1 and 120),
  choice_order integer not null check (choice_order >= 1),
  resulting_snapshot jsonb not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint uq_simulation_choices_run_step unique (run_id, step_id),
  constraint uq_simulation_choices_run_order unique (run_id, choice_order)
);

create index if not exists idx_simulation_choices_run_order
  on public.simulation_choices (run_id, choice_order asc);

-- -----------------------------------------------------------------------------
-- 4. learning_progress
-- Per-user, per-story completion counts and concepts encountered.
-- -----------------------------------------------------------------------------
create table if not exists public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  story_id text not null check (char_length(trim(story_id)) between 1 and 120),
  completion_count integer not null default 0 check (completion_count >= 0),
  last_completed_at timestamptz,
  concepts_completed jsonb not null default '[]'::jsonb
    check (jsonb_typeof(concepts_completed) = 'array'),
  constraint uq_learning_progress_user_story unique (user_id, story_id)
);

create index if not exists idx_learning_progress_user_id
  on public.learning_progress (user_id);

-- -----------------------------------------------------------------------------
-- Least-Privilege SQL Grants
-- Revoke default privileges from PUBLIC and anon before granting explicitly.
-- -----------------------------------------------------------------------------
revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.simulation_runs from public, anon, authenticated;
revoke all on table public.simulation_choices from public, anon, authenticated;
revoke all on table public.learning_progress from public, anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.simulation_runs to authenticated;
grant select, insert, delete on table public.simulation_choices to authenticated;
grant select, insert, update, delete on table public.learning_progress to authenticated;

-- Prevent clients from directly invoking SECURITY DEFINER trigger functions.
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- Authenticated users may only access and mutate their own records.
-- Client-supplied user_id values are rejected by WITH CHECK against auth.uid().
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.simulation_runs enable row level security;
alter table public.simulation_choices enable row level security;
alter table public.learning_progress enable row level security;

-- profiles policies (SELECT, INSERT, UPDATE only — deleted via auth.users cascade)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- simulation_runs policies (user_id must always match authenticated uid)
drop policy if exists "simulation_runs_select_own" on public.simulation_runs;
create policy "simulation_runs_select_own"
  on public.simulation_runs for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "simulation_runs_insert_own" on public.simulation_runs;
create policy "simulation_runs_insert_own"
  on public.simulation_runs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "simulation_runs_update_own" on public.simulation_runs;
create policy "simulation_runs_update_own"
  on public.simulation_runs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "simulation_runs_delete_own" on public.simulation_runs;
create policy "simulation_runs_delete_own"
  on public.simulation_runs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- simulation_choices policies (ownership verified via parent simulation_runs row)
drop policy if exists "simulation_choices_select_own" on public.simulation_choices;
create policy "simulation_choices_select_own"
  on public.simulation_choices for select
  to authenticated
  using (
    exists (
      select 1 from public.simulation_runs r
      where r.id = simulation_choices.run_id
        and r.user_id = (select auth.uid())
    )
  );

drop policy if exists "simulation_choices_insert_own" on public.simulation_choices;
create policy "simulation_choices_insert_own"
  on public.simulation_choices for insert
  to authenticated
  with check (
    exists (
      select 1 from public.simulation_runs r
      where r.id = simulation_choices.run_id
        and r.user_id = (select auth.uid())
    )
  );

drop policy if exists "simulation_choices_delete_own" on public.simulation_choices;
create policy "simulation_choices_delete_own"
  on public.simulation_choices for delete
  to authenticated
  using (
    exists (
      select 1 from public.simulation_runs r
      where r.id = simulation_choices.run_id
        and r.user_id = (select auth.uid())
    )
  );

-- learning_progress policies
drop policy if exists "learning_progress_select_own" on public.learning_progress;
create policy "learning_progress_select_own"
  on public.learning_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "learning_progress_insert_own" on public.learning_progress;
create policy "learning_progress_insert_own"
  on public.learning_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "learning_progress_update_own" on public.learning_progress;
create policy "learning_progress_update_own"
  on public.learning_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "learning_progress_delete_own" on public.learning_progress;
create policy "learning_progress_delete_own"
  on public.learning_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);
