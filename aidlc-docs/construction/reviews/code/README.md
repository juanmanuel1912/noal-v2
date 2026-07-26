# Feature: Post-Date Reviews — Code Summary

Implements the design in `aidlc-docs/construction/reviews/functional-design/`
(business logic model, business rules BR-REVIEW-01..12, domain entities,
frontend components) per `aidlc-docs/construction/plans/reviews-code-generation-plan.md`.

## Backend

### Data model (`backend/prisma/schema.prisma`)
- New `ReviewRating` enum: `BAD | NORMAL | EXCELLENT`.
- New `Review` model: `id, matchId (-> Match), reviewerId (-> User), revieweeId (-> User), rating, createdAt`, with `@@unique([matchId, reviewerId])` enforcing BR-REVIEW-02 at the DB level.
- Migration: `backend/prisma/migrations/20260722065228_add_review_model/`.

### Shared aggregation helper (`backend/src/common/rating-summary.ts`)
- `computeRatingSummary(ratings: ReviewRating[])` — pure function implementing BR-REVIEW-05/06/07 (dominant rating by count, tie-break EXCELLENT > NORMAL > BAD, `null`/`0` for no reviews).
- `getRatingSummary(prisma, userId)` — queries all `Review` rows where the user is the reviewee and calls the pure function above. This is the ONE aggregation helper, reused everywhere a rating summary is attached (no per-call-site reimplementation).

### `MatchService` (`backend/src/match/match.service.ts`)
- `submitReview(matchId, reviewerId, rating)`:
  - BR-REVIEW-12: validates `rating` is one of the 3 enum values (defense in depth — the controller's Zod pipe also validates).
  - BR-REVIEW-01/09: loads the match's invitation and reuses `computeEffectiveState` (from `InvitationService`, Unit 3/4) to confirm it reads as `FINISHED`; otherwise `400`.
  - BR-REVIEW-03/11: confirms `reviewerId` is `user1Id` or `user2Id`; otherwise `403`.
  - BR-REVIEW-04: defensive self-review check (unreachable in practice, since `user1Id !== user2Id` is already guaranteed).
  - Determines `revieweeId` as the other participant, creates the `Review` row, and catches the DB's unique-constraint violation to surface a clean `409` (BR-REVIEW-02/10) instead of a raw Prisma error.
- `getMatch` / `getMyMatches` (via the shared `toMatchDetail`): now also compute and return `invitationState` (the effective state, reusing `computeEffectiveState`), `canReview` (`true` only when `FINISHED` and the viewer hasn't reviewed yet), and `hasReviewed` (per-viewer) — this is what the frontend uses to decide when to show the review prompt instead of the countdown.

### `MatchController` (`backend/src/match/match.controller.ts`)
- New `POST /matches/:id/review`, body `{ rating: 'BAD' | 'NORMAL' | 'EXCELLENT' }`, validated by a Zod schema (BR-REVIEW-12) via the existing `ZodValidationPipe` convention, behind `JwtAuthGuard` like every other route in this controller.

### `InvitationService` (`backend/src/invitation/invitation.service.ts`)
- New private `withRatingSummary(user)` helper wraps `getRatingSummary` and spreads `{ ...user, ratingSummary }` onto any object with an `id`.
- Attached to every public-profile-facing response:
  - `getAvailable` — each invitation card's `creator`.
  - `getOpenToInvite` — each candidate.
  - `getById` — the `creator`.
  - `getRequests` — each pending request's `requester` (so the owner can see a rating summary while deciding who to select).
- This is an accepted N+1 (one `Review` query per user in a list) at this MVP's scale, per the code-generation plan — not batched, to avoid over-engineering a small feature.

### Tests
- `backend/src/common/rating-summary.spec.ts` (new): pure `computeRatingSummary` tie-break cases (including the 3-way EXCELLENT/NORMAL/BAD tie and the EXCELLENT-vs-NORMAL tie), zero-reviews case, and `getRatingSummary`'s reviewee-only filtering.
- `backend/src/match/match.service.spec.ts` (extended): mock `prisma.review` store; `submitReview` tests for BR-REVIEW-01/09 (not yet FINISHED), BR-REVIEW-02/10 (duplicate), BR-REVIEW-03/11 (non-participant), BR-REVIEW-12 (invalid rating), unknown match id, both participants reviewing independently; `getMatch`/`getMyMatches` tests for `invitationState`/`canReview`/`hasReviewed` transitioning correctly and staying per-viewer.
- `backend/src/invitation/invitation.service.spec.ts` (extended): mock `prisma.review` (`findMany` by `revieweeId`) plus a `seedReview` helper; tests confirming `ratingSummary` appears correctly (and as `{ dominantRating: null, totalRatings: 0 }` when absent) on `getAvailable`, `getOpenToInvite`, `getById`, and `getRequests`.

## Frontend

### `lib/reviews.ts` (new)
- `Rating` type, `RatingSummary` interface, `submitReview(matchId, rating)` API helper.
- `RATING_FACE` (emoji per rating) and `ratingSummaryLabel(summary)` — returns `null` when there's nothing to show (BR-REVIEW-07), otherwise e.g. `"😃 mostly excellent (8)"`.

### `lib/matches.ts` (extended)
- `MatchDetail` gains `invitationState`, `canReview`, `hasReviewed`.

### `lib/invitations.ts` (extended)
- `CreatorSummary`, `OpenToInviteUser`, and `RequestSummary.requester` all gain an optional `ratingSummary?: RatingSummary`.

### `components/ui/RatingSummaryBadge.tsx` (new)
- Shared small pill component, `testID="rating-summary-{userId}"`, renders nothing when `ratingSummary` is absent or `totalRatings === 0`. Used by `DeckCard`/`PersonCard` and the invitation detail screen so the badge logic isn't duplicated four times.

### `app/matches/[id].tsx` (extended)
- Once `match.invitationState === 'FINISHED'`: if `hasReviewed` (or just submitted) shows a brief thank-you/acknowledgement card in place of the countdown; otherwise shows the "How was your date?" prompt with three tappable faces (`match-review-face-bad`/`-normal`/`-excellent`), which calls `submitReview` and flips to the thank-you state on success. Before `FINISHED`, the original live countdown is unchanged.

### `app/(tabs)/index.tsx` (extended)
- `DeckCard` (invitation cards) and `PersonCard` ("Invite Me" cards) each render a `RatingSummaryBadge` near the name/age line — a separate element from the existing green "Free Lunch/Dinner" and amber "Invite Me" pulsing corner badges, per the design's explicit instruction not to conflate the two.

### `app/invitations/[id].tsx` (extended)
- Creator's info block and each pending requester's row in the owner's list now render a `RatingSummaryBadge`.

## Deliberate scope boundaries (per the functional design)
- No free-text reviews — just the 3-face rating.
- No consequence tied to a low rating (no suspension/flagging).
- No editing/deleting a submitted review.
- No reminder/nag mechanic beyond the passive prompt on the match detail screen.
- Reviews are never exposed individually/attributed — only the aggregate (`dominantRating`, `totalRatings`) is ever returned (BR-REVIEW-08).
