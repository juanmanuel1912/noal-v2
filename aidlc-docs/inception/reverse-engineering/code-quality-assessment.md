# Code Quality Assessment

## Test Coverage
- **Overall**: None
- **Unit Tests**: Not present in either package
- **Integration Tests**: Not present

## Code Quality Indicators
- **Linting**: Configured for frontend only (`eslint.config.js`, `eslint-config-expo`); backend has no lint config
- **Code Style**: Mostly consistent; a mix of `.ts`/`.tsx` files use both single and double quotes across frontend files (no Prettier enforcement visible beyond `prettier-plugin-tailwindcss` devDependency)
- **Documentation**: Minimal — no README beyond the default Expo template; no API doc beyond this reverse-engineering pass

## Technical Debt

- **Leftover debug artifacts in `app/onboarding/interests.tsx`**: `handleFinish` calls `setOnboardingComplete()` and `router.replace('/(tabs)')` twice each, and reads back `SecureStore` afterward purely for a `console.log` — vestiges of earlier debugging, harmless but worth cleaning up.
- **Swipe/Match flow is split into two disconnected paths**: `POST /match/swipe` only records a Swipe document; it never checks whether the target has already liked the swiper back, so no match is auto-created on mutual like. A match only forms through the separate `/match/likes` → `/match/likes/:id/respond` flow, which requires the recipient to actively browse a "who liked me" list. This may be an intentional product decision but is a likely gap the new design's "invitations" screens are meant to formalize.
- **`isPhotoUnlocked` is never set to `true` anywhere in the codebase** — the photo-gating concept exists in the `Match` schema but has no implementation (no photo upload endpoint, no unlock/reveal trigger). `hasPhoto`/`photoKey` fields on `User` are similarly unused (no image upload wired up anywhere, despite `expo-image-picker` being a dependency).
- **`GET /user/me` returns the full user document including `phone`**, whereas `/user/discover` explicitly excludes `phone`/`photoKey`. Inconsistent field exposure between the two read paths (low risk since `/user/me` only returns the caller's own doc, but worth normalizing).
- **`bcrypt` is a backend dependency but unused** — there is no password field or password-based auth anywhere (auth is phone+OTP only). Dead dependency.
- **Hardcoded "· Bengaluru" suffix in `app/(tabs)/index.tsx` `ProfileCard`** (`{profile.location} · Bengaluru`) — leftover from the original India-localized template; will show incorrect city text for Peru users regardless of their actual `location` field.
- **No `.gitignore` originally existed for `backend/`** (added during this project's setup) and no test script exists in either package.

## Patterns and Anti-patterns

- **Good Patterns**:
  - Consistent guard-based auth (`JwtAuthGuard`) applied uniformly to protected routes
  - Env-based configuration for secrets (`MONGODB_URI`, `JWT_SECRET`) via `@nestjs/config`, keeping credentials out of source
  - Clear separation of onboarding (client-side draft state in `onboarding.store.ts`) from committed auth state (`auth.store.ts`)
  - Socket.IO room-per-match model keeps chat delivery scoped correctly

- **Anti-patterns**:
  - Direct Mongoose model access in every service (no repository layer) — acceptable at this scale but will need revisiting if data-access logic grows
  - No DTO validation beyond `@IsString` on auth payloads; `/user/onboard` does manual `parseInt`/truthiness checks in the controller instead of a validated DTO
  - No shared types package between frontend and backend — `types/index.ts` on the frontend must be kept manually in sync with backend response shapes
