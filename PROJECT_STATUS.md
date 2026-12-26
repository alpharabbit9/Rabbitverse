# Rabbit Verse — Project Status

> **What this doc is:** the single place that answers *"what is the plan, and what's been done so far?"*
> Read the top three sections to get oriented in 60 seconds. The **Session Log** at the bottom
> records what changed each working session, newest first.
>
> **How it's kept current:** at the end of a session Rifat says "update the status doc." Claude then
> checks what changed since the last entry and appends a new Session Log entry + ticks the roadmap.
>
> **Full detail lives elsewhere** — this is a summary:
> - Spec & phased plan: `C:\Users\User\.claude\plans\you-are-my-senior-peaceful-pearl.md`
> - Design system (colors, themes, philosophy): [`design.md`](design.md)

_Last updated: 2026-12-26_

> **V2 has begun.** V1 is finished; V2.0 ("Tell Rabbit what you did; Rabbit tells you when
> you're off-track") is a two-pillar build in **7 phases** — full spec in the plan file
> `C:\Users\User\.claude\plans\if-v1-is-finished-whimsical-quail.md`. See the **V2.0 roadmap**
> section below for phase-by-phase progress.

---

## 1. Status at a glance

**Phase: V4.0 Part 1 is complete in the code — Phases A, B, C and D.** The app has owner controls
and a door. `/admin` lists every account with per-user row **counts** (never content), and an admin
can suspend, reactivate, promote, demote, send password resets and — behind a type-the-email
confirmation over the exact counts — **delete an account outright**. `/admin/settings` sets sign-ups
to open, invite-only or closed; `/admin/invites` mints and revokes codes and invited addresses. Every
write is guarded twice, audited, and visible in an append-only trail at `/admin/audit`. To a member
none of it exists: 404, and no sidebar link.

**Migrations `0007_admin.sql` and `0008_invites.sql` are now APPLIED** to the live database
(project `utmfkmcqkbjbrvcnmbpr`), run by hand in the Supabase SQL editor on 2026-08-30. Probed from
the anon key: `signup_mode()` → `"open"`, `invite_check()` works and is not a code oracle,
`admin_overview()` refuses the anon client with `not_authorized`, `app_settings` reads back `[]`
(deny-all RLS). `SUPABASE_SERVICE_ROLE_KEY` is set in the Vercel project env, and
`alpharabbit74@gmail.com` has been promoted (`update public.users set role = 'admin'`). The local
`.env.local` still comments the service-role key out, so a *local* admin panel is read-only; the
deployed one is not.

**Part 2 status: Phases E (code) and G (audit + fixes) done.** Phase E's code is in — the AI Project
Planner has its own `rl:planner` bucket, README / env drift fixed. Phase G's automated half is green
(tsc · eslint · `vitest` 225 · `next build`) and a static audit of every Phase G surface produced
four fixes (see the top session-log entry). What's left for E is Upstash key provisioning; what's
left for G is the human checklist (signup/OAuth/inbox/iOS/two-account RLS) that can't be automated.
**Phase I (CI) is done** — `.github/workflows/ci.yml` runs `npm ci · lint · test · build` on every
push to `main` and every PR. F and H unchanged.

**Before that (V3.0) — all eight phases (A–H) are in the code.** Anyone can hold an account, pick
their creature, talk to the AI box, edit or delete anything they logged, plan a project with AI-drafted
milestones, dig through their spending a month at a time, set their own categories and training split,
and take every row with them as JSON or CSV. What is left is **infrastructure, not code**: a signed-in
live pass, Upstash keys, the reminders deploy, and mascot art.

**Before that (V2.0) — both pillars live.** You can **type one sentence** into the AI box on Quick-Add
("spent ৳450 on lunch, did legs, feeling good 4/5") and Rabbit parses it into reviewable chips that save
through the existing section actions; and you can **set targets** in Settings (monthly/weekly ৳ caps, workouts
and check-ins per week) that Rabbit checks continuously — warnings surface on each section, on the project
that is overdue or behind pace, and in a "Needs attention" strip on the Overview, with being off-track gently
holding back the Mood Mode tone and the mascot. The one thing still unexercised is a **signed-in live pass**
(see the two session-log entries below).

**Previously (V1): Real data wired end-to-end.** Every section now **reads from Supabase and writes back** for the
signed-in user (RLS-scoped): Expenses (log form), Projects (create + log progress), Workout (mark
done/rest + weight), Mental Health (mood + journal), and the Overview aggregates all of it into real
Life-Score / trend / streak / heatmap. The profile now shows the **Google account picture**. The app
still **defaults to demo mode** (sample data) until `NEXT_PUBLIC_DEMO_MODE=false` + sign-in; both paths
share the same components via a server-page → client-view split (`*-view.tsx`), so demo and real render
identically. `tsc` + `eslint` clean; demo mode verified in-browser.

**Post-V2 audit (2026-08-26, later):** every roadmap phase is complete as claimed; what's left is
infrastructure, not code (reminders deploy + the signed-in pass). Four bugs found and fixed on the way —
a workout logged "yesterday" was written to today, a review chip's headline went stale when edited,
numeric progress on a checklist project moved the ring and then snapped back, and the Settings target
toggle restored the minimum instead of the default. eslint is now clean too. See the top session-log entry.

**V3.0 is feature-complete — Phases A–H all shipped.** Multi-user accounts, a user-chosen mascot,
voice input, Redis guardrails, editable logs, the AI Project Planner, and now **Phase G**: an expense
history panel, a shared `7d/30d/90d/1y` range toggle, `React.cache()` fan-out cuts plus a streaming
app shell, `loading`/`error`/`not-found` boundaries on every route, a categories editor, a workout
plan editor and JSON/CSV data export. Planned in full in **`updatePlan.md`** (repo root).
Still outstanding, none of it code: the **signed-in live pass** (edit/delete round-trips, two-account
RLS isolation, signup atomicity, the mascot picker, voice on-device, and now the categories editor,
the plan editor and the export download), Upstash key provisioning, the reminders Edge Function +
cron deploy, and Higgsfield mascot art.

Legend: ✅ done · 🟡 partial / UI-only (no real data) · ⬜ not started

---

## 2. The plan (one-screen summary)

**Rabbit Verse** is a **multi-user life-tracking PWA** (single-user until V3.0 Phase B). It turns four life areas —
**Projects, Workout, Expenses, Mental Health** — into visible weekly/monthly/yearly trends, a
GitHub-style activity **heatmap**, and a combined **"All"** dashboard with rule-based encouragement.
Dark by default, calm and premium, with a code-drawn **SVG rabbit mascot** that reacts to progress.

- **Who:** anyone with an account — email + password or Google. Every row is scoped to its owner by
  RLS; `public.users.status` can suspend one. (Was: Rifat only, behind a single-email allowlist.)
- **Stack:** Next.js 16.2 (App Router, Turbopack) + React 19.2 · Tailwind v4 + shadcn/ui · `motion` v12 ·
  Recharts 3.10 · Supabase (Postgres + Google auth + `@supabase/ssr`, Next 16 uses `proxy.ts`). Free tiers.
- **Rules:** all "today/yesterday", streaks, and heatmap buckets computed in **each user's own
  timezone** (default Asia/Dhaka). Backfill window = **today + yesterday only**, then locked.
  Currency is **per-user** (default ৳ BDT). English only.
- **Later:** Phase 1.5 = per-exercise logging, seasonal themes, data export. v2 = AI "type-what-I-did"
  chatbot, weather, illustrated mascot.

---

## 3. Roadmap & progress

### Phase 1 — Foundation
- ✅ App shell — sidebar + mobile bottom-nav (now includes **Projects**), section routing, greeting; verified responsive 360→430px
- ✅ Theme system — dark default + light, theme toggle, design tokens
- ✅ PWA — manifest (`src/app/manifest.ts`) + **service worker** (`public/sw.js`: push + offline fallback), registered app-wide, `/offline` route
- ✅ Supabase client wiring — browser/server clients + `proxy.ts` session refresh; **live project connected, migrations `0001`+`0002` applied**
- 🟡 Auth — Google OAuth **+ email/password signup** (`/login`, `/signup`, `/forgot-password`, `/auth/reset`, `/suspended`); the single-email allowlist was removed in V3.0 Phase B in favour of `public.users.status`. End-to-end sign-in still to be exercised
- ✅ Row-Level Security (RLS) — full schema + policies + on-signup seed trigger in `supabase/migrations/0001_init.sql`

### Phase 2 — Reusable primitives
- ✅ Chart wrappers — sparkline, trend (line/area), radar balance
- ✅ Progress ring + animated count-up
- ✅ Activity heatmap component
- ✅ SVG rabbit mascot component
- ✅ Logging-input pattern (today+yesterday window) — real Server Actions per section, window-validated

### Phase 3 — Sections (schema + inputs + graphs + heatmap each)
- ✅ Expenses — real reads + inline log form (`quick-add/actions.ts` `addExpense`)
- ✅ Projects — real reads + rich detail: goals/vision, **task checklist** (drives progress %), **dated written updates ("commits") = days worked**, start→finish dates. Detail route `/projects/[id]`. Needs migration `0002` applied.
- ✅ Workout — real reads + mark today done/rest + weight/body-fat logging + **height setter** (unlocks BMI) (per-exercise still Phase 1.5)
- ✅ Mental Health — real reads + mood(1–5) + journal upsert

### Phase 4 — All / Dashboard
- ✅ Combined cards + trend + radar + timeline + section cards — real aggregates via `lib/aggregate.ts` + `lib/data/queries.ts`
- ✅ Motivation engine (`src/lib/motivation.ts`) — rule-based headline + "rabbit says"

### Phase 5 — Mood Mode & mascot wiring
- ✅ Life-score / mood-state engine (`src/lib/life-score.ts`) — computes score & tone from signals (real in live mode)
- ✅ Mascot state derived from activity/streak
- ✅ Mood Mode aura (`components/mood-mode.tsx`) — now driven by real signals: `getMoodState` computes the week's `MoodState` and the `(app)` layout sets `<html data-mood>` app-wide (sample mood in demo)

### Phase 6 — Reminders
- 🟡 Web Push subscription storage — **code-complete**: client subscribe helpers (`src/lib/push.ts`), Settings → Reminders toggle + time picker (`components/settings/reminders-card.tsx`), server actions storing/removing subscriptions + saving reminder time (`settings/actions.ts`). Needs `NEXT_PUBLIC_VAPID_PUBLIC_KEY` set.
- 🟡 Supabase `pg_cron` + Edge Function sending VAPID push — **code-complete**: Edge Function `supabase/functions/send-reminders/index.ts` + cron migration `0003_reminders.sql`. Needs VAPID keys generated, function secrets set, function deployed, and migration `0003` run (steps in `SUPABASE_SETUP.md` §6).

### Phase 1.5 (after v1)
- 🟡 Per-exercise logging (sets/reps/weight) + strength graphs — **superseded and now underway as
  "Workout v2"** (see that roadmap section); Phase 1 (schema + data layer) shipped
- ⬜ Seasonal accent themes
- ✅ Data export (JSON/CSV) — `/api/export`, Settings → Data (V3.0 Phase G)

### V2.0 — two pillars, 7 phases ✅ **complete**
> Plan: `C:\Users\User\.claude\plans\if-v1-is-finished-whimsical-quail.md`. Pillar 1 = AI logging
> (phases 1–3), Pillar 2 = targets & warnings (phases 4–6), phase 7 = integration/polish.
- ✅ **Phase 1 — AI foundations & pure parse layer**: `groq-sdk`+`zod`+`vitest` added; `GROQ_API_KEY` documented; `src/lib/ai/groq.ts` (server-only client) + `src/lib/ai/parse-log.ts` (intent contract, zod schema, prompt, pure intent→action mapping) + 13 passing unit tests.
- ✅ **Phase 2 — `parseLog` Server Action**: `quick-add/ai-actions.ts` calls Groq in JSON mode with the Phase-1 prompt + server-built context, zod-validates the reply, and returns dispatch descriptors. Never throws — bad key/network/JSON all come back as `{ ok:false, error }`. Offline `demoParse` fallback when signed out or key-less. **Model swapped** to `openai/gpt-oss-120b` (Groq retired `llama-3.3-70b-versatile`).
- ✅ **Phase 3 — AI Log Box UI → review → save**: `components/quick-add/ai-log-box.tsx` (hero input → editable/removable chips → one Save) mounted above the manual tabs; `saveIntents` fans out to the existing V1 actions server-side. **Pillar 1 shipped** (live DB write still needs a signed-in pass — see session log).
- ✅ **Phase 4 — Targets storage & Settings UI**: `lib/targets.ts` (the `Targets` shape, `DEFAULT_TARGETS`,
  `TARGET_LIMITS`, `coerceTarget`/`parseTargets`) + `saveTargets` writing `profiles.settings.targets` (no migration)
  + `components/settings/targets-card.tsx` mounted in Settings + the weekly cap now feeding the Life-Score money
  signal via `lib/data/targets.ts` (`WEEKLY_BUDGET` demoted to the fallback).
- ✅ **Phase 5 — Warning logic & component**: `computeTargetStatuses` (monthly/weekly caps on Dhaka boundaries,
  weekly workout & check-in pace, project overdue + behind-pace) → `TargetStatus[]`, plus `attentionStatuses`/
  `sectionStatuses`/`worstLevel` selectors and `components/dashboard/target-warning.tsx`
  (`TargetBadge`/`TargetWarning`/`TargetWarnings`). 24 new unit tests.
- ✅ **Phase 6 — Warnings wired into every section + Overview**: each section page fetches `getTargets()` and
  renders `TargetWarnings` under its header (via `sectionTargetStatuses`, which blanks the targets a section
  cannot judge from its own rows); `/projects` cards carry an Overdue/Behind-pace `TargetBadge` and the detail
  route gets its own banner; the Overview gains a **"Needs attention"** strip and per-section-card badges.
  **Pillar 2 shipped.**
- ✅ **Phase 7 — Integration, polish & docs**: target status now nudges the Mood Mode tone (`moodState`) and the
  mascot (`rabbitStateFor`) — cap-never-lift; **"this week"/"this month" reconciled to real Dhaka boundaries**
  everywhere the user is shown one (see the session log — this fixed cards that contradicted the new banners);
  sample projects given finish dates so demo exercises the warnings. **V2.0 complete.**

### V3.0 — "Many Rabbits" (A–H)
> Plan: [`updatePlan.md`](updatePlan.md) (repo root). **All eight phases shipped.**
- ✅ **A — Correctness fixes**: `lib/health.ts` BMI bands, workout caption from `targets.weeklyWorkouts`,
  dated weight/commit/progress logging, `hasData`-gated trend copy, 30-day average mood.
- ✅ **B — Multi-user foundation**: migration `0004_multi_user.sql` (`public.users` roster +
  `profiles`→`user_profiles` + a transactional `handle_new_user()`), email/password signup and reset,
  `ALLOWED_EMAIL` deleted in favour of `users.status`, `lib/session.ts` + per-user timezone & currency.
- ✅ **C — Mascot system**: `components/mascot/` is a registry — `shell.tsx` owns the aura, the four
  motion presets and the state→eye-colour map; six code-drawn species (Rabbit, Fox, Wolf, Owl, Cat,
  Dragon) supply only the body; `MascotProvider` seeds the choice from `getSession()`; Settings gains
  a six-tile picker saved by `saveMascot`.
- ✅ **D — Voice input**: mic button beside "Log it" → record (live waveform + timer + 60 s cap) →
  `transcribe` Server Action over Groq Whisper (`whisper-large-v3-turbo`) → the transcript lands in the
  textarea, editable and never auto-parsed. Recorder logic in `lib/use-voice-recorder.ts`, bars in
  `components/quick-add/waveform.tsx`. No key → button hidden; demo → "Sign in to use voice input."
- ✅ **E — Redis guardrails**: `lib/redis.ts` (Upstash over REST, no-ops when unconfigured) now
  wired into `ai-actions.ts` — per-user sliding-window limits on `parseLog` (20/hr) and `transcribe`
  (30/day), a global daily circuit breaker on the shared Groq key, and an idempotency key on
  `saveIntents`. Every guardrail **fails open**, so behaviour is identical until Upstash keys are set.
- ✅ **F — Edit & delete**: `updateExpense`/`deleteExpense`, `updateJournalEntry`/`deleteJournalEntry`,
  `updateCommit`/`deleteCommit`/`renameProject`/`deleteProject` — all in the existing guard shape,
  RLS-scoped by row id. A tap-first ⋯ `RowMenu` on the recent-expenses list, journal list and commit
  timeline (Edit inline via the existing forms in an edit mode; Delete optimistic + **undoable**), plus
  project rename/delete on the detail header. Editing an old row is allowed on purpose — no logging
  window. Migration `0005_editable_logs.sql` is a documented safety-net (0001's `for all` RLS +
  cascade FKs already covered it).
- ✅ **G — Depth, performance, resilience, user-owned config**: expense `HistoryPanel` (month
  stepper + category filter + note search, grouped by day) over `getExpenseHistory(month)`; a shared
  `7d/30d/90d/1y` `RangeToggle` (pure slicing in `lib/range.ts`, choice persisted in localStorage);
  `React.cache()` on `getSignalRows`/`getProfileSummary`/`getCategories` (overview ~14 → ~8 queries)
  plus a streaming app shell (profile + mood handed down as promises, unwrapped with `use()` under
  `Suspense`); `loading.tsx` on every `(app)` route off a new `Skeleton` primitive, a mascot-branded
  `error.tsx` and `not-found.tsx`; a Settings **categories editor** (server-validated icon/colour,
  presets undeletable, deletes keep the spending); an in-place **workout plan editor** writing
  `workout_plan_days`; and **data export** — `GET /api/export` streaming JSON per table, `?table=`
  for CSV.
- ✅ **H — AI Project Planner**: three-state lifecycle (Planned → Ongoing → Completed), project
  tags + tag filtering on the list view, AI milestone generation from the project's idea text
  (Groq `openai/gpt-oss-120b` in JSON mode, with demo fallback), AI milestone matching from daily
  update text, editable suggestion chips with confirm-to-save, `StatusControl` + `TagEditor` +
  `MilestoneGenerator` + `CommitMilestoneMatcher` components on the detail view.
  Migration `0006_project_planner.sql`. 127 tests pass.

### V4.0 — Admin panel + launch infrastructure (Part 1 A–D · Part 2 E–I)
> Plan: `C:\Users\User\.claude\plans\for-next-updates-misty-fog.md`. Part 1 is the owner
> controls that gate other people using the app; Part 2 is key provisioning and deploys.
> **Migrations `0007` + `0008` applied to the live DB on 2026-08-30** (hand-run in the SQL editor);
> `SUPABASE_SERVICE_ROLE_KEY` set in Vercel; `alpharabbit74@gmail.com` promoted to admin.
- ✅ **A — Read-only admin panel**: migration `0007_admin.sql` (`is_admin()`, the `app_settings`
  singleton + anon-readable `signup_mode()`, `admin_audit_log`, the missing `user_id` indexes, and
  the two counts-only RPCs `admin_user_stats` / `admin_overview`); `lib/admin/{types,roles,format,
  guard}.ts`; `lib/supabase/admin.ts` (service-role client, write-only, one caller);
  `lib/data/admin.ts` (the whole read surface — two RPCs plus the audit table, nothing else); the
  `(admin)` route group with its own sober shell, `loading`/`error` boundaries and a tab bar; the
  roster table with search, server-side roster sorting and page-local count sorting;
  `session.isAdmin`, a path-scoped `/admin` check in `proxy.ts`, and the sidebar + Settings links.
- ✅ **B — Reversible moderation**: `lib/admin/guards.ts` (self-suspend, self-demote and
  last-admin-demote all refused, as pure functions run **twice** — to disable the button with a
  reason, and again in the action before the write); `components/ui/confirm-dialog.tsx`;
  `(admin)/admin/actions.ts` with `setUserStatus` / `setUserRole` / `sendPasswordReset`, each
  walking the same seven steps (assert → service-role check → rate limit → validate → pure guard →
  write → audit); the per-row ⋯ menu; and the read-only `/admin/audit` trail.
- ✅ **C — Destructive**: `deleteUserAccount(userId, confirmEmail)` on `auth.admin.deleteUser` +
  the cascade; the audit row written *before* the delete (and a `user.delete_failed` row if the
  delete then fails, so the trail never claims a deletion that did not happen); a red modal listing
  the exact row counts about to go, with the target's email typed back — checked in the dialog and
  again in the action by the same pure `confirmationMatches`. No migration needed: every content
  table already cascades from `auth.users`.
- ✅ **D — Signup gate & invites**: migration `0008_invites.sql` (`invites` + `invite_redemptions`,
  `invite_live()` / `invite_check()` / `consume_invite()`, and the `handle_new_user()` rewrite that
  enforces the mode inside the signup transaction); `lib/admin/invites.ts` (pure codes + status);
  `lib/data/signup.ts` (fails open); `/admin/invites` and `/admin/settings`; `/signup`'s three
  states; and the OAuth `blocked=` branch in `/auth/callback`.
- 🟡 **E — Upstash provisioning**: code + docs done — the AI Project Planner moved to its own
  `rl:planner` rate-limit bucket (was sharing `rl:parse` with Quick-Add), dead `ALLOWED_EMAIL`
  removed from `.env.local`, `README.md` drift fixed (multi-user framing, the full env table,
  per-user tz/currency). `SUPABASE_SERVICE_ROLE_KEY` **is now set in Vercel** (2026-08-30).
  **Outstanding (infra, user-only):** create the Upstash DB and set `UPSTASH_REDIS_REST_URL` /
  `_TOKEN` in `.env.local` and Vercel, then verify the cap bites (21 parses/hr → 21st refused).
- ⬜ **F — Reminders deploy**
- 🟡 **G — Signed-in live pass**: automated half green (tsc · eslint · `vitest` 225 · `next build`),
  signed-out access matrix verified against the live DB, and a static audit of every Phase G surface
  landed **four fixes** (2026-08-30 session log): (1) `proxy.ts` `/admin` rewrite now passes an
  explicit `{ status: 404 }` — verified Next 16 already 404s a `/404` rewrite, comment locks it in;
  (2) `/auth/callback` now lifts an OAuth error out of the URL **fragment** via a tiny inline script
  and re-hits itself as a query param, so a fragment-delivered refusal reaches the `blocked=` branch;
  (3) `isSuspended()` in `auth/actions.ts` takes the just-signed-in client so the sign-in-time
  suspension gate reads the user's own roster row reliably; (4) the seven `update` log actions
  (`updateExpense`, `updateJournalEntry`, `updateCommit`, `setProjectStatus`, `updateProjectTags`,
  `renameProject`, `updateCategory`) now `.select("id")` and report a wrong/stale id as "no longer
  exists" instead of a false success (deletes left idempotent on purpose). **Outstanding (human,
  can't be automated):** signup → email confirm → sign-in → sign-out (email + Google); password
  reset; voice on iOS Safari; two-account RLS isolation; suspension's three gates end-to-end; the
  full CRUD/export/range-persist walk against a real account.
- ⬜ **H — Mascot art**
- ✅ **I — CI**: `.github/workflows/ci.yml` — one `verify` job on `ubuntu-latest`, Node 22, npm
  cache; steps `npm ci` → `npm run lint` → `npm test` → `npm run build`. Triggers on push to `main`
  and on every pull request; `concurrency` cancels superseded runs; `permissions: contents: read`.
  The build needs no secrets — `src/lib/supabase/config.ts` falls back to demo mode when unset — and
  is the real guard against a server-only module leaking into a client bundle. Green baseline at
  commit time: eslint clean · vitest 225/225 · `next build` 24 routes.

### Workout v2 — Plan → Session → Performance → AI Coach (5 phases)
> Plan: `C:\Users\User\.claude\plans\i-want-a-full-eager-mango.md`. A full restructure of the
> Workout section: a real training model (exercises, sets, reps, weight, sessions), a bento
> dashboard, a live session screen + history/calendar, a compute-on-read analytics engine
> (volume / est-1RM / PRs / muscle-focus / consistency), and a Groq **AI Coach**. Decisions:
> week-start is **per-user configurable**, existing workout history was a **fresh start** (dropped),
> the exercise catalogue is **pre-seeded global + user customs**.
- ✅ **Phase 1 — Foundation (DB + data layer)**: migration `0011_workout_v2.sql` drops the V1
  `workout_logs` / `workout_plan_days`, adds `exercise_library` (global seed + customs),
  `workout_plans` → `workout_plan_days` → `workout_plan_exercises`, and
  `workout_sessions` → `workout_session_exercises` → `workout_sets`; a ~46-row global catalogue with
  muscle tags; `user_profiles.week_start`; a rewritten `handle_new_user()` seed + existing-user
  backfill; and `admin_user_stats` swapped `n_workout_logs`→`n_workout_sessions`. Data layer:
  `sessionsToWorkoutLogs` bridge feeds the untouched aggregate/target/streak engines from
  `workout_sessions`; `getWorkoutData`, overview + profile reads repointed; `dates.ts` gained
  configurable-week-start helpers (`weekdayFrom`/`startOfWeek(iso,weekStart)`/`weekOrder`/
  `daysLeftInWeek`); `session.weekStart`; new TS types (`Exercise`/`WorkoutPlan`/`PlanExercise`/
  `WorkoutSession`/`SessionExercise`/`WorkoutSet`); admin/export/seed touchpoints updated. The
  existing simple Workout UI still renders, now sourced from the new tables. **`0011` is applied to
  the live DB** (confirmed by an anon-key probe on 2026-11-29: `workout_logs` gone, 46 global
  exercises). tsc · vitest 255 · `next build` all green.
- 🟨 **Phase 2 — The UI layer** (plan: `.claude/plans/plan-phase-2-ui-staged-petal.md`). Four routes, each split
  A (server fetcher + bento + read-only) / B (actions + interactivity).
  - ✅ **P0 — Prerequisites**: `lib/muscles.ts` (+ tests), `getExercises()` + `EXERCISE_SELECT`,
    the `setWorkoutDay` clobber fix + `activePlanId` hardening + `revalidateWorkout()` in
    `workout/action-helpers.ts`, ten new icons, `saveWeekStart` + the Settings selector, and
    `weekStart` honoured by `targets.ts` / `data/overview.ts`.
  - ✅ **1A — `/workout` bento (read-only)**: `lib/workout-analytics.ts` (+ 35 tests) — the
    compute-on-read engine (Epley 1RM, volume, PRs, muscle attribution, consistency, week rollup);
    `workout-dashboard.tsx` + `components/workout/` (session-status, today-card, week-strip,
    session-row, pr-shelf, muscle-balance-card); rewritten `page.tsx` (adds `getExercises()`, feeds
    demo mode `workoutSessions`/`exerciseLibrary`) and a `loading.tsx` mirroring the grid span-for-span.
  - ✅ **1B — `/workout` interactivity**: `quick-log.tsx` (done/rest tap in the hero, weight +
    body-fat under the trend, height behind a disclosure); the optimistic day status is owned by
    the dashboard so the hero's pill and its buttons move together. `workout-view.tsx` and
    `workout-forms.tsx` deleted.
  - ✅ **2A — `/workout/plan` (read-only)**: `getWorkoutPlanPage()` (exactly three queries — the
    active plan with days + target exercises embedded, the plan roster, the catalogue; no sessions,
    no body metrics, no 364-day activity); `plan/{page,plan-view,loading}.tsx`;
    `components/workout/{plan-day-card,plan-exercise-row,exercise-library-card}`; and
    `plannedMuscleVolume()` in the analytics engine for the weekly-load radar.
  - ✅ **2B — `/workout/plan` writes**: `plan-actions.ts` (11 actions — day, plan-exercise CRUD +
    reorder, plan create/rename/switch/delete, custom-exercise create/delete) over a new pure
    `lib/workout-plan-input.ts` (+ 23 tests); `components/workout/{plan-day-editor,exercise-picker,
    custom-exercise-form,plan-switcher}` and `plan/plan-builder.tsx`. `plan-editor.tsx` deleted.
  - ⬜ **3A / 3B — `/workout/session/[date]`** · ⬜ **4A / 4B — `/workout/history`**
- ⬜ **Phase 3 — Live session screen + history/calendar routes**
- ⬜ **Phase 4 — Analytics engine + bento dashboard + configurable-week-start target wiring**
- ⬜ **Phase 5 — AI Coach (Groq, mirrors the project-planner pattern)**

### Beyond V2.0 (design-for, not building)
- ⬜ 2.1 — AI reflections & advice (weekly summary over aggregates + target statuses)
- ⬜ 2.2 — Income & savings (new domain + savings-goal target + new parser intents)
- ⬜ Weather integration · illustrated mascot

---

## 4. Current-state snapshot (what exists in the code today)

**Each page is a server component that reads real Supabase rows when signed in, and falls back to
`src/lib/sample-data.ts` (a seeded PRNG) in demo mode — via the per-feature `lib/data/*` fetchers +
`lib/aggregate.ts` and per-section `*-view.tsx` client components + `actions.ts` Server Actions.**

- **App shell:** `src/app/(app)/layout.tsx`, `components/layout/sidebar.tsx`, `mobile-nav.tsx`
- **Pages:** All/overview `(app)/page.tsx`; `projects`, `workout`, `expenses`, `mental-health`,
  `settings`, `quick-add` — all under `src/app/(app)/`
- **Dashboard pieces:** `components/dashboard/` — stat-card, section-card, panel, page-header,
  activity-heatmap, today-timeline, mascot-says, ai-insight
- **Charts:** `components/charts/` — sparkline, trend-chart, radar-balance; `components/ui/` — ring, count-up
- **Mascot:** `components/mascot/` — `types.ts` (states, species, copy, `resolveMascot`),
  `shell.tsx` (aura, motion, eye colour), six species files, `registry.ts`, `provider.tsx`
- **Logic libs:** `lib/` — dates (Dhaka-aware), types, nav, life-score, motivation, sample-data, utils
- **Theming:** `components/theme-provider.tsx`, `theme-toggle.tsx`, `app/globals.css` tokens; `next-themes`
- **PWA:** `app/manifest.ts` (no service worker / offline handling yet)

**Now present (auth layer):** `src/lib/supabase/` clients, `src/proxy.ts` guard, `login/` + `auth/`
(actions + callback + allowlist), `supabase/migrations/0001_init.sql` (schema + RLS + seed),
`.env.local.example`, `SUPABASE_SETUP.md`. App defaults to demo mode until keys are set.
**Now present (owner layer, V4.0 Part 1):** `src/app/(admin)/` (users · audit · invites · settings),
`src/lib/admin/` (types, roles, guard, guards, format, invites — all pure except `guard.ts`),
`src/lib/data/admin.ts` (the counts-only read surface) + `src/lib/data/signup.ts` (the mode, failing
open), `src/lib/supabase/admin.ts` (service role, one caller, write-only), and migrations
`0007_admin.sql` + `0008_invites.sql` — **applied to the live DB 2026-08-30**; `SUPABASE_SERVICE_ROLE_KEY`
set in Vercel; `alpharabbit74@gmail.com` promoted to admin. (Local `.env.local` still comments the
service-role key out → local admin panel is read-only.)
**Now present (Create New Project):** the `/projects/new` route — `src/app/(app)/projects/new/`
(page + `create-project-view.tsx`), `src/components/projects/create/` (state machine
`use-create-project.ts` + ten components), `src/lib/ai/project-blueprint.ts` (+ tests),
`src/lib/project-logo.ts` (browser-side upload), `projects/blueprint-actions.ts`, and migration
`0009_project_blueprint.sql` — **applied to the live DB** (columns confirmed by an anon-key probe on
2026-12-26, and a project created end to end).
**Still not present:** Upstash keys, the reminders Edge Function + cron deploy, Higgsfield mascot
art. **Now present (V4.0 Phase I):** `.github/workflows/ci.yml` — lint + test + build on push to
`main` and every PR. **Not yet exercised end-to-end:** the human Phase G checklist (see the roadmap).

---

## 5. Session Log

> Newest first. Each entry: date · what changed · what's next.

### 2026-12-26 (latest) — Review: AI reliability, project structuring, guidance, 3D
- **Why the AI "didn't summarise":** (1) Groq's free tier allows 8,000 tokens/minute and the resulting
  429 was shown as "couldn't reach the AI"; (2) strict schemas threw away a whole answer over one extra
  item; (3) only `/projects/new` could structure an idea; (4) editing a project cut its brief to 2,000 chars.
- **AI layer:** every call goes through `groqJson` (`lib/ai/groq.ts`) — low reasoning effort, fallback model
  `openai/gpt-oss-20b`, one short wait on a rate limit, honest messages (`lib/ai/errors.ts`), lenient parsing.
- **Projects:** one sentence → name, summary, features, problems, milestones, category, type, tags and a time
  estimate. Drafts survive a reload. Existing projects get the same via `project-structurer.tsx`.
- **Guidance:** `components/guide/` (getting started + "How … works" cards), `lib/next-move.ts` (best next move).
- **3D:** `components/three/` with React Three Fiber — the "Your verse" planet on Overview, the rabbit on
  login. Lazy-loaded; pauses off-screen; respects reduced motion; falls back without WebGL.
- **Fixed:** blank stat cards at laptop width; level mismatch (60 vs 364 days); fake unread dot on the bell
  (now links to reminders); spending reads newest-first so the 1,000-row cap can't hide recent rows;
  overlapping project timeline labels; heatmaps open on the newest weeks; unlabelled Log Activity tabs on phones.
- **Project images:** the 0009 logo upload is now a proper project image — visible on Create Project, shrunk in
  the browser (25 MB in, ≤1600px out), shown as the cover on cards, the project page and Completed, and
  add/change/remove from the project page (`project-image-control.tsx`, `setProjectImage`). Replaced and
  deleted projects' files are removed from the bucket. No migration needed.
- **Living background** (`components/scene/`, styles under `.rv-scene` in globals.css): stars, hills tinted per
  section, a constellation and drifting icons for each section, and a moon (sun in light theme) that rises behind
  the rabbit at the end of a page (`scene-end.tsx`). SVG + CSS only. Off under reduced motion, or via Settings →
  Appearance → Moving background.
- **New rabbit** (blue hoodie, from the user's character sheets): seven transparent poses in `public/mascot/`, listed in
  `components/mascot/poses.ts`, moved by CSS (`.rv-bun`) in `rabbit-figure.tsx`. State → pose: nothing logged = sit,
  nothing logged and a target is over = tired (new `tired` state), some progress = standing, strong day = run,
  near-perfect = jumping. `MascotMoment` puts the user's own mascot in guides, empty lists, AI waits and finished
  projects. Also the 3D login planet, the moon scene, 404, error and offline (cached by `sw.js`). `proxy.ts` lets
  `/mascot/` load signed-out. The other five species are still code-drawn heads; the logo is unchanged.
- **README + CI:** README rewritten around new screenshots (`docs/screenshots/`, taken from sample data). CI passes for
  the first time: `package-lock.json` lacked two `@emnapi` packages that npm 10 insists on. When dependencies change,
  check with `npx npm@10 ci --dry-run`. Still open: `npm audit` lists 20 warnings (3 critical), not yet reviewed.
- **Known:** the milestone "in progress" status chosen at creation isn't shown on the detail page; the
  Overview trend ignores the per-user week start.
- **Left:** Workout session screen, history, AI Coach; Upstash keys; reminders deploy; the human checklist.

### 2026-11-29 — Public recruiter demo account

A shared login so recruiters can see the real app (not demo mode) without signing up.

- **`src/lib/demo-account.ts`** — the one source of truth: `demo@rabbitverse.test` /
  `Demo#Rabbit2026`, display name "Guest", plus `isDemoAccount()`. The `.test` TLD is reserved
  (RFC 2606), so no inbox can exist for it — nobody can take the account over via a reset email.
- **`/login`** — a "Recruiter demo" panel (`components/auth/demo-credentials.tsx`) above the form:
  both credentials in the open with copy buttons, and a one-tap **Sign in as demo** that posts
  through the same `signInWithPassword` action (same error banner, no second auth path).
  Hidden when `SHOW_DEMO_LOGIN=false` (server env var).
- **Guard:** `updatePassword` refuses the demo account, so a visitor reaching `/auth/reset` while
  signed in can't lock everyone else out. (A determined visitor could still call Supabase's
  `/auth/v1/user` directly with their JWT — the reset script below restores the password.)
- **`npm run demo:seed`** (`scripts/demo-account.mjs`) — creates or repairs the account and
  **resets** it to a deterministic year of data: ~1 yr of expenses tuned near the ৳20k/৳6k caps,
  a Push·Pull·Legs plan with targets, a year of sessions with progressive overload (real
  PRs/volume trends), a slump ~5 months back, body-metric recomposition, journal moods, and six
  projects covering planned/ongoing/completed, checklist + numeric progress, and two that trip
  the behind-pace warning. Today's workout and check-in are left open for the visitor. All data
  writes use the demo user's own JWT (RLS-scoped); the service-role key, if present, only
  creates/confirms the auth user, restores its password, and pins `users.role = 'member'`.
- **Probed the live DB (anon key):** migrations through **`0011` are applied**; sign-ups `open`;
  email confirmation **on** (`mailer_autoconfirm: false`), which is why the account has to be
  created pre-confirmed (admin API or dashboard) rather than through `/signup`.
- **Account created** by Rifat in the Supabase dashboard (auto-confirmed), then seeded with
  `npm run demo:seed`: 522 expenses (monthly spend ৳15.7k–18.8k, under the ৳20k cap), 208
  completed sessions / 3,015 sets, 96 body metrics, 275 journal entries, 6 projects with 26
  milestones and 127 progress logs. The spend mix was tuned twice — the first pass ran ~৳21k/month
  and put every month over the cap.
- **Verified:** eslint · vitest 334/334 · `next build` (28 routes); panel renders on local `/login`
  with no console errors. **Signed in as the demo user against the live DB**, every app route
  (`/`, `/workout`, `/workout/plan`, `/expenses`, `/projects`, a project detail, `/mental-health`,
  `/quick-add`, `/settings`) returns 200 with the seeded content and no error boundary, and
  `/admin` 404s for it. This is also the **first time the Workout v2 read paths ran against real
  rows** — clean, no server errors in the dev log.
- **Shipped with the Workout v2 work.** Production (`df86b16`) was still querying `workout_logs`,
  which `0011` had dropped from the live DB — so every signed-in user's Overview/Workout was
  broken. Both are now committed and pushed to `main` together.

**Still outstanding:** the demo password can only be *restored* by the script when
`SUPABASE_SERVICE_ROLE_KEY` is in `.env.local` (it isn't yet); without it the script re-seeds data
but can't undo a password change. Workout v2's **write** paths (1B/2B actions) are still
unexercised against real rows.

### 2026-09-09 — Workout v2, Phase 2: the plan builder (2A · 2B)

`/workout/plan` now exists: the seven-day template on its own route, read-only in 2A and fully
editable in 2B. It also closes the gap 1B opened — plan editing had been unreachable since
`workout-view.tsx` was deleted, and the dashboard's week-strip panel now links straight to it.

- **`getWorkoutPlanPage()` — three queries, and only three.** The active plan (with its days and
  their target exercises embedded via a new frozen `PLAN_PAGE_SELECT`), the plan roster for the
  switcher, and the catalogue. No sessions, no body metrics, no 364-day activity window: splitting
  the builder onto its own route is only worth doing if the route stops paying for the dashboard's
  history.
- **Layout.** Row A reuses the project-detail hero+rail shell verbatim
  (`lg:grid-cols-[minmax(0,1fr)_clamp(300px,26vw,360px)]`) — plan header beside a weekly-load radar.
  Row B is the seven days plus the library: eight cards, exactly 4x2 at `xl` and 2x4 at `sm`, with
  the library taking `lg:col-span-2` to fill what would otherwise be a 3+3+2 hole. Still no
  row-spans anywhere.
- **`plannedMuscleVolume()` has two units, deliberately.** The spec said tonnage
  (`sets x mid-reps x target weight`), but `target_weight` is optional and the seeded default plan
  sets none — which would render every axis at zero and read as a broken chart on a new account.
  So it counts tonnage whenever *any* exercise in the plan carries a weight, and **planned sets**
  otherwise (which is the unit a split is usually judged in anyway); the card's subtitle says
  which. Mid-reps falls back to the catalogue's own default range.
- **2B's eleven actions** live in `plan-actions.ts`, split from `actions.ts` (now 123 lines) along
  the log-vs-template seam. Hazards handled explicitly: `addPlanExercise` upserts the plan day first
  when a fresh plan has no row for that weekday (the FK is NOT NULL); `reorderPlanExercises` reads
  `exercise_id` back from the database rather than trusting the client, so a crafted payload cannot
  repoint a row under cover of a reorder; `createPlan` inserts inactive then activates, so the
  partial unique index `idx_workout_plans_one_active` is never briefly violated; `deletePlan`
  refuses the last plan and promotes a survivor if the deleted one was active;
  `createCustomExercise` translates PG `23505` into "You already have an exercise called that."
- **`is_rest_day` is a real checkbox now.** It used to be inferred from the label with `/rest/i`,
  which made "Rest-day mobility" a rest day, "Recovery" not one, and a day called Rest unable to
  carry exercises.
- **Validation was extracted to `lib/workout-plan-input.ts` — for a hard reason.** Every export of a
  `"use server"` module becomes a callable endpoint and must be async, so a synchronous validator
  cannot live in `plan-actions.ts`, and an un-exported one cannot be tested. Moving it out bought
  23 tests over the bounds that are the only thing standing between a form and an unconstrained
  column.
- **Three real defects found during verification:**
  1. **`parseWeekday("")` returned Monday.** `Number("")` and `Number(null)` are both `0`, so a form
     that lost its `weekday` field validated cleanly and would have written to Monday. Caught by a
     test, fixed with an explicit blank check. The same latent flaw was in the old `actions.ts`.
  2. **The demo plan never set `isRestDay`**, so the page reported "0 rest days" and rendered the
     two recovery days as if the user had forgotten to add exercises. `sample-data` now mirrors the
     real column.
  3. **The header metrics duplicated every label** — a `<dl>` with the label in both an `sr-only`
     `<dt>` and the visible `<dd>`, so a screen reader read "training days 7 training days".
- **Interaction.** One day card in edit mode at a time; the toast and the close live **inside the
  `useActionState` reducer, not an effect** (an effect re-fires on an identical result and the card
  never closes). Reorder is `ChevronUp`/`ChevronDown`, not drag — no dnd library in the repo, a grip
  handle alone lies on touch, and arrows are keyboard-accessible for free. Removing one plan row is
  undoable (`useUndoableDelete`, 5s grace); deleting a *custom exercise* cascades, so it stops on a
  `ConfirmDialog` that names how many plan days it will empty.
- **Verified:** tsc clean · eslint clean · vitest **334/334** · `next build` clean, 28 routes. In
  demo mode: the plan renders 7 days in week order with the rest days compact, the library filters,
  and Row A/Row B measure 1 column at 428px, `minmax(0,1fr) 300px` + 3 columns at `lg` (library
  spanning 2), and `360px` + 4 columns at `xl` — no horizontal scroll or clipped numbers at any of
  them. With the builder temporarily rendered in demo, all 94 controls appear with correct
  aria-labels: 7 "Add exercise", 7 day pencils, and 16 rows x (up / down / edit / remove).

**Still outstanding:** migration `0011_workout_v2.sql` is **not applied to the live DB**, so every
write in 1B and 2B is verified by build, typecheck, unit test and rendered markup — not against real
rows. Applying it is the gate for exercising the plan builder end to end.

### 2026-09-09 — Workout v2, Phase 2: the bento dashboard (P0 · 1A · 1B)

Phase 1 built the training model and nothing rendered it — `page.tsx` was still fetching
`recentSessions` and `weekStart` and throwing them away. This session made it visible: the whole
`/workout` route is now a twelve-card bento over the new model, read-only in 1A and writable in 1B.
Plan: `.claude/plans/plan-phase-2-ui-staged-petal.md`.

- **P0 was already in the tree** from the previous session (muscles vocabulary, `getExercises()`,
  the `setWorkoutDay` read-then-narrow-write fix, the week-start setting and its target wiring).
  Re-verified rather than re-done: tsc clean, 270 tests green.
- **`lib/workout-analytics.ts` — the compute-on-read engine** (35 tests). Pure, importing nothing
  from `lib/data` or `lib/supabase`, so it runs the same in a server page, a client card and a unit
  test. Three rules are baked into every function and are why the numbers agree across screens:
  only `completed` sets count; a set with no weight adds 0 volume and never becomes a 1RM; a session
  whose status isn't `completed` contributes nothing. Muscle credit is primary x1.0 + each secondary
  x0.5, routed through `muscleWeights()` so the seed's undocumented `legs` key spreads across
  quads/hamstrings/glutes instead of vanishing.
- **The bento.** Row A: four KPI tiles (week sessions vs target, volume + 30-day spark, body weight
  + 30-day delta, BMI). Row B: Today hero · week strip in the user's own week order · volume trend ·
  muscle radar · weight/BMI trend · PR shelf · recent sessions. Row C: the year heatmap.
  `grid-cols-*` + `col-span-*` only — **no `row-span`, no `auto-rows`** — with paired charts
  height-matched instead and list cards capped by `max-h-... overflow-y-auto`. One new tier,
  `xl:grid-cols-12`, because an 8/4 and a 7/5 split can't be spelled at the repo's old
  `lg:grid-cols-4` ceiling; `lg` deliberately stays at 6 (the `lg:pl-72` sidebar leaves a ~656px well).
- **Three real defects found and fixed during verification, not guessed at:**
  1. **Recent Sessions showed the five *oldest* days.** The card sliced the array assuming
     newest-first — true of `getWorkoutData`, false of `sample-data`. Now sorted explicitly, so it
     no longer depends on an undocumented fetcher ordering.
  2. **The Volume tile clipped at 428px** — "22,210kg" wants 110px and a 2-up tile leaves 82px once
     the sparkline has its 68. Tonnage now renders compactly (`22.2t` above 1000kg).
  3. **Demo data loaded a Plank with 47.5kg**, which put "Plank 47.5kg x 51" at the top of the PR
     shelf. `buildSampleSessions` now leaves bodyweight exercises unloaded — which also means demo
     mode finally exercises the analytics engine's unloaded-set path.
- **1B** moved the write controls onto the bento: the done/rest tap lives inside the Today hero, the
  weight + body-fat form under the weight trend, and height behind a disclosure (a one-time value
  shouldn't hold permanent space). The optimistic status is owned by the dashboard rather than the
  form, so the hero's status pill and the buttons under it can't disagree mid-flight. A day with a
  live session renders read-only here, matching P0's refusal instead of firing a write guaranteed to
  fail. `workout-view.tsx` and `workout-forms.tsx` are deleted.
- **Verified:** `tsc --noEmit` clean · eslint clean · vitest **305/305** (270 + 35 analytics) ·
  `next build` clean, 27 routes. In demo mode at 428x926: no horizontal scroll, no clipped
  `number-display`, all twelve cards present, and `forms: 0` (write controls correctly absent).
  `col-span` values confirmed by computed style at sm/lg/xl — 2/2/2/2/1/1/2, 4/2/4/2/3/3/6,
  8/4/7/5/5/4/3 — and `loading.tsx`'s spans diff identically against the real grid. No hex or
  `rgba(` literals outside `globals.css`.

**Known, deliberate gaps to pick up next:**
- **No session links yet.** `WeekStrip` and `SessionRow` take an optional `hrefFor` / `href` and
  render as plain cells without it, because `/workout/session/[date]` doesn't exist until 3A —
  shipping links into a 404 would read as a bug. Wiring them is a one-line change per component.
- ~~**The plan-day renamer is temporarily unreachable.**~~ Resolved the same day by 2A/2B:
  `/workout/plan` replaces it, and the dashboard links to it. `plan-editor.tsx` is deleted.
- **The signed-in write path is unexercised** — migration `0011_workout_v2.sql` is still not applied
  to the live DB, so 1B's actions were verified by build/typecheck and by rendering the controls in
  demo mode, not against real rows.

### 2026-09-09 — Workout v2, Phase 1: the training-model foundation

The Workout section is being rebuilt from a day-granular boolean tracker into a real
Plan → Session → Performance → AI Coach system. Phase 1 lays the database + data-layer foundation;
the UI, analytics engine and AI Coach follow in Phases 2–5. Full spec:
`C:\Users\User\.claude\plans\i-want-a-full-eager-mango.md`.

- **Three decisions locked with Rifat:** week-start is **per-user configurable** (weekdays stored
  absolutely, Mon=0…Sun=6; the setting only rotates display + the "this week" window); existing
  workout history was a **fresh start** (V1 rows dropped, no backfill — `body_metrics` and
  `height_cm` kept); the exercise catalogue is a **pre-seeded global set + user customs**.
- **Migration `0011_workout_v2.sql`.** Drops `workout_logs` and the old `workout_plan_days`; creates
  `exercise_library` (`user_id NULL` = shared catalogue, readable by all; customs writable only by
  their owner — a bespoke RLS split), `workout_plans` → `workout_plan_days` →
  `workout_plan_exercises` (the template) and `workout_sessions` → `workout_session_exercises` →
  `workout_sets` (what happened, with `*_snapshot` columns freezing history). One row per day
  (`unique(user_id, session_date)`); `status` is `planned|in_progress|completed|rest|skipped`, so
  "rested on purpose" and "skipped" are finally distinguishable. Seeds a ~46-exercise global
  catalogue with primary/secondary muscle tags (the fixed key set: chest, back, shoulders, quads,
  hamstrings, glutes, calves, biceps, triceps, core, forearms). Adds `user_profiles.week_start`.
  Rewrites `handle_new_user()` to seed one active plan + 7 days, **and backfills the same default
  plan for existing accounts** (whose old plan the DROP removed). Recreates `admin_user_stats` with
  `n_workout_sessions` in place of `n_workout_logs`. Fully idempotent.
- **The bridge that kept the blast radius small.** The shared engines (`computeSignals`,
  `computeStreak`, `computeTargetStatuses`, the activity heatmap) all consume a `{date, done}`
  `WorkoutLog[]`. New `sessionsToWorkoutLogs()` derives exactly that from `workout_sessions`
  (`done = status==='completed'`), so **none of those engines changed** — only the reads that feed
  them (`getWorkoutData`, `overview.ts`, `profile.ts`) were repointed at `workout_sessions`. The
  existing simple Workout page still renders, now sourced entirely from the new tables.
- **The rest of the data layer.** New TS types (`Exercise`, `WorkoutPlan`, `PlanExercise`,
  `WorkoutSession`, `SessionExercise`, `WorkoutSet`; `WorkoutPlanDay` extended with `isRestDay`).
  `dates.ts` gained backward-compatible configurable-week-start helpers (`weekdayFrom`,
  `startOfWeek(iso, weekStart=0)`, `weekOrder`, `daysLeftInWeek`) — every existing Monday caller is
  unchanged. `session.weekStart` threaded through (server-only, no client ripple). Write actions
  `setWorkoutDay`/`saveWorkoutPlanDay` repointed to `workout_sessions`/plan-scoped days. Admin
  `COUNT_COLUMNS`, `read-surface.test.ts` allow-list, the `/api/export` table set + export-card, and
  `seedProfileDefaults()` all updated for the new schema.
- **Verified:** `tsc --noEmit` clean · `vitest` **255/255** (incl. the updated read-surface guardrail)
  · `next build` clean (27 routes). Migration re-read for idempotency by eye.

**Same-day audit: asked "is the DB layer fully to spec?" and it wasn't — five real gaps found and
fixed** against the written, approved Phase 1 plan (not just re-reading my own summary — re-diffed
the plan text against the code):
1. **`n_workout_sets` was missing** from `admin_user_stats()` and `lib/admin/types.ts` — the plan
   explicitly called for it alongside the `n_workout_logs`→`n_workout_sessions` swap. Added the
   column to the RPC return + count query, `COUNT_COLUMNS`, `AdminCounts`, `EMPTY_COUNTS`.
2. **The rich data layer didn't exist yet** — `shared.ts` was missing `shapeExercises`,
   `shapePlanExercises`, `shapeSessionExercises`, `shapeSets`, `shapeSessions` entirely, and
   `getWorkoutData` fetched only bare plan-days and bare sessions (no exercises, no sets) —
   contradicting the plan's explicit "fetch: active plan + days + plan_exercises, recent sessions (+
   session_exercises + sets)". Added all five shapers and rewrote `getWorkoutData` to embed
   `workout_plan_exercises` (joined to `exercise_library` for display names) under each plan day, and
   added a `recentSessions: WorkoutSession[]` field — the last 30 days with exercises + sets nested —
   alongside the unchanged day-granular bridge. Hit and fixed a real Supabase-JS gotcha on the way:
   building the two select strings with `+` concatenation silently widens their type from a string
   literal to plain `string`, which breaks the library's compile-time select-parser
   (`GenericStringError`) — fixed by keeping each a single unbroken literal.
3. **`sample-data.ts` was never touched**, despite being named a Phase 1 critical file ("add demo
   sessions/plan/exercises"). Added a 13-exercise demo catalogue, attached `PlanExercise[]` targets to
   each demo plan day, and a `buildSampleSessions()` generating 14 days of rich `WorkoutSession[]`
   (exercises + sets) from the existing seeded PRNG — additive, so the existing demo `workoutLogs` /
   `workoutPlan` bridge consumers are untouched.
4. **`weekStart` was bolted onto `AppSession` directly instead of `LocaleContext`**, as the plan
   specified ("add weekStart to LocaleContext/getLocaleContext"). Moved it onto `LocaleContext` itself
   (`lib/locale.ts`: new field + `normalizeWeekStart` + `DEFAULT_LOCALE_CONTEXT` default), so it now
   flows automatically through `AppSession extends LocaleContext`, `getLocaleContext()`, and
   `LocaleProvider` — matching the plan and unblocking Phase 4's "thread through from LocaleContext"
   without rework. Updated the one test (`money.test.ts`) asserting `normalizeLocaleContext`'s shape.
5. **`exercise_library` excluded from `/api/export`** — a judgment call (it's a shared catalogue, not
   personal data), documented inline; the plan's wording didn't explicitly carve this out, so flagging
   it rather than treating it as silently resolved.
- **Re-verified after all five fixes:** `tsc --noEmit` clean · `vitest` **255/255** · `next build`
  clean (27 routes, unchanged route list).
- **NOT done — needs the account holder.** `0011_workout_v2.sql` has **not** been applied to the live
  DB. Apply it in the Supabase SQL editor (safe to re-run), then confirm the global catalogue seeded
  (`select count(*) from exercise_library where user_id is null` → ~46) and that `/workout` + `/`
  still render (heatmap/streak/target now from sessions). **This drops all existing V1 workout logs —
  intended, but irreversible.**
- **Next:** Phase 2 — the plan/session write actions and the Weekly Plan builder UI.

### 2026-09-05 — Reverted to single-font: Plus Jakarta Sans only

Dropped the custom display face entirely — no more Brunson (and a briefly-trialed Bayside). Everything,
including headings, the wordmark and KPI numbers, now renders in **Plus Jakarta Sans** (`--font-sans`).

- Removed the `next/font/local` loader and the `${...}.variable` class from `layout.tsx`; deleted the
  unused `src/app/fonts/` files (`Brunson.ttf`, `Bayside.otf`). `src/app/fonts/` is now empty.
- `globals.css`: `--font-display` now points at `var(--font-sans)`, so the `.heading-display` /
  `.number-display` hooks (still used across ~22 files) keep working but resolve to Jakarta. Dropped the
  Brunson-specific positive letter-spacing (`0.035em` / `0.015em`) — it only existed because Brunson was
  condensed; `.number-display` keeps `tabular-nums`.
- Verified on `/login` (real font pipeline): `.heading-display` computes to `"Plus Jakarta Sans"`,
  letter-spacing `normal`; wordmark + tagline render cleanly, no console errors.

### 2026-09-05 — Typography system: Brunson + Plus Jakarta Sans

A typography-only refinement (no layout/color/spacing changes). Established a **two-font system** so the
UI reads as a "premium personal OS" rather than a generic SaaS dashboard:

- **Brunson** (heavy condensed display face, `--font-display`) — the Rabbit Verse *personality* font.
  Loaded via `next/font/local` from `src/app/fonts/Brunson.ttf` (single 400 weight; `Space Grotesk`
  fallback keeps metrics stable). Replaces Space Grotesk as the display token.
- **Plus Jakarta Sans** (`--font-sans`) — the *functional* UI font, via `next/font/google`. Replaces
  Geist for body, nav, buttons, data, labels. Geist Mono retained for `--font-mono`.
- Applied `font-display` at the **design-system level** so it stays reusable (~20–30% of visible text):
  `PageHeader` h1, all page-title `h1`s, `Panel`/`AIInsight`/`MascotSays` section titles, `StatCard` +
  `SectionCard` KPI numbers, the Life-Score ring, and the three workout KPIs. Pre-existing `font-display`
  spots (brand wordmark, project header/logo/progress/stat) inherit Brunson automatically.
- Brunson is heavy + *condensed*, so `tracking-tight` made headings collide into a block. Centralized
  the fix in two component classes in `globals.css`: `.heading-display` (font-display + `0.035em`) and
  `.number-display` (font-display + `0.015em` + tabular figures). Every Brunson text/number site uses
  these instead of a bare `font-display` + `tracking-*`, so spacing is tuned in one place.
- Removed the Geist-specific `font-feature-settings: "cv11","ss01"` from `body` (would trigger unwanted
  Jakarta alternates).
- Verified: Brunson + Jakarta render correctly on `/login` (real font pipeline), no console errors,
  `tsc --noEmit` clean. Dashboard interior not screenshot-verified (Supabase auth gate; no demo creds).
- **Next:** if Brunson ever needs multiple weights or a web-optimized payload, add a woff2 (needs brotli).

### 2026-08-31 — The Create New Project page

Creating a project used to be a card in the `/projects` grid: a name, a paragraph, a status, some
tags. Milestones came later, from the project's detail page, off whatever had been typed into
`goals`. That is now a whole route — **`/projects/new`** — built to the reference design, where one
free-form description becomes a reviewable blueprint and an ordered milestone list before anything is
written to the database.

- **The flow.** Section 1 takes a logo, a name and one big description (5000-char counter, purple
  focus glow). "Generate with AI" sends it to Groq and gets back structured JSON — idea, key
  features, problems, milestones — which appear as section 2 (three editable cards) and section 3
  (draggable milestone rows with Planned / In progress / Completed). Everything is editable; nothing
  is saved until "Create Project", so an abandoned draft leaves nothing behind.
- **The AI layer.** `src/lib/ai/project-blueprint.ts` is pure and unit-tested (23 new tests, 248
  total): prompt, zod schema, bullet-glyph tidying, and `demoBlueprint()` — a keyword/segment
  heuristic so the page works with no `GROQ_API_KEY` and degrades instead of dead-ending when Groq is
  down. The UI labels heuristic output as offline. Verified against the live model
  (`openai/gpt-oss-120b`): the real response parses clean and the milestones are project-specific and
  dependency-ordered.
- **Server actions.** `projects/blueprint-actions.ts` — `generateProjectBlueprint` (behind the same
  `rl:planner` limit + daily circuit breaker as the rest of the AI layer) and
  `createProjectFromBlueprint`, which writes the project and its milestones and **rolls the project
  back** if the milestone insert fails. Logo URLs are accepted only if they point inside our own
  bucket.
- **Create page now covers the full project model.** Added an "Aimed finish date" (`target_date`) input
  and a preset tag picker to section 1 of `/projects/new`, so a new project no longer starts with a
  null finish date and empty tags (both were previously only reachable via the edit form / detail-view
  tag editor). The preset list + 10-tag cap live in the new `src/lib/project-tags.ts` (`sanitiseTags`),
  now shared by the create page and the detail-view `TagEditor`. `CreateProjectPayload` gained
  `targetDate` + `tags`; the create action sanitises both with the same rules as the legacy manual
  create (`yyyy-mm-dd` or null; each tag ≤40 chars, ≤10 total). Note the deliberate naming: the
  "Describe your project" textarea is stored in `goals`, while `description` is the AI `idea` trimmed to
  300 chars (the card subtitle).
- **Migration `0009_project_blueprint.sql` — NOT YET APPLIED.** Adds `projects.logo_url / idea /
  key_features / problems`, `project_tasks.status` with a trigger that keeps it in step with the
  legacy `done` flag (so every existing write path is untouched), and a public-read,
  owner-write `project-logos` storage bucket. Until it is run in the Supabase SQL editor, Create
  Project will fail on the unknown columns.
- **Components.** `src/components/projects/create/` — `use-create-project.ts` holds the entire state
  machine; the ten components under it render and delegate. `NewProjectForm` is gone from
  `project-forms.tsx`; the `/projects` grid now has a tile that links here.
- **Verified in the browser** (demo server, 1440px / 390px, dark + light): generate, edit + cancel on
  a blueprint card, add/delete a feature, status change, reorder by menu / keyboard / drag, add and
  auto-drop a blank milestone, logo pick + preview + remove, and the Clear confirmation. Found and
  fixed one real bug on the way: `.glass` sets a `backdrop-filter`, which made every milestone row its
  own stacking context and left the status and ⋯ popovers painted *under* the next row and
  unclickable — the rows now carry a descending `z-index`.
- **Next:** apply `0009` in the Supabase SQL editor, then create one real project end to end (the
  signed-in path — the AI call and the write — could not be exercised from the demo server). After
  that, consider surfacing `idea` / `key_features` / `problems` on the project detail page; they are
  stored but nothing reads them yet.

### 2026-08-30 — V4.0 Phase I: CI

The repo had no `.github/` and no automation at all — 225 vitest tests and `npm run lint` only ever
ran when someone remembered to. Phase I adds one workflow, `.github/workflows/ci.yml`:

- **One job, `verify`, on `ubuntu-latest`** — `actions/checkout@v4`, `actions/setup-node@v4` (Node
  22, `cache: npm`), then `npm ci` → `npm run lint` → `npm test` → `npm run build` as four named
  steps so a failure points at the stage.
- **Triggers:** push to `main` and every `pull_request`. A `concurrency` group keyed on the ref
  cancels a superseded run; `permissions: contents: read` drops the default write token.
- **No secrets.** `src/lib/supabase/config.ts` falls back to demo mode when `NEXT_PUBLIC_SUPABASE_*`
  is unset, so `next build` runs clean without them — and the build is the real check that no
  `server-only` module has leaked into a client bundle, the mistake the admin layer is most exposed
  to. `NEXT_TELEMETRY_DISABLED=1` keeps the build quiet.
- **Verified locally before commit:** `npm run lint` clean · `npm test` 225/225 · `npm run build`
  clean (24 routes). YAML parse-checked.

- **Next:** the two remaining V4.0 items are both infra/human, not code — E's Upstash key
  provisioning, and the Phase G signed-in checklist (signup/OAuth/inbox/iOS/two-account RLS). F
  (reminders deploy) and H (mascot art) unchanged. CI will start reporting on the next push to `main`.

### 2026-08-30 — V4.0 Phase G: audit + four fixes; migration state corrected

Phase G is the signed-in live pass — most of it (real signup, Google OAuth, an email inbox, an
iPhone, two accounts for RLS isolation) can only be done by hand. This session did the parts that
*can* be done from here: the automated suite, a signed-out pass against the real database, and a
close static audit of every Phase G surface. It also turned up that the status doc was wrong about
the migrations.

- **The migrations are applied.** This doc said `0007_admin.sql` and `0008_invites.sql` were "written,
  neither applied yet." Probing the live project (`utmfkmcqkbjbrvcnmbpr`) from the anon key:
  `signup_mode()` → `"open"`, `invite_check('RV-…', null)` → `false` (works, not a code oracle),
  `admin_overview()` on the anon client → `not_authorized` (42501), `app_settings` → `[]` (deny-all
  RLS holds). Rifat confirms: both migrations were hand-run in the SQL editor, `SUPABASE_SERVICE_ROLE_KEY`
  is set in Vercel, and `alpharabbit74@gmail.com` was promoted with
  `update public.users set role = 'admin'`. Corrected §1 and the V4.0 roadmap.

- **Automated verification, all green:** `tsc --noEmit` clean · `eslint` clean · `vitest` **225/225**
  · `next build` clean, all 22 routes present, no server-only module in a client bundle.

- **Signed-out access matrix, verified live:** `/` → `/login`, `/admin` (signed out) → `/login`,
  `/signup` renders the open-mode form (Name + Confirm, no invite field). No console or server
  errors. Same on `rabbitverse.vercel.app`. Confirmed in Next 16.2 that
  `NextResponse.rewrite(new URL("/404", …))` returns a **real 404** (tested three variants) — the
  audit's worry that it might 200 was based on older Next behaviour.

- **Four fixes from the audit:**
  1. **`proxy.ts`** — the `/admin` non-admin rewrite now passes `{ status: 404 }` explicitly (it
     already 404'd; this makes it unambiguous) and a comment records that `/404` is a deliberate,
     verified target, not a Pages-Router leftover to "fix".
  2. **`/auth/callback/route.ts`** — plan Gotcha #2. Some GoTrue/OAuth failures arrive in the URL
     **fragment**, which a server route handler never sees, so a refused Google signup could land on
     a bare callback. The no-code/no-`?error` fallthrough now returns a bare inline script that lifts
     `#error` / `#error_description` into the query string and re-hits the same route, so the
     existing `blocked=` branch handles it. No fragment error → still falls through to `/login`.
  3. **`auth/actions.ts::isSuspended`** — was opening a *fresh* `createClient()` mid-request, which
     may not see the cookies `signInWithPassword` just set, so `auth.uid()` could be null and the
     suspended user's own roster row invisible (→ RLS returns nothing → treated as not-suspended).
     Now takes the caller's just-authenticated client. `(app)/layout.tsx` was already the backstop;
     this makes the sign-in-time gate itself reliable.
  4. **Silent zero-row writes** — `updateExpense` / `updateJournalEntry` / `updateCommit` /
     `setProjectStatus` / `updateProjectTags` / `renameProject` / `updateCategory` did
     `.update(…).eq("id", …)` with no `.select()`, so a wrong or stale id (RLS non-match included)
     returned `{ ok: true }` — a false "saved". All seven now `.select("id")` and return "no longer
     exists" on an empty result. Deletes were deliberately left un-guarded: a delete that matches
     nothing is already in the desired state, and guarding it would make the undoable-delete flow
     resurrect a row on a concurrent delete.

- **Audit items left for the human pass (not bugs, verify behaviour):** the OAuth error-in-fragment
  path now has code but needs a real refused Google signup to exercise; suspension has no JWT
  revocation (documented tradeoff — a suspended user gets one more RSC request before
  `(app)/layout.tsx` bounces them; a Server Action from an already-open tab is RLS-confined);
  `useUndoableDelete` cancels the server delete if you navigate away inside the 5 s grace (comment
  calls it the safe default); milestone generation reads only `projects.goals`, not `description`.

- **Verified after the fixes:** `tsc` · `eslint` · `vitest` **225/225** · `next build` all clean.

- **Next:** the human Phase G checklist (§Phase G of `for-next-updates-misty-fog.md`) — now unblocked
  for the admin/suspension/invite rows since the migrations, the service-role key and an admin
  account are all in place. Then E (Upstash keys), F (reminders deploy), H (mascot art), I (CI).

### 2026-08-30 — V4.0 Part 2, Phase E: the planner gets its own bucket

Phase E is mostly infrastructure the code can't do for itself (create an Upstash database, paste keys
into Vercel). What the code *could* fix, it now has — one real bug and a pile of doc drift.

- **The AI Project Planner had no rate limit of its own.** `projects/ai-actions.ts` called
  `parseLogLimit(user.id)`, which keys on `rl:parse` — the exact bucket Quick-Add's sentence parser
  uses. So a user who typed 20 sentences into Quick-Add in an hour would then find "generate
  milestones" and "check off milestones from this update" both refused, and vice versa, even though
  they're unrelated actions done at different rates. New `plannerLimit()` in `lib/redis.ts` gives the
  planner its own `rl:planner` bucket at the same 20/hour; the global `groqDailyBudget` circuit
  breaker still spans both. `filterMatchIds` + the demo fallbacks are untouched. +1 test (225 total).
- **`.env.local` still carried `ALLOWED_EMAIL`** — dead since V3.0 Phase B removed the single-email
  allowlist in favour of `public.users.status`. Deleted. Added commented `UPSTASH_REDIS_REST_URL` /
  `_TOKEN` / `GROQ_DAILY_LIMIT` placeholders so wiring Redis later is copy-paste.
- **`README.md` was describing a different app.** It still said "private, single-user life-tracking
  PWA … Google sign-in locked to one allowlisted email … no backend yet," listed a four-row env
  table missing `GROQ_API_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and the Upstash pair, and claimed
  Asia/Dhaka-only + ৳-BDT-only + English-only in Conventions — all three per-user since 0004. Rewrote
  the header, tech-stack line, env table and Conventions to match what's actually shipped.
- **`.env.local.example`** gained a `SUPABASE_SERVICE_ROLE_KEY` placeholder (it was only in the real
  `.env.local`, commented); **`SUPABASE_SETUP.md` §7** now names the `rl:planner:*` counter and the
  21-parses-in-an-hour check.
- **Verified:** `tsc --noEmit` clean · `eslint` clean · `next build` clean · `vitest` **225/225**.
  No behaviour change until Upstash keys are set — every guardrail still fails open unconfigured, so
  local/demo is byte-identical.
- **Outstanding — infra, and only the account holder can do it:** create an Upstash Redis database
  (free tier), copy the REST URL + token into `.env.local` **and** Vercel project env; uncomment
  `SUPABASE_SERVICE_ROLE_KEY` and paste the `service_role` key (Supabase → Settings → API) in both
  places too — Phase A's admin panel needs it to perform writes. Then verify from the Upstash Data
  Browser that `rl:parse:*` / `rl:planner:*` / `cb:groq:<date>` keys appear, and that the 21st parse
  in an hour is refused.
- **Next:** F (reminders deploy — VAPID keypair + `supabase functions deploy send-reminders`, and the
  `CRON_SECRET` fail-closed fix first) · G (signed-in live pass) · H (mascot art) · I (CI).

### 2026-08-30 — V4.0 Part 1, Phases C & D: deletion, and a door

Part 1 finishes with the two things the panel could not yet do: get rid of an account, and stop new
ones arriving.

- **Phase C — delete an account.** `deleteUserAccount(userId, confirmEmail)` in
  `(admin)/admin/actions.ts`, walking the same seven steps as the other three writes but on a tighter
  rate limit (`rl:admin:delete`, 10/hour — 60 reversible writes an hour is generous, 60 deletions an
  hour is a compromised session emptying the database). **No migration was needed**, and that was
  checked rather than assumed: every content table's `user_id` is
  `references auth.users (id) on delete cascade` in 0001/0002, and `public.users` /
  `public.user_profiles` cascade too, so one `auth.admin.deleteUser` call takes all thirteen tables
  with it.
- **The audit row goes in FIRST.** `admin_audit_log.target_id` is `on delete set null`, so a row
  written afterwards would point at nobody — and if that write ever failed, the one permanent action
  in the app would be the only one leaving no trace. The cost of writing first is a row claiming a
  deletion that then failed, so the failure path appends `user.delete_failed` with the reason. The
  denormalised `target_email` is what keeps the trail legible after the account is gone.
- **The confirmation.** A red modal listing the exact counts about to be destroyed —
  `142 expenses · 61 journal entries · 3 projects`, from `describeCounts()` over the row already on
  screen, so no extra read and still numbers rather than anything anybody wrote — the sentence "This
  cannot be undone. There is no backup.", and the target's email typed back. `ConfirmDialog` now
  passes what was typed to `onConfirm`, so the server re-checks it with the same pure
  `confirmationMatches` instead of trusting that the button was disabled.
- **Phase D — migration `0008_invites.sql`.** `invites` (a code, a bound address, or both; `citext`
  so case never matters; revocation is `revoked_at`, never a delete, because `invite_redemptions`
  references it) and `invite_redemptions` (composite PK, deny-all RLS). `invite_live()` is marked
  **`stable`, not `immutable`** as the plan had it — it reads `now()`, and lying to the planner about
  that would let an expired invite keep working until something invalidated the cached plan.
  `invite_check()` is granted to `anon` and returns a **boolean only**, so it is not a code oracle:
  "no" covers never-existed, spent, expired, revoked and wrong-address indistinguishably.
- **`consume_invite()` is the actual gate,** and is plpgsql purely so it can hold a `for update`
  lock. Two people racing the last use of a five-use code both read `uses = 4`; the lock serialises
  them and the second re-reads the row after waiting, sees `uses = 5`, and is refused. Code first,
  then email-bound. No grant to anybody — the trigger runs as its definer, and the service role
  bypasses grants.
- **`handle_new_user()` gains a head and keeps its body verbatim.** `closed` raises `signup_closed`;
  `invite` raises `invite_required` unless `consume_invite` succeeds. This is the only place that
  runs for Google OAuth, which writes `auth.users` before any app code does — everything in `src/` is
  a nicer error message in front of it. It also gates `auth.admin.createUser()`, which the comment
  says out loud so a future "admin creates an account" feature does not discover it by surprise.
- **Codes.** `RV-XXXX-XXXX` over `23456789ABCDEFGHJKMNPQRSTVWXYZ` (no `0/O/1/I/L/U`). The plan said
  "10 chars ≈ 49 bits" beside a format that has room for eight; the format won, so it is ~39 bits —
  ample against an online, rate-limited, single-use, revocable code whose only oracle answers
  yes/no. `generateInviteCode(bytes)` takes its randomness as an argument, the same shape as
  `slidingWindowEstimate(…, now)`, so it is pure and testable; the caller supplies
  `crypto.getRandomValues`. `normalizeInviteCode` accepts every way a person pastes the same code
  and hands nonsense back unchanged, so "typed it oddly" and "typed rubbish" stay distinguishable.
- **`inviteStatus` precedence is revoked → expired → used → live.** A revoked-and-expired code reads
  as revoked: that is the state somebody chose on purpose and the one they will be looking for.
- **The read surface held.** `getInvites()` joins the admin read layer, so `read-surface.test.ts`
  now allows `.from("invites")` alongside `admin_audit_log` — both admin-owned, both with an
  `is_admin()` select policy and no write policy at all, neither holding a word anybody wrote about
  their life. Everything else about the counts-only guarantee is unchanged.
- **`lib/data/signup.ts` fails open, twice.** The SQL coalesces a missing settings row to `open`, and
  the catch turns any error at all — migration not applied, network blip — into `open` as well. A
  gate that failed *closed* would lock every future user out of an app nobody can un-break from
  inside. The catch re-throws anything carrying a `digest`, because Next signals "this render cannot
  be static" by throwing and swallowing that would prerender a stale answer.
- **`/signup` in three states**, `/admin/settings` to switch between them, `/admin/invites` to mint
  and revoke. The Google button **stays** in invite mode, with a line saying an address has to be
  invited — because there is nowhere to type a code on a consent screen. When the trigger refuses an
  OAuth signup, GoTrue bounces to the callback with a generic error; `/auth/callback` re-reads the
  mode to tell "the door" apart from "something broke" and sends the person to
  `/signup?blocked=closed|invite`, which explains itself. If the mode is `open`, it keeps the old
  `?error=auth` rather than pointing at a gate that is not there.
- **`signUpWithPassword` never trusts what was rendered** — it re-reads the mode and re-checks the
  code before calling Supabase, then passes `options.data.invite_code` for the trigger to spend. Both
  app-side checks are cosmetic by design; the transaction decides.
- **Verified:** `npm run build` clean, with `ƒ /admin/invites` and `ƒ /admin/settings` in the route
  table · `eslint` clean · `vitest` **224/224** (+24 across `invites`, `describeCounts` and
  `describeDeadline`). On the dev server `/signup` renders the open form unchanged and logs the
  expected fail-open warning (`signup_mode()` is not in the schema cache — 0007 has never been run),
  with no React or hydration errors; `/admin/invites` and `/admin/settings` bounce a signed-out
  visitor to `/login`.
- **Not verified — needs the migrations and a signed-in admin.** Everything behind a real account:
  the delete cascade, invite creation and redemption, the race under `for update`, all three signup
  modes, and the OAuth `blocked=` bounce. Note that **0007 has never been applied either** — the
  Phase A/B panel has not run against the live database yet.
- **Next:** apply `0007_admin.sql` then `0008_invites.sql`, promote yourself
  (`update public.users set role = 'admin' where email = '…'`), and do the signed-in pass over
  A–D in one go. Then Part 2: E (Upstash) · F (reminders deploy) · G (live pass) · H (mascot art) ·
  I (CI).

### 2026-08-30 — V4.0 Part 1, Phases A & B: the admin panel

Rabbit Verse had self-serve signup and no owner controls at all — no way to see who had signed up,
no way to stop an abuser, and `public.users.role` had existed since 0004 without a single line of
`src/` ever reading it. That unused column is now the foundation of a panel.

- **Migration `0007_admin.sql`.** `is_admin(uid)` (`security definer`, because `public.users` is
  select-own — and **a suspended admin is not an admin**, said in the comment so nobody "fixes" it);
  an `app_settings` singleton (`id boolean primary key check (id)`, so a second row is impossible
  rather than merely discouraged) with RLS on and **no policies at all**, so only the service role
  writes it; `signup_mode()`, granted to `anon` so a signed-out `/signup` can read it in Phase D,
  with `coalesce(..., 'open')` so an empty table fails **open** instead of locking everyone out;
  `admin_audit_log` with **denormalised** actor/target emails (both id columns are `on delete set
  null`, so without the copies a row would read "somebody did something to somebody"), an admin
  `select` policy and deliberately **no insert policy**; and the four genuinely-missing `user_id`
  indexes — `workout_plan_days` and `body_metrics` already have `unique (user_id, ...)` covering
  them, so the plan's list of six was trimmed to four.
- **Counts only, enforced structurally.** `admin_user_stats(search, sort, dir, limit, offset)`
  returns roster columns + **ten `bigint` counts** + `last_active` + `match_count`, computed by
  correlated sub-selects over a 25-row page — one call, not an N+1. Its *return signature* cannot
  carry a journal sentence, which is exactly why the admin's reads run on the **anon cookie client**
  and not the service-role key. Four things now guarantee it: RLS, the RPC signatures, a service-role
  client used by one file (writes only), and `read-surface.test.ts`, which reads `lib/data/admin.ts`
  as text and fails if a content table is so much as *named* in it — comments included.
- **Sorting, honestly.** Roster columns (user, status, role, joined) sort in Postgres via the URL, so
  they order every account you have. Counts and "last active" cannot — that would mean counting ten
  tables for every user in the database in order to sort twenty-five rows — so those sort the current
  page client-side and the footer says *"sorted on this page only"* rather than quietly lying. The
  order-by is a fixed CASE ladder over a whitelist, so `p_sort` never reaches the planner as text.
- **The `(admin)` route group.** Its own layout, because `(app)/layout.tsx` fans out five mood-signal
  queries, a profile summary and the mascot provider before it renders anything — none of which mean
  a thing here. Sober on purpose: no aura, no creature. `requireAdmin()` is the authoritative gate
  and calls `notFound()` (404, not 403 — a member has no reason to learn the route exists, and Next
  16's `forbidden()` needs `experimental.authInterrupts`). `proxy.ts` blocks `/admin*` at the edge
  too, **path-scoped**, so that file's no-round-trip-per-request rule still holds for every route a
  member actually uses.
- **Moderation (Phase B).** `setUserStatus`, `setUserRole` and `sendPasswordReset`, each walking the
  same seven steps: `assertAdmin()` → service-role configured? → `rateLimit()` (60/hr, and 5/hr for
  resets since those send mail; fails open like every other guardrail) → validate against the pure
  predicates → read the target plus the admin count and run the pure guard → write → audit and
  revalidate. The three lockout traps — suspend yourself, demote yourself, demote the last admin —
  are refused by pure functions in `lib/admin/guards.ts` that run **twice**: in the browser to
  disable the menu item with the reason as its tooltip, and again server-side, because a disabled
  button is a suggestion rather than a control.
- **Read-only degradation.** With `SUPABASE_SERVICE_ROLE_KEY` unset the panel still renders and reads
  correctly (the reads never needed it), every write refuses with a clear sentence, the menu items
  are disabled with the reason, and the layout carries a persistent amber banner. A useful read-only
  panel beats buttons that silently do nothing.
- **Two deliberate corrections to the plan.**
  1. The plan asked for `auth.admin.signOut(userId, "global")` inside `setUserStatus` as a "one-line
     upgrade" giving instant revocation. That API takes the **user's own JWT**, which an admin does
     not hold, so it cannot do what was intended. The alternative — a GoTrue `ban_duration` — would
     break the friendly `/suspended` landing the plan's own ship gate asks for, because a banned
     account fails sign-in with a generic credentials error instead. So suspension stays
     `public.users.status` alone: enforced at sign-in, at the OAuth callback, and in
     `(app)/layout.tsx` on **every** request, which catches a live session the moment they navigate.
     The residual gap is a Server Action fired from an already-loaded tab, and RLS confines that to
     the user's own rows. Written down in the action rather than papered over.
  2. `admin_overview()` counts live invites behind a `to_regclass('public.invites')` check, so it is
     correct both before and after Phase D instead of reporting zero forever if somebody forgets to
     come back and edit it.
- **Docs.** `SUPABASE_SETUP.md` gains §8 — promote the first admin by hand, because a migration must
  not hard-code an email; the SQL-editor `auth.uid()` gotcha; and the way back in if you ever lock
  yourself out — and §2 now lists `0005`–`0007`, which it had been missing. `README.md`'s env table
  swaps the long-dead `ALLOWED_EMAIL` row for `SUPABASE_SERVICE_ROLE_KEY`. `.env.local` gains a
  commented placeholder.
- **Verified:** `tsc --noEmit` clean · `eslint` **0 problems** · `next build` clean, with `ƒ /admin`
  and `ƒ /admin/audit` in the route table — the build is also the real check that the service-role
  module never leaked into a client bundle · `vitest` **200/200** (+50 new across `roles`, `format`,
  `guards` and `read-surface`). On the demo server, `/admin` returns a 404 with no server errors, and
  `/settings` renders with no Admin panel and no `/admin` link: the demo-mode row of the access
  matrix.
- **Not verified — needs a signed-in pass.** Everything requiring a real admin account: the roster
  against live rows, suspend → `/suspended` → reactivate, promote/demote, the refusals,
  password-reset mail, and the audit trail filling up. Add it to the standing live pass (V4 Phase G).
  Also unrun: `0007_admin.sql` itself, and the `update public.users set role = 'admin'` bootstrap.
- **Next:** apply `0007_admin.sql`, promote yourself, then Phase C (delete an account) and Phase D
  (signup gate + invites). *(Both landed the same day — see the entry above.)*

### 2026-08-29 — V3.0 Phase G shipped: depth, performance, resilience, user-owned config

The last planned V3.0 phase. Nothing new to *learn* here — the sections you already use got deeper,
faster and harder to break, and the last few constants became yours to set.

- **Expense history.** A `HistoryPanel` on `/expenses`: month stepper, category filter, note search,
  grouped by day with per-day totals (biggest spend first inside a day). The page already ships a
  year of rows, so recent months need no fetch; stepping back past that calls `fetchMonthExpenses`
  → `getExpenseHistory(month)` once per month and keeps the result. Grouping/filtering/month
  arithmetic live in a new pure `lib/history.ts` (**19 tests**).
- **Shared range toggle** (`7d · 30d · 90d · 1y`) on the Expenses, Weight, Mood and Life-Score
  trends. Pure slicing in `lib/range.ts` (**11 tests**); `components/ui/range-toggle.tsx` is a
  module store so every toggle on a page moves together and the choice persists in localStorage.
  The Life-Score trend now computes a **full year** (was 30 days) so `1y` has something to show.
- **`React.cache()` fan-out cuts.** New `getSignalRows(today)` holds the five signal queries both
  `getMoodState` (layout) and `getOverviewData` (page) need — the overview drops from ~14 Supabase
  queries to ~8. `getProfileSummary` and a new `getCategories()` are cached too (`getSession`,
  `getLocaleContext` and `getTargets` already were).
- **Streaming app shell.** `(app)/layout.tsx` no longer *awaits* the profile and mood reads: both
  are handed down as promises and unwrapped with `use()` under `Suspense` — the mood aura with a
  `null` fallback, the sidebar chip with a skeleton — so the nav, header and page start painting
  without waiting on ~9 queries that only decorate the frame.
- **Boundaries.** `loading.tsx` for every route under `(app)` (overview, expenses, workout,
  mental-health, projects, project detail, quick-add, settings) built from a new `Skeleton`/
  `PanelSkeleton`/`PageSkeleton` primitive that matches each page's card grid; `error.tsx` renders
  **the user's own mascot** asleep, the digest, and an `unstable_retry()` button (Next 16's replacement
  for `reset()`); `not-found.tsx` for a wrong URL.
- **Categories editor** (Settings → Categories). Add / rename / recolour / re-icon, delete your own.
  Presets can be restyled but not deleted, and deleting keeps the spending — `expenses.category_id`
  is `on delete set null`, so the amounts stay in every total and only lose their label. Icon and
  colour choices are re-validated server-side against `lib/categories.ts` (they land in a component
  lookup and a `style` attribute, so neither may be free text). The AI parser picks new categories
  up for free.
- **Workout plan editor.** The 7-Day Plan panel is now editable in place when signed in — tap a day,
  name the session and its focus, save. Upserts `workout_plan_days` on `unique (user_id, weekday)`;
  past `workout_logs.plan_label` values are left alone on purpose, so history still says what you
  actually trained.
- **Data export** (Settings → Data). `GET /api/export` streams every owned table as JSON table by
  table (no giant string in memory); `?table=expenses` returns one table as RFC-4180 CSV. Plain
  `<a download>` links, no client JS. `push_subscriptions` is excluded — those are per-device push
  credentials, not user data. Closes the last open Phase 1.5 item.
- **Icons that were silently wrong.** `Clock`, `Loader` and `ChevronLeft` were being asked for by
  name but missing from the registry, so all three rendered as a fallback sparkle. Added, along with
  the category palette's icons.
- **Two lint errors fixed in passing** (from the uncommitted Phase H work): the new-project form and
  the commit composer both reset state inside an effect on the action result. Both now do it inside
  the action itself, which also fixes a real bug — an identical second result would not have
  re-fired the effect, so the form would not have reset.
- **Verified:** `tsc --noEmit` clean · `eslint` **0 problems** · `next build` clean · `vitest`
  **150/150** (+30 new). On the demo server (:3100) every route returns 200, the History panel's
  month stepper / note search / category filter all work against real sample rows, the range toggle
  switches the trend and the "By Category" window, and the Settings page renders the new Categories
  panel. `/api/export` correctly refuses with 401 in demo mode.
- **Not verified — the browser pane could not run it.** Effect-scheduled React state updates never
  commit in the hidden preview pane (proved with a one-line probe: `useEffect(() => setState(1), [])`
  stayed at `0`, while click-driven updates commit fine — `requestAnimationFrame` never fires there,
  so `motion` animations and chart mounts stall too). That makes exactly one behaviour unverifiable
  locally: the **saved range being re-applied on load** (the toggle reads localStorage after
  hydration). It works by construction and by React's own store contract, but it needs a real browser
  pass. Everything signed-in also joins the standing live pass: the categories editor, the plan
  editor and the export download all render only when `canLog`/live.
- **Next:** V3.0 is **feature-complete** — A–H all shipped. What's left is not code: the signed-in
  live pass (now also covering categories, the plan editor and export), Upstash key provisioning,
  the reminders Edge Function + cron deploy, and Higgsfield mascot art.

### 2026-08-29 — V3.0 Phase H shipped: AI Project Planner

The Projects section gained a full lifecycle and AI-powered milestone management.

- **Three-state status lifecycle.** Projects are now `planned`, `ongoing`, or `completed` (was
  binary ongoing/completed). A `StatusControl` segmented control on the detail view lets the user
  switch between them. Planned projects show a muted ring and "Not started" text on the list, and
  produce no overdue/behind-pace warnings.
- **Project tags.** `tags text[]` column on `projects`, with a `TagEditor` on the detail view
  (13 presets, max 10 per project) and a `TagChips` display. The list view gains a client-side
  tag filter row — click a tag to show only matching projects.
- **Grouped list view.** Projects are now grouped into "In progress", "Planned", and "Completed"
  sections with counts in the header subtitle.
- **AI milestone generation.** `MilestoneGenerator` reads the project's idea/goals text, sends it
  to Groq (`openai/gpt-oss-120b`, JSON mode, zod-validated) and renders editable suggestion chips.
  The user can edit titles, remove individual suggestions, and confirm to save — `applyMilestones`
  inserts them as `project_tasks` with `source: 'ai'`. Demo fallback splits the idea into sentences.
  Rate-limited via `parseLogLimit` + `groqDailyBudget`.
- **AI milestone matching.** `CommitMilestoneMatcher` sits inside the commit composer. After
  writing an update, "Check off milestones from this update" scans the text against open milestones
  via Groq (or a token-overlap heuristic in demo), shows confirm chips with evidence text, and
  `completeMilestones` marks the selected tasks done. The composer's textarea is now controlled so
  the matcher can read the note.
- **`recomputeProgress` status logic adjusted.** `done === total` → completed, `done > 0` → ongoing,
  `done === 0` → leave status untouched (so adding milestones to a Planned project doesn't auto-
  transition it to Ongoing).
- **Migration `0006_project_planner.sql`:** adds `planned` to the status check constraint, `tags`
  array column, and `detail`/`source` columns on `project_tasks`.
- **Pure AI layer** (`lib/ai/project-plan.ts`): milestone prompt + zod schema + demo fallback,
  match prompt + schema + token-overlap heuristic + `filterMatchIds` defence-in-depth. 16 tests.
- **Server actions** (`projects/ai-actions.ts`): `generateMilestones`, `applyMilestones`,
  `scanUpdateForMilestones`, `completeMilestones` — all in the never-throws `{ ok, error }` shape.
- **Sample data updated:** p1/p4/p8 have tags, new p9 "ML Research Paper" with `status: "planned"`
  and tags `["ML/AI", "Data"]`. `GENERIC_TASKS` carry `detail` and sample tasks have `source`.
- **Verified:** `tsc --noEmit` clean · `eslint` exit 0 · `vitest` **127/127** · demo server (:3100)
  projects list shows grouped sections with tag filter, planned project renders muted ring and
  "Not started", tag filtering correctly hides non-matching projects and sections.
- **Not verified (needs signed-in pass):** StatusControl, TagEditor, MilestoneGenerator and
  CommitMilestoneMatcher only render when `canLog` is true (logged-in users). The detail view's
  AI features, tag editing, and status switching need an authenticated session.
- **Next:** Phase G — expense history, range toggles, `React.cache()` fan-out, loading/error/
  not-found boundaries, categories editor, workout-plan editor, data export.

### 2026-08-28 — V3.0 Phase E wired + Phase F shipped: guardrails & editable logs

Two phases closed in one pass. First, a **check of A–E turned up one genuine gap**: Phase E's
`lib/redis.ts` + tests existed (from the Phase D session) but were **never wired in** — `ai-actions.ts`
didn't import them and `transcribe` still carried a `TODO(Phase E)`. So E was *finished*, not restarted.

- **Phase E — guardrails now live in the code path.** `parseLog` gates on `parseLogLimit` (20/hr/user)
  + `groqDailyBudget(1)`; `transcribe` on `transcribeLimit` (30/day/user) + `groqDailyBudget(3)` (audio
  is the dear path — heavier circuit-breaker cost); `saveIntents(dispatches, idempotencyKey?)` claims a
  one-shot key via `claimOnce`. The client (`ai-log-box.tsx`) mints a **fresh key per Save click**, so a
  deliberate retry after a partial failure still goes through and only a duplicate dispatch of one click
  is de-duped — a duplicate returns a clean no-op (the first call already wrote + revalidated). Every
  guardrail **fails open** when Upstash is unconfigured, so this is safe to ship *before* the keys are
  provisioned; local/demo behaviour is byte-identical to before.
- **Phase F — everything you log is now editable and deletable.** New actions in the existing
  `requireUser → validate → revalidatePath` shape, each scoped by RLS on the row id (the client sends
  only the id + the change): `updateExpense`/`deleteExpense` (new `expenses/actions.ts`),
  `updateJournalEntry`/`deleteJournalEntry`, and `updateCommit`/`deleteCommit`/`renameProject`/
  `deleteProject`. `deleteProject` redirects to `/projects`; its updates + checklist cascade at the DB.
- **UI: a tap-first ⋯ menu, inline edit, undoable delete.** `components/ui/row-menu.tsx` (Edit +
  a second rose "Confirm delete" tap — no hover-only affordances, since this is a phone) and
  `components/ui/use-undoable-delete.ts` (optimistic hide + a sonner **Undo** toast; the server delete
  only fires once the Undo window lapses, so there's nothing to restore and no log-window to fight).
  Wired into the recent-expenses list (`expenses/recent-expenses.tsx`), the journal list
  (`mental-health/recent-journal.tsx`) and the commit timeline (`CommitTimeline` in `project-forms.tsx`).
  Edit reuses the existing **`ExpenseForm`/`JournalForm`** in a new `mode="edit"`, and project
  rename/delete sits in a `ProjectSettings` ⋯ on the detail header.
- **Editing an old row is allowed on purpose** — new pure helper `lib/edit.ts::isEditableDate` gives edit
  *no* lower date bound (only "not the future"), the opposite of the today/yesterday logging fence, with a
  code comment so a later session doesn't "fix" it back. 8 tests.
- **⚠️ Plan correction — the F migration is a documented no-op.** The plan called for *additive*
  update/delete RLS policies. Verified against 0001: the policy is `for all using (auth.uid() = user_id)`
  — one policy already covering UPDATE + DELETE — and `project_logs`/`project_tasks` already
  `cascade on delete` from `projects`. So `0005_editable_logs.sql` adds nothing the app needs; it holds
  the reserved number and **idempotently re-asserts** the owner policy + cascades so a fresh DB is
  guaranteed editable.
- **Verified:** `tsc --noEmit` clean · `eslint` **0 problems** · `next build` clean · `vitest` **110/110**
  (+ `edit.test.ts`). In the demo server (:3100) `/mental-health`, `/projects/[id]` and `/expenses`
  render with **zero console errors**, and the read-only lists (no ⋯ menus when signed out) are intact —
  the extracted client components hydrate cleanly.
- **Not verified (needs a signed-in pass, can't be done in demo):** the edit/delete round-trips
  themselves — the ⋯ menus, inline edit forms, undoable delete and project rename/delete all render only
  when `canLog`/live. This joins the standing signed-in pass. Also unchanged: Upstash key provisioning
  (until then the guardrails no-op), and the reminders deploy.
- **Next:** **Phase G** — expense history panel, a shared range toggle, `React.cache()` fan-out cuts,
  `loading.tsx`/`error.tsx`/`not-found.tsx`, a categories editor, a workout-plan editor, and data export.

### 2026-08-28 — V3.0 Phase D shipped: voice input

You can now talk to the AI box instead of typing it.

- **Mic beside "Log it".** `ai-log-box.tsx` gains a `voiceReady`-gated mic button (hidden when the Groq
  key is absent). Tap it and the parse row swaps for a recording panel: a pulsing red dot, a live
  waveform, and a `m:ss / 1:00` timer. Tap "Stop & transcribe" (or hit the 60 s cap, or "Cancel"). The
  finished clip goes to Whisper and the text lands **in the textarea, editable, and never auto-parsed** —
  the same review-before-commit rule the whole box follows. It **appends** to whatever's already typed,
  so a half-written sentence isn't clobbered.
- **The recorder is a hook, not inline.** `lib/use-voice-recorder.ts` owns the MediaRecorder +
  AnalyserNode + timer + 60 s auto-stop and emits a Blob; `components/quick-add/waveform.tsx` paints the
  bars off the analyser (theme-aware, reads `--accent-purple`/`--accent-cyan`). `supported` is read with
  `useSyncExternalStore` (server snapshot `false`) so the button is client-only with no hydration
  mismatch — and no setState-in-effect (eslint `react-hooks` is strict about both). Mic released on
  unmount, stop, and cancel.
- **`transcribe` Server Action** (`quick-add/ai-actions.ts`) → `groq.audio.transcriptions.create` with
  `whisper-large-v3-turbo` (added beside `GROQ_MODEL` in `groq.ts`). Never throws: a blocked mic, a
  missing key, an unreachable model, or a signed-out caller all come back as `{ ok:false, error }` → a
  toast, not a crash. **No demo fallback** — Whisper can't be faked offline, so signed-out/unconfigured
  gets a clear nudge. Server-side guards: live session, `isGroqConfigured()`, a non-empty clip, a 25 MB
  cap; `audio/webm;codecs=opus` with an `audio/mp4` fallback for Safari, re-wrapped via `toFile` so Groq
  reads the format from a real extension.
- **Whisper chosen over the Web Speech API on purpose** — this app is an installed iOS PWA, where
  `SpeechRecognition` is unreliable, and Whisper handles ৳/taka and mixed Bangla-English far better.
- **Verified:** `tsc`, `eslint`, `next build` all clean; `vitest` 95/95 (added `audioFileName` mapping
  tests). In the demo server the mic button renders beside "Log it" and clicking it nudges "Sign in to
  use voice input." with zero console errors. **Still needs a signed-in/device pass** (the plan scopes it
  that way): record on the installed iOS PWA and confirm the transcript lands editable and un-parsed —
  the preview browser has no microphone.
- **Rate-limiting is deferred to E, as designed.** `transcribe` carries a `TODO(Phase E)` where the
  Upstash per-user daily limit + global circuit breaker will wrap the call before public signup — audio
  is the costly path.
- **Next:** **E — Redis guardrails** (`lib/redis.ts` no-op when unconfigured; rate limits on `parseLog`
  + `transcribe`, a global Groq circuit breaker, idempotency on `saveIntents`). Must land before public
  signup goes live.

### 2026-08-26 — V3.0 Phase C shipped: the mascot system

The rabbit is now one of six, and which one you get is yours to choose.

- **Shell / species split.** `mascot/shell.tsx` owns everything that is not the animal — the glow
  aura, the four motion presets, the charge streaks, the sleep drift, the victory shards and the
  state→eye-colour map — and hands each body `{ state, eyeColor, sleeping, running, celebrating }`
  through a render prop. A species file is now a `<defs>` and a handful of polygons on the same
  120×120 grid, so all six move identically and only the drawing differs. A `Crest` wrapper carries
  ears/horns/tufts, so every headpiece shakes on the same victory beat around the same pivot.
- **Six creatures, code-drawn, no asset pipeline.** **Rabbit** (art unchanged, now rendered through
  the shell), **Fox**, **Wolf**, **Owl**, **Cat**, **Dragon** — one angular warrior crest, six
  palettes, all cut from the Rabbit's head/muzzle/collar geometry so they read as one family.
- **`types.ts` holds no React on purpose.** `MascotState`, `MascotSpecies`, `MASCOT_NAMES`,
  per-species `MASCOT_COPY` and `resolveMascot()` live there because `lib/session.ts` and the
  `saveMascot` action validate a species string **on the server**, and dragging six client
  components into those module graphs to do it would be silly. `registry.ts` is where species meet
  drawings (`MASCOTS: Record<MascotSpecies, {name, Component, copy}>`) and re-exports `resolveMascot`,
  so the plan's import path works either way.
- **Wiring is by context, not props.** A layout cannot hand props to the page beneath it, and both
  render sites sit several levels inside their pages — so `(app)/layout.tsx` seeds a `MascotProvider`
  from `getSession()` (the rabbit in demo mode) and `page-header.tsx` / `mascot-says.tsx` call
  `useMascot()`. Exactly the shape Phase B's `LocaleProvider` established.
- **Renames** (mechanical, type-checked): `RabbitState`→`MascotState`, `rabbitStateFor`→`mascotStateFor`,
  `rabbitSays`→`mascotSays`, and `RabbitSays`→**`MascotSays`** in `dashboard/mascot-says.tsx`, whose
  heading now renders `{name} says` — "Dragon says" if that is what you picked. The `rabbitState`
  prop/field is `mascotState` everywhere.
- **Settings → Mascot.** Six tiles, each drawing its own creature live in the `walking` pose so the
  choice is made on the animation rather than a still. Saves on tap through `saveMascot` (same
  `requireUser` → validate → `revalidatePath` shape as `saveTargets`) and rolls the selection back if
  the write fails. It revalidates *every* route under the (app) layout, because that is where the
  provider is seeded. Demo mode shows a sign-in note and keeps the rabbit.
- **Fixed on the way:** the sleeping "z" bubbles animated the **`cy` attribute**, and motion hands SVG
  geometry attributes to the DOM verbatim — the first keyframe arrived `undefined`, so the browser
  logged `<circle> attribute cy: Expected length, "undefined"` for every sleeping mascot on screen.
  They now rise on `y` (a transform, which motion routes through `style.transform` for SVG children).
  Identical motion, quiet console. The bug was pre-existing in `rabbit.tsx` and inherited by the shell.
- **`logo-mark.png` untouched** — that is brand, not mascot. The layer is deliberately brand-agnostic
  so the rebrand Rifat is working on drops straight in.
- **Verified:** `tsc --noEmit` and `eslint` clean, 92 tests still pass. All six species were rasterized
  at 4 states against both a dark and a light ground and eyeballed — the **Owl** was redrawn after
  that pass (it read as a cat; it now has a heart-shaped facial disc, big ringed eyes and short blunt
  tufts), the **Dragon's** horns were re-rooted onto the skull instead of floating above it, and the
  **Cat's** ears were lowered and widened so its silhouette cannot be mistaken for the Rabbit's. The
  three wired components (header, says-card, picker) were mounted in the real Next dev server and
  render with no console errors.
- **Not verified:** the Settings panel and the header *in situ* on a signed-in session. The picker is
  signed-in-only, and a second dev server cannot run while the existing one holds `.next` — so this
  joins the outstanding signed-in pass. Screenshots were unavailable in this session, hence the
  offline rasterising.
- **Next:** Phase D (voice input) — independent of everything shipped so far.

### 2026-08-26 — V3.0 Phase B shipped: multi-user foundation

Rabbit Verse is no longer single-user. Anyone can create an account, and every user brings their
own timezone and currency. Data isolation already worked (0001's RLS is `auth.uid() = user_id` on
all ten tables) — what changed is everything that assumed *one particular* user.

- **Migration `0004_multi_user.sql`** (idempotent, safe to re-run):
  - **`public.users`** — the roster `auth.users` can't be under the anon key: `email citext`,
    `status ('active'|'suspended')`, `role`, backfilled from `auth.users`. RLS is **select-own and
    nothing else**, so `status` is service-role-only — a suspended user cannot un-suspend themselves.
  - **`profiles` → `user_profiles`** by *rename*, so existing rows, the PK, every FK and the
    "own profile" policy survive. Gains `avatar_url`, `mascot`, `timezone`, `currency`, `locale`
    (with shape check constraints; the real IANA/ISO validation is server-side).
  - **`handle_new_user()` rewritten.** It's an `after insert on auth.users` trigger, so it already
    runs *inside* the signup transaction: the roster row and profile inserts hard-fail, rolling the
    account back rather than leaving an orphan. The category/plan **seeds** sit in their own
    `exception when others then null` block — a seed hiccup must never cost somebody their account.
    `seedProfileDefaults()` backfills that case. The `'Rifat'` fallback is now the email local-part.
- **Accounts (B2).** Email + password signup alongside Google: `/signup`, password fields on
  `/login`, `/forgot-password`, `/auth/reset`, `/suspended`. New `auth/actions.ts` — `signUpWithPassword`,
  `signInWithPassword`, `requestPasswordReset`, `updatePassword` — with Supabase's developer-facing
  errors mapped to calm copy, and **no account-enumeration oracle** (signup and reset give the same
  reply whether or not the address exists). Auth chrome extracted to `components/auth/auth-shell.tsx`
  so all five screens are one product.
- **`ALLOWED_EMAIL` is deleted.** The gate is now `public.users.status`, enforced at the three
  points where entry actually happens: password sign-in, `/auth/callback`, and `(app)/layout.tsx`
  (which catches a mid-session suspension). Deliberately **not** in `proxy.ts` — that would cost a
  DB round-trip on every request. The callback also validates its `next` param as a same-origin
  path, so the reset link can't become an open redirect.
- **Demo mode is now local-dev-only.** With signup open, a deployed instance must send a signed-out
  visitor to `/login`, never to Rifat-shaped sample data. `NEXT_PUBLIC_DEMO_MODE` is honoured only
  outside production; in production the sole trigger is having no Supabase keys.
- **Per-user timezone (B3).** `lib/dates.ts`: `TZ` → `DEFAULT_TZ`, `dhakaToday` → `todayIn(tz)`,
  `dhakaHour` → `hourIn(tz)`, plus `isWithinLogWindow(iso, tz)` and `greeting(tz)`. **The pure day
  helpers were left alone** — they operate on ISO strings and were already timezone-free. New
  **`lib/session.ts`** wraps `getSession` / `getLocaleContext` / `currentDay()` in `React.cache()`,
  so the profile is read **once per request** instead of `getTargets()` re-querying 2–3× per route.
  Every page and action now takes "today" from `currentDay()`. Changing timezone does **not** rewrite
  history — stored dates are committed ISO days; the new zone applies going forward, and the
  Settings copy says so.
- **Per-user currency.** `taka()` is gone; new `lib/money.ts` formats through `Intl.NumberFormat`
  with `currencyDisplay: "narrowSymbol"` (which is what keeps BDT as ৳). `LocaleProvider` +
  `useMoney()` / `useCurrencySymbol()` seed the client tree from the layout, so ~15 literal ৳ across
  expenses, quick-add, targets, the AI box and the overview follow the profile. `targets.ts` and
  `motivation.ts` take the currency as a parameter (defaulting to BDT/en, so the existing tests hold).
- **Settings → Preferences** is now a real `LocaleCard`: full IANA timezone list via
  `Intl.supportedValuesOf` with the likely zones lifted to the top, plus a currency shortlist. Both
  save on change and roll back on failure.
- **The AI parser is locale-aware.** The prompt is told the user's currency and zone instead of
  hardcoding Taka; `demoParse`'s money regex is built from their symbol/code/words ("$12",
  "12 dollars"), not `৳|tk|taka`.
- **Reminders** compare against each user's own zone. The old fixed `+6` offset also couldn't handle
  DST; `localHHMM(tz)` via Intl can. The minute filter moved out of the query (the answer to
  "is it 21:00?" now differs per user) and into memory, over only profiles that have a reminder set.
- **Verified:** `tsc --noEmit`, `eslint` and `next build` all clean; `npm test` **73 → 92** with new
  `dates.test.ts` (zone rollover, DST spring-forward, the log window shifting per user) and
  `money.test.ts` (currencies, locales, compact, and junk-input fallbacks). Added `vitest.config.ts`
  so tests resolve the `@/*` alias — that gap was forcing libs into relative imports.
  In-browser: the demo dashboards, Expenses and Settings still render; `/login`, `/signup`,
  `/forgot-password`, `/suspended` and `/auth/reset` all render against a production build with no
  console errors, and `/signup` has no horizontal overflow at 375px.
- **Still outstanding (needs a signed-in pass, can't be done in demo):** two accounts proving RLS
  isolation, signup atomicity (force the trigger to raise → no orphan `auth.users` row; force only
  the seed block → account still usable), a profile on `America/New_York` rolling over at NY
  midnight, and USD flowing through every amount. Also unchanged: the reminders deploy (VAPID keys
  + Edge Function) and the V2.0 signed-in pass.
- **Next:** Phase C (mascot system) — `updatePlan.md` has it, and it's independent of B.

### 2026-08-26 — V3.0 planned · Phase A shipped (correctness)

- **V3.0 planned end to end.** Rifat asked what could be improved, then added three product
  changes: **multi-user**, a **user-chosen mascot**, and **voice input** in the AI box. Full spec
  in **`updatePlan.md`** (repo root, also at `…/plans/are-any-improvemnebt-in-whimsical-rabbit.md`).
  Seven phases, A–G. Decisions taken: users create their own accounts (a `public.users` roster +
  `public.user_profiles`, written **transactionally** by the existing signup trigger); **per-user
  timezone *and* currency**; the mascot layer built **brand-agnostic** (Rifat is reworking the
  title/logo separately); voice via **Groq Whisper**, not the Web Speech API, because the app is
  used as an installed iOS PWA where `SpeechRecognition` is unreliable.
- **Two framing findings from the audit.** Multi-user is *not* a data-model rewrite — RLS is
  already `auth.uid() = user_id` on all ten tables and the signup trigger already seeds per-user
  categories and a plan. The real cost is `TZ = "Asia/Dhaka"` as a module constant: a user abroad
  would have their day roll over at Dhaka midnight, filing entries on the wrong date and breaking
  streaks. Contained, though — `addDays`/`startOfWeek`/`eachDay`/`startOfMonth`/`daysBetween`
  operate on ISO day strings and are **already timezone-free**; only four "what time is it now"
  helpers need threading. **Redis** is deliberately *not* for tenancy (RLS does that, and caching
  per-user rows is a leak risk) — it is for per-user rate limits on the **shared** Groq key,
  a global daily circuit breaker, and `saveIntents` idempotency, once signup is open.
- **⚠️ Bug fixed — every BMI was labelled "Healthy range."** The caption was a hardcoded string, so
  a BMI of 32.7 read *Healthy range* in mint. New `src/lib/health.ts` classifies the four WHO bands
  and returns the caption **and** its accent together, so the two can't drift apart again. Verified
  in-browser across all four bands: 18.0 *Below healthy range* (gold), 23.8 *Healthy range* (mint),
  27.7 *Above healthy range* (orange), 32.7 *Well above healthy range* (rose) — in both themes.
- **⚠️ Bug fixed — "yesterday I weighed 78.5kg" was written to today.** The same class of bug fixed
  for workouts last session; the fix never reached weight, which had no `date` field at all. The
  weight **and** project intents now carry an optional `date` → `clampDate` → `log_date`, both
  actions validate the today/yesterday window the way `setWorkoutDay` does, `log_date` joins each
  action's field whitelist, and both chips gained the Today/Yesterday picker. `logProgress` and
  `addCommit` honour it too, via a shared `resolveLogDate`. Verified: the sentence above now
  produces a Body chip with **Yesterday** active.
- **⚠️ Fixed — a card contradicting the banner above it.** The Workout "This week" caption fired
  *"Consistency strong"* at a hardcoded `>= 3`, so a target of 5 could print it directly under a
  banner saying *behind pace*. It now reads its verdict from the **target engine's own**
  `workout-week` status — literally the same computation as the banner, so they cannot disagree.
  `LOOK` (level → accent) is exported from `target-warning.tsx` rather than re-stated.
- **⚠️ Fixed — an empty account told it was "Trending up — worth a glance."** `up = week >= prevWeek`
  is `0 >= 0`, and `hasData` guarded only the stat card, not the panel subtitle or the chart colour.
  Now a three-way `up | down | flat` behind one `WEEK_TONE` table — an unchanged week reads *Same as
  last week* instead of a decline, and an empty one reads *Nothing logged yet*. Verified both ways.
- **Fixed — "Average mood" was all-time**, over the full 364-day fetch, so a rough fortnight couldn't
  move it. Now a 30-day window, labelled `Average mood 4/5 (30d)`.
- **Verified** on the demo server (:3100) at 1280px and 375px, both themes: all eight routes 200,
  zero console errors, zero horizontal overflow. `tsc --noEmit` clean · `next build` clean ·
  **eslint 0 problems** · `npm test` **73/73** (+12: BMI classifier ×6, date handling ×6).
- **Not verified (needs a signed-in pass):** the commit composer's day toggle only renders when
  `canLog` is true, and the weight/commit writes themselves. Rolls into the standing V2.0 live pass.
- **Noted, not fixed:** `projects/[id]/project-detail-view.tsx:16` defines a local `daysBetween`
  duplicating the one in `lib/dates.ts`. Out of scope for Phase A.
- **Next:** Phase B — the multi-user foundation (schema + accounts + per-user tz/currency).

### 2026-08-26 (later) — Post-V2 audit: phase sweep + bug fixes
- **Phase sweep.** Every roadmap phase is ticked as claimed. The only genuinely
  unfinished items are **infrastructure, not code**: V1 Phase 6's reminders are code-complete
  but need VAPID keys generated, the `send-reminders` Edge Function deployed, migration `0003`
  run, and `NEXT_PUBLIC_VAPID_PUBLIC_KEY` set (`SUPABASE_SETUP.md` §6); and both V2 pillars still
  want the **signed-in live pass**. Phase 1.5 (per-exercise logging, seasonal themes, export)
  and V2.1/V2.2 remain deliberately not-started.
- **⚠️ Bug fixed — a workout logged "yesterday" was written to today.** The workout intent had
  no date field at all, so `setTodayWorkout` always stamped `dhakaToday()`. The AI box's own
  example sentence — *"yesterday: ৳1200 groceries and a rest day"* — filed the expense on
  yesterday and the rest day on **today**, overwriting a real session if one was already logged.
  Fixed end to end: the intent schema and prompt gained an optional `date`, `intentToDispatch`
  maps it to `log_date` (clamped to the today/yesterday window), the action is now
  **`setWorkoutDay`** and validates `log_date` the same way the expense and journal actions do,
  and the workout chip grew a Today/Yesterday picker. 3 new tests.
- **⚠️ Bug fixed — a review chip's headline went stale the moment you edited it.** The summary
  came from the server's first read of the sentence, so fixing a category still showed
  "Uncategorized" — and that stale text is what a failure toast quotes. The summary is now
  recomputed from the chip's live fields on every edit.
- **⚠️ Bug fixed — numeric progress on a checklist project moved the ring, then didn't.**
  `logProgress` bumped `current_value` even when the project's percentage is owned by
  `recomputeProgress`, so the ring (and every warning quoting it) drifted until the next task was
  ticked, then snapped back. It now refuses with *"This project's progress comes from its
  checklist — tick a task instead."* Projects without a checklist are unchanged.
- **Polish:** Settings' target toggle restores the app **default** when switched back on, not
  `TARGET_LIMITS.min` (turning the monthly cap on used to hand you a ৳100 cap you were instantly
  over); `1 workout` / `1 journal entry` singulars on the Overview cards; the demo weekly budget
  reads from `DEFAULT_TARGETS` instead of a second hardcoded 6000.
- **Demo consistency:** sample project percentages now sit on multiples of 20% so the list card
  and the checklist-driven detail ring quote the same number (p1 was 62% on the list and 60% on
  its own page). Live mode never had this gap — `recomputeProgress` writes the checklist
  percentage into `current_value` itself.
- **eslint is clean for the first time.** The two long-standing `set-state-in-effect` errors are
  gone: `CountUp` reads `prefers-reduced-motion` through `useSyncExternalStore` and renders the
  final value directly when motion is reduced, and `ThemeToggle`'s hydration guard is the same
  external-store trick instead of `useState` + `useEffect`. No behaviour change either side.
- **Verified** on the demo server (:3100): the *"yesterday: …"* example now puts **both** chips on
  Yesterday; editing a chip's category rewrites its headline live; all nine routes 200; the
  Overview attention strip, the Projects banners/badges and each detail ring all quote matching
  percentages; no console errors. `tsc --noEmit` clean · `next build` clean · `npm test` **61/61**
  (+2) · **eslint 0 problems**.
- **Next:** unchanged — one signed-in pass to exercise both pillars against real rows, then the
  reminders deploy, then V2.1 or V2.2.

### 2026-08-26 — V2 Phases 6 & 7 — **V2.0 complete**
- **Phase 6 — warnings where the work happens**
  - Every section page now fetches `getTargets()` alongside its own data and renders `TargetWarnings` under
    the header: Expenses, Workout, Mental Health, Projects. Each uses the new **`sectionTargetStatuses`**,
    which runs the targets through **`targetsForSection`** first — without that, an array the page never
    fetched would read as "nothing logged" and warn about a section it knows nothing about.
  - `TargetInput`’s data arrays became optional so a page can hand over only its own slice.
  - **Projects**: the list shows a banner per off-track project *and* an **Overdue / Behind pace** badge on
    that project’s card; the detail route renders its own banner from `projectTargetStatus`.
  - **Overview**: a **"Needs attention · N"** strip (worst first, capped at 3) plus a status pill on each
    section card (`SectionCard` gained a `badge` slot). `getOverviewData` computes the full `TargetStatus[]`
    once, server-side, and returns it.
  - Demo mode evaluates `DEFAULT_TARGETS` against the sample rows, so the whole feature is visible without keys.
- **Phase 7 — making the two pillars feel like one product**
  - **Target status nudges the mood and the mascot**, *cap-never-lift*: `moodState(signals, score, level)` steps
    a streak down to great on a `warn` and caps at steady on an `over`, but can never push a week *below* what
    the score alone gives; `rabbitStateFor(..., level)` holds back the celebration while something is `over`.
    Wired through `getOverviewData` **and** `getMoodState`, so the app-wide `<html data-mood>` aura reflects it too.
  - **⚠️ Bug found and fixed — "this week" meant two different things.** The app measured weekly/monthly totals
    on **rolling 7- and 30-day windows** while the new target engine uses **real Dhaka weeks and calendar
    months**. On Expenses the banner read *"৳3,480 of ৳6,000, on track"* while the card right below it read
    *"Over budget"*, and the Overview footer disagreed with its own warning. Fixed by moving every
    **user-facing** weekly/monthly claim onto the same boundaries the targets use — Expenses’ This week /
    This month / Avg-per-day cards, the Overview’s spend cards and footer, `rabbitSays`, and `weekWorkouts`
    on both the Overview and Workout. Expenses’ "vs last week" now compares the *same elapsed days* of the
    previous week, so a Wednesday is not measured against a full week. `computeSignals` keeps its rolling
    window on purpose — it is a smoothing input to the Life Score, never labelled "this week" to the user.
  - **⚠️ Bug found and fixed — a warning disagreeing with the ring beside it.** `projectTargetStatus` read
    `current/targetValue` while the project views draw a **checklist-driven** ring; the detail page showed a
    60% ring under a banner saying 62%. The status now uses the same checklist-first rule.
  - **Sample projects gained estimated finish dates** (p1 deliberately overdue, p4 behind pace, p2/p5 on pace,
    p3/p6 dateless) — without them the demo could never show the project half of Pillar 2.
  - Polish: `1 workout` vs `1 workouts` on the Workout header.
- **Open items from the plan, now decided**
  - **Chip-edit affordances**: keep what Phase 3 shipped (select for category/project, toggle for the day,
    emoji row for mood, plain inputs for numbers). No change needed.
  - **`AiLogBox` on the Overview?** **No** — it stays Quick-Add-only. The Overview’s job is reflection, and it
    already carries the attention strip; two competing hero inputs would blur both.
  - **Mental Health target in V2.0?** **Yes** — shipped as `weeklyCheckIns` (default 5/week, switchable off).
- **Verified** on the demo server at 1280px and 375px: the Overview strip lists 3 warnings and the Projects
  card wears a rose "Off track" pill; `/expenses` banner and its This-month card now both read ৳34,430;
  `/projects` shows two banners with matching Overdue/Behind-pace badges while on-pace and date-less projects
  show none; `/projects/p1` banner and ring now both say 60%; `/workout` and `/mental-health` are on track so
  they correctly render **nothing**. All six routes 200, no console errors, no horizontal overflow at 375px.
- **Still not verified:** the **live signed-in pass** — saving targets to `profiles.settings`, the AI box
  writing real rows, and warnings computed from real data. Both V2 pillars need one authenticated session to
  close out; the browser here has no Google session and sign-in cannot be automated.
- `tsc --noEmit` clean; `next build` clean; `npm test` **59/59** (12 new). eslint: **no new** issues (the same
  2 pre-existing `set-state-in-effect` errors).
- **Next:** one signed-in pass to confirm both pillars against real data. After that, V2.1 (AI reflections over
  aggregates + target statuses) or V2.2 (income & savings) per the plan.

### 2026-08-26 — V2 Phases 4 & 5 (Pillar 2: targets & the warning engine)
- **Groq model re-checked against the live API.** `llama-3.3-70b-versatile` is still gone; the roster on
  this key is `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `groq/compound(-mini)`, `qwen/qwen3.6-27b`,
  `qwen/qwen3.8-27b`, plus whisper/guard models. The code already runs **`openai/gpt-oss-120b`** —
  confirmed live with a JSON-mode call. **No change needed.**
- **Phase 4 — targets storage & Settings UI**
  - `src/lib/targets.ts` (pure, client-safe): the `Targets` shape — `monthlyExpenseCap`,
    `weeklyExpenseCap`, `weeklyWorkouts`, `weeklyCheckIns` — where **`null` means "target switched
    off"** and a *missing* key falls back to `DEFAULT_TARGETS` (৳20,000 / ৳6,000 / 4 / 5), so guardrails
    exist before the card is ever opened. `coerceTarget` clamps to `TARGET_LIMITS`; `parseTargets`
    normalises whatever the JSONB holds.
  - `saveTargets` (`settings/actions.ts`) mirrors `saveReminderTime` — writes `profiles.settings.targets`,
    **no migration**. Every field is re-coerced server-side, so a tampered payload can't park a nonsense
    cap. Revalidates all five dashboards, since targets change what each one warns about.
  - `components/settings/targets-card.tsx` — one row per target with an on/off switch (off hides the
    input and shows "No target — warnings off"; switching back on restores the saved value) and a single
    Save that reflects the clamped values the server actually stored.
  - `lib/data/targets.ts` `getTargets()` is the server read. **The weekly cap is now real**: `getOverviewData`
    and `getMoodState` score the money signal against the user's own cap, with `WEEKLY_BUDGET` demoted from
    a hardcoded 6000 to the documented fallback (sourced from `DEFAULT_TARGETS`).
- **Phase 5 — the warning engine (pure)**
  - `computeTargetStatuses({today, targets, expenses, workoutLogs, journal, projects})` → `TargetStatus[]`
    (`{id, section, level: "ok"|"warn"|"over", label, detail, progress}`). Rules:
    **spend caps** — amber from 80% (`WARN_RATIO`), red only *above* the cap; Dhaka calendar month and
    Mon-start week. **Weekly pace** (workouts, check-ins) — `over` once the remaining sessions can no
    longer fit in the days left, `warn` when every remaining day has to count, else `ok`; check-ins count
    one per day, rest days don't count as workouts. **Projects** — `over` when past `target_date` and not
    completed, `warn` when progress lags elapsed time by more than `BEHIND_PACE_SLACK` (15%); completed or
    date-less projects produce nothing.
  - Selectors `attentionStatuses` (non-ok, worst first) / `sectionStatuses` / `worstLevel`.
  - `components/dashboard/target-warning.tsx` — `TargetBadge` (pill), `TargetWarning` (banner, `role="alert"`
    at `over`), `TargetWarnings` (the non-ok ones stacked, renders **nothing** when all clear, optional `limit`).
    Server-safe: no state, no effects.
  - **New design token `--accent-rose`** (`#ff7a8a` dark / `#e0455c` light) — the app had no "something is
    wrong" hue; warn reuses `--accent-orange`, matching the AI box's unresolved-chip styling.
  - `lib/dates.ts` gains `startOfMonth` / `endOfMonth` / `daysInMonth` / `daysBetween`.
- **Verified** on the demo server (`rabbit-verse-demo`, :3100) via a throwaway preview route (since deleted):
  all three banner levels render in their correct accents (mint / orange / rose, confirmed in **both** themes —
  `color-mix` is not stripped), a seeded fixture produced the expected 6 statuses (over-cap, overdue project,
  behind-pace project, workout + check-in pace, weekly cap ok and correctly filtered out), the card's toggles
  hide/restore their inputs and enable Save, and Save's auth guard surfaces **"Please sign in first."** as a
  toast instead of throwing. `/settings` in demo shows the Targets panel in its sign-in placeholder state,
  matching the Reminders pattern. No console errors; zero horizontal overflow at 375px.
- **Not yet verified:** the **live** signed-in round trip (saving targets → rows in `profiles.settings` →
  values re-rendered). Google OAuth needs a real sign-in, which this session couldn't perform — same gap
  as the Phase-3 live write. Do both in one signed-in pass.
- **Deliberately not done here:** wiring warnings into the section views — that is **Phase 6**, and the
  components/selectors it needs are now in place.
- `tsc --noEmit` clean; `next build` clean; `npm test` **47/47** (24 new). eslint: **no new** issues (the same
  2 pre-existing `set-state-in-effect` errors in `theme-toggle.tsx`/`count-up.tsx`).
- **Next:** Phase 6 — render `TargetWarnings` in `expenses-view` / `workout-view` / `projects-view` +
  `/projects/[id]` and an Overview attention strip, with the section pages fetching `getTargets()`.

### 2026-08-26 — V2 Phases 2 & 3 (Pillar 1: AI logging, end to end)
- **Phase 2 — `parseLog` Server Action** (`src/app/(app)/quick-add/ai-actions.ts`):
  - Builds the model's context **server-side from the session** (the user's own categories + ongoing
    projects + Dhaka today/yesterday) rather than trusting anything the client sends.
  - Calls Groq with `response_format: { type: "json_object" }`, `temperature: 0`, then
    `JSON.parse` → `parseResultSchema.safeParse` → `resultToDispatches`. Sentence capped at 500 chars.
  - **Never throws**: a missing key, an unreachable API, unparseable JSON, or schema-invalid output
    each return `{ ok: false, error }` for the box to show.
  - Signed out or no `GROQ_API_KEY` → `demoParse`, a small offline regex parser (money / workout /
    rest day / `n/5` mood / kg), so the whole flow previews without keys.
- **⚠️ Model changed — `llama-3.3-70b-versatile` is retired.** Groq 404s it
  (`model_not_found`); it is gone from `/v1/models`. Verified the live roster and switched
  `GROQ_MODEL` to **`openai/gpt-oss-120b`**, the strongest JSON-mode model now available on the key.
  Verified against the real API: *"ran 5k this morning, spent ৳400 on lunch and 120 taka on a bus,
  read 2 chapters of my book, feeling good 4/5, weighed in at 78.5kg"* → **6 correct intents**
  (Cardio workout, 2 expenses with categories resolved, project progress, mood 4, 78.5 kg); and
  *"yesterday I skipped the gym and felt awful"* → rest day + mood 1 dated **yesterday**.
- **Phase 3 — the AI Log Box** (`src/components/quick-add/ai-log-box.tsx`, mounted in
  `quick-add-hub.tsx` above the manual tabs, behind an "or log it by hand" divider):
  - idle → parsing → review → saving, in the existing glass/`motion`/`sonner` style. Example-sentence
    chips, ⌘/Ctrl+Enter to parse, 500-char cap.
  - **Review chips**, one per intent, each with a real editor (amount + category select + day toggle +
    note · did-it/rest + session type · weight/body-fat · 5-emoji mood + day + reflection · goal select
    + amount) and a remove button. Anything the parser couldn't resolve is ringed amber and **blocks
    Save** until filled (`dispatchUnresolved`).
  - **`saveIntents`** dispatches through the existing `addExpense`/`setTodayWorkout`/`logWeight`/
    `saveJournal`/`logProgress` — one Server Action doing the fan-out server-side (Next dispatches
    client actions sequentially anyway, so this is one round trip and one consistent re-render).
  - **Defence in depth on the way back in:** the client's reviewed chips are re-validated with
    `dispatchSchema` (action whitelist, string-only fields, ≤10 items), required fields re-checked, and
    FormData rebuilt from a per-action **field whitelist** (`sanitizeFields`) — so a tampered payload
    can't smuggle fields into a write path. Each target action still re-checks auth, RLS and the
    today/yesterday window itself. Partial failures come back **keyed by index**, and the box keeps
    only the failed chips so a retry can't double-write what already landed.
- **Verified** (demo server, `rabbit-verse-demo` on :3100): *"spent ৳450 on lunch, did legs, feeling
  good 4/5, 78.5kg this morning"* → 4 chips; unresolved "lunch" category correctly **blocked Save**
  until picked; removing a chip dropped the count to 3; Save fired the toast and cleared the box.
  *"yesterday I spent 300 taka on transport and it was a rest day"* → expense ৳300 with **Transport
  auto-resolved** and the **Yesterday** toggle active, plus a rest day. No console or server errors.
- **Not yet verified:** the **live** signed-in write (real rows in Supabase + Overview/Life-Score
  refresh). The Groq call is verified against the real API and the dispatch logic by tests, but the
  authenticated end-to-end pass needs a sign-in — do this first next session.
- **Known limitation (matches V1):** `setTodayWorkout` always writes *today* — it has no date column
  in its contract — so "yesterday I skipped the gym" records the rest day against today. Expenses and
  journal entries do honour yesterday. Worth revisiting in Phase 7.
- `tsc --noEmit` clean; `npm test` **23/23** (10 new: `dispatchUnresolved`, `sanitizeFields`,
  `dispatchSchema`, `demoParse`). eslint: **no new** issues (same 2 pre-existing
  `set-state-in-effect` errors in `theme-toggle.tsx`/`count-up.tsx`).
- **Next:** Phase 4 — targets storage (`profiles.settings`) + the Settings targets card.

### 2026-08-26 — V2 kickoff · Phase 1 (AI foundations & pure parse layer)
- **V2 planned end-to-end:** after V1, agreed V2.0 = two pillars — (1) AI natural-language logging
  ("type what I did" → parse → review → save over the existing sections) and (2) targets & warnings
  (monthly spend cap, project finish-date overdue, weekly workout pace). Chose **Groq** as the LLM
  (fast, free tier), **review-before-save**, **text input** (iOS dictation covers voice). Split into
  **7 executable phases** — plan at `…/plans/if-v1-is-finished-whimsical-quail.md`.
- **Phase 1 shipped (no user-visible change):**
  - Deps: `groq-sdk`, `zod` (runtime) + `vitest` (dev, first tests in the repo); `npm test` script added.
  - `GROQ_API_KEY` documented in `.env.local.example` + `SUPABASE_SETUP.md` (server-side secret, no `NEXT_PUBLIC_`).
  - `src/lib/ai/groq.ts` — server-only singleton client + `GROQ_MODEL` (`llama-3.3-70b-versatile`) + `isGroqConfigured()`.
  - `src/lib/ai/parse-log.ts` — the `LogIntent` discriminated-union contract + `zod` schema, the
    system/user prompt, and the **pure** `intentToDispatch` mapping that turns a validated intent into
    the exact FormData fields each existing action reads (`addExpense`/`setWorkout`/`logWeight`/
    `saveJournal`/`logProgress`), resolving category/project hints and clamping dates to today/yesterday,
    flagging unresolved refs for the review UI.
  - `src/lib/ai/parse-log.test.ts` — 13 tests (resolution, mapping per kind, schema accept/reject). All pass.
- `tsc --noEmit` clean; `npm test` 13/13. eslint: **no new** issues (the 2 pre-existing
  `set-state-in-effect` errors in `theme-toggle.tsx`/`count-up.tsx` remain).
- **Next:** Phase 2 — the `parseLog` Server Action that calls Groq in JSON mode, validates with the
  Phase-1 schema, and returns typed intents (demo mode returns a canned parse).

### 2026-08-02 — Data layer split per feature
- Broke the single `lib/data/queries.ts` (~480 lines) into per-feature modules under `lib/data/`:
  `expenses.ts`, `projects.ts` (list + detail), `workout.ts`, `mental.ts`, `overview.ts`
  (overview + `getMoodState` + timeline helper), and `profile.ts`. Shared constants
  (`WEEKLY_BUDGET`, `HEATMAP_DAYS`) and the row→domain shapers moved to `lib/data/shared.ts`.
- Updated all 8 import sites; deleted `queries.ts`. Pure refactor, no behavior change. `tsc --noEmit` clean.
- Rationale: `queries.ts` was the file most likely to become a dump; splitting it keeps each feature's
  read path in one place. Deferred a fuller modular restructure — not worth it at this scale.

### 2026-08-02 — Reminders (code-complete) · service worker/PWA · mobile Projects tab · responsiveness verified
- **Data layer refactor (from a parallel session, now integrated):** `lib/data/queries.ts` was split
  into per-feature modules (`overview.ts`, `profile.ts`, `expenses.ts`, `projects.ts`, `workout.ts`,
  `mental.ts`, `shared.ts`); pages import from those. `getMoodState` now lives in `overview.ts`.
- **Service worker + PWA (Phase 1 closed):** `public/sw.js` handles Web Push (`push` +
  `notificationclick`) and a network-first navigation fallback to a new `/offline` route; registered
  app-wide via `components/pwa/service-worker-register.tsx`. `/offline` added to the proxy allowlist.
- **Reminders (Phase 6, code-complete — needs deploy):** client subscribe/unsubscribe helpers
  (`lib/push.ts`), a Settings → Reminders card with an on/off push toggle + Dhaka-local time picker,
  server actions (`settings/actions.ts`: `savePushSubscription` / `deletePushSubscription` /
  `saveReminderTime`), a Deno Edge Function `send-reminders` that pushes to due users each minute, and
  cron migration `0003_reminders.sql`. Deploy steps in `SUPABASE_SETUP.md` §6; `.env.local.example`
  gains `NEXT_PUBLIC_VAPID_PUBLIC_KEY`. `supabase/functions` excluded from `tsc`/eslint.
- **Mobile nav:** added the **Projects** tab (5 tabs + center +); fits to 360px.
- **Responsiveness:** verified in-browser (forced demo mode) at 360 / 375 / 430px across all routes —
  zero horizontal overflow; heatmap scrolls within its own container.
- `tsc --noEmit` clean; eslint has 2 **pre-existing** `set-state-in-effect` errors in untouched files
  (`theme-toggle.tsx`, `count-up.tsx`) — no new lint errors from this work.
- **Next:** generate VAPID keys + deploy the reminders function/cron, then exercise Google sign-in
  end-to-end. That closes v1.

### 2026-07-31 — Live DB confirmed · height input · Mood Mode wired to real signals
- **Supabase is live:** the real project is connected with migrations `0001`+`0002` already applied,
  so the app runs on real data when signed in. Updated the roadmap ticks accordingly.
- **Height input (BMI):** `profiles.height_cm` had no way to be set, so BMI was stuck at "—". Added a
  `saveHeight` Server Action (`workout/actions.ts`, validates 50–260 cm, updates `profiles`) and a
  `HeightForm` shown in the Workout "Body stats" panel next to weight (prefilled/Update when set).
- **Mood Mode → real signals (Phase 5 closed):** `getMoodState(today)` (`lib/data/queries.ts`) computes
  the week's `MoodState` from the same signal blend as the overview. `MoodMode` now takes the mood as a
  prop; moved its render from the root layout into the `(app)` layout so the `<html data-mood>` aura
  reflects real signals on every app page (sample mood in demo, neutral glow on `/login`).
- `tsc --noEmit` + `eslint` clean. Signed-in UI (height form, live aura) not browser-verified this
  session — needs an authenticated session + the port a concurrent dev server was holding.
- **Next:** exercise Google sign-in end-to-end, then the last V1 feature — reminders (service worker +
  Web Push subscribe + `pg_cron`/Edge Function). PWA service worker is still the remaining gap.

### 2026-07-30 — Projects: goals, task checklist, and dated update-commits
- **New migration `supabase/migrations/0002_project_details.sql` (additive, idempotent):** adds a
  `goals` text column to `projects` and a new `project_tasks` checklist table (owner-scoped RLS,
  matching every other table). `project_logs` is left one-row-per-day on purpose — each written
  update upserts that day's row, so **row count == distinct days worked**. ⚠️ Must be run against the
  live Supabase before the feature works in live mode.
- **Model (no conflicts):** task completion writes back into `projects.current_value` as a 0–100%
  value (`recomputeProgress`), so the ring and every downstream signal (life-score `productivity`,
  Goals view) keep reading `current/targetValue` unchanged. Projects with no checklist keep their
  numeric target. `createProject` now takes optional `goals` + aimed-finish-date and no longer
  requires a numeric target; the Quick-Add "New goal" numeric path is preserved.
- **New Server Actions** (`projects/actions.ts`): `addTask` / `toggleTask` / `deleteTask` (each
  recomputes %), and `addCommit` (dated update; appends within a day). All revalidate `/projects`,
  `/projects/[id]`, and `/`.
- **Read layer:** `getProjectsData` now attaches each project's `tasks` + `daysWorked`; new
  `getProjectDetail(id, today)` returns the project with checklist, commits, and its own heatmap.
- **UI:** `/projects` cards are now links (task-based ring + "N days logged"); new detail route
  `projects/[id]/page.tsx` → `project-detail-view.tsx` shows goals, dates with a day counter,
  stats (days worked / updates / tasks done), the checklist (`TaskRow`/`TaskAdder`), and a dated
  update timeline (`CommitComposer`). Read-only in demo; editable when signed in.
- **Demo:** `sampleProjectDetail()` synthesizes a deterministic checklist + commits so the detail
  page is alive on sample data. `tsc --noEmit` + `eslint` clean; verified the demo list, detail,
  checklist, commits, dates, ring, read-only rows, and the unknown-id 404 render server-side.
- **Next:** apply migration `0002` to Supabase, then create a real project and log a few days.

### 2026-07-28 — Real data wired across all sections + Google profile picture
- Added a shared read/aggregate layer: `src/lib/aggregate.ts` (pure: activity build, streak, signals,
  30-day life-score trend, progression) and `src/lib/data/queries.ts` (server-only Supabase fetchers that
  shape rows into the existing domain types, so components are mode-agnostic).
- Refactored every dashboard into a **server page → client `*-view.tsx`** pair. In demo mode the page
  feeds sample arrays; when signed in it feeds real Supabase rows — identical UI either way.
- **Write path (Server Actions):** Expenses log (existing `addExpense`), Projects `createProject` +
  `logProgress` (bumps `current_value`, records `project_logs` for the heatmap), Workout
  `setTodayWorkout` (done/rest upsert) + `logWeight` (body_metrics upsert), Mental `saveJournal`
  (mood + text upsert). All validate the today/yesterday window and revalidate paths.
- **Overview** now computes real Life Score, trend, streak, mood, balance, timeline, and rabbit state
  from the live rows via the aggregate layer.
- **Profile:** new `components/layout/profile-avatar.tsx` shows the signed-in Google account picture
  (`user_metadata.avatar_url`/`picture`) in the sidebar chip + Settings, with a gradient-monogram
  fallback (used in demo / on load error). Settings is now a server component showing name + email.
- Dropped the `server-only` import (not installed) — queries are only imported by server files anyway.
  `tsc --noEmit` and `eslint` clean; verified Overview/Expenses/Settings/Projects/Mental render in demo.
- **Known gaps:** BMI needs a height input (shows "—" until set); Mood Mode aura still cosmetic/sample.
- **Next:** flip `NEXT_PUBLIC_DEMO_MODE=false`, log a real week, then height input + real Mood Mode +
  reminders (Web Push + `pg_cron`) + Higgsfield mascot art.

### 2026-07-23 — Supabase auth layer (code-complete, demo-mode default)
- Built the full Supabase integration: browser/server clients (`src/lib/supabase/`), Next 16 session
  `proxy.ts` with route protection, Google OAuth (`app/auth/actions.ts` + `auth/callback` with a
  single-email allowlist), a branded `/login` page, and sign-out in Settings.
- Wrote the DB schema + RLS + on-signup seed trigger (`supabase/migrations/0001_init.sql`),
  `.env.local.example`, and `SUPABASE_SETUP.md`.
- App still **defaults to demo mode** with no keys; verified `/`, `/settings`, `/login` render and
  `proxy.ts` no-ops in demo. `tsc --noEmit` clean. Also fixed a `motion` ease type, a Tailwind v4
  Lightning-CSS `backdrop-filter` strip (glass frosts now), and an extension hydration warning.
- **Next:** create the Supabase project → migrate Expenses to real data as the reference pattern,
  then the other sections, then Mood Mode palette + reminders + Higgsfield mascot art.

### 2026-07-23 — Baseline captured + git tracking added
- Established this status doc as the plan + progress tracker.
- **Initialized git** and made the baseline commit (`5e7345a`, 63 files; `node_modules` ignored) so future
  sessions can diff exactly what changed.
- No app code changed this session; recorded the current state as the baseline.
- **Where things stand:** full UI is built and animated on sample data; backend is untouched.
- **Suggested next:** stand up Supabase (project + client + `proxy.ts`), then Google auth + allowlist,
  then swap one section (Expenses is the planned first) from sample data to real persistence.
