# Feature: Post-Date Reviews — Business Logic Model

## Decisions (from design questionnaire)
- Reviews only allowed after the date's invitation reaches effective state `FINISHED` (Q1: A)
- Only the two matched participants can review each other, once each, mutual (Q2: A)
- Anonymous — aggregated into the reviewed person's profile, not shown as an attributed public comment (Q3: A)
- Optional — never blocks any app functionality (Q4: A)
- Summary shown to others: dominant face + total count (e.g. "😃 mostly excellent (8 ratings)") (Q5: A)

## Core Processes

### Submit a Review
1. Given a `matchId`, either participant can submit `POST /matches/:id/review` `{ rating: 'BAD' | 'NORMAL' | 'EXCELLENT' }` once the match's underlying invitation has effective state `FINISHED` (reuse the existing `computeEffectiveState`/`resolveEffectiveState` helper from Unit 3/4 — don't reimplement)
2. Each participant may only submit once per match (BR-REVIEW-02) — the OTHER participant's review, if any, is not revealed to them (anonymity/no-collusion, though low-stakes here since it's a 3-point scale, not free text)
3. Reviews are optional — no reminder/nag mechanic required for this pass beyond a simple prompt opportunity on the match detail screen once `FINISHED`

### View Aggregate Rating
1. `GET /profile/me` and any place a user's public profile is shown to others (discover cards, direct-invite "person" cards, invitation detail) gains a computed summary: `{ dominantRating: 'BAD'|'NORMAL'|'EXCELLENT'|null, totalRatings: number }`
2. `dominantRating` is `null` when `totalRatings === 0` (no reviews yet — nothing shown in that case, not a fabricated default)
3. "Dominant" = the rating value with the highest count; ties broken toward the more positive rating (EXCELLENT > NORMAL > BAD) as a reasonable, simple tiebreak

## Out of Scope
- Free-text review comments (just the 3-face rating)
- Any consequence tied to a low rating (no automatic suspension, no admin flagging) — purely informational
- Editing/deleting a submitted review
- Reminders/notifications nudging users to leave a review