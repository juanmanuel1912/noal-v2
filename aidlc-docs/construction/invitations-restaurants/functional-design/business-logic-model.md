# Unit 3: Invitations + Restaurants — Business Logic Model

## Decisions (from functional design questionnaire + clarification round)
- Draft state exists in the schema but is unused in this MVP — creating an invitation publishes it directly to "Available" (Q1: A)
- Confirmada → Finalizada is automatic, computed at read-time by comparing the invitation's date against now (Q2: A) — no background job
- The creator can cancel an invitation from ANY state, including after Confirmada (Q3: B)
- **Correction to Application Design's original assumption**: the "max 4" limit is **per invitation** (how many pending requests one invitation can receive), NOT a global cap on how many invitations a single requesting user can apply to (Clarification Q1: A) — `RequestComponent.getActiveRequestCount` from Application Design's component-methods.md is superseded; there is no per-user request cap in this MVP
- When an invitation reaches 4 pending requests, it automatically transitions to "Cerrada" and disappears from the explore feed — a 5th request is never attempted because the invitation is no longer "Available" (Clarification Q2: B)
- The explore feed shows only "Available" invitations, excludes the viewer's own invitations, and excludes invitations whose date/time has already passed (Q5: A)

## Invitation State Machine

```mermaid
stateDiagram-v2
    [*] --> Available: create (skips Draft in this MVP)
    Available --> Cerrada: 4th pending request arrives (auto)
    Available --> Cerrada: owner selects a participant early (before 4 requests)
    Cerrada --> Confirmada: selected participant accepts
    Cerrada --> Available: selected participant rejects (if other pending requests remain, owner can pick again; otherwise reopens to new requests)
    Confirmada --> Finalizada: date/time has passed (computed at read-time)
    Available --> Cancelada: owner cancels
    Cerrada --> Cancelada: owner cancels
    Confirmada --> Cancelada: owner cancels
```

## Core Processes

### Create Invitation
1. Creator submits `{ date, type (LUNCH/DINNER), restaurantId, message? }` (validated via shared Zod `invitationSchema`)
2. Backend validates: `date` must be in the future, `restaurantId` must reference an existing `Restaurant`
3. Invitation created with `state = AVAILABLE` immediately (no Draft step in this MVP)

### Explore Invitations (discovery feed)
1. `GET /invitations/available` — returns invitations where `state = AVAILABLE`, `creatorId != viewer's id`, `date > now`
2. Each card includes creator's public profile summary (name, age, photos placeholder), restaurant, date, computed distance (viewer's stored coordinates vs restaurant's coordinates)

### Request to Join
1. Requester submits `POST /invitations/:id/requests`
2. Backend validates: invitation exists and is `AVAILABLE`, requester is not the creator, requester doesn't already have a pending request on this invitation
3. Create `Request` with `status = PENDING`
4. Count pending requests for this invitation; if count reaches 4, transition invitation to `CERRADA` (CLOSED) in the same operation

### Owner Views and Selects
1. `GET /invitations/:id/requests` (owner only) — lists pending requests with requester profile summaries
2. `POST /invitations/:id/select` `{ requestId }` — owner picks one pending request; if invitation is still `AVAILABLE` (fewer than 4 requests received), transition to `CERRADA` as part of this action; mark the chosen `Request.status` — actually stays `PENDING` until the selected person responds (see Match unit for the accept/reject flow, which is Unit 4's responsibility, not this unit's)

### Auto-Finalize (read-time computation)
- Any `GET` that returns a `Confirmada` invitation checks `date < now`; if true, the response reflects `Finalizada` (and this unit's read path persists the transition on read — simple lazy transition, no cron job)

### Cancel
- `POST /invitations/:id/cancel` (owner only, any state) → `state = CANCELADA`

## Restaurant (Mock Data)

- Seeded with a handful of realistic Lima, Perú restaurants (name, address, lat/lng, a mock `placeId`-shaped string) — matching the Peru-localization already established for user profiles
- `GET /restaurants/nearby?lat=&lng=` returns all seeded restaurants sorted by distance from the given coordinates (no strict radius cutoff needed given the small mock dataset — "nearby" just means "closest first")

## Out of Scope for This Unit (explicitly deferred)
- Real Google Places integration (mock data only, per earlier decision)
- Draft state UI (schema supports it, no screen uses it)
- Background jobs for state transitions (all computed at read-time)