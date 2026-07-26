# Unit 5: Admin Panel — Business Logic Model

## Decisions (from functional design questionnaire)
- First admin account is created via a backend CLI script (`npm run promote-admin -- email@example.com`) that flips an existing user's `role` to `ADMIN` — no self-service UI (Q1: A)
- Suspending a user blocks their login AND hides them (and their invitations) from other users' feeds (Q2: B)
- The Reports page shows a simple list of suspended users — there's no user-reporting feature in this MVP, so this is the closest meaningful "report" available (Q3: A)

## Core Processes

### Admin Login (Next.js panel)
1. Admin panel has its own login page, posting to the SAME `POST /auth/login` endpoint the mobile app uses
2. On success, the panel checks the returned user's `role === 'ADMIN'`; if not, reject with "Not authorized" and discard the token (don't grant access even though login itself succeeded)
3. Token stored client-side (browser), attached to subsequent admin API calls

### Promote to Admin (bootstrap mechanism)
1. Operator runs `npm run promote-admin -- <email>` in `backend/`
2. Script finds the user by email, sets `role = ADMIN`, prints confirmation
3. No API endpoint for this — deliberately CLI-only, per Q1

### Dashboard Stats
1. `GET /admin/stats` (admin-only) — counts: total registered users, total invitations created, total matches made, total "scheduled" (confirmed, future-dated) dates

### User Management
1. `GET /admin/users` — paginated list of all users (name, email, city, role, suspended status, createdAt)
2. `POST /admin/users/:id/suspend` — sets `suspended = true` on the target user
3. `POST /admin/users/:id/unsuspend` — sets `suspended = false` (reverse action, needed for a usable admin panel even though not explicitly requested — a suspend-only button with no way back would be a dead end)

### Suspension Enforcement (touches Auth and Invitation units)
1. Login (`AuthService.login`, Unit 1): after password verification succeeds, check `user.suspended` — if true, reject with a distinct error ("Account suspended")
2. Discovery feed (`InvitationService.getAvailable`, Unit 3): exclude invitations where `creator.suspended === true`

### Invitations View (admin)
1. `GET /admin/invitations` — paginated list of all invitations regardless of state, with creator name and current (read-time-computed) state

### Reports
1. `GET /admin/reports` — returns the list of currently suspended users (name, email, suspended date if tracked, or just current status) — a minimal, honest reflection of Q3's decision rather than fabricating unsupported metrics

## Out of Scope for This Unit
- Self-service admin promotion (CLI-only per Q1)
- A user-reporting feature (users reporting other users) — Reports page only shows suspensions, which are admin-initiated
- Time-series charts/analytics (Q3 ruled this out in favor of the simpler suspended-list approach)