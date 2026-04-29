# Database & Prisma Setup

## Stack
- PostgreSQL (local, default `localhost:5432`)
- **Prisma 7** — breaking changes from Prisma 5/6, see below
- `@prisma/adapter-pg` + `pg` — required driver adapter in Prisma 7

## Critical Prisma 7 differences

### Import path
```ts
// CORRECT
import { PrismaClient } from "@/generated/prisma/client";
// WRONG — no index.ts barrel in generated output
import { PrismaClient } from "@/generated/prisma";
```

### Constructor requires adapter
```ts
// CORRECT
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });
// WRONG — zero-arg constructor is a TypeScript error in Prisma 7
const prisma = new PrismaClient();
```

### `groupBy` returns BigInt for `_count`
`prisma.model.groupBy({ _count: true })` returns `_count` as `BigInt`. `JSON.stringify` / `NextResponse.json` will throw `"Do not know how to serialize a BigInt"`. Always convert before sending:
```ts
const json = JSON.stringify(data, (_, v) => typeof v === "bigint" ? Number(v) : v);
return new NextResponse(json, { headers: { "Content-Type": "application/json" } });
```

### CursorEvent `id` is BigInt
`CursorEvent.id` uses `BigInt @id @default(autoincrement())` for performance. Never serialize it directly — use the replacer above or omit the `id` field.

## Singleton client (`src/lib/db.ts`)
```ts
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma: ReturnType<typeof createClient> };
export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

## Generator config (`prisma/schema.prisma`)
```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}
```

## Schema overview

### Enums
| Enum | Values |
|---|---|
| `Role` | `admin`, `intern` |
| `Track` | `API`, `gRPC`, `Mobile`, `Web` |
| `SessionStatus` | `pending`, `in_progress`, `completed`, `expired` |
| `CursorEventType` | `move`, `click` |

### Models
| Model | Table | Purpose |
|---|---|---|
| `User` | `users` | Both admins and interns |
| `Question` | `questions` | MCQ question bank |
| `TestConfig` | `test_config` | Singleton row (id=1), global settings |
| `TestSession` | `test_sessions` | One attempt per intern |
| `SessionQuestion` | `session_questions` | Which questions were given in a session (randomized) |
| `Answer` | `answers` | Intern's answer to each question |
| `CursorEvent` | `cursor_events` | Mouse move/click events for heatmap |

### Key field notes
- `TestConfig` is always fetched/upserted with `id: 1`
- `SessionQuestion.position` is 1-indexed
- `Answer.timeSpentSec` tracks how long the intern spent on that question
- `CursorEvent.x` and `y` are viewport pixels at time of event

## Scripts
```bash
npm run db:generate   # regenerate Prisma client after schema change
npm run db:migrate    # apply migrations (creates migration files)
npm run db:push       # push schema without migration file (prototype only)
npm run db:seed       # seed admin + 4 interns + 32 questions
```

## Seed (`prisma/seed.ts`)
Must have `import "dotenv/config"` at the top (Prisma 7 does not auto-load `.env` in seed scripts). Uses the same `PrismaPg` adapter pattern as `src/lib/db.ts`.

Seeds:
- 1 admin: `admin / admin123`
- 4 interns: `ivan.petrov`, `maria.sokolova`, `alexey.kuznetsov`, `darya.ivanova` — all `intern123`
- 32 questions: 10 API, 6 gRPC, 8 Mobile, 8 Web

## Environment
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/coin_assessment?schema=public"
JWT_SECRET="coin-assessment-super-secret-key-change-in-production"
```
