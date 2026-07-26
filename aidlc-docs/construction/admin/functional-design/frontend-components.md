# Unit 5: Admin Panel — Frontend Components (Next.js)

## `admin/app/login/page.tsx` (new)
- Simple email/password form, posts to the backend's `POST /auth/login`
- On success, checks `role === 'ADMIN'` (BR-ADMIN-02); if not, shows "Not authorized" and discards the token
- Stores the token client-side (e.g., a cookie or localStorage — implementation detail for Code Generation) for subsequent admin API calls
- Redirects to `/` (dashboard) on success

## `admin/app/page.tsx` — Dashboard (replacing Unit 0 placeholder)
- Fetches `GET /admin/stats`
- Displays 4 stat tiles: Registered Users, Invitations Created, Matches Made, Scheduled Dates

## `admin/app/users/page.tsx` — Users (replacing Unit 0 placeholder)
- Fetches `GET /admin/users`
- Table: name, email, city, role, status (Active/Suspended), a Suspend/Unsuspend action button per row (disabled for admin rows per BR-ADMIN-07)

## `admin/app/invitations/page.tsx` — Invitations (replacing Unit 0 placeholder)
- Fetches `GET /admin/invitations`
- Table: creator, restaurant, date, state (with the same state labels used in the mobile app for consistency)

## `admin/app/reports/page.tsx` — Reports (replacing Unit 0 placeholder)
- Fetches `GET /admin/reports`
- Simple list of currently suspended users (name, email) — an empty state ("No suspended users") when there are none

## Route Protection

- `admin/app/layout.tsx` (already has the sidebar nav from Unit 0) gains a client-side check: if no valid admin token is present, redirect to `/login` — applies to all pages except `/login` itself

## API Client

- A small `admin/lib/api.ts` — fetch wrapper attaching the stored token as `Authorization: Bearer`, pointed at the backend's base URL (same backend as mobile, different port)