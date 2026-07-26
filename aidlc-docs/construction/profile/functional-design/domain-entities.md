# Unit 2: Profile — Domain Entities

## User (fields this unit populates, on top of Auth's email/password/role)

| Field | Type | Notes |
|---|---|---|
| `name` | String | BR-PROF-01 |
| `birthDate` | DateTime | BR-PROF-02 — age computed from this, never stored separately |
| `gender` | String (enum-like) | BR-PROF-03 |
| `hobbies` | String[] | BR-PROF-04, predefined list |
| `bio` | String? | BR-PROF-05 |
| `city` | String | BR-PROF-06 |
| `latitude` / `longitude` | Float | BR-PROF-07 |
| `photos` | String[] | BR-PROF-08 — placeholder value(s) for this MVP |
| `isOnboarded` | Boolean | BR-PROF-10 |

`profession` exists in the Prisma schema already but wasn't in the original 13-feature list under a separate name — treated as an optional free-text field alongside the above (not gated by a dedicated question since it's a simple optional string with no special validation).

## Value Objects (not persisted)

- **OnboardingInput**: `{ name, birthDate, gender, hobbies, bio?, city, latitude, longitude }` (photos handled separately as a fixed placeholder, not part of user input in this MVP)
- **ProfileView**: `{ id, name, age (computed), gender, hobbies, bio, city, photos, profession }` — excludes email/password/coordinates from the general view (coordinates are internal, used for distance calculation, not displayed)

## Relationships

None new — `User` already has its relations to `Invitation`/`Request`/`Match` from Unit 0's schema; this unit just populates fields, no schema changes needed.
