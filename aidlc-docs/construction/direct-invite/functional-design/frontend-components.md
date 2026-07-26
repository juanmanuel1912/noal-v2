# Feature: Direct/Targeted Invitations — Frontend Components

## `app/profile/edit.tsx` (extend existing)
- Add a toggle/switch: "Open to being invited" bound to `openToInvite`, submitted via the existing `PATCH /profile/me` partial-update call

## `app/(tabs)/index.tsx` — Discover (extend existing)
- Fetch both `GET /invitations/available` (existing) and `GET /users/open-to-invite` (new) via TanStack Query, merge into one array client-side (simple strategy: concatenate then shuffle, or interleave one open-to-invite card every N invitation cards — a light touch, not critical to get perfectly even)
- Render "person" cards (from `open-to-invite`) using the **amber "Invite Me"** badge treatment from the earlier mockup, distinct from the green "Free Lunch/Dinner" badge on invitation cards — reuse the same pulsing-dot mechanism, different color/copy
- Swipe right on a person card navigates to `/invitations/create` with `targetUserId` + the target's name/photo passed as params, instead of calling the request-to-join API (which doesn't apply here)
- Swipe left just skips, same as today

## `app/invitations/create.tsx` (extend existing)
- Accept optional `targetUserId`/target name/photo route params
- When present: show a small confirmation header ("Inviting Fernanda to...") with her photo, hide/lock any UI that would suggest this is a general/open invitation, and include `targetUserId` in the `POST /invitations` payload
- On BR-DIRECT-13/14/15 error responses, show a clear inline message (e.g. "This person already has a pending invitation")

## `app/(tabs)/invitations.tsx` — Requested tab (extend existing)
- For each item in `GET /requests/mine`, check `isDirect` — if true, render with a distinct badge/header ("␦ Mateo wants to invite you!") instead of the normal "You requested to join" framing, still tapping through to the same invitation detail screen for the actual accept/reject action (Unit 4's existing UI, unchanged)

## Shared Zod / Types
- `lib/invitations.ts`: extend `CreateInvitationInput` with optional `targetUserId?: string`, add `OpenToInviteUser` type, extend `MyRequest` with `isDirect: boolean` and inviter info
- `lib/profile.ts`: add `openToInvite: boolean` to the `Profile` type and edit-form schema

## testID Conventions
- `profile-edit-open-to-invite-toggle`
- `home-open-to-invite-card-{userId}` (parallel to the existing `home-invitation-card-{id}`)
- `create-invitation-target-banner` (the "Inviting X to..." confirmation header)
- `invitations-requested-direct-badge-{requestId}`