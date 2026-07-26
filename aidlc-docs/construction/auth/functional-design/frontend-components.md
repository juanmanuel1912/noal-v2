# Unit 1: Auth — Frontend Components

## Screens (replacing Unit 0's placeholder versions)

### `app/(auth)/register.tsx`
- **State**: `email: string`, `password: string`, `confirmPassword: string`, `loading: boolean`, `error: string`
- **Form handling**: React Hook Form + `zodResolver(registrationSchema)` from `shared-validation` (client-side mirror of BR-AUTH-01/03)
- **Additional client-only check**: `password === confirmPassword` (not part of the shared schema since it's a UI-only concern, not a backend rule)
- **Interaction flow**: fill form → submit → `POST /auth/register` → on success, store tokens (SecureStore) via `auth.store.ts`, set `isAuthenticated: true`, navigate to `/onboarding/name` → on `409` (BR-AUTH-12), show inline "Email already registered" error with a link to `/login`
- **API integration**: `POST /auth/register` via `lib/api.ts`

### `app/(auth)/login.tsx`
- **State**: `email: string`, `password: string`, `loading: boolean`, `error: string`
- **Form handling**: React Hook Form + `zodResolver(loginSchema)`
- **Interaction flow**: fill form → submit → `POST /auth/login` → on success, store tokens, set `isAuthenticated: true`, navigate to `/(tabs)` if `isOnboarded` else `/onboarding/name` → on `401` (BR-AUTH-14), show the generic "Invalid email or password" error
- **API integration**: `POST /auth/login`

## Shared Zod Schemas (in `shared/validation/src/index.ts`, replacing Unit 0's empty placeholders)

```ts
export const registrationSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
```

## Store Changes

### `store/auth.store.ts`
Extends Unit 0's minimal placeholder (`{ isAuthenticated, setAuthenticated }`) to the real shape:
- `accessToken: string | null`
- `refreshToken: string | null`
- `isAuthenticated: boolean`
- `isHydrated: boolean`
- `setTokens(access: string, refresh: string): Promise<void>` — writes to SecureStore, updates state
- `logout(): Promise<void>` — clears SecureStore, resets state (client-only per Q5)
- `hydrate(): Promise<void>` — reads SecureStore on app start, sets `isAuthenticated` accordingly

## Navigation Guard Update

`app/_layout.tsx`'s `NavigationGuard` (currently hardcoded to always redirect to `/welcome` per Unit 0's TODO) is updated to:
- Call `hydrate()` on mount
- Route to `/welcome` if not authenticated, `/onboarding/name` if authenticated but not onboarded, `/(tabs)` if authenticated and onboarded

## API Client Update

`lib/api.ts`'s existing axios interceptor pattern (attach token, refresh-on-401-retry-once) is reactivated against the new `/auth/refresh` endpoint — the pattern itself doesn't change, just points at the new backend.

## data-testid / testID Conventions (per Code Generation automation-friendly rule)

- `register-email-input`, `register-password-input`, `register-confirm-password-input`, `register-submit-button`
- `login-email-input`, `login-password-input`, `login-submit-button`
