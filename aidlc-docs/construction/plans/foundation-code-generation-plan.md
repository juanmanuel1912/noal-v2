# Unit 0: Foundation (Scaffolding) - Code Generation Plan

## Context and Dependencies

This is the initial unit of work (Unit 0: Foundation) to establish the monorepo structure, data models, local database environment, navigation skeleton, and placeholders for the entire application. It contains no business logic.

- **Dependencies**: None.
- **Service Boundaries**:
  - **Database**: local PostgreSQL in Docker Compose, managed by Prisma in the NestJS package `/backend`.
  - **Shared Validation**: a separate workspace package `shared-validation` at `shared/validation` using Zod.
  - **Mobile app**: Expo Router at the repository root, restructured with folders for `features` and `shared`.
  - **Admin panel**: Next.js app in `/admin` folder.

## Requirements Traceability

This unit scaffolds the skeleton for all subsequent units, preparing the screens and database tables for:
- **RF-1 to RF-2 (Auth)**: Auth screens structure and User schema placeholder
- **RF-3 to RF-4 (Profile)**: Profile screens structure and User schema profile fields placeholder
- **RF-5 to RF-8 (Invitations & Restaurants)**: Invitation/Restaurant tables and swipe/creation screen placeholders
- **RF-9 to RF-12 (Match & Notifications)**: Match screen, countdown, and notifications hook placeholders
- **RF-13 (Admin Panel)**: Next.js admin scaffolding

---

## Detailed Step-by-Step Plan

### 1. Monorepo Restructuring & Config Setup
- [ ] **Step 1**: Create empty directories for mobile feature modules and shared code at the root level:
  - `features/auth`, `features/profile`, `features/invitations`, `features/matches`, `features/restaurants`
  - `shared/components`, `shared/hooks`, `shared/services`, `shared/types`
- [ ] **Step 2**: Create the shared Zod validation package at `shared/validation`:
  - `shared/validation/package.json` (defines package `shared-validation` version `1.0.0`)
  - `shared/validation/tsconfig.json` (extends standard configuration)
  - `shared/validation/src/index.ts` (exports initial empty schemas for registration, login, profile, invitation)
- [ ] **Step 3**: Re-configure NestJS backend `package.json` to link the shared Zod package:
  - Add `"shared-validation": "file:../shared/validation"` to backend dependencies
  - Run `npm install` inside the `backend/` directory to create the symlink in `backend/node_modules/`
- [ ] **Step 4**: Configure root `tsconfig.json` and Metro config to resolve shared validation properly.

### 2. Database & ORM Setup
- [ ] **Step 5**: Create `docker-compose.yml` in the repository root containing a PostgreSQL container configuration.
- [ ] **Step 6**: Set up Prisma in the NestJS backend:
  - Install dependencies: `prisma`, `@prisma/client` in `backend`
  - Initialize Prisma inside `backend/` (schema file at `backend/prisma/schema.prisma`)
  - Configure `.env` in `backend/` with PostgreSQL connection string
- [ ] **Step 7**: Implement the full Prisma schema skeleton:
  - Define `User`, `Restaurant`, `Invitation`, `Request`, and `Match` models
  - Include all production fields in `User` (email, password, phone, documentId, name, birthDate, city, coordinates, photos, role, isOnboarded) to prevent future schema breakages
- [ ] **Step 8**: Generate the initial Prisma migration and Client files:
  - Run `npx prisma migrate dev --name init` inside the backend directory to apply schema and generate the client

### 3. Mobile Navigation & Placeholder Screens
- [ ] **Step 9**: Rebuild `app/` folder navigation layout with Expo Router:
  - Update `app/_layout.tsx` to handle authentication routing redirects
  - Create standard navigation layout files in `app/(auth)/_layout.tsx` and `app/(tabs)/_layout.tsx`
- [ ] **Step 10**: Scaffold the 21 placeholder screens matching the Stitch export naming convention:
  - `app/welcome.tsx` (Welcome screen)
  - `app/(auth)/login.tsx` (Email/Password Login)
  - `app/(auth)/register.tsx` (Register)
  - Onboarding flow in `app/onboarding/`:
    - `name.tsx`, `birthday.tsx`, `gender.tsx`, `interests.tsx`, `photo.tsx`, `location.tsx`, `final.tsx`
  - Tabs flow in `app/(tabs)/`:
    - `index.tsx` (Home / Discovery Swipe Deck)
    - `invitations.tsx` (Invitations list)
    - `matches.tsx` (Matches list)
    - `profile.tsx` (Profile view)
  - Sub-screens in `app/invitations/`:
    - `create.tsx` (Create invitation form + restaurant picker)
    - `[id].tsx` (Invitation details)
  - Sub-screens in `app/matches/`:
    - `[id].tsx` (Match detail screen with countdown)
- [ ] **Step 11**: Wire up basic routing between the placeholder screens (e.g. tapping "login" on welcome screen redirects to login screen, completing onboarding redirects to home).

### 4. Admin Panel Scaffolding
- [ ] **Step 12**: Initialize and configure Next.js in `/admin` directory:
  - Scaffold Next.js Tailwind-enabled app using non-interactive scripts at `admin/`
  - Configure `admin/package.json` and dev port to 3001
- [ ] **Step 13**: Scaffold empty admin pages:
  - Dashboard: `/admin/page.tsx`
  - Users: `/admin/users/page.tsx`
  - Invitations: `/admin/invitations/page.tsx`
  - Reports: `/admin/reports/page.tsx`

### 5. Backend App Module Update
- [ ] **Step 14**: Rewrite backend `AppModule` and Prisma integration:
  - Remove `MongooseModule` dependencies and imports from backend code
  - Implement a `PrismaService` wrapper in `backend/src/common/prisma.service.ts`
  - Update `AppModule` to inject `PrismaService` instead of Mongoose

---

## Verification Plan

### Automated Tests
- Run `npm run build` in `shared/validation` to verify it compiles.
- Run `npx prisma validate` inside `backend/` to verify schema correctness.
- Run `npm run build` in `backend/` to verify no import/type compilation issues.

### Manual Verification
- Start PostgreSQL container using `docker compose up -d` and check health.
- Run `npx expo start` at the workspace root and verify that the app builds and shows the welcome screen.
- Verify Expo Router navigation by clicking through basic redirect flow (Welcome -> Login -> Tabs).
- Start the admin panel with `npm run dev` in `admin/` and load http://localhost:3001.
