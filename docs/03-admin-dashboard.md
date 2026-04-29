# Admin — Dashboard

## Route
`/dashboard` → `src/app/(admin)/dashboard/page.tsx` (Server Component)

## Purpose
Entry point for admins. Shows all interns in a table with their latest session status, score, and time. Links to individual results.

## Data fetching
Server-side, uses `prisma` directly (Server Component — no API call).

```ts
const interns = await prisma.user.findMany({
  where: { role: "intern" },
  orderBy: { createdAt: "desc" },
  include: {
    sessions: {
      orderBy: { createdAt: "desc" },
      take: 1,
    },
  },
});
```

Each intern has `sessions[0]` as their latest session (may be undefined if never started).

## Stats cards (top of page)
- Total interns
- Completed sessions
- Passed (scorePct === 100)
- Average score (across completed sessions)

## Table columns
| Column | Source |
|---|---|
| Name + login | `user.name`, `user.login` |
| Track | `user.track` displayed as colored chip |
| Status | `session.status` as `<StatusChip>` |
| Score | `session.scorePct` (shown as `—` if no session) |
| Time | `session.totalTimeSec` formatted as `m:ss` |
| Actions | Link to `/interns/[user.id]/results` |

## StatusChip colors
| Status | Color |
|---|---|
| `pending` | gray |
| `in_progress` | blue |
| `completed` | green if score=100, orange otherwise |
| `expired` | red |
| no session | gray "Не начал" |

## Navigation
- "Добавить стажёра" button → `/interns/create`
- Row click / "Результаты" button → `/interns/[internId]/results`

## Important
The results link uses the **intern's user UUID** (`user.id`), not the session UUID. The sessions API (`/api/admin/sessions/[id]`) also expects the intern's user UUID and does `findFirst({ where: { internId: id } })`.
