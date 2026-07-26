# Unit 2: Profile — Code Generation Plan

## Context and Dependencies
- **Depends on**: Unit 1: Auth (JwtAuthGuard, User table with auth fields already populated)
- **Requirements covered**: RF-3 (Ubicación), RF-4 (Perfil)
- **Functional design source**: `aidlc-docs/construction/profile/functional-design/`

## Steps

### Backend
- [ ] **Step 1**: Populate `shared/validation/src/index.ts`'s `profileSchema` per BR-PROF-01–08 (name, birthDate with 18+ check, gender enum, hobbies array, bio optional max 500, city required, latitude/longitude required together, photos placeholder)
- [ ] **Step 2**: Create `backend/src/profile/profile.module.ts`, `profile.controller.ts`, `profile.service.ts`
  - `ProfileService.onboard(userId, data)`: validates via profileSchema (already done at controller level via ZodValidationPipe, service assumes valid input), updates `User` row, sets `isOnboarded = true` (BR-PROF-10), sets `photos` to a fixed placeholder value
  - `ProfileService.getProfile(userId)`: reads `User`, computes `age` from `birthDate` (BR-PROF-09), returns `ProfileView` shape (excludes email/password/coordinates from the response body per domain-entities.md, but coordinates ARE needed internally for later units' distance calc — keep them in the DB, just don't expose in this response)
  - `ProfileService.updateProfile(userId, data)`: partial update (BR-PROF-11), same validation rules per field submitted
  - `ProfileController`: `PATCH /profile/onboard`, `GET /profile/me`, `PATCH /profile/me` — all behind `JwtAuthGuard` (reusing the guard from Unit 0/1), all POST/PATCH bodies through `ZodValidationPipe(profileSchema.partial())` for the update endpoint (full schema for onboard)
- [ ] **Step 3**: Update `backend/src/app.module.ts` to import `ProfileModule`
- [ ] **Step 4**: Business Logic Unit Testing — example-based tests for onboard success, onboard with age<18 rejected (400), profile fetch returns computed age not stored age, partial update only changes submitted fields; property-based test (fast-check, PBT-03) for BR-PROF-13 (any successfully onboarded user has age >= 18 — generate random valid birth dates and confirm the invariant, plus generate invalid too-young dates and confirm rejection)

### Frontend
- [ ] **Step 5**: Implement `app/onboarding/name.tsx`, `birthday.tsx`, `gender.tsx`, `interests.tsx` (hobbies), `photo.tsx`, `location.tsx` — replacing Unit 0 placeholders with real local-state capture into `onboarding.store.ts` (extend the store's shape to match: name, birthDate, gender, hobbies, bio, city, latitude, longitude)
- [ ] **Step 6**: Implement `app/onboarding/location.tsx`'s permission flow with `expo-location` (request → reverse-geocode → store; deny → retry prompt, no skip)
- [ ] **Step 7**: Implement `app/onboarding/final.tsx` — combined submit to `PATCH /profile/onboard`, navigate to `/(tabs)` on success, inline errors on 400
- [ ] **Step 8**: Create `app/profile/edit.tsx` — pre-filled form, `PATCH /profile/me` partial update
- [ ] **Step 9**: Implement `app/(tabs)/profile.tsx` real data fetch (`GET /profile/me` via TanStack Query) replacing Unit 0's placeholder
- [ ] **Step 10**: Fix `app/_layout.tsx`'s `NavigationGuard` — fetch `/profile/me` after hydration, route to `/onboarding/name` if not onboarded, `/(tabs)` if onboarded (resolves Unit 1's deferred simplification)
- [ ] **Step 11**: Add `testID`s per frontend-components.md
- [ ] **Step 12**: Frontend testing — validation blocking (age<18 client-side warning, location step non-skippable), interaction flow through the full onboarding sequence

### Docs
- [ ] **Step 13**: Write `aidlc-docs/construction/profile/code/README.md`

## Verification Plan
- `npx prisma validate`, backend `tsc --noEmit`, backend test suite
- Boot backend, curl-verify: onboard with valid data, onboard with age<18 (expect 400), get profile (confirm computed age, confirm email/password NOT in response), partial update (confirm only submitted field changes)
- Root `tsc --noEmit`
- Trace navigation guard logic manually for both onboarded and non-onboarded states
