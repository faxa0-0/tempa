# Admin — Results & Heatmap

## Route
`/interns/[internId]/results` → `src/app/(admin)/interns/[id]/results/page.tsx` (Client Component)

**The `[id]` in the URL is the intern's user UUID, not the session UUID.** The dashboard links here with the user UUID.

## API

### `GET /api/admin/sessions/[internId]`
Fetches the most recent session for that intern.

```ts
// Correct lookup — by internId, NOT session id
prisma.testSession.findFirst({
  where: { internId: id },
  orderBy: { createdAt: "desc" },
  include: {
    intern: true,
    sessionQuestions: { include: { question: true }, orderBy: { position: "asc" } },
    answers: { include: { question: true } },
  },
})
```

Also fetches:
- `cursorGroups` — `prisma.cursorEvent.groupBy({ by: ["questionId", "eventType"], _count: true })`
- `cursorEvents` — up to 5000 events ordered by `occurredAt`

### BigInt serialization (CRITICAL)
`CursorEvent.id` is `BigInt`. `cursorGroups._count` is also `BigInt` (Prisma 7 groupBy behavior). `NextResponse.json` will throw `"Do not know how to serialize a BigInt"` if you pass these directly.

**Always use a BigInt replacer:**
```ts
const json = JSON.stringify(data, (_, v) => typeof v === "bigint" ? Number(v) : v);
return new NextResponse(json, { headers: { "Content-Type": "application/json" } });
```

### `DELETE /api/admin/sessions/[internId]`
Resets the intern's latest session to `pending`, clears all answers and cursor events. Intern can then retake the test.

```ts
// Step 1: find session by internId (not session id)
const session = await prisma.testSession.findFirst({ where: { internId: id }, ... });
// Step 2: reset
await prisma.testSession.update({ where: { id: session.id }, data: { status: "pending", ... } });
await prisma.sessionQuestion.deleteMany({ where: { sessionId: session.id } });
await prisma.answer.deleteMany({ where: { sessionId: session.id } });
await prisma.cursorEvent.deleteMany({ where: { sessionId: session.id } });
```

Note: the results page calls DELETE with the intern's user UUID (from `useParams`), which is correct.

## UI layout

### Left panel (300px)
- **Score ring** — SVG circle, stroke color: green (100%), orange (85–99%), red (<85%)
- **Pass/fail chip**
- Stats: total time, mouse clicks, question returns
- **Track breakdown** — correct/total per track
- **Question grid** — numbered buttons, colored by correctness

### Right panel (flex: 1)
- Question preview with full text and all 4 options highlighted (correct=green, wrong selected=red)
- **Heatmap canvas overlay** — absolute-positioned over the question preview
- Navigation prev/next buttons
- Legend (clicks, activity, event count)

## Heatmap component
Canvas-based, renders on the client. Three layers:
1. **Heat blobs** — radial gradient per `move` event, radius 40px, low opacity
2. **Mouse path** — dashed polyline through all move events
3. **Click dots** — concentric circles per `click` event

Events are filtered by `questionId` of the currently selected question. The canvas dimensions match the question preview div (defaults: 760×480).

## Track palette
```ts
{ API: "#0077FF", gRPC: "#AA43C4", Mobile: "#00CC52", Web: "#E0A500" }
```
