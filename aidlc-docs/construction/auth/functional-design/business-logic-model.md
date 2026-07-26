# Unit 1: Auth — Business Logic Model

## Decisions (from functional design questionnaire)
- Password: minimum 8 characters, no complexity requirements (MVP-simple)
- No email verification for MVP — registration is immediate
- No password recovery flow in this MVP — deferred to a later phase
- JWT: access token 7 days, refresh token 30 days (reuses the prior app's pattern)
- Logout is client-side only — tokens deleted from SecureStore, no server-side blacklist (stateless JWT)

## Core Processes

### Registration
1. Client submits `{ email, password }` (validated client-side via shared Zod `registrationSchema`: valid email format, password length >= 8)
2. Backend validates the same rules server-side (via the shared Zod schema through a NestJS Zod validation pipe — not re-declared with class-validator)
3. Backend checks email uniqueness (case-insensitive) against `User.email`
4. If unique: hash password with bcrypt, create `User` row (email + password hash; all other fields — name, birthDate, city, documentId, photos — remain null, populated later by the Profile unit)
5. Issue access token (7d) + refresh token (30d), return both plus the new user's id
6. If not unique: return a clear error, no user created

### Login
1. Client submits `{ email, password }`
2. Backend finds user by email (case-insensitive); if not found, return a generic "invalid credentials" error (do not reveal whether the email exists)
3. Compare password against stored bcrypt hash
4. If match: issue access token + refresh token
5. If no match: same generic "invalid credentials" error as the not-found case (prevents user enumeration via response difference)

### Token Refresh
1. Client submits `{ refreshToken }` when the access token expires (via the existing axios interceptor pattern: 401 → refresh → retry once)
2. Backend verifies the refresh token signature/expiry
3. If valid: issue a new access token (does not rotate the refresh token in this MVP — simple reuse until its own 30-day expiry)
4. If invalid/expired: return 401, client clears stored tokens and routes to `/welcome`

### Logout
1. Client deletes `access_token` and `refresh_token` from SecureStore
2. No backend call needed (stateless JWT, no blacklist per Q5 decision)
3. Client routes to `/welcome`

## Out of Scope for This Unit (explicitly deferred)
- Email verification
- Password reset / "forgot password"
- Document ID, name, birthDate, city, photos collection (handled by Unit 2: Profile)
- Rate limiting / brute-force protection on login attempts (Security Baseline extension was opted out for this MVP)
