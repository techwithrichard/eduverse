# Demo logins (Eduverse)

Use these after running **`pnpm db:seed`** (from repo root). All demo users share the same password and institution.  
If the database was already seeded earlier, the seed skips when institutions exist; run **`pnpm db:push --force-reset`** then **`pnpm db:seed`** to get the parent user and guardian link (or create a guardian and link in Admin → Guardians).

| Role    | Email                         | Password       | Institution (slug) |
|---------|-------------------------------|----------------|--------------------|
| **Admin**  | `admin@demo-eduverse.local`     | `EduverseDemo1!` | `demo-eduverse` |
| **Teacher**| `sarah.chen@demo-eduverse.local`| `EduverseDemo1!` | `demo-eduverse` |
| **Student**| `student1@demo-eduverse.local`  | `EduverseDemo1!` | `demo-eduverse` |
| **Parent** | `parent1@demo-eduverse.local`   | `EduverseDemo1!` | `demo-eduverse` |

- **Login URL:** `/login` (e.g. `http://localhost:3000/login`).
- **Institution:** On the login form, use institution slug **`demo-eduverse`** (or leave default if the app pre-fills it).
- **Parent:** Logs in like any user; the **Family** portal shows students linked to this guardian (seed links `parent1` to **Sam Student** / student1).

More seeded users (same password, same institution):

- **Teachers:** `mike.ross@demo-eduverse.local`, `jordan.lee@demo-eduverse.local`
- **Students:** `student2@demo-eduverse.local` … `student6@demo-eduverse.local`
