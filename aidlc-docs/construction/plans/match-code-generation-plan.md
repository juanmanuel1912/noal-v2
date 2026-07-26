# Unit 4: Match — Code Generation Plan

## Context and Dependencies
- **Depends on**: Unit 3: Invitations + Restaurants (Request/Invitation state machine, `select` action already implemented)
- **Requirements covered**: RF-9 through RF-12 (Seleccionar participante [already done in Unit 3], Confirmación, Pantalla Match, Notificaciones)
- **Functional design source**: `aidlc-docs/construction/match/functional-design/`

## Steps

### Backend
- [x] **Step 1**: Create `backend/src/match/match.module.ts`, `controller.ts`, `service.ts`:
  - `respond(requestId, userId, accept)`: validates BR-MATCH-01/02/03, on accept performs BR-MATCH-04 (reject siblings, create Match, confirm invitation) as a single transaction, on reject performs BR-MATCH-05
  - `getMatch(matchId, userId)`: BR-MATCH-15 ownership check, returns `MatchDetail` shape with computed `secondsUntil`
  - `getMyMatches(userId)`: list all matches for the user
  - `MatchController`: `POST /requests/:id/respond`, `GET /matches/:id`, `GET /matches/mine` — all behind `JwtAuthGuard`
- [x] **Step 2**: Update `backend/src/app.module.ts` to import `MatchModule`
- [x] **Step 3**: Testing — example-based tests for accept (siblings rejected, Match created, invitation confirmed), reject (siblings untouched, invitation back to Available), double-respond rejected (BR-MATCH-03/14), wrong-user respond rejected (BR-MATCH-02/13), fetch-match ownership check (BR-MATCH-15); property-based/invariant test (PBT-03) for BR-MATCH-06 (a Match row only ever exists when created via the accept path — hard to test as a generative property directly, so implement as an invariant check across randomized accept/reject sequences confirming Match count only increases on accept)

### Frontend
- [x] **Step 4**: Extend `app/invitations/[id].tsx` with the accept/reject UI for a selected-but-unanswered request
- [x] **Step 5**: Implement `app/(tabs)/matches.tsx` — real matches list
- [x] **Step 6**: Implement `app/matches/[id].tsx` — match detail with live countdown
- [x] **Step 7**: Create `lib/notifications.ts` — `scheduleMatchReminders`, wired to fire on first visit to a confirmed match's detail screen (idempotent via AsyncStorage flag)
- [x] **Step 8**: Add `testID`s per frontend-components.md

### Docs
- [x] **Step 9**: Write `aidlc-docs/construction/match/code/README.md`

## Verification Plan
- Backend `tsc --noEmit`, test suite
- Boot backend, curl-verify: full flow from Unit 3's leftover state (create invitation, 2 users request, owner selects one, selected user accepts → confirm siblings rejected + Match created + invitation Confirmada; separately test the reject path → invitation back to Available, owner re-selects a different pending request)
- Root `tsc --noEmit`
- Confirm `expo-notifications` is a dependency (install if missing) and that scheduling logic doesn't duplicate on repeat screen visits