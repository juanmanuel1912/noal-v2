# Unit of Work

**Guiding principle**: This is an MVP for initial testing — units are scoped for speed and simplicity now, with data models designed not to block later scaling (per user's explicit MVP-first framing and the earlier decision to design the `User` schema to support full production fields from day one).

**Terminology**: Single NestJS monolith (not microservices) — "unit" here means a logical grouping of work for planning/sequencing purposes, not an independently deployable service (except the Admin Panel, which is a separate Next.js deployment).

## Code Organization Strategy (per Units Generation Q2)

- Expo mobile app stays at the repository root (as it is today) — `app/`, `features/`, `shared/` live at root level
- `backend/` continues as-is (existing NestJS package)
- `admin/` is a new sibling folder at the repo root (Next.js app)
- No `/mobile` subfolder introduced — avoids an unnecessary large file-move of the existing working app

```text
noal-v2/
├── app/                  (Expo Router routes — rebuilt per unit)
├── features/             (auth, profile, invitations, restaurants, matches — new)
├── shared/               (components, hooks, services, types, validation schemas — new)
├── backend/              (NestJS + Prisma — existing package, rewritten internals)
├── admin/                (Next.js admin panel — new)
└── aidlc-docs/           (this workflow's documentation)
```

## Units

### Unit 0: Foundation (Scaffolding)
- **Maps to**: Fases 1–3 of the original plan (estructura, navegación, pantallas vacías)
- **Responsibilities**: Monorepo restructure (`features/`, `shared/`), Prisma schema skeleton (all tables, empty migrations), Docker Compose for local PostgreSQL, Expo Router navigation rebuilt around the new feature set, placeholder/empty screens for all 21 Stitch-derived views, shared Zod validation package scaffolding, `admin/` Next.js app scaffolded (empty pages)
- **Functional Design**: **Skipped for this unit** — no business logic exists yet (per Units Generation Q3), goes directly to Code Generation
- **Depends on**: Nothing (first unit)

### Unit 1: Auth
- **Maps to**: Fase 4
- **Responsibilities**: `AuthComponent`/`AuthService` — registration (email+password), login, JWT issuance/refresh, password hashing; mobile login/register screens wired to the shared Zod `registrationSchema`
- **Depends on**: Unit 0 (Prisma schema, navigation shell)

### Unit 2: Profile
- **Maps to**: Fase 5
- **Responsibilities**: `ProfileComponent`/`ProfileService` — profile CRUD, location permission + GPS/city storage; mobile profile view/edit screens
- **Depends on**: Unit 1 (needs an authenticated user to have a profile)

### Unit 3: Invitations + Restaurants
- **Maps to**: Fases 6+7 combined (per Units Generation Q1 — resolves the dependency conflict between the two)
- **Responsibilities**: `RestaurantComponent` (mock data, seeded), `InvitationComponent`/`InvitationService` (state machine: Draft→Available→Closed→Confirmed→Finished/Cancelled), `RequestComponent`/`RequestService` (request creation, 4-active-request-per-user limit); mobile create-invitation flow (with restaurant picker), explore/swipe feed, invitation details, my-requests list
- **Depends on**: Unit 2 (invitation discovery needs the creator/viewer's location from Profile)

### Unit 4: Match
- **Maps to**: Fase 8
- **Responsibilities**: `MatchComponent`/`MatchService` — participant selection, mutual accept/reject, Match creation, Invitation state transition to Confirmed; mobile match screen with countdown; local notification scheduling (client-only, per Application Design Q2)
- **Depends on**: Unit 3 (operates on Invitations and Requests)

### Unit 5: Admin Panel
- **Maps to**: Fase 9
- **Responsibilities**: `AdminComponent`/`AdminService` (dashboard aggregation, user list/suspend, invitation view, reports) on the backend; full Next.js admin app (dashboard, users, invitations, reports pages) calling the same backend
- **Depends on**: Units 1–4 (reads/aggregates data from all of them)

## Not a Unit: Build and Test

Fase 10 (Pruebas) is the AI-DLC **Build and Test** stage — cross-cutting across all units, not its own unit of work. Runs after Unit 5 completes, per the execution plan.
