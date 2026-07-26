# Unit 1: Auth — Code Generation Plan

## Context and Dependencies
- **Depends on**: Unit 0: Foundation (Prisma schema/migration, PrismaService/PrismaModule, shared Zod validation package, navigation shell all exist)
- **Requirements covered**: RF-1 (Registro, MVP simplified), RF-2 (Login/JWT)
- **Functional design source**: `aidlc-docs/construction/auth/functional-design/` (business-logic-model.md, business-rules.md BR-AUTH-01–15, domain-entities.md, frontend-components.md)

## Steps

### Backend
- [ ] **Step 1**: Populate `shared/validation/src/index.ts` — replace the empty placeholder `registrationSchema` and `loginSchema` with real Zod schemas (email format, password min 8 chars) per frontend-components.md
- [ ] **Step 2**: Create `backend/src/common/zod-validation.pipe.ts` — a NestJS `PipeTransform` that validates request bodies against a passed-in Zod schema, throwing a `BadRequestException` with field errors on failure (BR-AUTH-13)
- [ ] **Step 3**: Create `backend/src/auth/auth.module.ts`, `auth.controller.ts`, `auth.service.ts`
  - `AuthService.register(email, password)`: check uniqueness (BR-AUTH-02, case-insensitive), hash with bcrypt cost 10 (BR-AUTH-04), create `User` via `PrismaService`, issue tokens (BR-AUTH-06)
  - `AuthService.login(email, password)`: find by email, compare bcrypt hash, generic invalid-credentials error either way (BR-AUTH-05)
  - `AuthService.refresh(refreshToken)`: verify + reissue access token (BR-AUTH-07)
  - `AuthController`: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` — using the Zod validation pipe (Step 2) instead of class-validator DTOs
  - JWT payload shape: `{ sub, email, role }` (BR-AUTH-08); duplicate email → 409 (BR-AUTH-12); invalid credentials → 401 (BR-AUTH-14); invalid refresh → 401 (BR-AUTH-15)
- [ ] **Step 4**: Update `backend/src/app.module.ts` to import the new `AuthModule`
- [ ] **Step 5**: Business Logic Unit Testing — example-based tests for register/login/refresh happy paths + BR-AUTH-05/12/14/15 error cases; property-based tests (fast-check) for BR-AUTH-09 (JWT sign→verify round-trip, PBT-02) and BR-AUTH-10/11 (uniqueness + default-role invariants, PBT-03), using domain-appropriate generators for emails/passwords (PBT-07)
- [ ] **Step 6**: Business Logic Summary — brief note in generation report on coverage

### Frontend
- [ ] **Step 7**: Update `app/(auth)/register.tsx` and `app/(auth)/login.tsx` (currently Unit 0 placeholders) to real forms — React Hook Form + `zodResolver`, calling `POST /auth/register` / `POST /auth/login` via `lib/api.ts`, per frontend-components.md interaction flows
- [ ] **Step 8**: Extend `store/auth.store.ts` from Unit 0's `{ isAuthenticated, setAuthenticated }` placeholder to the full shape: `accessToken`, `refreshToken`, `isHydrated`, `setTokens`, `logout`, `hydrate` (SecureStore-backed)
- [ ] **Step 9**: Update `app/_layout.tsx`'s `NavigationGuard` to call `hydrate()` and route based on real `isAuthenticated`/`isOnboarded` state (removing Unit 0's "always redirect to /welcome" TODO)
- [ ] **Step 10**: Reactivate `lib/api.ts`'s existing interceptor pattern against `/auth/refresh` (pattern already exists from the old app, just needs to point at the new endpoint shape)
- [ ] **Step 11**: Add `testID`s per the convention in frontend-components.md
- [ ] **Step 12**: Frontend Unit Testing — component-level tests for form validation (invalid email/short password blocked client-side) and interaction flow (submit → navigate on success, show error on failure)

### Docs
- [ ] **Step 13**: Write `aidlc-docs/construction/auth/code/README.md` summarizing what was built and the new endpoints

## Verification Plan (run before reporting back)
- `npx prisma validate` in `backend/` (schema unchanged, sanity check)
- `npm run build` (tsc) in `backend/`
- Boot the backend and manually exercise `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` via curl
- Root `npx tsc --noEmit` for the mobile app
- Manually trace the navigation flow logic (register → onboarding, login → tabs or onboarding depending on `isOnboarded`)
