# Feature: Post-Date Reviews — Domain Entities

## Review (new table)

| Field | Type | Notes |
|---|---|---|
| `id` | String (UUID) | |
| `matchId` | String (Match ref) | |
| `reviewerId` | String (User ref) | Who submitted the review |
| `revieweeId` | String (User ref) | Who was reviewed |
| `rating` | Enum `BAD`/`NORMAL`/`EXCELLENT` | |
| `createdAt` | DateTime | |

Unique constraint: `(matchId, reviewerId)` — enforces BR-REVIEW-02 (one review per participant per match) at the database level, not just application logic.

## Value Objects

- **SubmitReviewInput**: `{ rating: 'BAD' | 'NORMAL' | 'EXCELLENT' }`
- **RatingSummary** (attached to any public profile view): `{ dominantRating: 'BAD' | 'NORMAL' | 'EXCELLENT' | null, totalRatings: number }`

## Relationships

`Review.matchId` → `Match` (existing), `Review.reviewerId`/`revieweeId` → `User` (existing) — one new table, no changes to existing tables.