# Supabase Utilities

- `config.ts`: Validates public Supabase URL/key presence without throwing in guest mode.
- `client.ts`: Browser client (`@supabase/ssr` `createBrowserClient`), returns `null` if unconfigured.
- `server.ts`: Cookie-scoped server client (`createServerClient`) enforcing RLS on all user operations.
- `admin.ts`: Isolated server-only service-role helper (never used for normal user requests).
- `middleware.ts`: Refreshes expired session cookies gracefully without blocking guests.
- `replay.ts`: Pure deterministic replay of ordered `simulation_choices` rows through the integer-paise engine.
- `repository.ts`: High-level server operations for runs, choices, completion, progress import, and dashboard reads.

See `/supabase/README.md` and `/supabase/migrations/202612190001_splitup_init.sql` for schema and RLS documentation.
