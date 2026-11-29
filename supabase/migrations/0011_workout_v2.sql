-- Rabbit Verse — Workout v2 (Plan → Session → Performance)
--
-- The V1 workout section was day-granular: `workout_logs` held one boolean
-- `done` row per day and `workout_plan_days` held seven label/focus rows. There
-- was nowhere to record what you actually lifted, so PRs, volume, muscle-focus
-- and coaching had nothing to stand on.
--
-- This migration replaces that with a real training model:
--
--   exercise_library ─ a shared catalogue (user_id IS NULL) plus personal customs
--   workout_plans ─┬─ workout_plan_days ── workout_plan_exercises   (the template)
--   workout_sessions ─ workout_session_exercises ── workout_sets     (what happened)
--
-- FRESH START (approved): the old `workout_logs` and `workout_plan_days` are
-- dropped with no backfill. `body_metrics` and `user_profiles.height_cm` are
-- kept untouched.
--
-- Idempotent: safe to re-run. Apply in the Supabase SQL editor or `supabase db push`.

-- ---------------------------------------------------------------------------
-- 0. Drop the V1 tables (fresh start — no backfill)
-- ---------------------------------------------------------------------------
drop table if exists public.workout_logs      cascade;
drop table if exists public.workout_plan_days cascade;

-- ---------------------------------------------------------------------------
-- 1. Profile: a per-user week-start (0 = Monday … 6 = Sunday, absolute weekday)
-- ---------------------------------------------------------------------------
-- Weekdays are stored absolutely everywhere (Mon=0…Sun=6); `week_start` only
-- rotates *display order* and the "this week" window, so changing it never
-- rewrites stored rows.
alter table public.user_profiles
  add column if not exists week_start int not null default 0;

do $wk$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'user_profiles_week_start_chk'
  ) then
    alter table public.user_profiles
      add constraint user_profiles_week_start_chk check (week_start between 0 and 6);
  end if;
end $wk$;

-- ---------------------------------------------------------------------------
-- 2. exercise_library — shared catalogue (user_id NULL) + personal customs
-- ---------------------------------------------------------------------------
create table if not exists public.exercise_library (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users (id) on delete cascade,  -- NULL = global seed
  name              text not null,
  category          text,                       -- 'compound' | 'isolation' | free label
  equipment         text,                       -- 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | …
  primary_muscle    text,                        -- one of the fixed muscle keys
  secondary_muscles text[] not null default '{}',
  default_rep_min   int,
  default_rep_max   int,
  instructions      text,
  created_at        timestamptz not null default now()
);
-- Global rows are deduped case-insensitively; a user cannot own two of the same name.
create unique index if not exists idx_exercise_library_global_name
  on public.exercise_library (lower(name)) where user_id is null;
create unique index if not exists idx_exercise_library_user_name
  on public.exercise_library (user_id, lower(name)) where user_id is not null;
create index if not exists idx_exercise_library_user on public.exercise_library (user_id);

-- ---------------------------------------------------------------------------
-- 3. workout_plans — a named template; one active plan per user
-- ---------------------------------------------------------------------------
create table if not exists public.workout_plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  description text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists idx_workout_plans_one_active
  on public.workout_plans (user_id) where is_active;
create index if not exists idx_workout_plans_user on public.workout_plans (user_id);

-- ---------------------------------------------------------------------------
-- 4. workout_plan_days — the 7-day split of a plan
-- ---------------------------------------------------------------------------
create table if not exists public.workout_plan_days (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  plan_id     uuid not null references public.workout_plans (id) on delete cascade,
  weekday     int not null check (weekday between 0 and 6),  -- Mon=0 … Sun=6 (absolute)
  label       text not null,
  focus       text,
  is_rest_day boolean not null default false,
  unique (plan_id, weekday)
);
create index if not exists idx_workout_plan_days_user on public.workout_plan_days (user_id);

-- ---------------------------------------------------------------------------
-- 5. workout_plan_exercises — the target exercises for a plan day
-- ---------------------------------------------------------------------------
create table if not exists public.workout_plan_exercises (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  plan_day_id     uuid not null references public.workout_plan_days (id) on delete cascade,
  exercise_id     uuid not null references public.exercise_library (id) on delete cascade,
  sort_order      int not null default 0,
  target_sets     int,
  target_reps_min int,
  target_reps_max int,
  target_weight   numeric,
  rest_seconds    int,
  notes           text
);
create index if not exists idx_workout_plan_exercises_day on public.workout_plan_exercises (plan_day_id);
create index if not exists idx_workout_plan_exercises_user on public.workout_plan_exercises (user_id);

-- ---------------------------------------------------------------------------
-- 6. workout_sessions — what actually happened on a date (one row per day)
-- ---------------------------------------------------------------------------
-- `status`:
--   in_progress  a live session being logged
--   completed    a finished workout (this is what counts toward streaks/targets)
--   rest         an intentional rest day
--   skipped      a planned day that was missed
--   planned      reserved for a future "scheduled ahead" feature
--
-- The `*_snapshot` columns freeze the plan label/focus at log time, so editing
-- the plan later never rewrites history.
create table if not exists public.workout_sessions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  plan_day_id         uuid references public.workout_plan_days (id) on delete set null,
  session_date        date not null,
  status              text not null default 'in_progress'
                        check (status in ('planned','in_progress','completed','rest','skipped')),
  started_at          timestamptz,
  completed_at        timestamptz,
  duration_seconds    int,
  plan_label_snapshot text,
  plan_focus_snapshot text,
  energy              int check (energy between 1 and 5),
  note                text,
  created_at          timestamptz not null default now(),
  unique (user_id, session_date)
);
create index if not exists idx_workout_sessions_user_date on public.workout_sessions (user_id, session_date);

-- ---------------------------------------------------------------------------
-- 7. workout_session_exercises — the exercises performed in a session
-- ---------------------------------------------------------------------------
create table if not exists public.workout_session_exercises (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users (id) on delete cascade,
  session_id             uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_id            uuid references public.exercise_library (id) on delete set null,
  exercise_name_snapshot text not null,   -- protects history when an exercise is renamed/deleted
  sort_order             int not null default 0,
  target_sets            int,
  target_reps_min        int,
  target_reps_max        int
);
create index if not exists idx_workout_session_exercises_session on public.workout_session_exercises (session_id);
create index if not exists idx_workout_session_exercises_user on public.workout_session_exercises (user_id);

-- ---------------------------------------------------------------------------
-- 8. workout_sets — the actual sets performed (weight × reps)
-- ---------------------------------------------------------------------------
create table if not exists public.workout_sets (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  session_exercise_id uuid not null references public.workout_session_exercises (id) on delete cascade,
  set_number          int not null,
  weight_kg           numeric,
  reps                int,
  rpe                 numeric,
  completed           boolean not null default true,
  created_at          timestamptz not null default now(),
  unique (session_exercise_id, set_number)
);
create index if not exists idx_workout_sets_session_exercise on public.workout_sets (session_exercise_id);
create index if not exists idx_workout_sets_user on public.workout_sets (user_id);

-- ---------------------------------------------------------------------------
-- 9. Row Level Security
-- ---------------------------------------------------------------------------
-- Standard user-owned tables: one "own rows" policy, matching the repo convention.
do $rls$
declare t text;
begin
  foreach t in array array[
    'workout_plans','workout_plan_days','workout_plan_exercises',
    'workout_sessions','workout_session_exercises','workout_sets'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "own rows" on public.%I;', t);
    execute format(
      'create policy "own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t);
  end loop;
end $rls$;

-- exercise_library is special: everyone may READ the global catalogue and their
-- own customs; a user may only WRITE (and thus only ever touch) their own rows.
alter table public.exercise_library enable row level security;
drop policy if exists "read catalogue and own" on public.exercise_library;
create policy "read catalogue and own" on public.exercise_library
  for select using (user_id is null or auth.uid() = user_id);
drop policy if exists "write own exercises" on public.exercise_library;
create policy "write own exercises" on public.exercise_library
  for insert with check (auth.uid() = user_id);
drop policy if exists "update own exercises" on public.exercise_library;
create policy "update own exercises" on public.exercise_library
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "delete own exercises" on public.exercise_library;
create policy "delete own exercises" on public.exercise_library
  for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 10. Seed the global exercise catalogue (user_id IS NULL)
-- ---------------------------------------------------------------------------
-- Muscle keys used across the app: chest, back, shoulders, quads, hamstrings,
-- glutes, calves, biceps, triceps, core, forearms.
insert into public.exercise_library
  (user_id, name, category, equipment, primary_muscle, secondary_muscles, default_rep_min, default_rep_max)
values
  -- Chest
  (null, 'Barbell Bench Press',   'compound',  'barbell',    'chest',     array['shoulders','triceps'], 5, 8),
  (null, 'Incline Barbell Press', 'compound',  'barbell',    'chest',     array['shoulders','triceps'], 6, 10),
  (null, 'Dumbbell Bench Press',  'compound',  'dumbbell',   'chest',     array['shoulders','triceps'], 8, 12),
  (null, 'Incline Dumbbell Press','compound',  'dumbbell',   'chest',     array['shoulders','triceps'], 8, 12),
  (null, 'Cable Fly',             'isolation', 'cable',      'chest',     array['shoulders'],           10, 15),
  (null, 'Push-Up',               'compound',  'bodyweight', 'chest',     array['shoulders','triceps','core'], 10, 20),
  (null, 'Chest Dip',             'compound',  'bodyweight', 'chest',     array['triceps','shoulders'], 6, 12),
  -- Back
  (null, 'Deadlift',              'compound',  'barbell',    'back',      array['hamstrings','glutes','forearms'], 3, 6),
  (null, 'Barbell Row',           'compound',  'barbell',    'back',      array['biceps','forearms'],   6, 10),
  (null, 'Pull-Up',               'compound',  'bodyweight', 'back',      array['biceps','forearms'],   5, 12),
  (null, 'Lat Pulldown',          'compound',  'cable',      'back',      array['biceps'],              8, 12),
  (null, 'Seated Cable Row',      'compound',  'cable',      'back',      array['biceps','forearms'],   8, 12),
  (null, 'Dumbbell Row',          'compound',  'dumbbell',   'back',      array['biceps','forearms'],   8, 12),
  (null, 'Face Pull',             'isolation', 'cable',      'shoulders', array['back'],                12, 20),
  -- Shoulders
  (null, 'Overhead Press',        'compound',  'barbell',    'shoulders', array['triceps'],             5, 8),
  (null, 'Dumbbell Shoulder Press','compound', 'dumbbell',   'shoulders', array['triceps'],             8, 12),
  (null, 'Lateral Raise',         'isolation', 'dumbbell',   'shoulders', array[]::text[],              12, 20),
  (null, 'Rear Delt Fly',         'isolation', 'dumbbell',   'shoulders', array['back'],                12, 20),
  (null, 'Arnold Press',          'compound',  'dumbbell',   'shoulders', array['triceps'],             8, 12),
  -- Legs
  (null, 'Back Squat',            'compound',  'barbell',    'quads',     array['glutes','hamstrings','core'], 4, 8),
  (null, 'Front Squat',           'compound',  'barbell',    'quads',     array['glutes','core'],       4, 8),
  (null, 'Leg Press',             'compound',  'machine',    'quads',     array['glutes','hamstrings'], 8, 15),
  (null, 'Romanian Deadlift',     'compound',  'barbell',    'hamstrings',array['glutes','back'],       6, 10),
  (null, 'Leg Curl',              'isolation', 'machine',    'hamstrings',array[]::text[],              10, 15),
  (null, 'Leg Extension',         'isolation', 'machine',    'quads',     array[]::text[],              10, 15),
  (null, 'Walking Lunge',         'compound',  'dumbbell',   'quads',     array['glutes','hamstrings'], 8, 12),
  (null, 'Hip Thrust',            'compound',  'barbell',    'glutes',    array['hamstrings'],          8, 12),
  (null, 'Bulgarian Split Squat', 'compound',  'dumbbell',   'quads',     array['glutes','hamstrings'], 8, 12),
  (null, 'Standing Calf Raise',   'isolation', 'machine',    'calves',    array[]::text[],              12, 20),
  (null, 'Seated Calf Raise',     'isolation', 'machine',    'calves',    array[]::text[],              12, 20),
  -- Arms
  (null, 'Barbell Curl',          'isolation', 'barbell',    'biceps',    array['forearms'],            8, 12),
  (null, 'Dumbbell Curl',         'isolation', 'dumbbell',   'biceps',    array['forearms'],            8, 12),
  (null, 'Hammer Curl',           'isolation', 'dumbbell',   'biceps',    array['forearms'],            8, 12),
  (null, 'Preacher Curl',         'isolation', 'barbell',    'biceps',    array['forearms'],            8, 12),
  (null, 'Tricep Pushdown',       'isolation', 'cable',      'triceps',   array[]::text[],              10, 15),
  (null, 'Overhead Tricep Extension','isolation','dumbbell', 'triceps',   array[]::text[],              10, 15),
  (null, 'Close-Grip Bench Press','compound',  'barbell',    'triceps',   array['chest','shoulders'],   6, 10),
  (null, 'Skull Crusher',         'isolation', 'barbell',    'triceps',   array[]::text[],              8, 12),
  -- Core
  (null, 'Plank',                 'isolation', 'bodyweight', 'core',      array[]::text[],              30, 60),
  (null, 'Hanging Leg Raise',     'isolation', 'bodyweight', 'core',      array['forearms'],            8, 15),
  (null, 'Cable Crunch',          'isolation', 'cable',      'core',      array[]::text[],              12, 20),
  (null, 'Russian Twist',         'isolation', 'bodyweight', 'core',      array[]::text[],              15, 30),
  (null, 'Ab Wheel Rollout',      'isolation', 'bodyweight', 'core',      array['shoulders'],           8, 15),
  -- Cardio / conditioning (no primary lift muscle; logged for consistency)
  (null, 'Running',               'cardio',    'bodyweight', 'legs',      array[]::text[],              null, null),
  (null, 'Cycling',               'cardio',    'machine',    'legs',      array[]::text[],              null, null),
  (null, 'Rowing Machine',        'cardio',    'machine',    'back',      array['legs'],                null, null)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 10b. Backfill a default plan for existing accounts
-- ---------------------------------------------------------------------------
-- The DROP above took every existing user's old plan with it, and the signup
-- seed only fires for NEW accounts — so without this, current users (their
-- history intentionally gone) would open a plan-less Workout page. Give anyone
-- who now has no plan the same default the signup seed creates. Idempotent:
-- skips a user who already has a plan, so re-running does nothing.
do $seed$
declare
  u record;
  v_plan uuid;
begin
  for u in select id from public.users loop
    if not exists (select 1 from public.workout_plans p where p.user_id = u.id) then
      insert into public.workout_plans (user_id, name, is_active)
      values (u.id, 'My Plan', true)
      returning id into v_plan;

      insert into public.workout_plan_days (user_id, plan_id, weekday, label, focus, is_rest_day) values
        (u.id, v_plan, 0, 'Push',   'Chest · Shoulders · Triceps', false),
        (u.id, v_plan, 1, 'Pull',   'Back · Biceps',               false),
        (u.id, v_plan, 2, 'Legs',   'Quads · Hamstrings · Calves', false),
        (u.id, v_plan, 3, 'Rest',   'Mobility & stretching',       true),
        (u.id, v_plan, 4, 'Upper',  'Chest · Back',                false),
        (u.id, v_plan, 5, 'Cardio', 'Run · Core',                  false),
        (u.id, v_plan, 6, 'Rest',   'Recovery walk',               true);
    end if;
  end loop;
end $seed$;

-- ---------------------------------------------------------------------------
-- 11. handle_new_user() — seed one active plan + seven days for new accounts
-- ---------------------------------------------------------------------------
-- Body is 0008's, verbatim, except the workout seed: the old seven
-- `workout_plan_days` inserts become one `workout_plans` row plus its days.
-- No exercises are seeded — the user adds those. Still inside the swallow-all
-- soft block so a bad seed can never cost somebody their account.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $fn$
declare
  fallback_name text := coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_mode text := public.signup_mode();
  v_code text := nullif(new.raw_user_meta_data ->> 'invite_code', '');
  v_plan uuid;
begin
  -- The door.
  if v_mode = 'closed' then
    raise exception 'signup_closed' using errcode = 'P0001';
  elsif v_mode = 'invite' then
    if not public.consume_invite(v_code, new.email::text, new.id) then
      raise exception 'invite_required' using errcode = 'P0001';
    end if;
  end if;

  -- Hard: these two must succeed or the signup rolls back.
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;

  insert into public.user_profiles (id, display_name, avatar_url)
  values (
    new.id,
    fallback_name,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
      nullif(new.raw_user_meta_data ->> 'picture', '')
    )
  )
  on conflict (id) do nothing;

  -- Soft: seeds are recoverable, so never let them abort a signup.
  begin
    insert into public.expense_categories (user_id, name, color, icon, is_preset) values
      (new.id, 'Food', 'var(--accent-mint)', 'Utensils', true),
      (new.id, 'Transport', 'var(--accent-blue)', 'Bus', true),
      (new.id, 'Shopping', 'var(--accent-purple)', 'ShoppingBag', true),
      (new.id, 'Bills', 'var(--accent-gold)', 'ReceiptText', true),
      (new.id, 'Health', 'var(--accent-orange)', 'HeartPulse', true),
      (new.id, 'Other', 'var(--accent-cyan)', 'Sparkles', true);

    insert into public.workout_plans (user_id, name, is_active)
    values (new.id, 'My Plan', true)
    returning id into v_plan;

    insert into public.workout_plan_days (user_id, plan_id, weekday, label, focus, is_rest_day) values
      (new.id, v_plan, 0, 'Push',   'Chest · Shoulders · Triceps', false),
      (new.id, v_plan, 1, 'Pull',   'Back · Biceps',               false),
      (new.id, v_plan, 2, 'Legs',   'Quads · Hamstrings · Calves', false),
      (new.id, v_plan, 3, 'Rest',   'Mobility & stretching',       true),
      (new.id, v_plan, 4, 'Upper',  'Chest · Back',                false),
      (new.id, v_plan, 5, 'Cardio', 'Run · Core',                  false),
      (new.id, v_plan, 6, 'Rest',   'Recovery walk',               true);
  exception
    when others then null;
  end;

  return new;
end $fn$;

-- Recreated so a database that has never run 0008's version still gets the hook.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 12. admin_user_stats() — swap the dropped workout_logs count for sessions
-- ---------------------------------------------------------------------------
-- The RETURN TABLE signature changes (n_workout_logs → n_workout_sessions, plus
-- a new n_workout_sets), so the function must be dropped before it is
-- recreated. Everything else below is 0007's body verbatim, with
-- `workout_logs` → `workout_sessions` in the last_active union and the count
-- list, and one new count added. `workout_plan_days` still exists (new shape,
-- same name) so its count is unchanged.
drop function if exists public.admin_user_stats(text, text, text, int, int);

create function public.admin_user_stats(
  p_search text default null,
  p_sort   text default 'created_at',
  p_dir    text default 'desc',
  p_limit  int default 25,
  p_offset int default 0
)
returns table (
  id                   uuid,
  email                citext,
  name                 text,
  status               text,
  role                 text,
  created_at           timestamptz,
  last_active          date,
  n_expenses           bigint,
  n_expense_categories bigint,
  n_projects           bigint,
  n_project_tasks      bigint,
  n_project_logs       bigint,
  n_workout_sessions   bigint,
  n_workout_plan_days  bigint,
  n_workout_sets       bigint,
  n_body_metrics       bigint,
  n_journal_entries    bigint,
  n_push_subscriptions bigint,
  match_count          bigint
)
language plpgsql
stable
security definer
set search_path = public
as $fn$
#variable_conflict use_column
declare
  v_limit  int  := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset int  := greatest(coalesce(p_offset, 0), 0);
  v_dir    text := case when lower(coalesce(p_dir, 'desc')) = 'asc' then 'asc' else 'desc' end;
  v_sort   text := lower(coalesce(p_sort, 'created_at'));
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  if v_sort not in ('created_at', 'email', 'name', 'status', 'role') then
    v_sort := 'created_at';
  end if;

  return query
  with base as (
    select u.id, u.email, p.display_name as name, u.status, u.role, u.created_at
    from public.users u
    left join public.user_profiles p on p.id = u.id
    where v_search is null
       or u.email ilike '%' || v_search || '%'
       or coalesce(p.display_name, '') ilike '%' || v_search || '%'
  ),
  counted as (select count(*)::bigint as match_count from base),
  page as (
    select b.*
    from base b
    order by
      case when v_dir = 'asc'  and v_sort = 'email'      then b.email end asc  nulls last,
      case when v_dir = 'desc' and v_sort = 'email'      then b.email end desc nulls last,
      case when v_dir = 'asc'  and v_sort = 'name'       then b.name end asc  nulls last,
      case when v_dir = 'desc' and v_sort = 'name'       then b.name end desc nulls last,
      case when v_dir = 'asc'  and v_sort = 'status'     then b.status end asc  nulls last,
      case when v_dir = 'desc' and v_sort = 'status'     then b.status end desc nulls last,
      case when v_dir = 'asc'  and v_sort = 'role'       then b.role end asc  nulls last,
      case when v_dir = 'desc' and v_sort = 'role'       then b.role end desc nulls last,
      case when v_dir = 'asc'  and v_sort = 'created_at' then b.created_at end asc  nulls last,
      case when v_dir = 'desc' and v_sort = 'created_at' then b.created_at end desc nulls last,
      b.id
    limit v_limit offset v_offset
  )
  select
    r.id,
    r.email,
    r.name,
    r.status,
    r.role,
    r.created_at,
    -- Last active = the most recent thing they actually DID, as a UTC calendar
    -- day, from `created_at`. `push_subscriptions` is excluded (a device
    -- re-registering is not the person doing anything); `expense_categories`,
    -- `workout_plan_days` and `body_metrics` have no `created_at` to read.
    (
      select max(t.at)::date from (
        select max(x.created_at) as at from public.expenses         x where x.user_id = r.id
        union all
        select max(x.created_at)      from public.projects          x where x.user_id = r.id
        union all
        select max(x.created_at)      from public.project_logs      x where x.user_id = r.id
        union all
        select max(x.created_at)      from public.project_tasks     x where x.user_id = r.id
        union all
        select max(x.created_at)      from public.workout_sessions  x where x.user_id = r.id
        union all
        select max(x.created_at)      from public.journal_entries   x where x.user_id = r.id
      ) t
    ) as last_active,
    (select count(*) from public.expenses           c where c.user_id = r.id) as n_expenses,
    (select count(*) from public.expense_categories c where c.user_id = r.id) as n_expense_categories,
    (select count(*) from public.projects           c where c.user_id = r.id) as n_projects,
    (select count(*) from public.project_tasks      c where c.user_id = r.id) as n_project_tasks,
    (select count(*) from public.project_logs       c where c.user_id = r.id) as n_project_logs,
    (select count(*) from public.workout_sessions   c where c.user_id = r.id) as n_workout_sessions,
    (select count(*) from public.workout_plan_days  c where c.user_id = r.id) as n_workout_plan_days,
    (select count(*) from public.workout_sets       c where c.user_id = r.id) as n_workout_sets,
    (select count(*) from public.body_metrics       c where c.user_id = r.id) as n_body_metrics,
    (select count(*) from public.journal_entries    c where c.user_id = r.id) as n_journal_entries,
    (select count(*) from public.push_subscriptions c where c.user_id = r.id) as n_push_subscriptions,
    counted.match_count
  from page r cross join counted;
end $fn$;

comment on function public.admin_user_stats(text, text, text, int, int) is
  'One page of the user roster with per-user row COUNTS. Admin-only; raises not_authorized otherwise.';

revoke execute on function public.admin_user_stats(text, text, text, int, int) from public;
grant  execute on function public.admin_user_stats(text, text, text, int, int) to authenticated;
