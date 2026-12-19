# SplitUp Supabase Database Schema & Security Documentation

Canonical versioned story definitions (`story_id` + `story_version`) live in `features/stories/data/scenarios.ts`. The database stores **user-owned simulation state, choice history, and learning progress** without duplicating canonical story copy.

## Tables

### 1. `public.profiles`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | References `auth.users(id) ON DELETE CASCADE` |
| `display_name` | `text` nullable | Max 80 chars, optional nickname |
| `created_at` | `timestamptz` | UTC creation timestamp |
| `updated_at` | `timestamptz` | Maintained by `public.set_updated_at()` |

Auto-populated via `on_auth_user_created` trigger (`handle_new_user()`). No email or extra personal fields are duplicated here.

### 2. `public.simulation_runs`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Generated with `gen_random_uuid()` |
| `user_id` | `uuid` nullable | References `auth.users(id) ON DELETE CASCADE`; always set server-side from verified session |
| `story_id` | `text` | Canonical scenario identifier |
| `story_version` | `text` | Exact version matched against `SCENARIO_DEFINITIONS` |
| `status` | `text` | `'in_progress' \| 'completed' \| 'abandoned'` |
| `current_step_id` | `text` nullable | Next expected decision step ID |
| `initial_state` | `jsonb` | Initial server-calculated `EngineFinancialState` |
| `assumptions` | `jsonb` | Explicit `SimulationAssumptions` snapshot at start time |
| `started_at` | `timestamptz` | Run creation time |
| `completed_at` | `timestamptz` nullable | Set when `status = 'completed'` |

Indexes: `(user_id, started_at DESC)`, `(story_id, story_version)`.

### 3. `public.simulation_choices`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Generated with `gen_random_uuid()` |
| `run_id` | `uuid` FK | References `public.simulation_runs(id) ON DELETE CASCADE` |
| `step_id` | `text` | Authoritative scenario step ID |
| `choice_id` | `text` | Validated scenario choice ID |
| `choice_order` | `integer` | 1-based monotonic order |
| `resulting_snapshot` | `jsonb` | Server-recalculated `EngineFinancialState` + summary |
| `created_at` | `timestamptz` | Recorded UTC timestamp |

Constraints: `UNIQUE (run_id, step_id)`, `UNIQUE (run_id, choice_order)`.

### 4. `public.learning_progress`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Generated with `gen_random_uuid()` |
| `user_id` | `uuid` FK | References `auth.users(id) ON DELETE CASCADE` |
| `story_id` | `text` | Canonical scenario identifier |
| `completion_count` | `integer` | Non-negative count of completed runs |
| `last_completed_at` | `timestamptz` nullable | Most recent completion |
| `concepts_completed` | `jsonb` | JSON array of concept strings encountered |

Constraints: `UNIQUE (user_id, story_id)`.

## Row Level Security (RLS) & Least-Privilege Grants

1. `PUBLIC` and `anon` have **all privileges revoked** on all four tables.
2. `authenticated` receives only the minimum required table verbs (`profiles`: SELECT/INSERT/UPDATE; `simulation_runs`: SELECT/INSERT/UPDATE/DELETE; `simulation_choices`: SELECT/INSERT/DELETE; `learning_progress`: SELECT/INSERT/UPDATE/DELETE).
3. RLS is enabled on all four tables with separate policies for each verb, checking `(select auth.uid()) = user_id` (or `id` on `profiles`, or `EXISTS` ownership against `simulation_runs` for `simulation_choices`).
4. Request bodies never dictate `user_id`; API routes derive ownership exclusively from `supabase.auth.getUser()`.
5. Normal user operations always run through the SSR cookie-scoped anon client (never the service-role key).

## Applying Migrations & Verifying Cross-User Isolation

1. Create a Supabase project and configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` (see `.env.local.example`).
2. Run `supabase/migrations/202612190001_splitup_init.sql` via Supabase CLI (`supabase db push`) or the SQL Editor.
3. Verify RLS isolation between two test users (User A and User B) by running the SQL test plan in `supabase/tests/rls_verification.sql` (inside a rolled-back transaction).
