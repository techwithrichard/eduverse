# Deploying Eduverse on Vercel

This guide covers deploying the **web app** (`apps/web`) to Vercel. The app is a Next.js full-stack app with API routes and Prisma.

## 1. Prerequisites

- **PostgreSQL** (production): Use [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres), [Neon](https://neon.tech), [Supabase](https://supabase.com), or any hosted Postgres. Get a connection string (e.g. `postgresql://user:pass@host:5432/dbname?sslmode=require`).
- **NEXTAUTH_SECRET**: Generate with `openssl rand -base64 32`.
- **NEXTAUTH_URL**: Your production URL, e.g. `https://your-app.vercel.app`.

Optional if your app uses Redis: [Upstash Redis](https://upstash.com) and set `REDIS_URL`.

## 2. Connect the repo to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in (GitHub/GitLab/Bitbucket).
2. **Add New Project** → Import your Eduverse repository.
3. Configure the project:
   - **Root Directory**: Click **Edit** and set to **`apps/web`**.
   - **Framework Preset**: Next.js (auto-detected).
   - **Build Command**: Leave as default (or use the one from `apps/web/vercel.json`: build from monorepo root).
   - **Install Command**: Leave as default (or use the one from `apps/web/vercel.json`).

The repo includes `apps/web/vercel.json`, which sets:
- Install and build to run from the monorepo root so workspace packages (e.g. `@eduverse/database`) are built correctly.

## 3. Environment variables

In the Vercel project: **Settings → Environment Variables**. Add:

| Name | Value | Notes |
|------|--------|--------|
| `DATABASE_URL` | `postgresql://...` | Your **production** Postgres URL (include `?sslmode=require` if required). |
| `NEXTAUTH_SECRET` | (random string) | Use `openssl rand -base64 32`. |
| `NEXTAUTH_URL` | `https://your-app.vercel.app` | Your Vercel deployment URL (no trailing slash). |

Optional:

| Name | Value |
|------|--------|
| `REDIS_URL` | Your Redis URL (e.g. Upstash) if the app uses Redis. |

Apply to **Production** (and Preview if you want).

## 4. Database setup for production

Your production database must have the same schema as your Prisma schema.

**Option A – Use Vercel Postgres**

1. In the Vercel project, go to **Storage** and create a Postgres database.
2. Connect it to the project; `DATABASE_URL` (and optionally `POSTGRES_URL`) will be set.
3. Run migrations or push the schema from your machine using the production URL (keep it secret):

   ```bash
   # One-time: set production URL and push schema (from repo root)
   cd packages/database
   DATABASE_URL="postgresql://..." npx prisma db push
   ```

**Option B – Use Neon / Supabase / other**

1. Create a database and copy the connection string.
2. Add it as `DATABASE_URL` in Vercel.
3. Run `prisma db push` or `prisma migrate deploy` locally with that URL (one-time) to create tables.

## 5. Deploy

- Push to the connected branch (e.g. `main`); Vercel will build and deploy.
- Or use **Vercel CLI**: `npx vercel` (from repo root or `apps/web`).

## 6. File uploads (optional)

The app has an upload API that writes to `public/uploads`. On Vercel, the filesystem is read-only except for `/tmp`, so uploads are not persistent. For production you’d use object storage (e.g. Vercel Blob, S3) and change the upload route to store files there.

## 7. Other services

- **apps/api** (GraphQL/Node API) is separate; deploy it to Railway, Render, Fly.io, or similar and set the API URL in the web app if needed.
- **Redis**: If the app uses Redis, use Upstash (or another Redis host) and set `REDIS_URL` in Vercel.

## Troubleshooting

- **Build fails with “Cannot find module '@eduverse/database'”**: Ensure Root Directory is `apps/web` and that `vercel.json` install/build run from monorepo root (`cd ../.. && pnpm install` and `cd ../.. && pnpm run build --filter=@eduverse/web`).
- **Database connection errors**: Check `DATABASE_URL` (correct host, user, password, SSL if required). For serverless, use a connection string that supports pooling if recommended by your provider (e.g. Neon serverless driver).
- **NextAuth errors**: Ensure `NEXTAUTH_URL` matches the deployed URL and `NEXTAUTH_SECRET` is set.
