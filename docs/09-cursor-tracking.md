# Cursor Tracking

## Purpose
Record mouse movement and clicks during the test for admin analysis. Stored as `CursorEvent` records, visualized as a heatmap on the results page.

## Event types
| Type | When |
|---|---|
| `move` | Sampled every 5th `mousemove` event |
| `click` | Every `mousedown` event |

## Client-side collection (`src/app/(intern)/test/page.tsx`)
```ts
// Sampling counter
let moveCounter = 0;

document.addEventListener("mousemove", (e) => {
  moveCounter++;
  if (moveCounter % 5 !== 0) return;   // sample every 5th
  pendingEvents.push({ questionId, eventType: "move", x: e.clientX, y: e.clientY });
});

document.addEventListener("mousedown", (e) => {
  pendingEvents.push({ questionId, eventType: "click", x: e.clientX, y: e.clientY });
});
```

Events are tagged with the **currently visible** `questionId` at the time of the event.

## Batching
Events are flushed every **3 seconds** via `setInterval`. The flush sends a single POST with all pending events and clears the local queue:
```ts
POST /api/intern/cursor
Body: { events: Array<{ questionId, eventType, x, y }> }
```

On test completion or unmount, remaining events are flushed immediately with `navigator.sendBeacon` (fire-and-forget, survives page unload).

## Server storage (`POST /api/intern/cursor`)
Requires active `in_progress` session. Uses `prisma.cursorEvent.createMany` for bulk insert.

`CursorEvent.id` is `BigInt @id @default(autoincrement())` — chosen for high-volume insert performance. Never serialize this `id` directly to JSON (see `docs/02-database.md`).

## Coordinates
`x` and `y` are **viewport pixels** (`event.clientX`, `event.clientY`), not page pixels. The heatmap canvas renders at the same viewport dimensions, so coordinates align correctly as long as the admin views results on a similar screen size.

There is no coordinate normalization. If the intern's screen resolution differs significantly from the admin's, heatmap positions may be offset relative to the displayed question content.

## Data volume
- Typical session: hundreds to low-thousands of events
- API cap: 5000 events returned per session (`take: 5000` in `GET /api/admin/sessions/[id]`)
- DB has an index on `(sessionId, questionId)` for fast per-question queries

## Admin visualization
See `docs/07-admin-results.md` — Heatmap component section.

## Disabling tracking
`TestConfig.cursorTracking` flag. If false, the client should skip attaching event listeners. Currently the flag is saved but the client-side check is not implemented — events are always recorded.
