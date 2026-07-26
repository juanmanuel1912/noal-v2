# Unit 5: Admin Panel — Code Summary

Final unit of the MVP rebuild. Adds user suspension, admin-only backend
endpoints, a CLI admin-promotion script, and a working Next.js admin panel.

## Backend

### Schema (`backend/prisma/schema.prisma`)
- `User.suspended Boolean @default(false)` — migration
  `20260720005029_add_suspended_to_user`.

### Admin module (`backend/src/admin/`)
- `admin.module.ts` — registers its own `JwtModule` (same `JWT_SECRET`
  pattern as the other feature modules).
- `admin.controller.ts` — all routes behind
  `@UseGuards(JwtAuthGuard, AdminGuard)` (BR-ADMIN-01: 401 without a token,
  403 with a non-admin token):
  - `GET /admin/stats` — `{ totalUsers, totalInvitations, totalMatches, scheduledDates }`
  - `GET /admin/users` — `{ id, name, email, city, role, suspended, createdAt }[]`
  - `POST /admin/users/:id/suspend` — 404 unknown id (BR-ADMIN-11), 400 if
    target is ADMIN (BR-ADMIN-07/12)
  - `POST /admin/users/:id/unsuspend` — reversible suspension (BR-ADMIN-06)
  - `GET /admin/invitations` — creator name, restaurant name, date, read-time
    effective state (reuses `computeEffectiveState` from Unit 3; view-only,
    does not persist the lazy CONFIRMED→FINISHED transition)
  - `GET /admin/reports` — currently suspended users only (BR-ADMIN-09)
- `scheduledDates` = invitations with `state = CONFIRMED` and a future date
  (CONFIRMED+past reads as FINISHED, so it is never counted).

### Guard (`backend/src/common/guards/admin.guard.ts`)
- `AdminGuard` runs after `JwtAuthGuard` and throws `ForbiddenException`
  unless `req.user.role === 'ADMIN'`.

### Targeted changes to earlier units
- `backend/src/auth/auth.service.ts` (`login`) — after password verification:
  `if (user.suspended) throw new UnauthorizedException("Account suspended")`
  (BR-ADMIN-04; deliberately distinct from the generic invalid-credentials
  message — the caller proved account ownership).
- `backend/src/invitation/invitation.service.ts` (`getAvailable`) — feed
  `where` gains `creator: { suspended: false }` (BR-ADMIN-05).

### Admin promotion (BR-ADMIN-03)
- `backend/scripts/promote-admin.ts`, run via
  `npm run promote-admin -- someone@example.com` from `backend/`.
- CLI-only by design; no API/UI promotion path. `scripts/` is excluded from
  the `tsc` build (like `prisma/`); ts-node runs it directly.

### Tests
- `backend/src/admin/admin.service.spec.ts` — guard chain (401 no token,
  403 non-admin, ADMIN passes), stats counts, suspend/unsuspend round trip,
  400 on suspending an admin, 404 on unknown ids, listUsers/listInvitations/
  getReports shapes.
- `backend/src/auth/auth.service.spec.ts` — new case: suspended user's
  correct credentials rejected with the distinct "Account suspended" message;
  unsuspend restores login.
- `backend/src/invitation/invitation.service.spec.ts` — new case: suspended
  creator's invitation excluded from the feed and restored on unsuspend.

## Frontend (`admin/`, Next.js on port 3001)

- `admin/lib/api.ts` — `API_BASE = http://localhost:3000`, token helpers, and
  `apiFetch` attaching `Authorization: Bearer <token>`. Token is stored in
  **localStorage** (`noal_admin_token`) — acceptable for this local-dev MVP;
  switch to httpOnly cookies before any real deployment.
- `admin/app/login/page.tsx` — posts to `POST /auth/login`; if the returned
  user's role is not ADMIN it shows "Not authorized" and stores nothing
  (BR-ADMIN-02); otherwise stores the token and redirects to `/`.
- `admin/app/admin-shell.tsx` — client component with the Unit 0 sidebar plus
  route protection: any route except `/login` without a stored token
  redirects to `/login`; renders nothing until the check resolves (no flash
  of protected content — SSR output for protected routes is empty). Includes
  a Sign out button that clears the token.
- `admin/app/layout.tsx` — stays a server component (metadata) and wraps
  children in `AdminShell`.
- `admin/app/page.tsx` — 4 stat tiles from `GET /admin/stats`.
- `admin/app/users/page.tsx` — users table with Active/Suspended badge and a
  Suspend/Unsuspend button per row (no action shown for ADMIN rows, matching
  BR-ADMIN-07); refetches after each action.
- `admin/app/invitations/page.tsx` — table with creator, restaurant, date,
  state (same state labels as the mobile app).
- `admin/app/reports/page.tsx` — suspended users list with a
  "No suspended users" empty state.

## How to run

1. `docker start noal-postgres` (if not running), backend: `npm run start:dev`
2. Promote an existing registered user: `cd backend && npm run promote-admin -- <email>`
3. Admin panel: `cd admin && npm run dev` → http://localhost:3001/login

## Verification performed

- `npx prisma validate`, backend `npm run build`, `npm test` (78 tests, 6
  suites, all passing), `admin npm run build`, root `npx tsc --noEmit` —
  all clean.
- Live walkthrough against the booted backend: promotion script, admin login
  (JWT carries `role: "ADMIN"`), all six `/admin/*` endpoints, 403 for
  non-admin tokens, 401 without a token, BR-ADMIN-07 400, BR-ADMIN-11 404,
  suspended-login rejection ("Account suspended"), feed exclusion and
  restoration after unsuspend. All test data deleted afterward.