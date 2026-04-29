# Admin — Test Settings

## Route
`/settings` → `src/app/(admin)/settings/page.tsx` (Client Component)

## Purpose
Configure global test parameters. Settings apply to all future test sessions. Existing in-progress sessions are unaffected.

## Settings model (`TestConfig`, always id=1)
| Field | Type | Default | Description |
|---|---|---|---|
| `timeLimitMinutes` | Int | 30 | Total test duration |
| `passingScorePct` | Int | 100 | Minimum score to pass (currently always shown as 100% in UI) |
| `poolApi` | Int | 5 | Questions drawn from API track |
| `poolGrpc` | Int | 3 | Questions drawn from gRPC track |
| `poolMobile` | Int | 4 | Questions drawn from Mobile track |
| `poolWeb` | Int | 4 | Questions drawn from Web track |
| `cursorTracking` | Boolean | true | Enable cursor/click event recording |
| `trackTimePerQuestion` | Boolean | true | Track time spent per question |
| `allowNavigation` | Boolean | true | Allow jumping between questions |
| `copyProtection` | Boolean | false | Disable text selection (not fully implemented) |

## UI controls
- **Time limit** — range slider (10–120 min, step 5)
- **Questions per track** — number inputs for each of the 4 tracks
- **Feature toggles** — toggle switches for the 4 boolean flags
- "Сохранить настройки" button — saves all at once

## API routes

### `GET /api/admin/settings`
```
Response: TestConfig (full row, no password fields)
```
Used by the settings page to load current values. Also previously used by intern start page — **do not** use this from intern routes (403). Use `/api/intern/config` instead.

### `PUT /api/admin/settings`
```
Body: Partial<TestConfig fields>
Response 200: updated TestConfig
```
Uses `prisma.testConfig.upsert({ where: { id: 1 }, ... })` — creates the singleton row if missing.

## Intern config endpoint
Interns fetch test parameters from `GET /api/intern/config` (requires intern session), which returns only:
```ts
{ timeLimitMinutes: number; totalQuestions: number }
```
`totalQuestions = poolApi + poolGrpc + poolMobile + poolWeb`.

Do NOT expose the full settings or question counts per track to interns.
