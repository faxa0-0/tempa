# Admin — Question Bank

## Route
`/questions` → `src/app/(admin)/questions/page.tsx` (Client Component)

## Purpose
CRUD interface for the MCQ question bank. Questions are grouped by track. Each question has 4 options with exactly one correct answer.

## Data model
```ts
{
  id: string;          // UUID
  track: "API" | "gRPC" | "Mobile" | "Web";
  text: string;        // question body
  options: string[];   // JSON array, always length 4
  correctIdx: number;  // 0–3, index into options[]
}
```

`options` is stored as a `Json` field in Postgres. Prisma returns it as `unknown` — cast to `string[]` on use.

## UI structure
- Track filter rail at top: All / API / gRPC / Mobile / Web
- Question list filtered by selected track
- Each question row shows: track chip, question text (truncated), correct answer label, edit/delete buttons
- "Добавить вопрос" button opens `QuestionModal` in create mode

## QuestionModal
Used for both create and edit. Fields:
- Track selector (4 chips)
- Question text textarea
- 4 option inputs (A/B/C/D)
- Correct answer selector (radio on the option row)

## API routes

### `GET /api/admin/questions`
```
Query: ?track=API (optional filter)
Response: Question[]
```

### `POST /api/admin/questions`
```
Body: { track, text, options: string[4], correctIdx: number }
Response 200: Question
```

### `PUT /api/admin/questions/[id]`
```
Body: { track, text, options: string[4], correctIdx: number }
Response 200: Question
```

### `DELETE /api/admin/questions/[id]`
```
Response 200: { ok: true }
```

## Question pool vs bank
The question bank holds all available questions. The **pool** (how many to include per track) is configured in Settings (`TestConfig.poolApi`, `poolGrpc`, `poolMobile`, `poolWeb`). When an intern starts a test, questions are randomly sampled from the bank per track according to these pool sizes.

## Constraints
- `correctIdx` must be 0–3
- `options` must have exactly 4 non-empty strings
- Deleting a question that is referenced by an existing session will cascade-delete `SessionQuestion`, `Answer`, and `CursorEvent` records for that question (via `onDelete: Cascade` in schema)
