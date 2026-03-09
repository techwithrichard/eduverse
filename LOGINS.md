# Demo logins (Eduverse)

Use these after running **`pnpm db:seed`** (from repo root). All demo users share the same password and institution.

**If login doesn’t work:**

1. **Database** – Start Postgres (e.g. `docker compose up -d`), run `pnpm db:push` then `pnpm db:seed`.
2. **Env** – In the repo root `.env` set `NEXTAUTH_SECRET` (e.g. `openssl rand -base64 32`) and `NEXTAUTH_URL` to the **exact URL you use in the browser** (e.g. `http://localhost:3000` or `http://localhost:3006` if that’s the port Next.js printed). Then restart the dev server.
3. **Institution** – Use institution slug **`demo-eduverse`** on the login form.
4. **404 / “missing required error components”** – Run the web app with `pnpm dev:web` from the repo root. If port 3000 is in use, Next.js may use 3001, 3002, etc.; **open the URL shown in the terminal** (e.g. `http://localhost:3006`). Set `NEXTAUTH_URL` in `.env` to that same URL if you use auth.

If the database was already seeded earlier, the seed skips when institutions exist; run **`pnpm db:push --force-reset`** then **`pnpm db:seed`** to get the parent user and guardian link (or create a guardian and link in Admin → Guardians).

| Role    | Email                         | Password       | Institution (slug) |
|---------|-------------------------------|----------------|--------------------|
| **Admin**  | `admin@demo-eduverse.local`     | `EduverseDemo1!` | `demo-eduverse` |
| **Teacher**| `sarah.chen@demo-eduverse.local`| `EduverseDemo1!` | `demo-eduverse` |
| **Student**| `student1@demo-eduverse.local`  | `EduverseDemo1!` | `demo-eduverse` |
| **Parent** | `parent1@demo-eduverse.local`   | `EduverseDemo1!` | `demo-eduverse` |

- **Login URL:** `/login` (e.g. `http://localhost:3000/login`).
- **Institution:** On the login form, use institution slug **`demo-eduverse`** (or leave default if the app pre-fills it).
- **Parent account:** Log in with the Parent row above. You are redirected to the **Family** portal (`/family`). There you see students linked to your guardian account (seed links `parent1` to **Sam Student** / student1). Use **Family** in the nav to view each child’s progress, assignments, and portfolio.

More seeded users (same password, same institution):

- **Teachers:** `mike.ross@demo-eduverse.local`, `jordan.lee@demo-eduverse.local`
- **Students:** `student2@demo-eduverse.local` … `student6@demo-eduverse.local`
