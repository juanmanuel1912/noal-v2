# Unit 1: Auth — Implementation Summary

## What was built

Email/password authentication with JWTs (access 7d, refresh 30d), shared Zod validation between backend and mobile, and a token-hydrating mobile auth flow.

### Backend (`backend/`)

- `src/auth/auth.module.ts` — `AuthModule` with `JwtModule.registerAsync` reading `JWT_SECRET` from `ConfigService`. No default expiry; each sign call sets its own (`7d` access / `30d` refresh, BR-AUTH-06).
- `src/auth/auth.service.ts` — `register` / `login` / `refreshToken`. Emails are lowercased before every query/insert (BR-AUTH-02). Passwords hashed with bcrypt cost 10 (BR-AUTH-04). Login compares against a dummy bcrypt hash when the email doesn't exist so both failure paths run a bcrypt comparison and throw the identical generic 401 (BR-AUTH-05/14). Self-registration always sets `role: 'USER'` explicitly (BR-AUTH-11). JWT payload is `{ sub, email, role }` only (BR-AUTH-08).
- `src/auth/auth.controller.ts` — the three endpoints (below).
- `src/common/zod-validation.pipe.ts` — `ZodValidationPipe(schema)`, throws `BadRequestException` with flattened field errors (BR-AUTH-13).
- `src/app.module.ts` — now imports `AuthModule`.
- Jest + ts-jest + fast-check set up (`npm test`): 11 tests — example-based coverage of all endpoints/error paths plus property-based tests for JWT round-trip (BR-AUTH-09), DB-level email uniqueness against real Postgres (BR-AUTH-10), and role-always-USER (BR-AUTH-11).

### Shared (`shared/validation/`)

- `registrationSchema` / `loginSchema` are now real: `email: z.string().email()`, `password: z.string().min(8)` (BR-AUTH-01/03). `profileSchema` / `invitationSchema` remain placeholders for later units.
- The package now compiles to `dist/` (`npm run build`, `main`/`types` point at `dist/`) so the backend `tsc` build and Metro both consume it cleanly. Rebuild with `npm run build` inside `shared/validation` after editing schemas.

### Mobile (root Expo app)

- `store/auth.store.ts` — real token store: `{ accessToken, refreshToken, isAuthenticated, isHydrated, setTokens, logout, hydrate }`, persisted in `expo-secure-store` under `access_token` / `refresh_token` (same keys `lib/api.ts` reads).
- `app/(auth)/register.tsx` / `login.tsx` — React Hook Form + `zodResolver` with the shared schemas; register adds a client-only confirm-password check. 409 shows "Email already registered." with a "Log in instead" link; 401 on login shows the generic "Invalid email or password".
- `app/_layout.tsx` — `NavigationGuard` hydrates tokens on start, then routes once: authenticated → `/(tabs)`, otherwise → `/welcome`.
- `app/onboarding/final.tsx`, `app/(tabs)/profile.tsx` — migrated off the old `setAuthenticated` placeholder; logout clears SecureStore via the store.
- New root deps: `react-hook-form`, `@hookform/resolvers`, `zod`, `shared-validation` (file link).

## Endpoints

### `POST /auth/register`
Request: `{ "email": string, "password": string }` (valid email, password ≥ 8 chars)
- `201` → `{ "accessToken": string, "refreshToken": string, "user": { "id": string, "email": string, "role": "USER" } }`
- `400` → `{ "message": "Validation failed", "errors": { field: string[] } }`
- `409` → `{ "message": "Email already registered" }`

### `POST /auth/login`
Request: `{ "email": string, "password": string }`
- `200` → same shape as register
- `401` → `{ "message": "Invalid email or password" }` (identical for unknown email and wrong password)

### `POST /auth/refresh`
Request: `{ "refreshToken": string }`
- `200` → `{ "accessToken": string }` (refresh token is NOT rotated — reusable until it expires, BR-AUTH-07)
- `400` if `refreshToken` missing; `401` if invalid/expired

## Simplifications vs. plan

- **Post-login routing**: onboarding completion isn't tracked server-side yet (`isOnboarded` lands in the Profile unit), so login and the NavigationGuard always route authenticated users to `/(tabs)`; registration routes into `/onboarding/name` client-side only.
- **`/auth/refresh` validation** is an inline string check in the controller, not a Zod schema — matches plan guidance.
- **BR-AUTH-10 property test** runs against the real dev Postgres (`noal-postgres` container) with unique-prefixed emails and cleans up after itself; `npm test` in `backend/` therefore needs the DB up.
- **Password login validation**: `loginSchema` enforces `min(8)` also at login, so a short password is rejected with 400 before hitting the credential check (it could never be a valid stored password anyway).
