# Admin — Intern Management

## Routes
| Route | File | Purpose |
|---|---|---|
| `/interns/create` | `src/app/(admin)/interns/create/page.tsx` | Create new intern account |
| `DELETE /api/admin/interns/[id]` | `src/app/api/admin/interns/[id]/route.ts` | Delete intern and cascade all their data |

## Create intern (`/interns/create`)
Client Component. Form fields:
- **ФИО** (full name) — auto-generates login on blur via transliteration
- **Логин** — editable, must be unique
- **Трек** — select: API / gRPC / Mobile / Web
- **Пароль** — shown in plaintext with "copy" button; generator produces random 10-char password
- **Повторите пароль** — confirmation field

### Auto-login generation
Transliterates Russian name to Latin, formats as `firstname.lastname` (lowercase). Example: "Иван Петров" → `ivan.petrov`.

### API call
`POST /api/admin/interns` with `{ name, login, track, password }`.

Server hashes password with `bcrypt.hash(password, 12)`, creates `User` record with `role: "intern"`.

### After creation
Redirects to `/dashboard`.

## Delete intern
`DELETE /api/admin/interns/[id]` where `[id]` is the intern's user UUID.

Cascades automatically via Prisma schema (`onDelete: Cascade` on all relations from `User`), so all sessions, answers, and cursor events are deleted.

## API routes

### `POST /api/admin/interns`
```
Body: { name: string; login: string; track: "API"|"gRPC"|"Mobile"|"Web"; password: string }
Response 200: { id: string }
Response 409: { error: "Логин занят" }
```

### `DELETE /api/admin/interns/[id]`
```
Param: [id] = intern's user UUID
Response 200: { ok: true }
Response 404: { error: "Не найдено" }
```

## Session reset (separate from delete)
To reset an intern's test attempt without deleting the intern account, use `DELETE /api/admin/sessions/[internId]`. This resets the session to `pending` and clears all answers and cursor events. See `docs/07-admin-results.md`.
