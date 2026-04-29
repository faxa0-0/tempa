# Authentication & Authorization

## Overview
JWT-based auth stored in an httpOnly cookie `coin_session`. Two roles: `admin` and `intern`. No registration — only admins can create intern accounts.

## Stack
- `jose` — JWT sign/verify (not `jsonwebtoken`, which is Node-only)
- `bcryptjs` — password hashing (cost 12)
- Cookie name: `coin_session`, max-age 8 hours, httpOnly, SameSite=lax

## Key files
- `src/lib/auth.ts` — all auth helpers
- `src/middleware.ts` — route-level role enforcement
- `src/app/api/auth/login/route.ts` — POST, sets cookie
- `src/app/api/auth/logout/route.ts` — clears cookie
- `src/app/api/auth/me/route.ts` — returns `{ id, login, name, role, track }` for current session

## `SessionPayload` shape
```ts
{ id: string; login: string; name: string; role: "admin" | "intern"; track?: string | null }
```

## Auth helpers (`src/lib/auth.ts`)
| Function | Returns | Throws |
|---|---|---|
| `getSession()` | `SessionPayload \| null` | never |
| `requireSession()` | `SessionPayload` | `Error("Unauthorized")` |
| `requireAdmin()` | `SessionPayload` | `Error("Forbidden")` if not admin |
| `requireIntern()` | `SessionPayload` | `Error("Forbidden")` if not intern |

Always call the appropriate `require*()` at the top of every API route handler before touching the DB.

## Middleware (`src/middleware.ts`)
Runs on all routes except `_next/static`, `_next/image`, `favicon.ico`, and `/api/auth/*`.

| Path prefix | Allowed role |
|---|---|
| `/start`, `/test`, `/result` | `intern` only |
| `/dashboard`, `/interns`, `/questions`, `/settings` | `admin` only |
| `/login`, `/api/auth/login` | public |
| API routes under `/api/admin/*` | not protected by middleware — protected inside the handler via `requireAdmin()` |

Unauthenticated → redirect `/login`. Wrong role → redirect `/` (which re-routes to role home) or `/start`.

## Login flow
1. POST `/api/auth/login` with `{ login, password }`
2. Server finds user by login, compares bcrypt hash
3. Signs JWT, sets `coin_session` cookie
4. Client redirects based on `role`: admin → `/`, intern → `/`
5. `src/app/page.tsx` reads session server-side and redirects: admin → `/dashboard`, intern → `/start`
