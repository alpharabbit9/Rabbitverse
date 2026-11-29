#!/usr/bin/env node
/*
  Create (or repair) the public demo account and reset it to a realistic year
  of sample data.

      npm run demo:seed

  Every run is a full RESET of the demo account only: whatever visitors logged
  is wiped and a fresh, deterministic data set is written relative to today.
  Run it whenever the demo looks messy — or on a schedule.

  Credentials come from `src/lib/demo-account.ts` (imported directly; Node 24
  strips the types), so the login page and this script cannot disagree.

  Environment (read from the process, falling back to `.env.local`):
    NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY   required
    SUPABASE_SERVICE_ROLE_KEY                                  optional
      With it: the auth user is created pre-confirmed (no email is sent), its
      password is restored if a visitor changed it, and its roster row is
      pinned to an active, ordinary member.
      Without it: the account must already exist — Supabase dashboard →
      Authentication → Users → Add user → Create new user, with
      "Auto Confirm User" ticked.

  Every DATA write goes through the demo user's own session (anon key + its
  JWT), so it passes the same RLS the app does and cannot touch another
  account. The service role is only ever used for the auth user and its
  `public.users` row.
*/
import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { DEMO_ACCOUNT } from "../src/lib/demo-account.ts";

// ---------------------------------------------------------------- environment

function loadEnv() {
  const file = new URL("../.env.local", import.meta.url);
  const fromFile = {};
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (m) fromFile[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  }
  const get = (k) => process.env[k] || fromFile[k] || "";
  return {
    url: get("NEXT_PUBLIC_SUPABASE_URL").replace(/\/+$/, ""),
    anon: get("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    service: get("SUPABASE_SERVICE_ROLE_KEY"),
  };
}

const ENV = loadEnv();
if (!ENV.url || !ENV.anon) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY (env or .env.local).");
  process.exit(1);
}

const log = (msg) => console.log(`  ${msg}`);

// ---------------------------------------------------------------------- HTTP

async function api(path, { method = "GET", key = ENV.anon, token = key, body, prefer } = {}) {
  const res = await fetch(`${ENV.url}${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const why = data?.message ?? data?.msg ?? data?.error_description ?? data?.error ?? text;
    throw new Error(`${method} ${path.split("?")[0]} → ${res.status}: ${why}`);
  }
  return data;
}

const admin = (path, opts = {}) => api(path, { ...opts, key: ENV.service });

// ------------------------------------------------------------ deterministic RNG

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261129);
const between = (lo, hi) => lo + rand() * (hi - lo);
const int = (lo, hi) => Math.floor(between(lo, hi + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const round = (n, step) => Math.round(n / step) * step;

// --------------------------------------------------------------------- dates

const TZ = "Asia/Dhaka"; // the demo profile's timezone; its "today" is Dhaka's
const TODAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Mon=0 … Sun=6, matching the schema. */
const weekday = (iso) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
const dayOfMonth = (iso) => Number(iso.slice(8, 10));
/** A Dhaka wall-clock time on `iso`, as a UTC ISO timestamp. */
const at = (iso, hh, mm = 0) =>
  new Date(`${iso}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+06:00`).toISOString();

const SPAN = 364; // one year of history → a full heatmap
const DATES = Array.from({ length: SPAN + 1 }, (_, i) => addDays(TODAY, i - SPAN)); // oldest → today
/** 0 a year ago → 1 today; drives every "getting better over time" curve. */
const progressOf = (iso) => DATES.indexOf(iso) / SPAN;
/** Days ago (0 = today). */
const ago = (iso) => SPAN - DATES.indexOf(iso);
/** A realistic dip — a busy stretch about five months back. */
const inSlump = (iso) => ago(iso) >= 140 && ago(iso) <= 162;

// ------------------------------------------------------------- account + auth

async function ensureAuthUser() {
  if (!ENV.service) {
    log("no SUPABASE_SERVICE_ROLE_KEY — expecting the account to exist already");
    return;
  }
  let found = null;
  for (let page = 1; page <= 50 && !found; page++) {
    const { users = [] } = await admin(`/auth/v1/admin/users?page=${page}&per_page=100`);
    found = users.find((u) => (u.email ?? "").toLowerCase() === DEMO_ACCOUNT.email) ?? null;
    if (users.length < 100) break;
  }

  const attrs = {
    password: DEMO_ACCOUNT.password,
    email_confirm: true,
    user_metadata: { name: DEMO_ACCOUNT.name },
  };
  if (found) {
    await admin(`/auth/v1/admin/users/${found.id}`, { method: "PUT", body: { ...attrs, ban_duration: "none" } });
    log(`auth user exists — password restored, confirmed, unbanned`);
  } else {
    try {
      found = await admin(`/auth/v1/admin/users`, { method: "POST", body: { email: DEMO_ACCOUNT.email, ...attrs } });
    } catch (e) {
      // handle_new_user() raises when sign-ups are closed / invite-only.
      throw new Error(`${e.message}\n  (If sign-ups are invite-only or closed in /admin/settings, open them for a moment and re-run.)`);
    }
    log(`auth user created (pre-confirmed, no email sent)`);
  }

  // The roster row: an active, ordinary member — never an admin.
  await admin(`/rest/v1/users?id=eq.${found.id}`, {
    method: "PATCH",
    body: { status: "active", role: "member" },
    prefer: "return=minimal",
  });
}

async function signIn() {
  try {
    const s = await api(`/auth/v1/token?grant_type=password`, {
      method: "POST",
      body: { email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password },
    });
    if ((s.user?.email ?? "").toLowerCase() !== DEMO_ACCOUNT.email) throw new Error("signed in as the wrong user");
    return { token: s.access_token, uid: s.user.id };
  } catch (e) {
    throw new Error(
      `could not sign in as ${DEMO_ACCOUNT.email}: ${e.message}` +
        (ENV.service
          ? ""
          : "\nEither add SUPABASE_SERVICE_ROLE_KEY to .env.local and re-run, or create the user in the Supabase\n" +
            'dashboard (Authentication → Users → Add user, "Auto Confirm User" ticked) with the password from\n' +
            "src/lib/demo-account.ts."),
    );
  }
}

// ----------------------------------------------------------------- the seed

async function main() {
  console.log(`Demo account: ${DEMO_ACCOUNT.email}  ·  today (Dhaka) = ${TODAY}`);
  await ensureAuthUser();
  const { token, uid } = await signIn();
  log(`signed in as the demo user`);

  const db = (path, opts = {}) => api(path, { ...opts, token });
  const insert = async (table, rows) => {
    for (let i = 0; i < rows.length; i += 500) {
      await db(`/rest/v1/${table}`, { method: "POST", body: rows.slice(i, i + 500), prefer: "return=minimal" });
    }
  };

  // -- 1. Wipe everything this account owns (children cascade). -------------
  for (const table of [
    "workout_sessions", // → session exercises → sets
    "workout_plans", // → plan days → plan exercises
    "exercise_library", // the user's customs only (RLS + filter)
    "projects", // → tasks, logs
    "expenses",
    "expense_categories",
    "journal_entries",
    "body_metrics",
    "push_subscriptions",
  ]) {
    await db(`/rest/v1/${table}?user_id=eq.${uid}`, { method: "DELETE", prefer: "return=minimal" });
  }
  log("wiped previous demo data");

  // -- 2. Profile. ----------------------------------------------------------
  await db(`/rest/v1/user_profiles?id=eq.${uid}`, {
    method: "PATCH",
    prefer: "return=minimal",
    body: {
      display_name: DEMO_ACCOUNT.name,
      avatar_url: null,
      height_cm: 176,
      mascot: "rabbit",
      timezone: TZ,
      currency: "BDT",
      locale: "en",
      week_start: 0,
      settings: { reminderTime: "21:00" }, // targets fall back to the app defaults
    },
  });

  // -- 3. Expense categories (the six presets) + a year of spending. --------
  const cat = {};
  const categories = [
    ["Food", "var(--accent-mint)", "Utensils"],
    ["Transport", "var(--accent-blue)", "Bus"],
    ["Shopping", "var(--accent-purple)", "ShoppingBag"],
    ["Bills", "var(--accent-gold)", "ReceiptText"],
    ["Health", "var(--accent-orange)", "HeartPulse"],
    ["Other", "var(--accent-cyan)", "Sparkles"],
  ].map(([name, color, icon]) => {
    cat[name] = randomUUID();
    return { id: cat[name], user_id: uid, name, color, icon, is_preset: true };
  });
  await insert("expense_categories", categories);

  const expenses = [];
  const spend = (date, category, amount, note, hh) =>
    expenses.push({
      id: randomUUID(),
      user_id: uid,
      spent_at: date,
      amount: Math.max(10, round(amount, 10)),
      category_id: cat[category],
      note,
      created_at: at(date, hh, int(0, 59)),
    });

  for (const d of DATES) {
    const wd = weekday(d);
    const weekend = wd >= 4; // Fri/Sat is the Bangladeshi weekend
    if (chance(0.2)) spend(d, "Food", between(60, 150), pick(["Breakfast", "Paratha & tea", "Bakery run"]), 8);
    if (chance(0.38) || d === TODAY) spend(d, "Food", between(140, 260), pick(["Lunch", "Lunch & coffee", "Office canteen", "Chicken rice bowl"]), 13);
    if (chance(0.15) || d === TODAY) spend(d, "Food", between(110, 220), pick(["Coffee", "Iced latte", "Tea & snacks"]), 16);
    if (chance(weekend ? 0.1 : 0.03)) spend(d, "Food", between(450, 1000), pick(["Dinner with friends", "Biryani night", "Pizza with the team", "Family dinner out"]), 21);
    if (wd === 4) spend(d, "Food", between(500, 800), "Weekly groceries", 11);
    if (!weekend && chance(0.35)) spend(d, "Transport", between(90, 260), pick(["Pathao to office", "Uber", "CNG", "Bus pass top-up"]), 9);
    if (dayOfMonth(d) === 5) spend(d, "Bills", 1200, "Internet", 10);
    if (dayOfMonth(d) === 10) spend(d, "Bills", 499, "Mobile recharge", 10);
    if (dayOfMonth(d) === 15) spend(d, "Bills", between(1000, 1600), "Electricity", 10);
    if (dayOfMonth(d) === 20) spend(d, "Bills", 349, "Music streaming", 10);
    if (dayOfMonth(d) === 1) spend(d, "Health", 2000, "Gym membership", 7);
    if (chance(0.05)) spend(d, "Health", between(150, 600), pick(["Pharmacy", "Vitamins", "Protein powder"]), 18);
    if (chance(0.025)) spend(d, "Shopping", between(600, 2600), pick(["Running shoes", "Books", "T-shirts", "Desk lamp", "Headphones", "Backpack"]), 19);
    if (chance(0.025)) spend(d, "Other", between(300, 900), pick(["Gift for a friend", "Donation", "Haircut", "Movie tickets"]), 17);
  }
  await insert("expenses", expenses);
  log(`${expenses.length} expenses`);

  // -- 4. Workout: a full plan with targets, then a year of sessions. --------
  const library = await db(`/rest/v1/exercise_library?select=id,name&user_id=is.null`);
  const exId = Object.fromEntries(library.map((e) => [e.name, e.id]));

  // [name, sets, repMin, repMax, current working weight (kg) | null]
  const PLAN = [
    { label: "Push", focus: "Chest · Shoulders · Triceps", exercises: [
      ["Barbell Bench Press", 4, 5, 8, 72.5], ["Incline Dumbbell Press", 3, 8, 12, 26], ["Overhead Press", 3, 5, 8, 45],
      ["Lateral Raise", 3, 12, 20, 10], ["Tricep Pushdown", 3, 10, 15, 27.5]] },
    { label: "Pull", focus: "Back · Biceps", exercises: [
      ["Deadlift", 3, 3, 6, 130], ["Pull-Up", 3, 5, 12, null], ["Barbell Row", 3, 6, 10, 65],
      ["Face Pull", 3, 12, 20, 22.5], ["Barbell Curl", 3, 8, 12, 32.5]] },
    { label: "Legs", focus: "Quads · Hamstrings · Calves", exercises: [
      ["Back Squat", 4, 4, 8, 100], ["Romanian Deadlift", 3, 6, 10, 85], ["Leg Press", 3, 8, 15, 170],
      ["Leg Curl", 3, 10, 15, 45], ["Standing Calf Raise", 4, 12, 20, 70]] },
    { label: "Rest", focus: "Mobility & stretching", rest: true, exercises: [] },
    { label: "Upper", focus: "Chest · Back", exercises: [
      ["Dumbbell Bench Press", 3, 8, 12, 30], ["Lat Pulldown", 3, 8, 12, 60], ["Arnold Press", 3, 8, 12, 18],
      ["Seated Cable Row", 3, 8, 12, 60], ["Hammer Curl", 3, 8, 12, 16]] },
    { label: "Cardio", focus: "Run · Core", exercises: [
      ["Running", 1, null, null, null], ["Hanging Leg Raise", 3, 8, 15, null], ["Plank", 3, 30, 60, null],
      ["Russian Twist", 3, 15, 30, null]] },
    { label: "Rest", focus: "Recovery walk", rest: true, exercises: [] },
  ];
  const missing = PLAN.flatMap((p) => p.exercises.map((e) => e[0])).filter((n) => !exId[n]);
  if (missing.length) throw new Error(`Exercise catalogue is missing: ${missing.join(", ")} (is 0011 applied?)`);

  const planId = randomUUID();
  await insert("workout_plans", [{
    id: planId, user_id: uid, name: "Push · Pull · Legs", is_active: true,
    description: "Five training days, two recovery days. Progressive overload on the big lifts.",
  }]);
  const planDays = PLAN.map((p, weekdayIdx) => ({
    id: randomUUID(), user_id: uid, plan_id: planId, weekday: weekdayIdx,
    label: p.label, focus: p.focus, is_rest_day: Boolean(p.rest),
  }));
  await insert("workout_plan_days", planDays);
  await insert("workout_plan_exercises", PLAN.flatMap((p, w) => p.exercises.map(([name, sets, rmin, rmax, kg], i) => ({
    id: randomUUID(), user_id: uid, plan_day_id: planDays[w].id, exercise_id: exId[name], sort_order: i,
    target_sets: sets, target_reps_min: rmin, target_reps_max: rmax, target_weight: kg,
    rest_seconds: rmin !== null && rmin <= 8 ? 150 : 75, notes: null,
  }))));

  const SESSION_NOTES = [
    "Felt strong today.", "Short on sleep — kept it light.", "Great pump, good focus.", "Added 2.5kg, all reps clean.",
    "Gym was packed, supersetted the accessories.", "Form felt dialled in.", "Quick one before work.", "Back felt tight, went easy on hinges.",
  ];
  const sessions = [], sessionExercises = [], sets = [];
  for (const d of DATES) {
    if (d === TODAY) continue; // leave today open so a visitor can log it
    const w = weekday(d), day = PLAN[w], recent = ago(d) <= 21;
    const base = { user_id: uid, plan_day_id: planDays[w].id, session_date: d,
      plan_label_snapshot: day.label, plan_focus_snapshot: day.focus };
    const empty = { started_at: null, completed_at: null, duration_seconds: null, energy: null, note: null };

    if (day.rest) {
      if (chance(0.7)) sessions.push({ id: randomUUID(), ...base, ...empty, status: "rest" });
      continue;
    }
    const adherence = recent ? 1 : inSlump(d) ? 0.4 : 0.84;
    if (!chance(adherence)) {
      if (chance(0.55)) sessions.push({ id: randomUUID(), ...base, ...empty, status: "skipped" });
      continue;
    }

    const id = randomUUID();
    const startH = chance(0.6) ? int(18, 19) : int(6, 7);
    const duration = int(42, 78) * 60;
    const started = at(d, startH, int(0, 50));
    sessions.push({
      id, ...base, status: "completed",
      started_at: started,
      completed_at: new Date(Date.parse(started) + duration * 1000).toISOString(),
      duration_seconds: duration,
      energy: inSlump(d) ? int(2, 3) : int(3, 5),
      note: day.label === "Cardio" ? `${between(4, 7).toFixed(1)} km easy run.` : chance(0.22) ? pick(SESSION_NOTES) : null,
    });

    const strength = 0.8 + 0.2 * progressOf(d); // ~80% of today's working weights a year ago
    day.exercises.forEach(([name, nSets, rmin, rmax, kg], i) => {
      const seId = randomUUID();
      sessionExercises.push({ id: seId, user_id: uid, session_id: id, exercise_id: exId[name],
        exercise_name_snapshot: name, sort_order: i, target_sets: nSets, target_reps_min: rmin, target_reps_max: rmax });
      const weight = kg === null ? null : round(kg * strength * between(0.98, 1.02), kg >= 20 ? 2.5 : 1);
      for (let s = 1; s <= nSets; s++) {
        const reps = rmin === null ? null : Math.max(rmin - 1, int(rmin, rmax) - (s >= 3 ? int(0, 2) : 0));
        sets.push({ id: randomUUID(), user_id: uid, session_exercise_id: seId, set_number: s,
          weight_kg: weight, reps, rpe: rmin === null ? null : Math.min(10, round(6.5 + s * 0.5 + between(-0.5, 0.5), 0.5)),
          completed: true });
      }
    });
  }
  await insert("workout_sessions", sessions);
  await insert("workout_session_exercises", sessionExercises);
  await insert("workout_sets", sets);
  log(`${sessions.length} workout days (${sessions.filter((s) => s.status === "completed").length} completed), ${sets.length} sets`);

  // -- 5. Body metrics: a slow, noisy recomposition. -------------------------
  const metrics = DATES.filter((d) => ago(d) % 4 === 0 || (ago(d) <= 14 && ago(d) % 2 === 0)).map((d) => ({
    id: randomUUID(), user_id: uid, log_date: d,
    weight_kg: Number((79.8 - 3.6 * progressOf(d) + between(-0.35, 0.35)).toFixed(1)),
    body_fat_pct: Number((20.5 - 3.4 * progressOf(d) + between(-0.3, 0.3)).toFixed(1)),
  }));
  await insert("body_metrics", metrics);
  log(`${metrics.length} body-metric entries`);

  // -- 6. Journal: most days, mood nudged by training and the slump. --------
  const trained = new Set(sessions.filter((s) => s.status === "completed").map((s) => s.session_date));
  const JOURNAL = {
    5: ["Best day in a while — shipped a feature and hit a PR.", "Felt light and focused all day.", "Great run, great conversations. Grateful.", "Everything clicked today."],
    4: ["Solid day. Got the important thing done early.", "Good workout, calm evening.", "Productive morning, slow but nice afternoon.", "Read for an hour before bed — more of that."],
    3: ["Okay day. A bit scattered, but fine.", "Average energy. Kept the streak alive.", "Meetings ate the day; small wins only.", "Nothing special — steady."],
    2: ["Tired and behind on things.", "Slept badly, everything felt heavy.", "Skipped the gym and felt it.", "Too much screen time today."],
    1: ["Rough day. Tomorrow is a reset.", "Stressed out — need to slow down."],
  };
  const journal = [];
  for (const d of DATES) {
    if (d === TODAY) continue; // today's check-in is left for the visitor
    if (!chance(ago(d) <= 30 ? 0.9 : 0.72)) continue;
    const raw = 3.3 + 0.5 * progressOf(d) + (trained.has(d) ? 0.45 : 0) - (inSlump(d) ? 0.9 : 0) + between(-1, 1);
    const mood = Math.min(5, Math.max(1, Math.round(raw)));
    journal.push({ id: randomUUID(), user_id: uid, entry_date: d, mood,
      body: chance(0.85) ? pick(JOURNAL[mood]) : null, created_at: at(d, 22, int(0, 45)) });
  }
  await insert("journal_entries", journal);
  log(`${journal.length} journal entries`);

  // -- 7. Projects: every status, both progress models, real milestones. ----
  const COMMITS = [
    "Wired the dashboard to live data", "Refactored the data layer", "Fixed a timezone bug in streaks", "Polished the mobile layout",
    "Added loading skeletons", "Wrote tests for the edge cases", "Cleaned up the settings page", "Improved chart tooltips",
    "Shipped the export feature", "Reviewed and merged a PR", "Tuned performance on the overview", "Accessibility pass on forms",
    "Designed the empty states", "Hooked up error boundaries", "Prototyped the new flow", "Fixed a flaky test",
  ];
  const projects = [], tasks = [], logs = [];
  const commitDays = (fromAgo, toAgo, count) => {
    const pool = DATES.filter((d) => ago(d) <= fromAgo && ago(d) >= toAgo && !inSlump(d));
    const chosen = new Set();
    while (chosen.size < Math.min(count, pool.length)) chosen.add(pick(pool));
    return [...chosen].sort();
  };
  const addProject = (p, milestones = [], commits = []) => {
    const id = randomUUID();
    projects.push({
      id, user_id: uid, target_value: 100, target_unit: "%", current_value: 0, goals: null, idea: null,
      key_features: [], problems: [], logo_url: null, category: null, type: null, tags: [], target_date: null,
      description: null, ...p, created_at: at(p.start_date, 10),
    });
    milestones.forEach(([title, status, detail, doneAgo], i) => tasks.push({
      id: randomUUID(), user_id: uid, project_id: id, title, detail: detail ?? null, position: i,
      status, done: status === "completed", done_at: status === "completed" ? addDays(TODAY, -(doneAgo ?? 0)) : null,
      source: p.status === "planned" ? "ai" : "manual",
    }));
    commits.forEach(([date, note, amount]) => logs.push({
      id: randomUUID(), user_id: uid, project_id: id, log_date: date, progress_amount: amount ?? 0, note,
      created_at: at(date, 21),
    }));
    if (milestones.length) {
      const done = milestones.filter((m) => m[1] === "completed").length;
      projects.at(-1).current_value = Math.round((done / milestones.length) * 100);
    }
  };

  addProject({
    name: "Rabbit Verse", status: "ongoing", start_date: addDays(TODAY, -210), target_date: addDays(TODAY, 45),
    description: "A personal life OS — projects, training, money and mood in one place",
    tags: ["Full-stack", "Frontend"], category: "Software", type: "Personal app",
    goals: "Build the dashboard I actually want to open every day: one place for projects, training, spending and mood, with honest trends instead of vanity streaks.",
    idea: "A calm, dark PWA that turns four life areas into weekly, monthly and yearly trends, a GitHub-style heatmap and a rule-based coach that speaks up when something slips.",
    key_features: ["AI quick-add: one sentence in, structured logs out", "Targets with live off-track warnings", "A year heatmap across every section", "Workout plans → sessions → PR analytics", "Multi-user with RLS and an admin panel"],
    problems: ["Habit apps are siloed — no single view of a week", "Streak mechanics punish rest days", "Logging takes too many taps to stick"],
  }, [
    ["Auth + row-level security", "completed", "Email, Google and per-user RLS on every table.", 190],
    ["Dashboard shell + theming", "completed", "Sidebar, mobile nav, dark/light, Mood Mode.", 170],
    ["Expenses with categories & history", "completed", null, 128],
    ["Projects with milestones", "completed", "Checklist-driven progress and dated commits.", 100],
    ["AI quick-add parser", "completed", "Groq JSON mode → reviewable chips.", 60],
    ["Workout v2: plans, sessions, PRs", "in_progress", "Exercise library, plan builder, analytics engine."],
    ["Live session screen", "planned", "Log sets as you lift, with rest timers."],
    ["AI coach", "planned", "Weekly training feedback from the analytics engine."],
  ], commitDays(205, 0, 48).map((d) => [d, pick(COMMITS)]));

  addProject({
    name: "Mobile App MVP", status: "ongoing", start_date: addDays(TODAY, -42), target_date: addDays(TODAY, 12),
    description: "A React Native companion for quick logging on the go",
    tags: ["Mobile", "Full-stack"], category: "Software", type: "Side project",
    goals: "Ship a TestFlight build that can log an expense or a workout in under five seconds.",
  }, [
    ["Pick the stack & scaffold", "completed", "Expo + shared types with the web app.", 38],
    ["Auth against the same Supabase project", "completed", null, 30],
    ["Quick-log screen", "completed", null, 16],
    ["Offline queue + sync", "in_progress", "Writes survive a dead connection."],
    ["Push notifications", "planned"],
    ["App icon & splash", "planned"],
    ["TestFlight build", "planned"],
  ], commitDays(40, 1, 14).map((d) => [d, pick(COMMITS)]));

  const BOOKS = ["Atomic Habits", "Deep Work", "The Pragmatic Programmer", "Designing Data-Intensive Applications",
    "Thinking, Fast and Slow", "The Psychology of Money", "Clean Code", "Show Your Work!"];
  const bookDays = commitDays(320, 6, BOOKS.length);
  addProject({
    name: "Read 12 Books", status: "ongoing", start_date: addDays(TODAY, -330), target_date: addDays(TODAY, 32),
    description: "This year's reading goal", tags: ["Reading"], category: "Learning", type: "Habit",
    target_value: 12, target_unit: "books", current_value: BOOKS.length,
  }, [], bookDays.map((d, i) => [d, `Finished “${BOOKS[i]}”`, 1]));

  const lessonDays = commitDays(74, 1, 41);
  addProject({
    name: "Japanese — JLPT N5", status: "ongoing", start_date: addDays(TODAY, -75), target_date: addDays(TODAY, 30),
    description: "Daily lessons towards the N5 exam", tags: ["Language"], category: "Learning", type: "Course",
    target_value: 60, target_unit: "sessions", current_value: lessonDays.length,
  }, [], lessonDays.map((d, i) => [d, `Lesson ${i + 1}: ${pick(["hiragana drills", "katakana", "basic particles", "numbers & time", "listening practice", "kanji review", "verbs: ます form"])}`, 1]));

  addProject({
    name: "Portfolio Website v3", status: "completed", start_date: addDays(TODAY, -135), target_date: addDays(TODAY, -80),
    description: "Redesigned portfolio with case studies", tags: ["Frontend", "Design"], category: "Design", type: "Website",
  }, [
    ["Wireframes & content outline", "completed", null, 130],
    ["Design system & typography", "completed", null, 120],
    ["Case study pages", "completed", null, 108],
    ["Animations & polish", "completed", null, 96],
    ["Performance & SEO pass", "completed", "Lighthouse 98+ on every page.", 88],
    ["Launch", "completed", null, 82],
  ], commitDays(133, 81, 16).map((d) => [d, pick(COMMITS)]));

  addProject({
    name: "ML Research Paper", status: "planned", start_date: addDays(TODAY, 5), target_date: addDays(TODAY, 120),
    description: "Exploring small transformer models for on-device text classification",
    tags: ["ML/AI", "Data"], category: "Research", type: "Paper",
    idea: "Benchmark distilled transformer models against classic baselines for short-text classification on low-end phones.",
    key_features: ["Reproducible benchmark harness", "Latency + accuracy trade-off charts", "Open dataset and code"],
    problems: ["Most benchmarks assume server GPUs", "On-device latency is rarely reported"],
  }, [
    ["Literature review", "planned", "Collect 20 key papers and summarise each."],
    ["Dataset selection & cleaning", "planned"],
    ["Baseline experiments", "planned", "TF-IDF + logistic regression, fastText."],
    ["Transformer experiments", "planned", "DistilBERT, MiniLM, TinyBERT on device."],
    ["Write-up & submission", "planned"],
  ]);

  await insert("projects", projects);
  await insert("project_tasks", tasks);
  await insert("project_logs", logs);
  log(`${projects.length} projects, ${tasks.length} milestones, ${logs.length} progress logs`);

  // -- Summary --------------------------------------------------------------
  const byMonth = {};
  for (const e of expenses) byMonth[e.spent_at.slice(0, 7)] = (byMonth[e.spent_at.slice(0, 7)] ?? 0) + e.amount;
  log(`spend by month: ${Object.entries(byMonth).slice(-4).map(([m, v]) => `${m} ৳${v.toLocaleString()}`).join(" · ")}`);
  console.log(`\nDone. Sign in at /login with ${DEMO_ACCOUNT.email} / ${DEMO_ACCOUNT.password}`);
}

// `exitCode`, never `process.exit()`: on Windows, exiting while undici is still
// closing a keep-alive socket trips a libuv assertion and crashes the process.
main().catch((e) => {
  console.error(`\nDemo seed failed: ${e.message}`);
  process.exitCode = 1;
});
