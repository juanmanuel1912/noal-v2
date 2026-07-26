# Feature: Direct/Targeted Invitations — Business Logic Model

## Decisions (from design questionnaire)
- Direct invitations are private/targeted to one specific person, invisible to everyone else (Q1: A)
- Only users who opt in via a new profile setting `openToInvite` appear as "available to be invited" in Discover (Q2: B)
- Discover shows both open invitations (existing) and opted-in people (new) in one mixed deck (Q3: A)
- The targeted person sees a direct invitation folded into the existing "Requested" tab, visually distinguished (Q4: B)
- Badge label for the "open to being invited" card state: **"Invite Me"** (default chosen from the earlier mockup, easily changed)

## Key Design Insight: Reuse the Existing Request/Match Machinery

Rather than building a parallel accept/reject system, a direct invitation is modeled as an invitation that is **born already "selected"** — it reuses every mechanism Units 3 and 4 already built:

1. Creating a direct invitation (`targetUserId` set) automatically:
   - Creates the `Invitation` row as usual (date, type, restaurant, message)
   - Immediately creates a single `Request` row for the target user (`status: PENDING`)
   - Immediately sets `Invitation.selectedRequestId` to that request — skipping the normal "owner reviews up to 4 candidates and picks one" step, since there's only ever one possible candidate
   - Sets `Invitation.state = CLOSED` immediately (closed to new requests from the start — nobody else can ever request to join a direct invitation)
2. From this point on, **Unit 4's existing `POST /requests/:id/respond` flow handles everything unchanged**: the target person accepts → siblings-rejection logic is a no-op (there are no siblings) → `Match` created → `Invitation` → `CONFIRMED`. Reject → back to a dead end (no re-selection possible for a direct invitation, since there's nobody else to pick — the invitation effectively stays `CLOSED`/abandoned; the creator would need to create a new one).

This means **no new Match/Request logic is needed at all** — only:
- A new nullable `Invitation.targetUserId` field
- A new nullable `User.openToInvite` boolean (opt-in flag)
- Creation-time logic to auto-create the Request + auto-select it when `targetUserId` is present
- Discovery query changes (both the existing invitation feed and a new "people" query)
- Frontend: pre-filled create form, a mixed discovery deck, and a badge distinguishing direct invites in the Requested tab

## Core Processes

### Opt In to Being Invited
1. User toggles "Open to being invited" on in Profile edit
2. `PATCH /profile/me` already supports partial updates (Unit 2) — just add `openToInvite` to the allowed fields

### Discover Feed (mixed)
1. `GET /invitations/available` continues to return open invitations exactly as before (unchanged query, unchanged shape)
2. A new endpoint, `GET /users/open-to-invite`, returns users where `openToInvite = true`, excluding: the viewer themselves, users with their own currently AVAILABLE invitation, and users who already have a pending direct invitation targeting them (BR-DIRECT-05)
3. The mobile client merges both lists client-side into one deck (interleaved or concatenated — a simple, low-risk merge strategy, see frontend-components.md) — no backend endpoint change needed to combine them

### Create a Direct Invitation
1. From a "person" card (opted-in user with no open invitation), swiping right navigates to the create-invitation form with `targetUserId` pre-filled (hidden field, not user-editable) and the target's name/photo shown for confirmation ("Inviting Fernanda to...")
2. On submit, `POST /invitations` includes `targetUserId` — the backend performs the auto-create-Request-and-auto-select sequence described above
3. The direct invitation is NOT included in `GET /invitations/available` (BR-DIRECT-06) and NOT included in `GET /users/open-to-invite` for anyone else once it exists (the target is no longer "available," per BR-DIRECT-05)

### Respond to a Direct Invitation (target's side)
1. Appears in the target's `GET /requests/mine` response exactly like a regular outgoing request would — except this one wasn't outgoing, so the response gains an `isDirect: true` flag and the inviter's info, letting the frontend render it distinctly
2. Accept/Reject uses the exact same `POST /requests/:id/respond` endpoint, unchanged

## Out of Scope
- Re-targeting a direct invitation to someone else after a reject (creator must create a new one)
- Any limit on how many direct invitations a user can receive at once (not requested, no evidence it's needed for MVP scope)
- Undoing the `openToInvite` opt-in mid-flight cancels any invitation already in progress (edge case, not addressed — if someone opts out after being targeted, the existing direct invitation still proceeds normally, since it's already been created)