# Unit 5: Admin Panel — Business Rules

## Access Control

- **BR-ADMIN-01**: All `/admin/*` backend endpoints require a valid JWT AND `role === 'ADMIN'` — a valid but non-admin token gets `403 Forbidden`, not `401` (they ARE authenticated, just not authorized).
- **BR-ADMIN-02**: The Next.js admin panel's login page rejects non-admin credentials at the UI layer too (defense in depth — the backend is the real gate per BR-ADMIN-01, but the panel shouldn't even try to render admin screens for a non-admin token).
- **BR-ADMIN-03**: There is no registration flow in the admin panel — accounts are promoted via the CLI script only (Q1).

## Suspension Rules

- **BR-ADMIN-04**: A suspended user (`User.suspended === true`) cannot log in — `AuthService.login` checks this after password verification and returns a distinct error ("Account suspended") rather than the generic invalid-credentials message (this is NOT an enumeration risk since the user IS providing correct credentials; the distinct message is intentional here, unlike BR-AUTH-05's login-failure case).
- **BR-ADMIN-05**: A suspended user's invitations are excluded from the discovery feed (`InvitationService.getAvailable` gains a `creator.suspended = false` filter).
- **BR-ADMIN-06**: Suspension is reversible — `unsuspend` exists even though not explicitly requested, since a one-way suspend button would be an unusable dead end for an admin panel.
- **BR-ADMIN-07**: An admin cannot suspend another admin account through this UI (simple guard to prevent accidental lockout scenarios) — attempting to do so → `400 Bad Request`.

## Dashboard / Reports

- **BR-ADMIN-08**: Dashboard counts are computed live on each request (no caching/materialized views needed at this scale) — total users, total invitations, total matches, total confirmed-and-future ("scheduled") dates.
- **BR-ADMIN-09**: The Reports page reflects ONLY currently suspended users — no fabricated metrics beyond what the product actually tracks (per Q3's explicit scope).

## Error Handling

- **BR-ADMIN-10**: Non-admin token on any `/admin/*` route → `403 Forbidden`.
- **BR-ADMIN-11**: Suspending/unsuspending a non-existent user → `404 Not Found`.
- **BR-ADMIN-12**: Suspending an admin → `400 Bad Request` (BR-ADMIN-07).