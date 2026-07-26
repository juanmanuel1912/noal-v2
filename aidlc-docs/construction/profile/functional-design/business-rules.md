# Unit 2: Profile — Business Rules

## Validation Rules (shared Zod `profileSchema`)

- **BR-PROF-01**: `name` required, non-empty string.
- **BR-PROF-02**: `birthDate` required, must result in an age >= 18 (computed at validation time: `today - birthDate >= 18 years`) — dating app, adult-only.
- **BR-PROF-03**: `gender` required, one of a fixed enum (reuse the categories from the prior app: `male`, `female`, `non_binary`, `other`).
- **BR-PROF-04**: `hobbies` is an array of strings from the predefined list (per Q3), 0 to N selections — no minimum required (some users may skip).
- **BR-PROF-05**: `bio` optional, max length (e.g. 500 characters) to keep profile cards readable.
- **BR-PROF-06**: `city` required (derived from location step, per Q2 mandatory location).
- **BR-PROF-07**: `latitude`/`longitude` required together (both or neither) — mandatory per Q2, always present once onboarding completes.
- **BR-PROF-08**: `photos` — for this MVP, always a single placeholder value (e.g. a shared static asset reference), not user-uploaded content (per Q1).

## Business Rules

- **BR-PROF-09**: Age is always computed from `birthDate` at read time — never stored as a separate persisted field (avoids staleness as time passes).
- **BR-PROF-10**: `isOnboarded` transitions from `false` to `true` only when the combined onboarding submission (`PATCH /profile/onboard`) succeeds validation and persists — never set client-side only.
- **BR-PROF-11**: Profile edit (`PATCH /profile/me`) uses the same validation rules as onboarding (BR-PROF-01–08) — partial updates are allowed (a user can update just their bio without resubmitting everything), but any field that IS submitted must still pass its rule.
- **BR-PROF-12**: A user without location permission granted cannot complete onboarding (BR-PROF-06/07 make city/coordinates required, and Q2 makes the location step non-skippable on the client).

## Invariant (PBT-03)

- **BR-PROF-13**: For any successfully onboarded user, `age >= 18` always holds (follows from BR-PROF-02) — property-based test should verify this holds across randomly generated valid birth dates.

## Error Handling

- **BR-PROF-14**: Onboarding/profile submission with invalid fields → `400 Bad Request` with field-level errors (same pattern as Auth's `ZodValidationPipe`).
- **BR-PROF-15**: Onboarding/profile submission with age < 18 → `400 Bad Request` with a clear "must be at least 18" message (part of BR-PROF-02's validation, not a separate code path).
- **BR-PROF-16**: `GET /profile/me` / `PATCH /profile/me` without a valid JWT → `401 Unauthorized` (via the existing `JwtAuthGuard`).
