# AaharaGuide🌿

**Track your tiffin simply. Fuel your training daily.**

A mobile-first calorie and protein tracker built for South Indian food. It shows one daily band per metric instead of a single "target" number, lets you log 79 dishes in English or Kannada, keeps your history on a month calendar with a streak, and — when you're short — suggests what to eat next from its own list.

## Features

- **Band-first daily targets** — maintenance comes from Mifflin–St Jeor BMR × your activity level (5 levels, ×1.2–×1.9), a ±300–500 kcal calorie band by goal, and a 1–2 g/kg protein band. You hit the band; there is no midpoint to chase.
- **79 South Indian dishes** — per-serving kcal and protein, searchable by English or Kannada keywords (`huli`, `khara bath`, `ragi mudde`, …), plus your own custom foods and one-tap recent chips.
- **Close-the-gap suggestions** — when protein or calories are short, 2–3 dishes from the list that fit what's left (never past the top of the band), with quantity, macros, and one-tap add.
- **Veg-only filter** — tagged from the food list (eggs count non-veg), saved on your profile, and applied to suggestions, search, popular picks and recents.
- **History, streak and calendar** — a month calendar of goal-met days, day detail, streak (today not yet met falls back to yesterday), and copy-yesterday.
- **Weight log** — entries with an inline sparkline; you can use your latest weight in your profile.
- **Sign in + cloud sync** — email/password accounts, data stored server-side, cached locally and written through; per-day target snapshots so past days don't move when your plan changes.
- **Celebration** — a small animation the first time a day lands both bands.

## Tech stack

- React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui (Radix), lucide-react icons
- Hono server (`server.tsx` + `custom-routes.ts`) on Bun, Prisma 7 + SQLite (libSQL adapter)
- `@shogo-ai/sdk` for generated CRUD routes and auth helpers

## Getting started

Requirements: [Bun](https://bun.sh). No external services needed.

```bash
bun install
bun run generate     # generate routes, types, hooks and the API client from prisma/schema.prisma
bun run db:push      # create prisma/dev.db with the schema
bun run dev:full     # Vite client + API server on :3001
```

Production-style run:

```bash
bun run build
bun run start        # serves dist/ and /api on http://localhost:3001
```

Optional environment variables: `DATABASE_URL` (defaults to `file:./dev.db`), `PORT` (defaults to `3001`).

## How the numbers work

- **BMR** — Mifflin–St Jeor: `10 × kg + 6.25 × cm − 5 × age + 5` (male) / `− 161` (female)
- **Maintenance** — BMR × activity factor: Sedentary 1.2 · Light 1.375 · Moderate 1.55 · Active 1.725 · Very active 1.9
- **Calorie band** — weight loss: maintenance − 500 to − 300 kcal; weight gain: +300 to +500 kcal
- **Protein band** — 1–2 g per kg body weight
- A day counts as **met** when both calories and protein land in their bands.

## Project layout

```
src/App.tsx               main screen and state wiring
src/components/           UI — GoalSummary, AddFoodForm, GapSuggestions, MonthCalendar, …
src/lib/nutrition.ts      BMR, activity levels, bands, profile validation
src/lib/foods.ts          79 foods, Kannada keywords, diet tagging, search
src/lib/suggestions.ts    gap → food suggestions (pure, unit-testable)
src/lib/history.ts        day totals, goal evaluation, streak, calendar
src/lib/storage.ts        local cache + server sync
src/lib/auth.tsx          sign-in / sign-up session handling
custom-routes.ts          /api/auth/* and /api/me/* routes
prisma/schema.prisma      Profile, LogDay, WeightEntry, CustomFood, …
```

## Data and privacy

- Accounts are email + password; passwords are hashed with argon2id, session tokens are stored hashed with a 30-day expiry.
- All data lives in the app's own SQLite database; nothing is sent to third parties.

## License

Apache-2.0 — see `LICENSE`.
