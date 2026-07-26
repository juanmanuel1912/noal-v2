# Unit 4: Match — Business Logic Model

## Decisions (from functional design questionnaire)
- Other pending requests are untouched at selection time — only the selected request moves to a "awaiting response" sub-state; if the selected participant rejects, the others remain available for the owner to pick from (Q1: B)
- If rejected, the owner must manually call `select` again on a different pending request — no auto-advance (Q2: A)
- Local notification reminders: two scheduled — the night before, and 1 hour before the confirmed date (Q3: B)

## Core Processes

### Respond to Selection (the selected participant's action)
1. The selected participant calls `POST /requests/:id/respond` `{ accept: boolean }`
2. Backend validates: the request belongs to the responding user, and it is the currently-selected request on its invitation
3. **If accept**:
   - `Request.status = ACCEPTED`
   - All OTHER pending requests on the same invitation transition to `REJECTED` (this is the point where they become void, per Q1 — "only when the selected one accepts")
   - Create a `Match` row linking the invitation, the accepted request, and both users
   - Invitation transitions to `CONFIRMADA`
4. **If reject**:
   - `Request.status = REJECTED` (just this one)
   - Invitation transitions back to `AVAILABLE` (per Unit 3's BR-INV-09) — other pending requests remain `PENDING`, untouched
   - The owner must call `select` again manually (Q2: A) to pick a different pending request, or the invitation can receive new requests if under the 4-cap

### View Match
1. `GET /matches/:id` (either matched user) — returns both users' profile summaries (photos placeholder, name, age), restaurant, date, and a computed `secondsUntil` for the countdown
2. `GET /matches/mine` — list of all confirmed matches for the current user

### Local Notification Scheduling (mobile, client-only)
1. When a match is confirmed (client receives/fetches match data with a future date), schedule two local notifications via `expo-notifications`: one for "the night before" (e.g., 8pm the day before the date) and one for 1 hour before
2. If the app is opened after a scheduled notification's time has already passed, don't reschedule it (no point notifying about the past)
3. No backend involvement — purely computed and scheduled from data already fetched to the device (per Application Design Q2)

## Out of Scope for This Unit
- Real push notifications (Firebase Cloud Messaging) — explicitly deferred to a later phase per the original requirements
- Any chat/messaging between matched users (per Application Design Q1 — not in this MVP)