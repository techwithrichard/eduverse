# Eduverse Code

Institutional Learning Management System for K-12 schools, districts, and coding academies.

## Monorepo structure

- **apps/web** — Next.js 14 (App Router), main student/teacher app
- **apps/api** — Express + GraphQL API
- **apps/admin** — Vite + React admin dashboard
- **packages/ui** — Shared React components (Radix, Tailwind, Framer Motion)
- **packages/config** — Shared Tailwind and ESLint configs
- **packages/types** — Global TypeScript types
- **packages/utils** — Shared utilities
- **packages/database** — Prisma schema and client

## Prerequisites

- Node.js 20+
- pnpm 9+

## Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Start PostgreSQL and Redis (Docker Desktop must be running)
docker-compose up -d

# 3. Copy env (use credentials that match docker-compose)
cp .env.example .env

# 4. Generate Prisma client (no DB required)
pnpm db:generate

# 5. Push schema to DB (requires Docker + Postgres running)
pnpm db:push
```

**If `pnpm db:push` fails with "Authentication failed" or "connect ECONNREFUSED":**
- Ensure Docker Desktop is running and `docker-compose up -d` completed.
- Ensure `.env` has `DATABASE_URL="postgresql://eduverse:eduverse_dev@localhost:5432/eduverse"` (same as docker-compose).

## Scripts

| Command        | Description                    |
|----------------|--------------------------------|
| `pnpm dev`     | Run all apps in dev mode       |
| `pnpm dev:web` | Run Next.js web app only       |
| `pnpm dev:api` | Run API only                   |
| `pnpm dev:admin` | Run admin dashboard only    |
| `pnpm build`   | Build all packages and apps    |
| `pnpm lint`    | Lint all workspaces           |
| `pnpm db:generate` | Generate Prisma client    |
| `pnpm db:push` | Push schema to DB (no migrations) |
| `pnpm db:migrate` | Run migrations              |
| `pnpm db:seed` | Seed database (1 institution, 2 branches, 3 grades, 6 sections, 10 users, 2 subjects). Demo password: `EduverseDemo1!` |

## Monitoring

Sentry and LogRocket are specified in requirements; add `SENTRY_DSN` and LogRocket app ID to `.env` when integrating.

## Requirements & roadmap

See **requirements.md** and **todo.md** for full spec and development checklist.
