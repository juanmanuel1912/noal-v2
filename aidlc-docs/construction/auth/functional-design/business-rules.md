# Unit 1: Auth — Business Rules

## Validation Rules (enforced in shared Zod schema, used by both mobile and backend)

- **BR-AUTH-01**: Email must be a syntactically valid email address.
- **BR-AUTH-02**: Email is unique across all users (case-insensitive comparison — store as lowercase or compare with `LOWER()`).
- **BR-AUTH-03**: Password must be at least 8 characters. No other complexity requirement (per Q1: Option A).
- **BR-AUTH-04**: Password is never stored or transmitted in plaintext after the initial registration/login request — hashed with bcrypt (cost factor 10, matching the existing unused `bcrypt` dependency already in `backend/package.json`) before persistence.

## Authentication Rules

- **BR-AUTH-05**: Login and registration return a generic "invalid credentials" style error for both "email not found" and "wrong password" cases — never reveal which one it was (prevents email enumeration).
- **BR-AUTH-06**: Access tokens expire after 7 days; refresh tokens expire after 30 days (per Q4: Option A).
- **BR-AUTH-07**: A valid, non-expired refresh token can be exchanged for a new access token any number of times until the refresh token itself expires (no rotation in this MVP).
- **BR-AUTH-08**: JWT payload contains at minimum `{ sub: userId, email }` — no sensitive data (password hash, etc.) in the token payload.

## Round-Trip Property (PBT-02, since Property-Based Testing is partially enabled)

- **BR-AUTH-09**: JWT sign → verify round-trips correctly: for any valid payload, `verify(sign(payload))` recovers the original `sub` and `email` fields exactly.

## Invariants (PBT-03)

- **BR-AUTH-10**: No two `User` rows can ever share the same email (database-level unique constraint, already declared in `schema.prisma`).
- **BR-AUTH-11**: A freshly registered user always has `role = USER` (never `ADMIN`) — admin role assignment is an explicit separate action (out of scope for self-registration), to be handled administratively later.

## Error Handling

- **BR-AUTH-12**: Duplicate email at registration → `409 Conflict` with a message like "Email already registered" (this one CAN be specific, since at registration time — unlike login — there's no security benefit to hiding it; the user is actively trying to create an account, not probing for existing ones).
- **BR-AUTH-13**: Invalid email format or password too short → `400 Bad Request` with field-level validation errors from the shared Zod schema.
- **BR-AUTH-14**: Invalid credentials at login → `401 Unauthorized` with the generic message (BR-AUTH-05).
- **BR-AUTH-15**: Expired or invalid refresh token → `401 Unauthorized`, client-side clears stored tokens.
