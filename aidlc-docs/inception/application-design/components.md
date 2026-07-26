# Components

## Backend Components (NestJS + Prisma + PostgreSQL)

### AuthComponent
- **Purpose**: Registration and login for end users (email + password, MVP scope)
- **Responsibilities**: Password hashing (bcrypt), JWT access/refresh token issuance and verification, unique-email enforcement. Owns the `User` record's identity fields at creation time (email, password hash) — profile fields are managed by ProfileComponent.

### ProfileComponent
- **Purpose**: User profile data and location
- **Responsibilities**: Store/update profile fields (photos, profession, hobbies, bio, city), GPS coordinates + city from device location permission, expose the profile read/edit API and the `role` field used for admin authorization checks.

### InvitationComponent
- **Purpose**: Invitation lifecycle (creation, discovery, state machine)
- **Responsibilities**: CRUD for invitations (date, time, type, restaurant reference, optional message), enforce the state machine (Draft → Available → Closed → Confirmed → Finished/Cancelled), expose the discovery feed (available invitations near the user), compute distance for display.

### RequestComponent
- **Purpose**: "Solicitar participar" — a user requesting to join someone else's invitation
- **Responsibilities**: Create a request against an invitation, enforce the cross-invitation rule "max 4 active requests per user" (a global count, not per-invitation), list requests received by an invitation owner, list a user's own outgoing requests.

### MatchComponent
- **Purpose**: Independent orchestration of participant selection → mutual confirmation → match (per Application Design Q3)
- **Responsibilities**: Owner selects exactly one request; notifies the selected participant; participant accepts/rejects; on accept, creates the `Match` record and transitions the Invitation to Confirmed; on reject, allows the owner to select a different request. Exposes match details (both users' photos, restaurant, date/time, countdown target).

### RestaurantComponent
- **Purpose**: Restaurant data for invitation creation (mock for MVP, per Application Design Q7)
- **Responsibilities**: Own the `Restaurant` table (name, address, coordinates, external place ID field — shaped to match Google Places output even though seeded with mock data), expose a "nearby restaurants" read endpoint the mobile app queries when creating an invitation.

### AdminComponent
- **Purpose**: Backoffice operations, called by the separate Next.js admin panel (same backend, per Application Design Q4)
- **Responsibilities**: Dashboard aggregation (counts: registered users, invitations created, matches made, scheduled dates), user management (list, suspend), invitation viewing, reports. Guarded by a role check (`User.role === 'admin'`, per Application Design Q5) reusing AuthComponent's JWT verification.

### NotificationComponent (client-only, no backend component)
- **Purpose**: Local reminders (per Application Design Q2 — purely client-side)
- **Responsibilities**: Mobile app schedules local notifications (Expo Notifications) from data it already has (e.g., upcoming confirmed match date/time). No backend involvement, no server-triggered push in this MVP.

## Shared Component

### ValidationSchemas (shared package)
- **Purpose**: Single source of truth for business validation rules (per Application Design Q6)
- **Responsibilities**: Zod schemas for all domain objects and form/DTO shapes (registration, profile, invitation, request, restaurant selection). Consumed directly by the mobile app (React Hook Form + `zodResolver`) and by the backend (NestJS via a Zod-based validation pipe), so rules like "message max length" or "date must be in the future" are defined exactly once.

## Frontend Components (Mobile — Expo Router, feature-based)

- `features/auth` — login/register screens, token storage
- `features/profile` — view/edit profile, location permission flow
- `features/invitations` — create invitation, explore feed (swipe deck), invitation details, "my requests" list
- `features/restaurants` — restaurant picker (consumes RestaurantComponent data during invitation creation)
- `features/matches` — match screen with countdown
- `shared/components`, `shared/hooks`, `shared/services` (API client), `shared/types` — cross-feature reusable code

## Frontend Components (Admin — Next.js, separate app in the same monorepo)

- Dashboard page (counts from AdminComponent)
- Users management page (list/suspend)
- Invitations view page
- Reports page
