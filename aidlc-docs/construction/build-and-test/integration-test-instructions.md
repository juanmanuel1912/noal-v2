# Integration Test Instructions

## Purpose
Verify the full cross-unit flow works end-to-end — something no single unit's own verification covered, since each unit was tested somewhat in isolation during Code Generation. This was executed live during the Build and Test stage (2026-07-19) against the real backend and PostgreSQL, not mocked.

## Test Scenario: Full Product Journey (Auth → Profile → Invitation → Request → Match → Admin)

- **Setup**: Backend running (`npm run start:dev` in `backend/`), `noal-postgres` container healthy
- **Test Steps** (exact sequence executed):
  1. Register two users, Ana (creator) and Bruno (requester), via `POST /auth/register`
  2. Onboard both via `PATCH /profile/onboard` (name, birthDate, gender, hobbies, bio, city, coordinates)
  3. Fetch a restaurant via `GET /restaurants/nearby`
  4. Ana creates an invitation via `POST /invitations` (future date, DINNER, the fetched restaurant)
  5. Confirm the invitation does NOT appear in Ana's own `GET /invitations/available` (self-exclusion, BR-INV-11)
  6. Confirm it DOES appear in Bruno's `GET /invitations/available`
  7. Bruno requests to join via `POST /invitations/:id/requests`
  8. Ana views requests via `GET /invitations/:id/requests`
  9. Ana selects Bruno's request via `POST /invitations/:id/select`
  10. Bruno accepts via `POST /requests/:id/respond {accept: true}`
  11. Fetch the match from BOTH sides (`GET /matches/:id` as Ana, then as Bruno) — confirm each sees the OTHER person as `otherUser`, not themselves
  12. Promote Ana to admin via `npm run promote-admin -- <email>`, re-login to get a role=ADMIN token
  13. Confirm `GET /admin/stats` reflects the real activity (`totalUsers`, `totalInvitations`, `totalMatches`, `scheduledDates` all non-zero and correct)
  14. Confirm `GET /admin/invitations` shows the invitation with the correct creator name and `CONFIRMED` state
  15. Clean up: delete the Match, Request, Invitation, and both Users from the database directly (`docker exec noal-postgres psql ...`)

- **Expected Results**: every step succeeds with the documented response shape; the invitation is invisible to its own creator in the discovery feed but visible to others; both match participants see the correct counterpart; admin stats/invitations reflect real, live data with no manual intervention beyond the CLI promotion.

- **Actual Results (2026-07-19 run)**: **All steps passed.** Key confirmations:
  - Self-exclusion: 0 matches for Ana's own invitation in her own feed
  - Match view symmetry: Ana's match response shows `otherUser.name: "Bruno E2E"`; Bruno's shows `otherUser.name: "Ana E2E"`
  - Admin stats: `{"totalUsers":2,"totalInvitations":1,"totalMatches":1,"scheduledDates":1}` — exactly matching the test activity
  - Admin invitations view: correctly shows `state: "CONFIRMED"` (the read-time-computed effective state)

- **Cleanup**: Confirmed via `SELECT count(*)` — 0 users, 0 invitations, 0 matches remain; 8 seeded restaurants untouched.

## Per-Unit Integration Points Already Covered During Code Generation

Each unit's own Code Generation verification already exercised its immediate integration points against real dependencies (not mocks) — documented in `aidlc-docs/audit.md`:
- Unit 2 (Profile) tested against Unit 1's real auth tokens
- Unit 3 (Invitations) tested the 4-request-cap auto-close with 6 real registered/onboarded users
- Unit 4 (Match) tested both the accept and reject paths with re-selection, against Unit 3's real invitation/request state
- Unit 5 (Admin) tested suspension's effect on both Unit 1's login and Unit 3's discovery feed, with real before/after comparisons

The scenario above is the first test to chain ALL of these together in a single continuous flow.

## Setup Integration Test Environment

```bash
docker compose up -d              # from repo root
cd backend && npm run start:dev   # backend on :3000
```

## Cleanup
```bash
docker exec noal-postgres psql -U noal -d noal_dev -c "DELETE FROM \"Match\" WHERE ...; DELETE FROM \"Request\" WHERE ...; DELETE FROM \"Invitation\" WHERE ...; DELETE FROM \"User\" WHERE email LIKE '<test-pattern>';"
```
(Scope deletes to your test email pattern — never run an unscoped `DELETE FROM "User"` against a database with real users.)
