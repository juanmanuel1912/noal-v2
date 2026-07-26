# Feature: Post-Date Reviews — Code Generation Plan

## Context
- **Functional design**: `aidlc-docs/construction/reviews/functional-design/`
- **Depends on**: Unit 4 (Match), reuses `computeEffectiveState`/`resolveEffectiveState` for FINISHED detection

## Steps

### Backend
- [ ] New `Review` model in `schema.prisma`: `id, matchId (Match ref), reviewerId (User ref), revieweeId (User ref), rating (enum BAD/NORMAL/EXCELLENT), createdAt`, unique `(matchId, reviewerId)`. Migrate.
- [ ] `POST /matches/:id/review` in `MatchController`/`MatchService`: validate BR-REVIEW-01 (FINISHED only, reuse existing effective-state helper), BR-REVIEW-02 (no duplicate), BR-REVIEW-03 (must be a match participant), determine `revieweeId` as "the other match participant"
- [ ] Rating aggregation helper: given a userId, compute `{ dominantRating, totalRatings }` from all `Review` rows where they're the reviewee (BR-REVIEW-05/06/07, tie-break toward more positive)
- [ ] Attach `ratingSummary` to every public-profile-facing response: `InvitationService.getAvailable`'s creator, `getOpenToInvite`'s candidates, `getById`'s creator/requesters — reuse the one aggregation helper everywhere, don't duplicate the query
- [ ] Tests: review submission before FINISHED rejected, duplicate rejected, non-participant rejected, dominant-rating tie-break, zero-reviews shows no summary, summary appears correctly on discover/open-to-invite/invitation-detail responses

### Frontend
- [ ] `app/matches/[id].tsx`: "How was your date?" 3-face prompt once FINISHED, `POST /matches/:id/review`, hide after submission
- [ ] Add rating summary display to: `DeckCard` (both invitation and person cards), `app/invitations/[id].tsx` (creator + each requester)
- [ ] `lib/matches.ts` or new `lib/reviews.ts`: `submitReview()`, `RatingSummary` type; extend `CreatorSummary`/`OpenToInviteUser` with optional `ratingSummary`

### Docs
- [ ] `aidlc-docs/construction/reviews/code/README.md`

## Verification
- `npx prisma validate`, backend build/test, root `tsc --noEmit`
- Live E2E: attempt review before FINISHED (expect rejection), fast-forward via a past-dated confirmed match if one exists or construct one, submit review, confirm it appears in the reviewee's summary on discover/open-to-invite, attempt duplicate (expect 409)