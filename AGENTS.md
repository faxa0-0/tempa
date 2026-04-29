# Coin Assessment — Agent Instructions

## REQUIRED: Read all docs before any action

Before writing any code, running any command, or answering any question about this project, read every file in `docs/` in order:

1. `docs/01-auth.md` — JWT auth, roles, middleware, cookie setup
2. `docs/02-database.md` — Prisma 7 breaking changes, BigInt gotchas, schema overview
3. `docs/03-admin-dashboard.md` — Dashboard page, intern table, session links
4. `docs/04-admin-interns.md` — Creating and deleting intern accounts
5. `docs/05-admin-questions.md` — Question bank CRUD
6. `docs/06-admin-settings.md` — Test config, pool sizes, feature flags
7. `docs/07-admin-results.md` — Results page, heatmap, BigInt serialization fix
8. `docs/08-intern-test.md` — Full test flow, timer, answers, completion modal
9. `docs/09-cursor-tracking.md` — Mouse event batching, sampling, storage
10. `docs/10-design-system.md` — CSS tokens, utility classes, Icon component

These docs encode non-obvious constraints and past bugs. Skipping them will cause you to repeat mistakes that are already fixed.

---

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

---

## Quick reference: most critical rules

- **Prisma import**: `from "@/generated/prisma/client"` — not `@/generated/prisma`
- **Prisma constructor**: always pass `{ adapter }` — zero-arg constructor is a TS error
- **BigInt**: `groupBy._count` and `CursorEvent.id` are BigInt — use JSON replacer before serializing
- **Session API `[id]`**: the URL param is the intern's **user UUID**, not a session UUID — look up with `findFirst({ where: { internId: id } })`
- **Intern config**: interns fetch `/api/intern/config`, not `/api/admin/settings` (which returns 403 for interns)
- **Sticky layout**: admin layout needs `height:100vh; overflow:hidden` on the outer div and `overflow:auto` on `<main>` — do not remove this
