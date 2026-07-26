# Unit 3: Invitations + Restaurants — Business Rules

## Validation Rules (shared Zod `invitationSchema`)

- **BR-INV-01**: `date` required, must be strictly in the future at creation time.
- **BR-INV-02**: `type` required, one of `LUNCH`/`DINNER`.
- **BR-INV-03**: `restaurantId` required, must reference an existing `Restaurant` row.
- **BR-INV-04**: `message` optional, max length (e.g. 300 characters).

## State Machine Rules

- **BR-INV-05**: A newly created invitation always starts in `AVAILABLE` (Draft is not used in this MVP).
- **BR-INV-06**: An invitation only accepts new requests while in `AVAILABLE` state.
- **BR-INV-07 (the corrected "4 active" rule)**: An invitation may have at most 4 `PENDING` requests. The moment the 4th pending request is created, the invitation automatically transitions to `CERRADA` in the same operation — a 5th request can never be attempted because the invitation is no longer `AVAILABLE` (and won't appear in the discovery feed, per BR-INV-11).
- **BR-INV-08**: The owner may select one pending request (`POST /invitations/:id/select`) at any time while there is at least one pending request — this also transitions the invitation to `CERRADA` if it wasn't already (covers the case where the owner picks someone before reaching 4 requests).
- **BR-INV-09**: If the selected participant rejects (Unit 4's responsibility to expose this action), the invitation returns to `AVAILABLE` if it still has other pending requests or room for more (fewer than 4 total), allowing the owner to pick again or receive new requests.
- **BR-INV-10**: A `CONFIRMADA` invitation automatically reads as `FINALIZADA` once its `date` is in the past — computed at read-time, not a stored/cron-driven transition.
- **BR-INV-11**: The discovery feed (`GET /invitations/available`) only returns invitations where `state = AVAILABLE`, `creatorId != viewer`, and `date > now`.
- **BR-INV-12**: The owner may cancel their own invitation from any state (`AVAILABLE`, `CERRADA`, `CONFIRMADA`) — transitions directly to `CANCELADA`. Only the creator may cancel (not participants).
- **BR-INV-13**: A user cannot request to join their own invitation.
- **BR-INV-14**: A user cannot submit a second pending request to the same invitation (one pending request per user per invitation).

## Invariants (PBT-03)

- **BR-INV-15**: An invitation never has more than 4 `PENDING` requests at once — property-based test should verify this holds even under concurrent/rapid request submission (generate sequences of request attempts and confirm the 5th+ is always rejected once state is `CERRADA`).
- **BR-INV-16**: `FINALIZADA` is never reachable from any state other than `CONFIRMADA` (state machine invariant — no transition skips directly to Finalizada).

## Error Handling

- **BR-INV-17**: Requesting to join a non-`AVAILABLE` invitation → `400 Bad Request`, "This invitation is no longer accepting requests."
- **BR-INV-18**: Requesting to join your own invitation → `400 Bad Request`.
- **BR-INV-19**: Duplicate pending request by the same user on the same invitation → `409 Conflict`.
- **BR-INV-20**: Selecting a request that doesn't belong to the invitation, or isn't `PENDING`, or by a non-owner → `403 Forbidden` / `400 Bad Request` as appropriate.
- **BR-INV-21**: Cancelling an invitation you don't own → `403 Forbidden`.