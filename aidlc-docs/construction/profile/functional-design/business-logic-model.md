# Unit 2: Profile — Business Logic Model

## Decisions (from functional design questionnaire)
- Photos: mock/placeholder image for now — no real upload/storage service integrated in this MVP (deferred to a later phase, per Q1: Option C)
- Location: mandatory — user cannot proceed past the location step without granting permission (per Q2: Option A)
- Hobbies: predefined multi-select list, reusing the existing `INTERESTS`-style pattern from `lib/constants.ts` (per Q3: Option A)

## Core Processes

### Complete Onboarding (single combined submission, matching the old app's pattern)
1. User progresses through onboarding screens (name → birthday → gender → hobbies/interests → photo → location → final), each step storing its value locally in `onboarding.store.ts` (Zustand) — no API call per step
2. On the "final" step, the client submits ALL fields in one `PATCH /profile/onboard` request: `{ name, birthDate, gender, hobbies, bio, photos (placeholder), city, latitude, longitude }`
3. Backend validates (shared Zod `profileSchema`), updates the authenticated `User` row, sets `isOnboarded = true`
4. Client marks local onboarding complete, navigates to `/(tabs)`

### View Profile
1. `GET /profile/me` (authenticated) returns the current user's full profile, with `age` computed from `birthDate` at read-time (not stored separately, avoids staleness)

### Edit Profile
1. `PATCH /profile/me` (authenticated) — same validated fields as onboarding, callable any time after onboarding to update photos, profession, hobbies, bio, city
2. Location (city/coordinates) is also editable post-onboarding (user can update their location later, e.g. after moving cities)

### Location Permission Flow (mobile, Expo Location)
1. On the location onboarding step, request foreground location permission
2. If granted: reverse-geocode to get city name, store `{ latitude, longitude, city }` locally
3. If denied: show a message explaining location is required (per Q2: Option A), offer a "Try Again" action that re-requests permission — the user cannot advance past this step without granting it

## Out of Scope for This Unit (explicitly deferred)
- Real photo upload/cloud storage (Cloudinary/S3/etc.) — using a placeholder image for now
- Re-verifying location permission changes after initial grant (e.g., if the user revokes permission later in device settings) — not handled in this MVP
