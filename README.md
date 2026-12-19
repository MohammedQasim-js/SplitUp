# SplitUp

**Break down money choices. Build better habits.**

SplitUp is an interactive, story-based money-choice simulator built for **HACKDAY 2.0** under problem statement **FIN02 (FinTech for Social Good)**.

> **SIMULATION — FICTIONAL EXAMPLES — NO REAL MONEY**  
> All characters, incomes, bills, interest rates, late fees, and inflation percentages are fictional educational examples. SplitUp does not connect to banks/UPI, process real money, or provide personalized financial advice.

## Features Implemented

- **Editorial Parallax Landing Page (`/`)**: Immersive narrative introduction, scroll-linked storytelling sections, lazy-loaded 3D floating world (`HeroWorldScene` via `next/dynamic`), reduced-motion static illustration fallback, and featured story previews.
- **Four Complete Deterministic Financial Stories (`/stories`, `/stories/[slug]`)**:
  1. **The ₹4,000 Choice** (`scn-01-4000-choice` · 3 steps) — Cash-flow splitting, emergency reserves, and an unexpected laptop repair.
  2. **The Cost of Waiting** (`the-cost-of-waiting` · 3 steps) — Monthly compounding debt interest, illustrative late fees, and default-rule triggers.
  3. **Uneven Monsoon Months** (`uneven-monsoon-months` · 4 steps) — Seasonal income swings, reserve drawdowns, and shortfall tracking without negative cash.
  4. **Tomorrow Costs More** (`tomorrow-costs-more` · 3 steps) — Compounding inflation, future goal cost adjustment, and real purchasing power.
- **Deterministic Integer-Paise Simulation Engine (`lib/simulation/`)**: Pure TypeScript engine independent of React and AI. Prevents floating-point drift, double-counting across bucket transfers, and negative cash balances across all 144 decision combinations.
- **Interactive 3D Story Worlds & 2D Accessible Fallback (`components/three/`)**: State-driven Three.js / React Three Fiber dioramas dynamically code-split for fast initial load, interactive pins, camera reset, reduced-motion handling, and a one-click 2D accessible fallback with identical live financial figures.
- **Optional Supabase Auth & PostgreSQL Persistence (`supabase/`, `lib/supabase/`)**: Guest mode works immediately without any account. Signing in unlocks private cloud run storage (`profiles`, `simulation_runs`, `simulation_choices`, `learning_progress`) protected by least-privilege SQL grants and strict Row Level Security (`(select auth.uid())`), plus server-replayed guest-to-account import.
- **Optional SplitUp Learning Coach (`lib/ai/`, `/api/coach/explain`, `features/coach/`)**: Server-only OpenRouter integration (`google/gemma-4-26b-a4b-it:free`) with strict JSON schema validation, PII/credential input filtering, same-origin CSRF checks, sliding-window rate limiting, bounded transient retries, explicit upstream status handling, and deterministic simulation-based fallback explanations when unconfigured or unavailable.
- **Information & Policy Routes**: `/dashboard` (protected cloud dashboard with guest fallback), `/about`, `/disclaimer`, `/privacy`, `/auth/sign-in`, `/auth/sign-up`, and `/api/health`.

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript (strict)
- **Styling & Motion**: Tailwind CSS v4, CSS design tokens (`#E4EEEA`, `#A9CDB8`, `#3E8E7E`, `#123B36`), `motion`, `lucide-react`
- **3D Visualization**: Three.js, React Three Fiber, `@react-three/drei` (lazy-loaded client bundles)
- **Validation**: Zod
- **Optional Database & Auth**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Optional AI Coach**: OpenRouter Chat Completions API (`google/gemma-4-26b-a4b-it:free`)
- **Testing**: `node:test` + `tsx`, ESLint, TypeScript (`tsc --noEmit`)

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Create local environment file**:
   ```bash
   cp .env.local.example .env.local
   ```
   Leave Supabase and OpenRouter keys blank to run the full guest experience with deterministic simulations and simulation-based coach fallbacks.
3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Environment Variables

| Variable | Scope | Required | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Optional | Supabase project URL for optional accounts & cloud sync |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Optional | Supabase publishable key (`NEXT_PUBLIC_SUPABASE_ANON_KEY` alias is also supported) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Optional | Privileged key (never used in client code or normal user CRUD) |
| `OPENROUTER_API_KEY` | Server-only | Optional | OpenRouter key enabling live AI Learning Coach explanations |
| `OPENROUTER_MODEL` | Server-only | Optional | Defaults to `google/gemma-4-26b-a4b-it:free` |
| `OPENROUTER_SITE_URL` | Server-only | Optional | Optional HTTP-Referer attribution header sent to OpenRouter |
| `OPENROUTER_APP_NAME` | Server-only | Optional | Defaults to `SplitUp` |
| `NEXT_PUBLIC_APP_URL` | Public | Optional | Base URL for auth callbacks & OpenRouter attribution (e.g. `http://localhost:3000`) |

> Never commit `.env.local` or expose `OPENROUTER_API_KEY` / `SUPABASE_SERVICE_ROLE_KEY` through `NEXT_PUBLIC_*` variables.

## Supabase Setup & Database Migrations

1. Create a Supabase project and copy your **Project URL** and **Publishable Key** (or legacy Anon Key) into `.env.local`.
2. Apply the SQL migration at `supabase/migrations/202612190001_splitup_init.sql` via the Supabase SQL Editor or Supabase CLI (`supabase db push`).
3. This migration creates four RLS-protected tables with least-privilege grants:
   - `public.profiles` — minimal display name tied 1:1 to `auth.users`
   - `public.simulation_runs` — versioned run metadata, initial state, and assumptions
   - `public.simulation_choices` — immutable ordered choice log and server-calculated snapshots
   - `public.learning_progress` — per-user, per-story completion counts and concepts
4. In Supabase Auth settings, add `<YOUR_APP_URL>/auth/callback` to **Redirect URLs** (e.g. `http://localhost:3000/auth/callback` and your deployed Vercel domain).

## OpenRouter Learning Coach Configuration

1. Generate an API key in your OpenRouter account settings.
2. Add `OPENROUTER_API_KEY=<your-key>` and `OPENROUTER_MODEL=google/gemma-4-26b-a4b-it:free` to `.env.local` (or Vercel server environment variables).
3. Restart the server. Responses from OpenRouter display `AI-GENERATED EDUCATIONAL EXPLANATION.`. If the key is absent, rate-limited, or unavailable, the coach gracefully displays `SIMULATION-BASED FALLBACK EXPLANATION.` grounded in the deterministic simulation output.

## API Routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Non-secret app status and feature flags (`supabaseConfigured`, `openRouterConfigured`) |
| `/api/stories` / `/api/stories/[slug]` | `GET` | Published scenario catalog and single scenario definition |
| `/api/simulation/start` | `POST` | Starts a guest or authenticated run using canonical server assumptions |
| `/api/simulation/choice` | `POST` | Validates and applies one step deterministically with CSRF & duplicate protection |
| `/api/simulation/[id]` | `GET` | Loads an authorized run (replayed strictly on server) |
| `/api/simulation/complete` | `POST` | Finalizes a completed run and updates `learning_progress` for signed-in users |
| `/api/runs/*` | `POST` | Guest run flow & neutral branch comparison endpoints |
| `/api/coach/explain` | `POST` | Optional OpenRouter explanation or deterministic fallback with rate limiting & PII checks |
| `/api/profile` | `GET` / `PATCH` | Reads or updates the signed-in learner's display name |
| `/api/progress/import` | `POST` | Explicitly imports local guest runs into an account by replaying choice IDs on the server |
| `/api/auth/signout` | `POST` | Signs out the current Supabase session |

## Vercel Deployment

1. Push the repository to GitHub and import it into Vercel (Next.js preset is detected automatically).
2. Add the environment variables from `.env.local.example` under **Project Settings → Environment Variables** (only `OPENROUTER_API_KEY` and any optional server keys stay unprefixed).
3. Set `NEXT_PUBLIC_APP_URL` to your production Vercel URL and add `<VERCEL_URL>/auth/callback` to Supabase Auth Redirect URLs.
4. Build command: `npm run build` · Output: standard Next.js build.
5. **Production verification checklist**:
   - Check `GET /api/health` returns `{ ok: true, features: ... }` with zero secret values.
   - Complete one full story run in guest mode and verify the debrief, ledger, and branch comparison panel.
   - Test the Learning Coach (confirming honest `AI-GENERATED` vs `SIMULATION-BASED FALLBACK` labeling).
   - Verify `/stories` and `/stories/[slug]` on desktop and mobile widths with no horizontal overflow.
   - If Supabase is enabled, confirm sign-up/sign-in, `/dashboard` isolation, and sign-out.

## Automated Checks

```bash
npm run test       # Unit & contract tests (node:test + tsx)
npm run typecheck  # Strict TypeScript check (tsc --noEmit)
npm run lint       # ESLint check
npm run build      # Production Next.js build (recommended in CI / Vercel)
```

## Judge-Friendly Demo Flow (No AI Key Required)

1. Open `/` and highlight the calm parallax landing page and interactive 3D world.
2. Enter **The ₹4,000 Choice**, review Riya's profile and explicit assumptions, and toggle **2D accessible view** once to demonstrate inclusivity.
3. Complete one conservative buffer-first run and inspect the deterministic ledger and timeline bars.
4. Open the **Learning debrief** and click a suggested question in the **SplitUp Learning Coach** (works reliably in fallback mode even offline from OpenRouter).
5. Use **Compare alternative path** (or replay with a spending-heavy choice sequence) to show contrasting outcomes side by side.
6. Briefly showcase **The Cost of Waiting** (compounding interest + fees), **Uneven Monsoon Months** (seasonal dips), and **Tomorrow Costs More** (inflation & purchasing power), then resize to a mobile viewport to show responsive polish.
