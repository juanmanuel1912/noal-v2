# Application Design (Consolidated)

This document consolidates `components.md`, `component-methods.md`, `services.md`, and `component-dependency.md`. See those files for full detail.

## Design Decisions (from Application Design questionnaire)

1. **No chat/messaging** in this MVP — matches show date/restaurant/countdown only, no in-app messaging.
2. **Local-only notifications** — mobile schedules reminders from data it already has; no backend push/event triggering in this MVP.
3. **Match is an independent component** (`MatchComponent`/`MatchService`) orchestrating between Invitation and Request, not folded into Invitation.
4. **Admin panel is frontend-only separate** — Next.js app calling the same NestJS backend via a new role-gated `AdminComponent`.
5. **Admin role lives on the `User` table** (`role` field), not a separate Admin entity/login.
6. **Zod validation schemas are shared** between mobile (React Hook Form + zodResolver) and backend (Zod-based NestJS pipe) — defined once in a shared package.
7. **Restaurant is a full backend component** with its own table, seeded with mock data shaped like real Google Places output, so the future swap to real Google Places doesn't change the API contract.

## Components (summary — see components.md)

Backend: AuthComponent, ProfileComponent, InvitationComponent, RequestComponent, MatchComponent, RestaurantComponent, AdminComponent
Shared: ValidationSchemas (Zod)
Frontend (mobile): auth, profile, invitations, restaurants, matches features + shared/
Frontend (admin, Next.js): dashboard, users, invitations, reports pages

## Services & Orchestration (summary — see services.md)

Single NestJS monolith with per-domain service classes; MatchService is the key cross-component orchestrator (Request → Invitation → Match). Two independently-run frontends (Mobile via Expo, Admin via Next.js) consume the same backend API.

## Dependencies (summary — see component-dependency.md)

Invitation depends on Profile (location) and Restaurant (reference); Request depends on Invitation; Match depends on both Request and Invitation; Admin reads across all domains. Shared Zod schemas eliminate validation-rule duplication between mobile and backend.
