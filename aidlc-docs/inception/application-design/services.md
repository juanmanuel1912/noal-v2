# Services

Since the backend is a single NestJS monolith (not microservices), "services" here means the internal service layer classes that orchestrate across components, plus the two independently-run frontend applications.

## Backend Services (within the single NestJS deployable)

### AuthService
- Wraps AuthComponent. Orchestrates: hash password → create User (via ProfileComponent's User table) → issue tokens.

### ProfileService
- Wraps ProfileComponent. No cross-component orchestration beyond reading the authenticated user's ID from the JWT.

### InvitationService
- Wraps InvitationComponent. Orchestrates: on invitation creation, validates the selected restaurant exists (calls RestaurantComponent); on discovery feed, computes distance using the requester's ProfileComponent location.

### RequestService
- Wraps RequestComponent. Orchestrates: on request creation, checks the user's global active-request count (cross-invitation query) before allowing a new request; validates the target invitation is in "Available" state (via InvitationComponent).

### MatchService
- Wraps MatchComponent. Orchestrates the cross-component flow: reads the selected Request (via RequestComponent), updates Invitation state (via InvitationComponent) to Confirmed on mutual acceptance, and creates the Match record. This is the primary orchestration point tying Invitation + Request together, per the decision to keep Match independent (Q3).

### RestaurantService
- Wraps RestaurantComponent. Simple read-mostly service over seeded mock data.

### AdminService
- Wraps AdminComponent. Orchestrates read-aggregation queries across User, Invitation, Match tables for dashboard stats; enforces the admin role check before any operation (reusing AuthComponent's `verifyToken`).

## Frontend Applications (independently run, not "services" in the deployable sense)

### Mobile App (Expo)
- Consumes the backend REST API via a shared `api` client (axios, mirroring the current app's interceptor pattern for token attach/refresh).
- Owns local-only concerns: location permission requests, local notification scheduling.

### Admin Panel (Next.js)
- Consumes the same backend REST API, scoped to `AdminComponent` endpoints (plus login via AuthComponent, restricted to `role === 'admin'` users).
- Runs as a separate process/deployment from the mobile app, per Q4 — but against the same backend and same PostgreSQL database.

## Orchestration Summary

```mermaid
flowchart LR
    Auth[AuthService] --> Profile[ProfileService]
    Invitation[InvitationService] --> Restaurant[RestaurantService]
    Invitation --> Profile
    Request[RequestService] --> Invitation
    Match[MatchService] --> Request
    Match --> Invitation
    Admin[AdminService] --> Auth
    Admin --> Profile
    Admin --> Invitation
    Admin --> Match
```
