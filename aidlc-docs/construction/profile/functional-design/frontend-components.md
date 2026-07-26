# Unit 2: Profile — Frontend Components

## Onboarding Screens (replacing Unit 0's placeholders, filling `onboarding.store.ts` locally, no per-step API calls)

### `app/onboarding/name.tsx`
- **State**: local `name` field, synced to `onboarding.store.ts` on next
- **Validation**: non-empty (BR-PROF-01), client-side only (full validation happens at final submit)

### `app/onboarding/birthday.tsx`
- **State**: date picker, synced to store
- **Validation**: computed age >= 18 shown as inline feedback (BR-PROF-02) before allowing "Next"

### `app/onboarding/gender.tsx`
- Selection among the fixed enum (BR-PROF-03)

### `app/onboarding/interests.tsx` (hobbies)
- Multi-select from `INTERESTS` (reused from `lib/constants.ts`, per Q3)

### `app/onboarding/photo.tsx`
- Per Q1: shows a placeholder image preview, a disabled/"coming soon" upload button, and a "Continue" action — no real picker wiring needed this unit (can leave `expo-image-picker` integration for a later phase)

### `app/onboarding/location.tsx`
- Requests foreground location permission (`expo-location`)
- On grant: reverse-geocode → city, store `{ latitude, longitude, city }`
- On deny: show explanation + "Try Again" button (per Q2 — mandatory, cannot skip)

### `app/onboarding/final.tsx`
- Displays a summary of entered fields (optional nicety) and a submit button
- On submit: `PATCH /profile/onboard` with the full combined payload from `onboarding.store.ts`
- On success: `auth.store.ts` isn't directly touched (isOnboarded lives on the server-fetched profile, not the auth store) — client refetches `/profile/me` (or the onboarding response returns the updated profile) and navigates to `/(tabs)`
- On validation error (400): show field-level errors inline (BR-PROF-14/15)

## Profile Tab

### `app/(tabs)/profile.tsx`
- **Data**: `GET /profile/me` via TanStack Query (`useQuery`)
- **Display**: photos (placeholder), name + computed age, profession, hobbies, bio, city
- **Edit**: navigates to a profile-edit screen (new: `app/profile/edit.tsx`) pre-filled with current values, submitting via `PATCH /profile/me` (partial update allowed per BR-PROF-11)

## Navigation Guard Fix

`app/_layout.tsx`'s `NavigationGuard` (currently always routing authenticated users to `/(tabs)`, a Unit 1 simplification) is updated to fetch `/profile/me` after hydration and route to `/onboarding/name` if `isOnboarded === false`, else `/(tabs)` — resolving the deferred item from Unit 1.

## Shared Zod Schema

`profileSchema` in `shared/validation/src/index.ts` (currently an empty placeholder) is populated with the fields and rules from `business-rules.md` (BR-PROF-01 through 08), used both by the onboarding/edit forms (React Hook Form + zodResolver) and the backend's `ZodValidationPipe`.

## testID Conventions

- `onboarding-name-input`, `onboarding-birthday-input`, `onboarding-gender-{option}`, `onboarding-interest-{name}`, `onboarding-photo-continue-button`, `onboarding-location-grant-button`, `onboarding-location-retry-button`, `onboarding-final-submit-button`
- `profile-edit-button`, `profile-edit-save-button`
