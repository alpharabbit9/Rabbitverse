<div align="center">

<img src="public/mascot/run.webp" alt="The Rabbit Verse rabbit, running in a blue hoodie" width="150">

# Rabbit Verse

**See your life. Not just live it.**

One calm place for your projects, workouts, spending and mood,<br>
with an AI that does the typing and a rabbit that reacts to how your day is going.

[![CI](https://github.com/alpharabbit9/Rabbitverse/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/alpharabbit9/Rabbitverse/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e?logo=supabase&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)

### [Open the live app →](https://rabbitverse.vercel.app)

No sign-up needed: choose the demo account on the login page.

</div>

![Overview: greeting, streak, targets that need attention, and the running rabbit](docs/screenshots/overview.webp)

## What it does

Most trackers cover one part of life. Rabbit Verse puts four side by side and turns them into one
**Life Score**, so you can see what is going well and what needs a push.

| | Section | What you get |
| --- | --- | --- |
| 🚀 | **Projects** | An idea in plain words becomes a plan with features and milestones. Add a cover image, log updates, watch progress. |
| 🏋️ | **Workout** | A weekly plan, done/rest tracking, training volume, body weight and BMI. |
| 💸 | **Expenses** | Quick logging, your own categories, monthly history, and weekly or monthly caps that warn you. |
| 🧠 | **Mental Health** | A 1–5 mood check-in, a private journal, and a mood trend. |

## A look around

### Your life as a small planet

Each moon is one area of your life. The better it is going, the bigger and brighter it gets, and
"Best next move" suggests one thing to do now.

![A 3D planet with four moons, the Life Score and the best next move](docs/screenshots/verse.webp)

### Say it in one sentence

Type or speak something like *"spent 450 on lunch, did legs, feeling good 4/5"*. The AI sorts it into the
right sections, and you check it before anything is saved.

![Log Activity, with the AI text box above the manual forms](docs/screenshots/log-activity.webp)

### Turn an idea into a project

One sentence is enough. The AI drafts a summary, the problem, features and milestones, and you edit or
approve them.

| Describe it | Track it |
| --- | --- |
| ![Create project form](docs/screenshots/create-project.webp) | ![Project page with progress, milestones and dates](docs/screenshots/project-detail.webp) |

### Every section

| Projects | Workout |
| --- | --- |
| ![Project cards with progress rings](docs/screenshots/projects.webp) | ![Workout dashboard](docs/screenshots/workout.webp) |
| **Expenses** | **Mental Health** |
| ![Spending trend and categories](docs/screenshots/expenses.webp) | ![Mood trend and journal](docs/screenshots/mental-health.webp) |

### On your phone

Rabbit Verse is a PWA, so you can add it to your home screen and use it like an app.

![Overview, Projects, Workout and Expenses on a phone](docs/screenshots/phones.webp)

### Dark, light, and a rabbit under the moon

| Light theme | The end of the page |
| --- | --- |
| ![Overview in the light theme](docs/screenshots/overview-light.webp) | ![Activity heatmap above the rabbit watching the moon](docs/screenshots/moon.webp) |

<sub>Screenshots use the app's built-in sample data.</sub>

## Meet the rabbit

The rabbit's pose tells you how the day is going before you read a number.

| <img src="public/mascot/run.webp" height="110" alt="Running"> | <img src="public/mascot/front.webp" height="110" alt="Standing"> | <img src="public/mascot/sit.webp" height="110" alt="Sitting"> | <img src="public/mascot/tired.webp" height="110" alt="Tired"> | <img src="public/mascot/gaze.webp" height="110" alt="Watching the moon"> |
| :---: | :---: | :---: | :---: | :---: |
| A strong day | Some progress | Nothing logged yet | A target slipped | End of the page |

You can pick a fox, wolf, owl, cat or dragon instead. All movement respects your device's
reduced-motion setting, and the background can be switched off in Settings.

## Also inside

- **Streaks and a yearly heatmap**, counted in your own timezone.
- **Honest records:** you can log today and yesterday; older days are locked to new entries.
- **Your data stays yours:** every row is protected by Row-Level Security, and you can export everything as JSON or CSV.
- **Admin panel** for the owner: accounts, invites, sign-up mode and an audit log. It shows counts, never anyone's content.
- **Works without AI:** if the AI is busy or not set up, a built-in parser takes over.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/alpharabbit9/Rabbitverse.git
cd Rabbitverse
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With no keys set, the app runs on sample data, so you
can explore every screen without a database.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm run start` | Build and serve the production version |
| `npm test` | Run the unit tests (Vitest) |
| `npm run lint` | Run ESLint |
| `npm run demo:seed` | **Reset** the shared demo account to fresh sample data |

### Use real accounts and data

1. Create a free [Supabase](https://supabase.com) project and follow [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).
   Run **every** file in [`supabase/migrations`](supabase/migrations), in number order.
2. Copy `.env.local.example` to `.env.local` and fill in what you need:

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sign-in and saved data |
| `NEXT_PUBLIC_SITE_URL` | Correct redirects after Google sign-in |
| `GROQ_API_KEY` | AI logging, project planning and voice ([free key](https://console.groq.com/keys)) |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin changes. It bypasses all row security: keep it server-only, never `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Push reminders |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | AI rate limits. Set these before opening sign-up to the public |

### Deploy

Import the repo in [Vercel](https://vercel.com/new) and add the same variables under **Settings →
Environment Variables**. Then add your live URL to the redirect lists in Supabase and Google
([setup guide, step 3](SUPABASE_SETUP.md)).

## How it is built

```mermaid
flowchart LR
  U[Browser / PWA] --> N[Next.js 16 on Vercel]
  N -->|your session, RLS| S[(Supabase<br>Postgres · Auth · Storage)]
  N -->|text and voice| G[Groq AI]
  N -.->|rate limits| R[(Upstash Redis)]
```

| Layer | Tools |
| --- | --- |
| App | Next.js 16 (App Router, Server Actions), React 19, TypeScript, Zod |
| Interface | Tailwind CSS 4, Motion, Recharts, Three.js with React Three Fiber |
| Data | Supabase: Postgres, Auth, Storage, Row-Level Security |
| AI | Groq: `gpt-oss-120b` with a smaller fallback model, Whisper for voice |
| Quality | Vitest, ESLint, and GitHub Actions on every push to `main` and every pull request |

```text
src/app          pages, server actions and API routes
src/components   interface: mascot, scene, three, charts, projects…
src/lib          logic with tests: dates, life score, targets, AI, data access
supabase         database migrations and the reminders function
```

## What's next

- [ ] Live workout session screen and workout history
- [ ] AI Coach
- [ ] Turn on push reminders in production

Progress is tracked in [`PROJECT_STATUS.md`](PROJECT_STATUS.md), and the visual rules live in
[`design.md`](design.md). **Contributing?** Read [`AGENTS.md`](AGENTS.md) first: this version of Next.js
differs from older ones.
