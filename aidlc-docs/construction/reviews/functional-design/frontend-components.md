# Feature: Post-Date Reviews — Frontend Components

## `app/matches/[id].tsx` (extend existing)
- Once the match's invitation reads as effective state `FINISHED` (already computed server-side, exposed in the match detail response), show a "How was your date?" prompt with 3 tappable faces (😞 😐 😃) instead of (or alongside) the countdown, which no longer makes sense post-date
- Tapping a face submits `POST /matches/:id/review`; show a simple "Thanks!" confirmation, then hide the prompt (optional — user can also just navigate away without rating, per BR-REVIEW being fully optional)
- If the user already reviewed this match, don't show the prompt again (check response/local state)

## Wherever a public profile summary is shown (extend existing)
Add the dominant-face + count summary (when `totalRatings > 0`) to:
- Discover cards (`app/(tabs)/index.tsx`'s `DeckCard`) — small addition near the name/age line, e.g. "😃 mostly excellent (8)"
- "Open to being invited" person cards (from the direct-invite feature, same file) — same treatment
- Invitation detail (`app/invitations/[id].tsx`) — creator's rating summary shown alongside their other info
- Owner's pending-requests list (same file) — each requester's summary shown too, since the owner is deciding who to pick

## Shared Types
- New `lib/reviews.ts` (or extend `lib/matches.ts`) — `submitReview(matchId, rating)`, `RatingSummary` type
- Extend `CreatorSummary` (in `lib/invitations.ts`) and `Profile` (in `lib/profile.ts`) with an optional `ratingSummary?: { dominantRating, totalRatings }` field, populated wherever the backend now includes it

## testID Conventions
- `match-review-face-bad`, `match-review-face-normal`, `match-review-face-excellent`
- `rating-summary-{userId}` (wherever a summary badge is rendered)