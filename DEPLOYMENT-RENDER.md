# Deploy Eduverse on Render – Step by Step

This guide walks you through deploying the **Eduverse web app** (`apps/web`) and a **PostgreSQL database** on [Render](https://render.com).

---

## Part 1: Prepare your repo

1. **Commit the deployment files** (if not already committed):
   - `render.yaml` (optional; used for Blueprint deploy)
   - `.node-version` (Node 20)
   - Root `package.json` has `start:web` script

2. **Push your code** to GitHub or GitLab (Render connects to your repo).

---

## Part 2: Create a Render account and connect the repo

1. Go to **[render.com](https://render.com)** and sign up (or log in) with GitHub/GitLab.

2. From the dashboard, click **New +** → **Web Service**.

3. **Connect repository**:
   - If your repo is not listed, click **Configure account** and grant Render access to your Eduverse repo.
   - Select the **Eduverse** repository.
   - Click **Connect**.

---

## Part 3: Create the PostgreSQL database first

You need a database before the web service can start.

1. In the Render dashboard, click **New +** → **PostgreSQL**.

2. Configure the database:
   - **Name**: `eduverse-db` (or any name; you’ll use it in env vars).
   - **Database**: `eduverse`.
   - **User**: `eduverse` (or leave default).
   - **Region**: Choose the same region you’ll use for the web service (e.g. **Oregon**).
   - **Plan**: **Free** for testing, or a paid plan for production.

3. Click **Create Database**.

4. Wait until the database is **Available**. Then open it and go to **Info** (or **Connect**).
   - Copy the **Internal Database URL** (use this for the web service in the same region).
   - Or **External Database URL** if your app runs elsewhere.
   - You’ll paste this as `DATABASE_URL` in the web service.

---

## Part 4: Create the Web Service (Next.js app)

1. Click **New +** → **Web Service**.

2. **Connect** the same Eduverse repository. Click **Connect** (or **Next**).

3. **Configure the Web Service**:

   | Field | Value |
   |--------|--------|
   | **Name** | `eduverse-web` (or any name) |
   | **Region** | Same as the database (e.g. **Oregon**) |
   | **Branch** | `main` (or your default branch) |
   | **Root Directory** | Leave **empty** (monorepo root) |
   | **Runtime** | **Node** |
   | **Build Command** | `pnpm install && pnpm run build --filter=@eduverse/web` |
   | **Start Command** | `pnpm run start:web` |

4. **Instance type**: **Free** for testing, or choose a paid instance.

5. **Environment variables** – Add these (click **Add Environment Variable**):

   | Key | Value |
   |-----|--------|
   | `DATABASE_URL` | Paste the **Internal Database URL** from your Render Postgres (from Part 3). |
   | `NEXTAUTH_URL` | `https://eduverse-web.onrender.com` (replace with **your** Render URL after first deploy; you can fix it after the first deploy). |
   | `NEXTAUTH_SECRET` | Generate a random string, e.g. run locally: `openssl rand -base64 32` and paste the result. |

   Optional (if your app uses Redis):

   | Key | Value |
   |-----|--------|
   | `REDIS_URL` | Your Redis URL (e.g. Upstash). |

6. Click **Create Web Service**.

7. Render will **install dependencies**, **build**, and **start** the app. The first build can take several minutes.

8. When the deploy finishes, open the service URL (e.g. `https://eduverse-web.onrender.com`). If you used a placeholder, go back to **Environment** and set `NEXTAUTH_URL` to this exact URL (no trailing slash), then **Save** and **Manual Deploy** → **Deploy latest commit**.

---

## Part 5: Apply the database schema (one-time)

Your production database is empty until you run the schema.

1. **Get the database URL** from Render:
   - Open your **PostgreSQL** service → **Info** (or **Connect**).
   - Copy the **Internal** or **External** URL (same one you used for `DATABASE_URL`).

2. **On your machine** (in the Eduverse repo), run:

   ```bash
   cd packages/database
   DATABASE_URL="postgresql://..." npx prisma db push
   ```

   Replace `postgresql://...` with the full URL from step 1.  
   This creates all tables. For migrations instead of push, use:

   ```bash
   DATABASE_URL="postgresql://..." npx prisma migrate deploy
   ```

3. **(Optional)** Seed data:

   ```bash
   cd packages/database
   DATABASE_URL="postgresql://..." npx dotenv -e ../../.env -- tsx prisma/seed.ts
   ```
   (Or add `DATABASE_URL` to a `.env` and run your existing seed script.)

---

## Part 6: Deploy with Blueprint (alternative to Parts 3–4)

If you prefer to define everything in code:

1. In the Render dashboard: **New +** → **Blueprint**.

2. Connect your Eduverse repo and set the **Blueprint path** to `render.yaml`.

3. Render will create:
   - A PostgreSQL database (`eduverse-db`).
   - A Web Service (`eduverse-web`) with build/start commands and `DATABASE_URL` linked to the database.

4. In the **Web Service** → **Environment**, set:
   - `NEXTAUTH_URL` = your service URL (e.g. `https://eduverse-web.onrender.com`).
   - `NEXTAUTH_SECRET` = generated secret (Render may auto-generate; otherwise add manually).

5. Then run **Part 5** once to apply the schema (and optionally seed).

---

## Summary checklist

- [ ] Render account created and repo connected.
- [ ] PostgreSQL database created; URL copied.
- [ ] Web Service created with:
  - Root Directory: *(empty)*
  - Build: `pnpm install && pnpm run build --filter=@eduverse/web`
  - Start: `pnpm run start:web`
- [ ] Env vars set: `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`.
- [ ] Schema applied: `prisma db push` (or `migrate deploy`) with production `DATABASE_URL`.
- [ ] `NEXTAUTH_URL` updated to the real Render URL and redeployed if needed.

---

## Troubleshooting

| Issue | What to do |
|--------|------------|
| Build fails: "Cannot find module '@eduverse/database'" | Ensure **Root Directory** is empty (repo root) and Build Command is exactly `pnpm install && pnpm run build --filter=@eduverse/web`. |
| Build fails: "pnpm: command not found" | Render should detect pnpm from `packageManager` in root `package.json`. If not, add **Build Command**: `corepack enable && pnpm install && pnpm run build --filter=@eduverse/web`. |
| App crashes or "Database connection" errors | Check `DATABASE_URL` (Internal URL if web and DB are in same region). Run **Part 5** to apply the schema. |
| NextAuth errors / redirect issues | Set `NEXTAUTH_URL` to your exact Render URL (e.g. `https://eduverse-web.onrender.com`) with no trailing slash. |
| Free instance spins down | On the free plan, the service sleeps after inactivity; the first request may take 30–60 seconds to wake. |

---

## File uploads

The app’s upload API writes to `public/uploads`. On Render the filesystem is not persistent. For production, switch to object storage (e.g. AWS S3, Render Disk, or similar) and update the upload API to use it.
