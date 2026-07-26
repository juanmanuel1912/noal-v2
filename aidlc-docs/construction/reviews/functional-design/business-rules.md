# Feature: Post-Date Reviews — Business Rules

## Eligibility Rules

- **BR-REVIEW-01**: A review may only be submitted for a match whose invitation has effective state `FINISHED` (date/time in the past on a `CONFIRMED` invitation) — `400 Bad Request` otherwise ("You can review this date once it's happened").
- **BR-REVIEW-02**: Each participant may submit at most one review per match — a second attempt by the same user → `409 Conflict`.
- **BR-REVIEW-03**: Only the two users who are `user1`/`user2` on the match may review it — anyone else → `403 Forbidden`.
- **BR-REVIEW-04**: A user cannot review themselves (not reachable in practice since `user1 !== user2` is already guaranteed by BR-MATCH-04, but validated defensively anyway).

## Aggregation Rules

- **BR-REVIEW-05**: A user's `dominantRating` is the rating value (`BAD`/`NORMAL`/`EXCELLENT`) with the most reviews among all reviews where they are the reviewed party; ties break toward the more positive value.
- **BR-REVIEW-06**: `totalRatings` counts all reviews ever received, regardless of dominant value.
- **BR-REVIEW-07**: A user with zero reviews shows no rating summary at all (no fabricated "neutral" default) — BR-DIRECT-style honesty about absence of data.
- **BR-REVIEW-08**: Reviews are never shown individually/attributed to the public — only the aggregate (`dominantRating`, `totalRatings`) is exposed via any profile-facing endpoint.

## Error Handling

- **BR-REVIEW-09**: Reviewing a not-yet-finished match → `400 Bad Request`.
- **BR-REVIEW-10**: Duplicate review by the same user on the same match → `409 Conflict`.
- **BR-REVIEW-11**: Reviewing a match you're not part of → `403 Forbidden`.
- **BR-REVIEW-12**: Invalid `rating` value (not one of the 3 enum values) → `400 Bad Request`.