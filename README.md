# QuizSprint

A full-stack timed quiz application: admins build quizzes, users take them against a countdown, get scored instantly, and land on a per-quiz leaderboard.

**Stack:** MongoDB + Mongoose · Express · React (Vite) · JWT auth

---

## Project structure

```
quiz-app/
├── server/                 # Express API
│   ├── server.js           # entry point — loads env, connects DB, starts listening
│   ├── scripts/seedAdmin.js
│   └── src/
│       ├── config/db.js
│       ├── models/         # User, Quiz, Attempt
│       ├── middleware/     # auth guards, centralized error handler
│       ├── controllers/    # one per resource
│       ├── routes/
│       └── utils/          # AppError, JWT signing, grading, serializers
│
└── client/                 # React (Vite) frontend
    └── src/
        ├── api/            # thin axios wrappers, one file per resource
        ├── context/        # AuthContext + useAuth hook
        ├── components/     # route guards, navbar, timer, shared primitives
        ├── pages/          # one file per route
        ├── styles/         # design tokens + shared component CSS
        └── utils/          # formatting, localStorage draft helpers
```

Backend follows a standard layered split (`routes` → `controllers` → `models`) so each layer has one job: routes wire up middleware and validation, controllers hold business logic, models hold schema and persistence rules. Frontend mirrors that with `api/` (the only place that knows about HTTP) feeding `pages/` (route-level state and data-fetching) which compose `components/` (presentation-only, reusable pieces).

---

## Setup

### Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod`, or a free MongoDB Atlas cluster)

### 1. Backend

```bash
cd server
cp .env.example .env        # then edit MONGO_URI / JWT_SECRET as needed
npm install
npm run dev                 # http://localhost:5000
```

Registration always creates a regular `user` account — there's no way to self-promote to admin through the API (see [Auth](#auth--roles) below). Provision the first admin with:

```bash
ADMIN_EMAIL=admin@quiz.app ADMIN_PASSWORD=changeme123 node scripts/seedAdmin.js
```

(Or promote an existing account by running it again with that account's email — it idempotently sets the role.)

### 2. Frontend

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

Vite proxies `/api/*` to `http://localhost:5000` in dev (see `client/vite.config.js`), so the two servers just need to both be running — no CORS configuration needed locally.

### 3. Try it out

1. Visit `http://localhost:5173/register` and create a regular account.
2. Log in as the seeded admin (separately, or in another browser profile) and create a quiz at `/admin/quizzes/new`.
3. Log back in as the regular user, take the quiz from the browse page, and check the leaderboard.

---

## Architecture decisions

### Auth & roles
- Access-token-only JWT (no refresh token), since that's all the brief called for. `requireAuth` middleware re-fetches the user from the DB on every request rather than trusting the JWT payload — a role change or account deletion takes effect on the very next request instead of waiting out the token's life.
- Registration can never create an admin account. Admins are provisioned via `scripts/seedAdmin.js`. This closes off the obvious self-escalation hole a "role" field in a signup form would otherwise open.
- `requireAdmin` is a separate, stackable guard (`requireAuth` → `requireAdmin`), not baked into `requireAuth` — keeps the two concerns (authenticated vs. authorized) independently testable and composable.

### The timer is server-anchored, not client-trusted
Starting a quiz creates an `Attempt` document with `status: 'in-progress'` and a `startedAt` timestamp — that record *is* the session. The client never invents its own countdown; it always asks the server "how much time is left," derived from `startedAt`. This one decision is what makes several edge cases fall out almost for free:

- **Refresh mid-quiz:** `POST /attempts/start` is idempotent per user+quiz — if there's already an in-progress attempt, it's returned as-is (same id, correctly reduced remaining time) instead of restarting the clock. The client also mirrors in-progress answers to `localStorage` keyed by attempt id, so a refresh recovers both the timer (from the server) and the typed answers (from local storage).
- **JWT expires mid-quiz:** a 401 anywhere triggers a clean logout (see `api/client.js`'s response interceptor), but the answer draft in localStorage survives it (it's keyed by attempt id, not by anything auth-related). Logging back in and reopening the same quiz resumes the same attempt with accurate remaining time.
- **Submitting after time's up:** never rejected. It's graded normally and flagged `wasLateSubmission` if it landed more than a few seconds past the limit (small grace for network latency). Rejecting it would destroy honest work for no real benefit — since this is a single-page form, taking longer doesn't give a test-taker any extra information they didn't already have.
- **Abandoned tabs:** if a user starts a quiz, walks away, and comes back well past the time limit, `startAttempt` detects the stale in-progress attempt, auto-finalizes it (graded on whatever answers it had — typically none), and starts a fresh attempt instead of leaving them stuck "resuming" a session with 0 seconds left forever.
- **Quiz deleted mid-attempt:** submission fails clearly (410 Gone) rather than crashing on a null quiz lookup. Deleting a quiz never cascades to delete past `Attempt` records — a user's history shouldn't disappear because a quiz was later removed.

### Single-page quiz form, not one-question-at-a-time
All questions render in one scrollable form with a sticky timer and a "jump to question" dot-nav. The alternative (one question per screen) needs its own state machine — current index, next/prev guards, and a decision about whether answers persist across screens — for no upside here: the scoring and timer logic don't care how questions are paginated, and a single-page form means one `answers` state object, one submit handler, and trivial refresh-recovery. The one real downside (losing track of progress in a long quiz) is offset by the jump-nav, which doubles as an at-a-glance "answered / unanswered" map.

### Scoring & leaderboard
- Grading is a pure, isolated function (`utils/gradeQuiz.js`) — no DB or Express types touch it, which made it straightforward to unit-test against partial submissions, fully empty submissions, and malformed answer references without spinning up a database.
- The leaderboard collapses each user to their **single best attempt** via one aggregation pipeline (`$sort` → `$group` → `$sort` again, since `$group` doesn't guarantee output order) — sorted by score, then time, then earliest submission as a final tiebreaker. Without the best-attempt collapse, someone could flood their own leaderboard rows by retaking a quiz repeatedly.
- That same query returns the viewer's own rank even when they're outside the top 10, so the results page can say "you placed #57" without a second round-trip.

### Error handling
Controllers use plain `try/catch` and call `next(err)`; a single centralized error-handling middleware (`middleware/errorHandler.js`) decides the response shape based on error type — Mongoose validation errors become field-level 400s, duplicate-key writes become 409s, bad ObjectIds become 400s, expired/invalid JWTs become 401s with a specific message, and only genuinely unexpected errors fall through to a generic 500 (which is also the only case that gets logged server-side as a real error).

### Visual design
The design leans on the app's actual subject — timed, scored competition — rather than generic dashboard styling: a cool "paper" background instead of the cream/dark-mode defaults, a single signal-amber accent reserved for anything time-critical, and a tabular monospace face for every number that represents a measurement (the countdown, scores, ranks, time taken), so they read like a stopwatch/scoreboard readout consistently throughout the app.

---

## Known limitations (intentional scope cuts)

- **Editing a live quiz** is a wholesale replace of its question set (matches how the admin form actually submits). If someone is actively mid-attempt on a quiz that gets edited at that exact moment, their submission may fail to match against the new question ids. Worth knowing, not worth engineering around for this project's scope.
- **No password reset / email verification** — out of scope for a portfolio auth flow; registration and login are the full surface area.
- **No pagination** on the quiz list or leaderboard — fine at this scale; flagged in code comments where it would start to matter.

## API reference

| Method & path | Auth | Purpose |
|---|---|---|
| `POST /api/auth/register` | — | Create a `user` account |
| `POST /api/auth/login` | — | Get an access token |
| `GET /api/auth/me` | user | Current account info |
| `GET /api/quizzes` | user | Browse/list (summaries only) |
| `GET /api/quizzes/:id` | user | Quiz detail (answer key included only for admins) |
| `POST /api/quizzes` | admin | Create a quiz |
| `PUT /api/quizzes/:id` | admin | Replace a quiz's content |
| `DELETE /api/quizzes/:id` | admin | Delete a quiz (attempts kept) |
| `POST /api/attempts/start` | user | Start or resume an attempt |
| `GET /api/attempts/:id` | user | Recover attempt state (in-progress or completed) |
| `POST /api/attempts/:id/submit` | user | Submit answers, get graded |
| `GET /api/leaderboard/:quizId` | user | Top 10 + viewer's own rank |
