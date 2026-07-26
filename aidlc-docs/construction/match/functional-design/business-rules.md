# Unit 4: Match — Business Rules

## Response Rules

- **BR-MATCH-01**: Only the request that is currently selected (per Unit 3's `select` action) can be responded to via `POST /requests/:id/respond` — attempting to respond to a request that was never selected → `400 Bad Request`.
- **BR-MATCH-02**: Only the user who owns the request (the requester, not the invitation creator) can respond to it → `403 Forbidden` otherwise.
- **BR-MATCH-03**: A request can only be responded to once — responding to an already-`ACCEPTED`/`REJECTED` request → `400 Bad Request`.
- **BR-MATCH-04**: On accept: the responding request → `ACCEPTED`; all OTHER `PENDING` requests on the same invitation → `REJECTED` (BR-MATCH rule, not Unit 3's — this is the point where "the others become void," per the user's original clarification); a `Match` row is created; the invitation → `CONFIRMADA`.
- **BR-MATCH-05**: On reject: the responding request → `REJECTED` only; other `PENDING` requests are untouched; the invitation → `AVAILABLE` (carrying forward Unit 3's BR-INV-09); the owner must call `select` again manually to choose a different pending request (no auto-advance).

## Match Rules

- **BR-MATCH-06**: A `Match` is only ever created as a direct result of BR-MATCH-04 (accept) — never created any other way (invariant, testable).
- **BR-MATCH-07**: `Match.invitationId` and `Match.requestId` are each unique (one match per invitation, one match per request) — already enforced at the schema level from Unit 0.
- **BR-MATCH-08**: The countdown shown to users is computed client-side as `matchDate - now`, refreshed live — the backend just returns the raw `date`, no server-side countdown state.

## Notification Rules

- **BR-MATCH-09**: Two local notifications are scheduled per confirmed match: one at 8pm the night before the date, one 1 hour before the date (Q3: B).
- **BR-MATCH-10**: A notification whose scheduled time has already passed at scheduling time is not scheduled (no retroactive notifications).
- **BR-MATCH-11**: No server-triggered push notifications exist in this MVP — all scheduling happens client-side from already-fetched match data (per Application Design Q2).

## Error Handling

- **BR-MATCH-12**: Responding to a non-existent or non-selected request → `400 Bad Request`.
- **BR-MATCH-13**: Responding as a user who doesn't own the request → `403 Forbidden`.
- **BR-MATCH-14**: Double-responding → `400 Bad Request`, "This request has already been answered."
- **BR-MATCH-15**: Fetching a match you're not part of → `403 Forbidden`.