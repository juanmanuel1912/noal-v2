# Unit 4: Match — Frontend Components

## `app/invitations/[id].tsx` (extending Unit 3's version)
- The selected participant (the one who was picked, per Unit 3's `select`) sees an "You were selected!" call-to-action with Accept/Reject buttons instead of the normal "Request to Join" state, when viewing their own selected-but-unanswered request
- Calls `POST /requests/:id/respond` — on accept, navigates to `/matches/[matchId]`; on reject, shows a confirmation and returns to the invitations list
- testID: `invitation-respond-accept-button`, `invitation-respond-reject-button`

## `app/(tabs)/matches.tsx` (replacing Unit 0/prior placeholder)
- Fetches `GET /matches/mine` via TanStack Query
- Lists confirmed matches: other user's photo/name, restaurant, date
- Tap → `/matches/[id]`

## `app/matches/[id].tsx` (replacing Unit 0 placeholder)
- Fetches `GET /matches/:id`
- Shows both users' photos (placeholder) side by side, restaurant name/address, date, and a live-updating countdown (`setInterval` or a countdown hook, computed from `date`)
- On mount (or when this screen is first reached after a match is confirmed), schedules the two local notifications (BR-MATCH-09) via `expo-notifications` if not already scheduled for this match (store a local flag, e.g. in AsyncStorage keyed by match id, to avoid duplicate scheduling on repeat visits)

## Notification Scheduling Helper

A small `lib/notifications.ts` module: `scheduleMatchReminders(matchId, matchDate)` — computes the two target times (8pm night-before, 1-hour-before), skips any that are already in the past, calls `Notifications.scheduleNotificationAsync` for each, and records in AsyncStorage that this match's notifications were already scheduled (idempotency, avoids duplicates on re-render/re-visit).

## testID Conventions

- `invitation-respond-accept-button`, `invitation-respond-reject-button`
- `match-detail-countdown` (for potential future automation, even though it's just a text display)