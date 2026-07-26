# Feature: Direct/Targeted Invitations — Code Generation Plan

## Context
- **Functional design**: `aidlc-docs/construction/direct-invite/functional-design/`
- **Depends on**: Units 1-4 (reuses Request/Match machinery entirely unchanged)

## Steps

### Backend
- [ ] Add `openToInvite Boolean @default(false)` to `User`, `targetUserId String?` (+ relation) to `Invitation` in `schema.prisma`, migrate
- [ ] Extend `invitationSchema` (shared-validation) with optional `targetUserId`
- [ ] `InvitationService.create`: when `targetUserId` present, validate BR-DIRECT-03/04/05, then in one transaction create the Invitation as `CLOSED`, create its Request as `PENDING`, set `selectedRequestId` to that request
- [ ] New `UserService`/`InvitationService` method + `GET /users/open-to-invite` endpoint per BR-DIRECT-08/09
- [ ] `MatchService.respond`'s reject path: when `invitation.targetUserId != null`, transition to `CANCELLED` instead of `AVAILABLE` (BR-DIRECT-11) — small targeted change
- [ ] `GET /requests/mine`: add `isDirect` + inviter info per BR-DIRECT-12
- [ ] `PATCH /profile/me`: allow `openToInvite` in the partial update (Unit 2 already supports partial updates, just add the field)
- [ ] Tests: creation validation (BR-DIRECT-03/04/05), auto-close/auto-select behavior, reject→CANCELLED divergence, open-to-invite query exclusions (BR-DIRECT-08), isDirect flag correctness

### Frontend
- [ ] `app/profile/edit.tsx`: add the opt-in toggle
- [ ] `app/(tabs)/index.tsx`: fetch + merge `open-to-invite` users into the deck, amber "Invite Me" badge treatment, swipe-right navigates to pre-filled create form instead of requesting
- [ ] `app/invitations/create.tsx`: accept target params, show confirmation banner, include `targetUserId` in submit, handle BR-DIRECT error cases
- [ ] `app/(tabs)/invitations.tsx`: distinguish `isDirect` requests in the Requested view
- [ ] `lib/invitations.ts`, `lib/profile.ts`: type updates

### Docs
- [ ] `aidlc-docs/construction/direct-invite/code/README.md`

## Verification
- `npx prisma validate`, backend build/test, root `tsc --noEmit`
- Live E2E: opt in a test user, target them from another account, confirm auto-close/auto-select, confirm they DON'T appear in open-to-invite for a third user once targeted, accept the direct invite → Match created, reject a different one → invitation CANCELLED not AVAILABLE