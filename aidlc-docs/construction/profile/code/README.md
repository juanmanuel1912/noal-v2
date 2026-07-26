# Unit 2: Profile — Implementation Notes

## Endpoints (all require `Authorization: Bearer <accessToken>`)

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| `PATCH` | `/profile/onboard` | Full `profileSchema` payload | Validates BR-PROF-01..08, persists, sets `photos: ["placeholder-avatar"]` and `isOnboarded: true` (BR-PROF-08/10). Returns the public profile. |
| `GET` | `/profile/me` | — | Returns `{ id, name, age, gender, hobbies, bio, city, photos, profession, isOnboarded }`. `age` is computed from `birthDate` at read time (BR-PROF-09). Never includes `email`, `password`, `latitude`, `longitude`. |
| `PATCH` | `/profile/me` | Any subset of `profileSchema` fields (`profileSchema.partial()`) | Partial update (BR-PROF-11); submitted fields still validated. Client-sent `photos` are ignored. |

Missing/invalid JWT → `401`. Validation failure → `400` with `{ message, errors (per-field), formErrors }` via the shared `ZodValidationPipe`.

### Onboarding payload example

```json
{
  "name": "Alice",
  "birthDate": "1999-04-23",
  "gender": "female",
  "hobbies": ["Music", "Travel"],
  "bio": "optional, max 500 chars",
  "city": "Bogotá",
  "latitude": 4.711,
  "longitude": -74.0721
}
```

## Key files

- `shared/validation/src/index.ts` — `profileSchema` (BR-PROF-01..08), `computeAge()` (leap-year/month-boundary safe, BR-PROF-09), `GENDERS` enum. Rebuilt into `dist/` and shared by backend + mobile.
- `backend/src/profile/` — `profile.module.ts`, `profile.controller.ts`, `profile.service.ts` (public-profile mapper strips email/password/coordinates).
- `backend/src/profile/profile.service.spec.ts` — example-based tests plus fast-check property tests for BR-PROF-13 (any valid onboarded user has computed `age >= 18`; any under-18 birthDate is rejected).
- `backend/prisma/migrations/20260717062955_add_gender_to_user/` — added `gender String?` to `User` (BR-PROF-03 needed a column; it did not exist after Unit 1).
- Mobile: `store/onboarding.store.ts` (wizard state), `app/onboarding/*` (real screens), `app/(tabs)/profile.tsx` (TanStack Query on `GET /profile/me`), `app/profile/edit.tsx` (`PATCH /profile/me`), `lib/profile.ts` (shared `Profile` type + `fetchProfile()`), `app/_layout.tsx` `NavigationGuard` (routes by `isOnboarded`).

## Simplifications (MVP)

- **Photos** (BR-PROF-08): server always sets `["placeholder-avatar"]`; the client never uploads. The photo onboarding step is a static preview + Continue.
- **Birthday input**: plain `YYYY-MM-DD` text input with inline validation and an under-18 warning — no native date-picker dependency added. Real enforcement is server-side (`400` on submit).
- **Hobbies**: validated backend-side as `string[]` only; the fixed `INTERESTS` list is enforced by the UI (chips), not the schema.
- **Gender stored as `String?`** in Postgres rather than a Prisma enum, keeping the migration additive; the Zod enum (`male | female | non_binary | other`) is the source of truth.
- **Location**: mandatory. `expo-location` foreground permission + `reverseGeocodeAsync` for the city; a denied permission shows an explanation with "Try Again" and blocks progress (BR-PROF-12).
- **Profile edit screen** covers name, bio, city, profession, gender, hobbies. `birthDate` is not editable in the UI (rarely changes; still editable via `PATCH /profile/me` if ever needed).
- **Routing**: `NavigationGuard` fetches `GET /profile/me` after token hydration and routes `isOnboarded ? /(tabs) : /onboarding/name`; any fetch failure falls back to `/welcome`. Login does the same check so a half-onboarded user resumes the wizard.
