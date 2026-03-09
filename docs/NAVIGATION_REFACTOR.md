# Navigation & Dashboard Refactor

## 1. Navigation issues detected

- **Multiple dashboard entry points**: Home (`/`) showed separate links for Admin, Assignments, Learn, Family, Competitions, and Settings with no single “dashboard” destination. Logged-in users had to choose from many entry points.
- **Duplicate navigation**: 
  - Admin had its own sidebar (`AdminShell`); Teacher had a minimal top bar; Student had `StudentHeader`; Family had `FamilyHeaderClient`; Competitions and Learn pages each rendered their own full header with nav links. So the same user saw different chrome in different areas and, in places, two layers of nav (layout header + page header).
- **Nav in the middle of pages**: Learn page, Learn Assignments page, Assignments detail, and Competitions page each had a full header with Projects / Assignments / Competitions links in the page content, duplicating the layout’s navigation.
- **Inconsistent logout behavior**: Sign out sent users to `/` (home) by default instead of a dedicated login page.
- **Post-login landing**: After login, `callbackUrl` defaulted to `/`, so users landed on the hub page instead of a role-appropriate dashboard.
- **No single “active” source of truth**: Admin sidebar used pathname for active state; student/teacher/family headers did not highlight the current page.
- **Role visibility**: Admin menu was only protected by route/layout; there was no single nav component that hid admin items from non-admins. Students could still see links to admin if they hit the home page.
- **Back / “home” ambiguity**: Admin had “Back to app” to `/`; other areas linked to `/` or their own section. No consistent “dashboard home” for back navigation.
- **Unprotected teacher routes**: Middleware did not protect `/teacher/*`; only `/admin`, `/learn`, `/competitions`, `/family`, `/settings` were in the matcher.
- **Settings and Competitions**: Each had its own header/layout (Settings with “Back”, Competitions with full nav), so they didn’t share the same shell as the rest of the app.

## 2. Proposed dashboard/navigation architecture

- **Single dashboard entry**: One URL `/dashboard` that redirects by role (Admin → `/admin/dashboard`, Teacher → `/teacher/assignments`, Student → `/learn`, otherwise → `/family`). Login default `callbackUrl` is `/dashboard`.
- **One shell, role-based nav**: A single `DashboardShell` used by all authenticated areas (admin, teacher, student, family, settings, competitions). It renders one sidebar + top header. Nav items are filtered by role (from `lib/dashboard-nav.ts`): Admin-only, Teacher, Student, Family, and shared (e.g. Settings). Students never see admin items; teachers see teacher + student items; admins see everything.
- **Single layout usage**: Each area (admin, teacher, student, family, settings, competitions) uses the same shell in its layout and does not render a second header inside the page. Pages only render content; no nav in the center of the page.
- **Active state and back**: Shell uses `usePathname()` and a shared `isActivePath()` so the current page is always highlighted. Logo links to `/dashboard` for a consistent “home”. Browser back and in-app links behave normally because there is one nav and no duplicate chrome.
- **Logout**: Sign out always redirects to `/login` (default `callbackUrl` for `SignOutButton`).
- **Middleware**: Protect `/dashboard`, `/teacher/*`, and existing paths so unauthenticated users are sent to login with `callbackUrl` set; non-admins hitting `/admin` are redirected to `/dashboard`.

## 3. Refactored code structure

```
apps/web/src/
├── app/
│   ├── dashboard/
│   │   └── page.tsx              # NEW: redirect by role to correct area
│   ├── admin/layout.tsx          # Uses DashboardShell + RequireAdmin
│   ├── (teacher)/layout.tsx      # Uses DashboardShell + RequireTeacherOrAdmin
│   ├── (student)/layout.tsx      # Uses DashboardShell (no duplicate StudentHeader)
│   ├── (family)/family/layout.tsx# Uses DashboardShell (no FamilyHeaderClient)
│   ├── settings/layout.tsx       # Uses DashboardShell (no custom header)
│   ├── competitions/
│   │   ├── layout.tsx            # NEW: DashboardShell for competitions
│   │   └── page.tsx              # Content only (header removed)
│   ├── (student)/learn/
│   │   ├── page.tsx              # Content only (header removed)
│   │   └── assignments/
│   │       ├── page.tsx          # Content only (header removed)
│   │       └── [id]/page.tsx     # Content only (header removed)
│   └── page.tsx                  # Home: "Go to dashboard" + Settings for logged-in users
├── components/
│   ├── dashboard/
│   │   └── dashboard-shell.tsx   # NEW: unified sidebar + header, role-based nav, sign out → /login
│   ├── admin/admin-shell.tsx     # UNUSED (replaced by DashboardShell)
│   ├── student/student-header.tsx# UNUSED (replaced by DashboardShell)
│   └── family/family-header-client.tsx # UNUSED (replaced by DashboardShell)
├── lib/
│   └── dashboard-nav.ts          # NEW: DASHBOARD_NAV, getNavItemsForUser, getDefaultDashboardPath, isActivePath
├── middleware.ts                 # Protects /dashboard, /teacher; login redirect to /dashboard for non-admin
└── components/auth/
    └── sign-out-button.tsx       # Default callbackUrl = "/login"
```

- **Auth flow**: Login page default `callbackUrl` is `/dashboard`. SignOutButton default `callbackUrl` is `/login`. RequireAdmin / RequireTeacherOrAdmin redirect to `/dashboard` when authenticated but lacking role.
- **No changes** to API routes, data fetching, or business logic; only layout, nav, and redirect behavior were refactored.

## 4. Improvements made

- **Single dashboard experience**: One place to land after login (`/dashboard`), with role-based redirect so each user type gets the right area. Home no longer shows multiple entry points; logged-in users see “Go to dashboard” and Settings.
- **One navigation system**: A single sidebar (and top bar) from `DashboardShell` used everywhere. No duplicate nav; no nav in the center of pages. Same look and behavior across admin, teacher, student, family, settings, and competitions.
- **Active route highlighting**: Current page is highlighted in the sidebar via `isActivePath(pathname, href)` and pathname from `usePathname()`. State is consistent across reloads because it’s derived from the URL.
- **Back and in-app navigation**: Logo goes to `/dashboard`; all links are standard Next.js links. Browser back and in-app navigation work as expected with a single shell and no duplicate layouts.
- **Role-based menu visibility**: `getNavItemsForUser(roleNames)` filters `DASHBOARD_NAV` by role. Admin-only items have `roles: ["admin"]`; students only get student + family + settings; teachers get teacher + student + family + settings; admins get all. Students never see admin tabs.
- **Single layout container**: Every authenticated area renders inside the same `DashboardShell` (same sidebar and main content area). Navigation stays visible and consistent.
- **APIs and logic unchanged**: No changes to API routes, server data fetching, or core logic; only layout components, nav config, and redirects were refactored.
- **Cleanup**: Duplicate headers removed from Learn, Learn Assignments, Assignments detail, and Competitions pages. AdminShell, StudentHeader, and FamilyHeaderClient are no longer used (can be removed in a later cleanup). One reusable, modular shell in `components/dashboard/dashboard-shell.tsx`.
- **Logout and auth**: Logout from profile menu or any dashboard page redirects to `/login`. Teacher routes are protected in middleware. Non-admins hitting `/admin` are redirected to `/dashboard`.
