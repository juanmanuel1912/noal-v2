# Unit 4: Match — Code Summary

## Scope

The selected participant's accept/reject flow (BR-MATCH-01..05), the `Match`
entity endpoints (BR-MATCH-06..08, 15), and client-side local notification
reminders (BR-MATCH-09..11). Depends on Unit 3's `select` action.

## Backend

### New files

- `backend/src/match/match.module.ts` — standard feature module (own
  `JwtModule.registerAsync` for `JwtAuthGuard`, same pattern as
  invitation/profile).
- `backend/src/match/match.controller.ts` — root-level controller (the unit
  spans two path roots), all routes behind `JwtAuthGuard`:
  - `POST /requests/:id/respond` `{ accept: boolean }` (Zod-validated)
  - `GET /matches/mine`
  - `GET /matches/:id`
- `backend/src/match/match.service.ts`:
  - `respond(requestId, userId, accept)` — validates: request exists
    (BR-MATCH-12), caller owns it (BR-MATCH-02/13), it is the currently
    selected request on its invitation (BR-MATCH-01/12), still `PENDING`
    (BR-MATCH-03/14), and the invitation is still `CLOSED` (defense in depth
    against e.g. a cancel racing the respond).
    - Accept (single Prisma transaction, BR-MATCH-04): request →
      `ACCEPTED`, all other `PENDING` sibling requests → `REJECTED`, `Match`
      row created (`user1Id` = invitation creator, `user2Id` = requester),
      invitation → `CONFIRMED`. Returns `{ matchId, requestStatus,
      invitationState }` — the client navigates to `/matches/[matchId]`.
    - Reject (BR-MATCH-05): only this request → `REJECTED`, siblings
      untouched, invitation → `AVAILABLE` with `selectedRequestId` cleared
      (owner must re-select manually — no auto-advance).
  - `getMatch(matchId, userId)` — 403 unless caller is `user1`/`user2`
    (BR-MATCH-15); returns the `MatchDetail` value object
    `{ id, restaurant: {name, address}, date, secondsUntil, otherUser:
    {id, name, age, photos} }`. Age uses the shared `computeAge` (same
    convention as profile/invitation).
  - `getMyMatches(userId)` — all matches where the user is either side,
    same shape, newest first.

### Modified files

- `backend/src/app.module.ts` — imports `MatchModule`.
- `backend/prisma/schema.prisma` + migration
  `20260717231921_add_selected_request_to_invitation` — added
  `Invitation.selectedRequestId String?`. **Deviation (pre-authorized):**
  Unit 3's `select` returned `selectedRequestId` but never persisted it, so
  BR-MATCH-01 ("only the currently selected request can be responded to")
  had no queryable source of truth. This nullable column is the minimal fix.
- `backend/src/invitation/invitation.service.ts` — `selectRequest` now
  persists `selectedRequestId` (in the same update as the
  `AVAILABLE → CLOSED` transition); `getById` exposes
  `myRequest.isSelected` so the client can render the "You were selected!"
  state.

### Tests — `backend/src/match/match.service.spec.ts`

Mocked-Prisma tests sharing one store between a real `InvitationService` and
`MatchService`, so flows run through the actual Unit 3 code paths
(request → select → respond):

- Accept: request `ACCEPTED`, siblings `REJECTED`, Match has correct
  user1/user2, invitation `CONFIRMED`, `matchId` returned.
- Reject: siblings untouched, invitation back to `AVAILABLE`, selection
  cleared, no Match; owner can then re-select another request and match.
- Non-selected / non-existent request → 400; wrong user → 403;
  double-respond (both directions) → 400; respond after cancel → 400.
- `getMatch`: outsider → 403, unknown id → 404, both sides see the OTHER
  person as `otherUser`; `getMyMatches` correct for both sides and empty
  for outsiders.
- Invariant PBT (BR-MATCH-06, fast-check): randomized
  select/accept/reject sequences across multiple invitations — the number
  of Match rows always equals the number of accepts, every Match points at
  an `ACCEPTED` request, and no reject path ever creates one.

## Frontend

- `lib/matches.ts` (new) — typed API helpers (`respondToRequest`,
  `fetchMyMatches`, `fetchMatch`) plus `countdownLabel` ("Xd Xh Xm",
  computed client-side per BR-MATCH-08).
- `lib/notifications.ts` (new) — `scheduleMatchReminders(matchId,
  matchDate)`: 8pm-night-before + 1-hour-before local notifications via
  `expo-notifications` (installed, `~0.32.17`); skips past times
  (BR-MATCH-10); requests permission gracefully (denied → skip silently);
  idempotent via AsyncStorage key `match-notifications-scheduled:{matchId}`.
- `lib/invitations.ts` — `InvitationDetail.myRequest` now carries
  `isSelected`.
- `app/invitations/[id].tsx` (extended) — third non-owner view state: when
  the viewer's own request is selected and still `PENDING`, shows "You were
  selected!" with Accept (`invitation-respond-accept-button`) / Decline
  (`invitation-respond-reject-button`). Accept → navigates to
  `/matches/[matchId]`; reject → confirmation alert → back to the
  invitations tab.
- `app/(tabs)/matches.tsx` (real implementation) — `GET /matches/mine` via
  TanStack Query; cards show other user (name/age, placeholder photo),
  restaurant, countdown chip; tap → `/matches/[id]`.
- `app/matches/[id].tsx` (real implementation) — `GET /matches/:id`; both
  users (placeholder photos), restaurant name/address, formatted date, live
  countdown (`match-detail-countdown`, 1s tick); on mount schedules the two
  reminders if the date is in the future (idempotent).

## Verification results (2026-07-17)

- `backend npm run build` (tsc): clean.
- `backend npm test`: 5 suites / 66 tests, all passing.
- Root `npx tsc --noEmit`: zero errors.
- Live E2E against the booted backend (fresh users, then cleaned up):
  accept path (create → request → select → accept → Match with correct
  user1/user2, invitation `CONFIRMED`, both sides see the correct
  `otherUser` in `/matches/mine`) and reject path (two requesters → select
  → reject → invitation back `AVAILABLE`, sibling untouched → re-select →
  accept → Match). Negative checks: non-selected respond 400, wrong-user
  respond 403, double-respond 400, outsider match fetch 403.

## Out of scope (per design)

- Server push notifications (FCM) — deferred.
- Chat/messaging between matched users.