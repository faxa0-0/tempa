# Intern — Test Flow

## Routes
| Route | File | Description |
|---|---|---|
| `/start` | `src/app/(intern)/start/page.tsx` | Pre-test info screen |
| `/test` | `src/app/(intern)/test/page.tsx` | Active test |
| `/result` | `src/app/(intern)/result/page.tsx` | Post-test score screen |

## Session lifecycle
```
pending → in_progress → completed
                      ↘ expired (timer runs out server-side)
```

Intern can only be in one state at a time. The start page checks session status and redirects accordingly:
- `completed` → `/result`
- `in_progress` → `/test`
- `pending` or no session → stay on `/start`

## Start page (`/start`)
Fetches:
- `GET /api/intern/session` — current session status
- `GET /api/intern/config` — `{ timeLimitMinutes, totalQuestions }`
- `GET /api/auth/me` — intern's name and track

Shows: question count, time limit, rules, Start button.

On "Старт": `POST /api/intern/session` → creates session with randomized questions → redirects to `/test`.

## Session creation (`POST /api/intern/session`)
- Reads `TestConfig` pool sizes
- Randomly samples questions from each track (no repeats)
- Creates `TestSession` with `status: "in_progress"`, `startedAt: now()`, `expiresAt: now() + timeLimitMinutes`
- Creates `SessionQuestion` records with 1-indexed `position`
- Returns `409` if session already `in_progress` (client redirects to `/test`)

## Test page (`/test`)
Client Component. State:
- `questions` — array of `SessionQuestion` with embedded `Question`
- `answers` — `Map<questionId, { selectedIdx, isFlagged }>`
- `currentIdx` — which question is shown (0-indexed)
- `timeLeft` — seconds remaining, decremented by `setInterval`
- `showConfirm` — controls the completion confirmation modal
- `completing` — prevents double-submit

### Timer
Computed from `session.expiresAt` on load (not just `timeLimitMinutes`) so refresh doesn't reset the clock.
When `timeLeft <= 0` the test auto-submits by calling `doComplete()`.

### Answer submission
Each answer is saved immediately on selection:
```
POST /api/intern/answer
Body: { questionId, selectedIdx }
```
Server updates or creates `Answer` record, calculates `isCorrect`, increments `timeSpentSec` from the per-question timer.

### Question flagging
`PATCH /api/intern/answer` with `{ questionId, isFlagged: boolean }` — marks question for review without changing selected answer.

### Completion flow
1. Intern clicks "Завершить"
2. `handleComplete()` checks for unanswered questions
3. If any unanswered → shows `ConfirmCompleteModal` with stats
4. Intern confirms → `doComplete()` called
5. `POST /api/intern/complete` → server calculates final score, sets `status: "completed"`, records `totalTimeSec`, `mouseClicks`, `questionReturns`, `scorePct`
6. Redirect to `/result`

### `ConfirmCompleteModal`
Custom modal (no browser `confirm()`). Shows:
- Answered count / Skipped count / Total
- Orange warning banner if any unanswered
- Cancel + Завершить (danger style) buttons

### Question navigator
Grid of numbered buttons on the right sidebar. Colors:
- Blue border — current question
- Green — answered
- Orange — flagged
- Gray — unanswered

## Result page (`/result`)
Fetches `GET /api/intern/result` → session data with answers.
Shows: score ring, pass/fail, track breakdown, time spent, logout button.

## API routes (intern)
| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/intern/session` | Get current session |
| `POST` | `/api/intern/session` | Start new session (randomizes questions) |
| `GET` | `/api/intern/config` | Get `{ timeLimitMinutes, totalQuestions }` |
| `POST` | `/api/intern/answer` | Save answer for a question |
| `PATCH` | `/api/intern/answer` | Toggle flag on a question |
| `POST` | `/api/intern/complete` | Finalize test, compute score |
| `GET` | `/api/intern/result` | Get completed session data for result page |
| `GET` | `/api/auth/me` | Get current intern's name/track |
