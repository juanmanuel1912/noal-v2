# Feature: Direct/Targeted Invitations — Business Rules

## Opt-In Rules

- **BR-DIRECT-01**: `User.openToInvite` defaults to `false` — a user must explicitly opt in; nobody is targetable by default (Q2: B).
- **BR-DIRECT-02**: `openToInvite` is editable any time via `PATCH /profile/me` (partial update, reusing Unit 2's existing mechanism).

## Direct Invitation Creation Rules

- **BR-DIRECT-03**: `targetUserId`, if present at creation, must reference a user who currently has `openToInvite = true` — otherwise `400 Bad Request` ("This person isn't open to invitations right now").
- **BR-DIRECT-04**: A user cannot create a direct invitation targeting themselves — `400 Bad Request` (mirrors BR-INV-18's "can't request your own invitation").
- **BR-DIRECT-05**: A target user can only have ONE pending direct invitation waiting on them at a time — attempting to create a second while one is still unanswered → `409 Conflict` ("This person already has a pending invitation").
- **BR-DIRECT-06**: A direct invitation (`targetUserId != null`) is created directly into `CLOSED` state with its single `Request` immediately marked as `selectedRequestId` — it never appears in `GET /invitations/available` at any point in its lifecycle (BR-INV-11's existing filter already excludes non-`AVAILABLE` invitations, so this holds automatically as long as creation never sets state to `AVAILABLE` for a targeted invitation).
- **BR-DIRECT-07**: Once a direct invitation exists (pending response), the target user is excluded from `GET /users/open-to-invite` for everyone else, even though `openToInvite` remains `true` on their profile (prevents duplicate/conflicting direct invites, ties into BR-DIRECT-05).

## Discovery Rules

- **BR-DIRECT-08**: `GET /users/open-to-invite` excludes: the requesting viewer, any user with a currently `AVAILABLE` invitation of their own (they should be discovered via the normal invitation card instead, not double-shown), any user who already has a pending direct invitation targeting them (BR-DIRECT-07), and any user with `openToInvite = false`.
- **BR-DIRECT-09**: Distance is computed the same way as the existing invitation feed (viewer's stored coordinates vs. the candidate's stored coordinates).

## Response Rules (reusing Unit 4 unchanged)

- **BR-DIRECT-10**: `POST /requests/:id/respond` requires no changes — a direct invitation's single `Request` behaves identically to a normal selected request. Accept → `Match` created, `Invitation → CONFIRMED` (BR-MATCH-04, unchanged). Reject → `Request → REJECTED`, `Invitation → AVAILABLE` per BR-INV-09's literal wording — **exception**: for a direct invitation there is no one else to select, so the practical effect is the invitation sits `AVAILABLE` with zero possible requesters ever able to join (BR-DIRECT-06 means it's not shown in the discover feed either, since... actually BR-INV-11 would now start showing it once state flips back to AVAILABLE, which is undesirable). See BR-DIRECT-11 for the fix.
- **BR-DIRECT-11**: To prevent a rejected direct invitation from leaking into the general discovery feed (per the gap noted in BR-DIRECT-10), rejecting a direct invitation's request transitions the invitation directly to `CANCELLED` instead of back to `AVAILABLE` — a small, deliberate divergence from Unit 4's normal reject path (BR-MATCH-05), gated on `invitation.targetUserId != null`.

## Requested-Tab Display Rules

- **BR-DIRECT-12**: `GET /requests/mine`'s response gains `isDirect: boolean` (`true` when the underlying invitation has a `targetUserId` matching the caller) and the inviter's name/photo, so the frontend can show "␦ wants to invite you!" instead of the normal "you requested to join" framing (Q4: B).

## Error Handling

- **BR-DIRECT-13**: Targeting a non-opted-in or nonexistent user → `400 Bad Request`.
- **BR-DIRECT-14**: Targeting yourself → `400 Bad Request`.
- **BR-DIRECT-15**: Targeting someone with an existing pending direct invitation → `409 Conflict`.