# Unit 5: Admin Panel — Code Generation Plan

## Context and Dependencies
- **Depends on**: Units 1-4 (reads/aggregates their data; modifies Auth's login and Invitation's discovery feed to enforce suspension)
- **Requirements covered**: RF-13 (Panel Administrativo)
- **Functional design source**: `aidlc-docs/construction/admin/functional-design/`

## Steps

### Backend
- [x] **Step 1**: Add `suspended Boolean @default(false)` to the `User` model in `backend/prisma/schema.prisma`, generate migration
- [x] **Step 2**: Create `backend/src/admin/admin.module.ts`, `controller.ts`, `service.ts`:
  - An `AdminGuard` (or extend `JwtAuthGuard`) enforcing `role === 'ADMIN'` (BR-ADMIN-01/10)
  - `getStats()`: counts per BR-ADMIN-08
  - `listUsers()`, `suspendUser(id)`, `unsuspendUser(id)` (BR-ADMIN-06/07/11/12)
  - `listInvitations()`
  - `getReports()`: suspended users list (BR-ADMIN-09)
  - `AdminController`: `GET /admin/stats`, `GET /admin/users`, `POST /admin/users/:id/suspend`, `POST /admin/users/:id/unsuspend`, `GET /admin/invitations`, `GET /admin/reports` — all behind the admin guard
- [x] **Step 3**: Update `backend/src/auth/auth.service.ts`'s `login` to check `user.suspended` after password verification (BR-ADMIN-04) — minimal, targeted change to existing Unit 1 code
- [x] **Step 4**: Update `backend/src/invitation/invitation.service.ts`'s discovery feed query to exclude suspended creators (BR-ADMIN-05) — minimal, targeted change to existing Unit 3 code
- [x] **Step 5**: Create `backend/scripts/promote-admin.ts` + `npm run promote-admin -- <email>` script (BR-ADMIN-03)
- [x] **Step 6**: Update `backend/src/app.module.ts` to import `AdminModule`
- [x] **Step 7**: Testing — admin guard rejects non-admin/no-token; stats counts are correct against known seed data; suspend/unsuspend round-trip; suspending an admin rejected (BR-ADMIN-07); suspended user cannot log in (extends Unit 1's auth tests); suspended user's invitations excluded from discovery feed (extends Unit 3's tests)

### Frontend (Next.js, `admin/`)
- [x] **Step 8**: `admin/app/login/page.tsx` — real login form, role check, token storage
- [x] **Step 9**: `admin/app/page.tsx` — real dashboard stats
- [x] **Step 10**: `admin/app/users/page.tsx` — real users table with suspend/unsuspend actions
- [x] **Step 11**: `admin/app/invitations/page.tsx` — real invitations table
- [x] **Step 12**: `admin/app/reports/page.tsx` — real suspended-users list
- [x] **Step 13**: `admin/app/layout.tsx` — route protection (redirect to `/login` if no valid admin token)
- [x] **Step 14**: `admin/lib/api.ts` — fetch wrapper with token attach

### Docs
- [x] **Step 15**: Write `aidlc-docs/construction/admin/code/README.md`

## Verification Plan
- `npx prisma validate`, backend `tsc --noEmit`, backend test suite
- Boot backend, promote a test user to admin via the CLI script, curl-verify all `/admin/*` endpoints, verify a non-admin token gets 403, verify suspending a user blocks their login and hides their invitation from the discovery feed, verify unsuspend reverses both
- Admin panel: `npm run build`, boot dev server, verify login redirects correctly, verify pages render real data
- Root `tsc --noEmit`