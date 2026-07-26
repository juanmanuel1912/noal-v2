# Unit 3: Invitations + Restaurants — Frontend Components

## `app/invitations/create.tsx` (replacing Unit 0 placeholder)
- **State**: date, time, type (LUNCH/DINNER), selected restaurant, message
- **Restaurant picker**: fetches `GET /restaurants/nearby` (using the creator's stored profile coordinates), shows a selectable list (name, address, distance)
- **Form handling**: React Hook Form + `zodResolver(invitationSchema)`
- **Submit**: `POST /invitations` → on success, navigate to `/invitations/[id]` (the newly created one) or back to `/(tabs)/invitations`
- **testID**: `create-invitation-date-input`, `create-invitation-type-lunch`, `create-invitation-type-dinner`, `create-invitation-restaurant-{id}`, `create-invitation-message-input`, `create-invitation-submit-button`

## `app/(tabs)/index.tsx` — Discovery (replacing Unit 0 placeholder)
- Fetches `GET /invitations/available` via TanStack Query
- Renders as a swipeable card deck (reuse `react-native-deck-swiper`, already a dependency from the old app, still listed as unused cruft per Unit 0's notes — this unit puts it back to use)
- Card shows: creator photo (placeholder) + name + age, restaurant name, date, computed distance
- Swipe right → `POST /invitations/:id/requests` (per BR-INV-13/14/17/19 error handling — show a toast/message on failure, e.g. "already requested" or "no longer available")
- Swipe left → skip, no API call
- Tap card → navigate to `/invitations/[id]`

## `app/(tabs)/invitations.tsx` — My Invitations (replacing Unit 0 placeholder)
- Fetches the current user's created invitations (`GET /invitations/mine` — new endpoint alongside the others) grouped/labeled by state
- "+" button navigates to `/invitations/create`
- Tapping an invitation navigates to `/invitations/[id]`

## `app/invitations/[id].tsx` — Invitation Details (replacing Unit 0 placeholder)
- Two modes depending on whether the viewer is the creator:
  - **Non-owner view**: restaurant, date, message, a "Request to Join" button (if `state === AVAILABLE` and no existing pending request from this viewer) or a status indicator ("Request sent", "No longer available", etc.)
  - **Owner view**: same details plus the list of pending requests (`GET /invitations/:id/requests`), each with a "Select" button (`POST /invitations/:id/select`) and a "Cancel Invitation" button (`POST /invitations/:id/cancel`, per BR-INV-12)
- **testID**: `invitation-detail-request-button`, `invitation-detail-cancel-button`, `invitation-request-select-{requestId}`

## Shared Zod Schema

`invitationSchema` in `shared/validation/src/index.ts` (currently an empty placeholder) populated per BR-INV-01–04.

## API Endpoints Summary (for reference during Code Generation)

- `POST /invitations` — create
- `GET /invitations/available` — discovery feed
- `GET /invitations/mine` — creator's own invitations
- `GET /invitations/:id` — detail (shape varies by viewer per above)
- `POST /invitations/:id/requests` — request to join
- `GET /invitations/:id/requests` — owner views pending requests
- `POST /invitations/:id/select` — owner selects a participant
- `POST /invitations/:id/cancel` — owner cancels
- `GET /restaurants/nearby?lat=&lng=` — mock restaurant list sorted by distance