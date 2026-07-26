# Unit 3: Invitations + Restaurants — Code Generation Plan

## Context and Dependencies
- **Depends on**: Unit 2: Profile (User has location/coordinates; JwtAuthGuard reused)
- **Requirements covered**: RF-5 through RF-8 (Crear invitación, Selección de restaurante, Explorar invitaciones, Solicitar participar)
- **Functional design source**: `aidlc-docs/construction/invitations-restaurants/functional-design/`

## Steps

### Backend
- [x] **Step 1**: Populate `shared/validation/src/index.ts`'s `invitationSchema` per BR-INV-01–04
- [x] **Step 2**: Create `backend/src/restaurant/restaurant.module.ts`, `controller.ts`, `service.ts` — `GET /restaurants/nearby?lat=&lng=` sorted by distance (Haversine formula, no external API); seed script/migration data for ~6-8 Lima restaurants
- [x] **Step 3**: Create `backend/src/invitation/invitation.module.ts`, `controller.ts`, `service.ts`:
  - `create`: validate future date + valid restaurant, state=AVAILABLE (BR-INV-01/03/05)
  - `getAvailable`: discovery feed query (BR-INV-11) with computed distance per card
  - `getMine`: creator's own invitations
  - `getById`: detail, shape varies by viewer (owner sees requests, non-owner sees request-to-join eligibility)
  - `createRequest`: validates AVAILABLE state, not-own-invitation, no duplicate pending (BR-INV-06/13/14/17/18/19), creates Request, checks pending count and auto-transitions to CERRADA at 4 (BR-INV-07/15)
  - `getRequests`: owner-only list of pending requests
  - `selectParticipant`: owner picks one request, transitions to CERRADA if not already (BR-INV-08/20)
  - `cancel`: owner-only, any state → CANCELADA (BR-INV-12/21)
  - Read-time FINALIZADA computation helper (BR-INV-10) applied wherever an invitation is returned
- [x] **Step 4**: Update `backend/src/app.module.ts` to import `RestaurantModule` and `InvitationModule`
- [x] **Step 5**: Testing — example-based tests for each endpoint's happy path and error cases (BR-INV-17/18/19/20/21); property-based test (fast-check, PBT-03) for BR-INV-15 (an invitation never exceeds 4 pending requests, even under generated rapid-fire request sequences) and BR-INV-16 (Finalizada only reachable from Confirmada — generate random state sequences and confirm)

### Frontend
- [x] **Step 6**: Implement `app/invitations/create.tsx` — restaurant picker + form, replacing Unit 0 placeholder
- [x] **Step 7**: Implement `app/(tabs)/index.tsx` — real discovery swipe deck (reactivating `react-native-deck-swiper`), replacing the Unit 0/old-app placeholder
- [x] **Step 8**: Implement `app/(tabs)/invitations.tsx` — real "my invitations" list
- [x] **Step 9**: Implement `app/invitations/[id].tsx` — dual owner/non-owner detail view with request/select/cancel actions
- [x] **Step 10**: Add `testID`s per frontend-components.md
- [x] **Step 11**: Frontend testing — covered by root `tsc --noEmit` (0 errors) plus live backend E2E of every flow the UI calls (request success, duplicate 409 → Alert path, no-longer-available 400 → Alert path, owner select/cancel); no frontend unit-test harness exists in the repo (no jest/RTL at root), so behavior tests live at the API layer

### Docs
- [x] **Step 12**: Write `aidlc-docs/construction/invitations-restaurants/code/README.md`

## Verification Plan
- `npx prisma validate`, backend `tsc --noEmit`, backend test suite
- Boot backend, curl-verify: create invitation, discovery feed excludes own/past, request-to-join (1st-4th succeed, 4th auto-closes, 5th blocked because no longer Available), owner selects a participant, cancel from Confirmada state
- Root `tsc --noEmit`
- Confirm `react-native-deck-swiper` is back in active use (not just present in package.json)