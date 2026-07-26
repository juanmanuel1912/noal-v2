# Direct/Targeted Invitations — Code Summary

## Scope

Lets a user targeted by name (instead of "whoever requests first") receive
an invitation pre-selected just for them. Reuses Units 3/4's Request/Match
machinery entirely unchanged — the only new logic is at creation time and
one small divergence in the reject path (BR-DIRECT-01..15).

## Key design insight (unchanged from the functional design)

A direct invitation is "born already selected": it's created directly in
`CLOSED` state with its single `Request` immediately marked
`selectedRequestId`, so `POST /requests/:id/respond` (Unit 4, unchanged)
handles accept/reject exactly like a normal selection.

## Backend

### Modified files

- `backend/prisma/schema.prisma` (+ migration
  `20260722055649_add_direct_invitation_fields`):
  - `User.openToInvite Boolean @default(false)` (BR-DIRECT-01).
  - `Invitation.targetUserId String?` + relation `targetUser` (named to
    avoid clashing with the existing `creator` relation), `onDelete: SetNull`.
- `shared/validation/src/index.ts`:
  - `invitationSchema` gains `targetUserId: z.string().optional()`.
  - `profileSchema` gains `openToInvite: z.boolean().optional()` (optional
    so onboarding, which never sends it, is unaffected; `PATCH /profile/me`
    reuses `profileSchema.partial()` unchanged — no controller/service code
    needed beyond that one field, same pattern as every other optional
    profile field).
- `backend/src/invitation/invitation.service.ts`:
  - `create()` branches to a new private `createDirect()` when
    `input.targetUserId` is present; normal creation is untouched.
  - `createDirect()`: validates BR-DIRECT-04 (self), BR-DIRECT-03 (target
    exists and `openToInvite`), BR-DIRECT-05 (via `hasUnansweredDirectInvitation`
    — any `Invitation` targeting them with a still-`PENDING` `Request`), then
    in one `$transaction`: creates the `Invitation` as `CLOSED` with
    `targetUserId` set, creates its `Request` (`PENDING`), sets
    `selectedRequestId` to that request.
  - `getOpenToInvite(viewerId)` (BR-DIRECT-08/09, new): opted-in users minus
    the viewer, minus anyone with their own currently `AVAILABLE` invitation,
    minus anyone already targeted by an unanswered direct invitation. Returns
    the `OpenToInviteUser` shape (same fields as `CreatorSummary` + `distanceKm`,
    computed **viewer↔candidate** directly via a new `distanceBetweenUsers`
    helper — there's no restaurant yet, unlike the existing invitation feed).
  - `getMyRequests()` gains `isDirect` (`invitation.targetUserId === userId`)
    and `creator.photos` (BR-DIRECT-12) — no new fetch needed since for a
    direct invitation `invitation.creator` already IS the inviter.
- `backend/src/invitation/invitation.controller.ts`: new `UsersController`
  (`@Controller("users")`) with `GET /users/open-to-invite`.
- `backend/src/invitation/invitation.module.ts`: registers `UsersController`.
- `backend/src/match/match.service.ts`: `respond()`'s reject branch —
  ONE targeted change (BR-DIRECT-11) — when `request.invitation.targetUserId
  != null`, the invitation transitions to `CANCELLED` instead of `AVAILABLE`,
  so a rejected direct invitation never leaks back into the general
  discovery feed (which BR-INV-11 would otherwise do, since it shows any
  `AVAILABLE` invitation). Accept branch and everything else untouched.
- `backend/src/profile/profile.service.ts`: `toPublicProfile` exposes
  `openToInvite`.

### Tests

- `backend/src/invitation/invitation.service.spec.ts`: extended the mocked
  Prisma layer (`user.findMany`, `request.findFirst`, `select`/`{in}`/`{not}`
  filter support) and added:
  - `InvitationService.create` — direct invitations: auto-close/auto-select
    in one step, BR-DIRECT-03 (not opted in / nonexistent), BR-DIRECT-04
    (self), BR-DIRECT-05 (second pending direct invite → 409), normal
    creation unchanged.
  - `InvitationService.getOpenToInvite` — opted-in-only, excludes viewer,
    excludes own-`AVAILABLE`-invitation holders, a targeted user disappears
    for a third viewer once targeted, age/bio/profession/hobbies/distance
    shape (BR-DIRECT-09).
  - `getMyRequests` — updated the existing assertion for the new `photos`
    field and added `isDirect: false` checks for non-direct requests.
- `backend/src/match/match.service.spec.ts`: added a `setupDirectSelected()`
  fixture (seeds the post-creation shape directly, since this file's mock
  doesn't wire up `invitation.create`/`user.findMany` needed for
  `InvitationService.create`) covering: reject → `CANCELLED` not `AVAILABLE`
  (BR-DIRECT-11), a non-direct reject is unaffected, accept still produces a
  Match via the unchanged path (BR-DIRECT-10).
- `backend/src/profile/profile.service.spec.ts`: updated the "never exposes
  internal fields" shape assertion (`openToInvite` now present) and added a
  toggle round-trip test (BR-DIRECT-01/02).

**Bug caught by the test run**: the first draft of the reject-path check
used `!== null`; the match-service mock's seeded invitations don't always
set `targetUserId` at all (leaving it `undefined`), and `undefined !== null`
is `true` in JS — so every normal (non-direct) reject would have been
misrouted to `CANCELLED`. Fixed to `!= null` (loose), which is also more
defensive against real Prisma rows in edge cases.

## Frontend

- `lib/invitations.ts`: new `OpenToInviteUser` type, `fetchOpenToInvite()`;
  `CreateInvitationInput` gains `targetUserId?`; `MyRequest` gains `isDirect`
  and `creator.photos`.
- `lib/profile.ts`: `Profile.openToInvite: boolean`.
- `app/profile/edit.tsx`: new toggle ("Open to being invited") bound to
  `openToInvite`, submitted via the existing `PATCH /profile/me` call.
  `testID="profile-edit-open-to-invite-toggle"`.
- `app/(tabs)/index.tsx` (Discover): fetches `GET /users/open-to-invite`
  alongside the existing `GET /invitations/available` and concatenates them
  into one `DeckCard` union (`{kind: 'invitation'|'person'}` tag). Extracted
  the existing green pulsing badge into a shared `PulsingBadge({label, color})`
  component, reused for the new amber **"Invite Me"** badge on person cards
  (`home-open-to-invite-card-{userId}`). Swiping right on a person card
  navigates to `/invitations/create` with `targetUserId`/name/photo params
  instead of calling `requestToJoin`; swipe left just advances the deck for
  either kind, no API call. Tapping a person card also opens the create
  form (reasonable default — there's no detail screen for a bare person
  card; not explicitly specified but avoids a dead tap target).
- `app/invitations/create.tsx`: reads `targetUserId`/`targetName`/`targetPhoto`
  via `useLocalSearchParams`; when present, shows an amber confirmation
  banner (`create-invitation-target-banner`) and includes `targetUserId` in
  the `POST /invitations` payload. BR-DIRECT-03/04/05 error responses surface
  through the existing `apiErrorMessage`/`serverError` inline-message path
  unchanged (backend messages are already user-friendly).
- `app/(tabs)/invitations.tsx` (Requested tab): `RequestRow` shows a distinct
  amber badge above the row when `request.isDirect`
  (`invitations-requested-direct-badge-{requestId}`, "{inviter} wants to
  invite you!"), replacing the normal "with {creator}" subtitle; still taps
  through to the same invitation detail screen for accept/reject.

## Verification results (2026-07-22)

- `npx prisma validate`: valid.
- `backend npm run build` (tsc): clean.
- `backend npm test`: 6 suites / 95 tests, all passing.
- Root `npx tsc --noEmit`: zero errors.
- Live E2E against the booted backend (test3/test4/test7/test9/test10,
  cleaned up afterward — DB confirmed back to 0 direct invitations / 0
  `openToInvite=true` users post-cleanup):
  - Camila (test3) opts in → appears in Sebastian's (test4)
    `GET /users/open-to-invite`.
  - Sebastian creates a direct invitation targeting Camila → response is
    `state: "CLOSED"` immediately (auto-close/auto-select in one call).
  - Camila no longer appears in Fernanda's (test7) open-to-invite feed while
    the invitation is pending.
  - Camila's `GET /requests/mine` shows `isDirect: true` with Sebastian's
    name/age/photos.
  - Camila rejects → `{"invitationState":"CANCELLED"}` (not `AVAILABLE`);
    confirmed via `GET /invitations/:id`. Since her invite is now resolved
    (no longer pending), Camila correctly reappears in the open-to-invite
    feed per BR-DIRECT-08's literal exclusion rule (only *pending* direct
    invitations exclude a user) — expected, not a bug.
  - Second pair: Diego2 (test10) opts in, Fernanda (test7) invites him,
    Diego2 accepts → `{"matchId": "...", "invitationState":"CONFIRMED"}`,
    invitation detail confirms `CONFIRMED` with the correct restaurant/date.
  - Negative cases: targeting non-opted-in Diego (test6) → 400 ("This
    person isn't open to invitations right now"); targeting self → 400
    ("You cannot create a direct invitation targeting yourself");
    double-targeting an already-pending target (Gabriela/test9) → 409
    ("This person already has a pending invitation").

## Deviations from the plan (with rationale)

- Tap-to-open on a person card in Discover isn't specified in
  frontend-components.md (only swipe-right is) — added it anyway (same
  destination as swipe-right) since a silent no-op tap would feel broken;
  low risk, easily reverted.
- `getOpenToInvite`/`hasUnansweredDirectInvitation` don't additionally
  filter out suspended candidates (unlike `getAvailable`'s BR-ADMIN-05
  filter) — BR-DIRECT-08 lists an exact, closed set of exclusions that
  doesn't mention suspension, and admin/suspension logic was explicitly
  out of scope for this unit; followed the literal business rule rather
  than extending scope.

## Out of scope (per functional design)

- Re-targeting a direct invitation after a reject (creator must create a new one).
- Any cap on how many direct invitations a user can receive concurrently.
- Opting out mid-flight does not cancel an invitation already in progress.