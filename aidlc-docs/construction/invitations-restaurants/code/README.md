# Unit 3: Invitations + Restaurants — Code Summary

Implements RF-5 through RF-8 (create invitation, restaurant selection, explore invitations, request to participate) per the functional design in `../functional-design/`.

## Shared Validation

- `shared/validation/src/index.ts` — `invitationSchema` populated (BR-INV-01..04): `date` coerced and required to be strictly in the future, `type` enum `LUNCH`/`DINNER`, `restaurantId` required, `message` optional max 300 chars. `INVITATION_TYPES` exported for UI use. Rebuilt to `dist/` (symlinked into backend and mobile via `file:` deps).

## Backend

### Restaurant module (`backend/src/restaurant/`)
- `GET /restaurants/nearby?lat=&lng=` (JWT-guarded). Returns all seeded restaurants sorted by Haversine distance. `lat`/`lng` are optional; when omitted the service falls back to the authenticated user's stored profile coordinates (Unit 2). This fallback exists because `GET /profile/me` deliberately never exposes lat/lng, so the mobile client cannot pass them — it simply calls the endpoint with no params.
- `backend/src/common/geo.ts` — pure `haversineDistanceKm` + `roundKm` helpers, shared with the invitation service and property-tested.
- `backend/prisma/seed.ts` — idempotent upsert (keyed by mock `placeId`) of 8 realistic Lima, Perú restaurants (Miraflores / Barranco / San Isidro). Run with `npm run db:seed` (also wired to `prisma db seed`). No schema migration was needed for this unit.

### Invitation module (`backend/src/invitation/`)
All routes JWT-guarded; user id read from `req.user.sub`.

| Route | Behavior | Rules |
|---|---|---|
| `POST /invitations` | Zod-validated create; restaurant must exist; state = `AVAILABLE` immediately (Draft unused) | BR-INV-01/03/05 |
| `GET /invitations/available` | Discovery feed: `AVAILABLE`, not viewer's own, future-dated; cards carry creator summary (computed age), restaurant, `distanceKm` from viewer's stored coords | BR-INV-11 |
| `GET /invitations/mine` | Creator's invitations, any state, read-time FINISHED applied, `pendingRequestCount` | BR-INV-10 |
| `GET /invitations/:id` | Detail with `isOwner`, `myRequest` (viewer's own request status), `pendingRequestCount`, distance | — |
| `POST /invitations/:id/requests` | Full validation chain (exists → not own → effectively AVAILABLE and future-dated → no duplicate) then transactional create + auto-close at 4 pending | BR-INV-06/07/13/14/17/18/19 |
| `GET /invitations/:id/requests` | Owner-only pending requests with requester profile summaries | BR-INV-20 |
| `POST /invitations/:id/select` | Owner picks one PENDING request; `AVAILABLE → CLOSED` if needed; the chosen request stays PENDING (accept/reject is Unit 4's Match flow) | BR-INV-08/20 |
| `POST /invitations/:id/cancel` | Owner-only from AVAILABLE/CLOSED/CONFIRMED → CANCELLED; FINISHED/already-CANCELLED rejected | BR-INV-12/21 |

- `computeEffectiveState(state, date)` — exported pure function: `CONFIRMED` + past date reads as `FINISHED`; every read path applies it and lazily persists the transition (no cron). It is the ONLY code path that produces `FINISHED` (BR-INV-10/16).
- Error mapping: 400 `BadRequestException` (BR-INV-17/18/20), 409 `ConflictException` (BR-INV-19), 403 `ForbiddenException` (BR-INV-20/21), 404 for missing invitations.
- `backend/src/app.module.ts` imports `RestaurantModule` + `InvitationModule`.

### Tests (`backend/src/invitation/invitation.service.spec.ts`)
In-memory mocked Prisma layer (same pattern as the profile spec). 28 new tests:
- Example-based: schema validation (BR-INV-01..04), create happy/error paths, feed exclusions, the full request-to-join validation chain, 4th-request auto-close, 5th-request rejection, select and cancel authorization, read-time FINISHED.
- Property-based (fast-check, PBT-03):
  - BR-INV-15: sequences of 1–6 request attempts — never more than 4 PENDING, every attempt after the 4th rejected, invitation CLOSED at 4.
  - BR-INV-16: random states × dates — `FINISHED` is only ever produced from `CONFIRMED` with a past date; all other states pass through unchanged.
  - Haversine: distance(A,A) = 0, symmetry, non-negativity.

## Mobile (Expo Router)

- `lib/invitations.ts` — typed API helpers (pattern of `lib/profile.ts`) + shared UI formatters (`STATE_LABELS`, `formatInvitationDate`, `apiErrorMessage`).
- `app/invitations/create.tsx` — RHF + `zodResolver` over `invitationSchema.extend(...)` (date adapted to the text input, converted to ISO on submit; server re-validates with the real schema). Type toggle, restaurant picker from `GET /restaurants/nearby`, optional message. Navigates to the new invitation's detail on success. All required testIDs present.
- `app/(tabs)/index.tsx` — real discovery deck using `react-native-deck-swiper` (dependency reactivated) fed by TanStack Query. Swipe right → `POST /invitations/:id/requests` with `Alert` on BR-INV error cases; swipe left → skip; tap → detail. Empty/exhausted/error states with refresh.
- `app/(tabs)/invitations.tsx` — `GET /invitations/mine` grouped by state with colored badges, pending-request counts, "+" to create, refetch on focus + pull-to-refresh.
- `app/invitations/[id].tsx` — dual-mode detail: owner sees pending requests (select per request, cancel invitation), non-owner sees Request to Join / "Request sent" / "No longer available". All required testIDs present.
- Visual style follows the established "Vibrant Social" look (pink-500 primary, gray-50 backgrounds, white cards).

## Verification (2026-07-17)

- `npx prisma validate` — valid
- Backend `npm run build` — clean; `npm test` — 4 suites, 53 tests, all passing
- Root `npx tsc --noEmit` — 0 errors
- Live E2E walkthrough (6 fresh users): all 19 checks passed — feed exclusion, duplicate 409, own-invitation 400, auto-close at the 4th request, 5th request 400, owner select, non-owner 403s, cancel from CLOSED. Test data removed from the DB afterward.

## Notes / deviations
- `GET /restaurants/nearby` accepts optional `lat`/`lng` with a stored-coordinates fallback (rationale above).
- Requesting a past-dated but still-`AVAILABLE` invitation is rejected with the BR-INV-17 message (defense in depth — the feed already hides past-dated invitations).
- No `selectedRequestId` column exists in the schema; per the functional design the selected request stays `PENDING` and Unit 4 (Match) owns the accept/reject flow.