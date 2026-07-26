# Feature: Direct/Targeted Invitations — Domain Entities

## User (new field)

| Field | Type | Notes |
|---|---|---|
| `openToInvite` | Boolean, default `false` | BR-DIRECT-01 — opt-in flag, editable via profile edit |

## Invitation (new field)

| Field | Type | Notes |
|---|---|---|
| `targetUserId` | String? (User ref), nullable | `null` = normal open invitation (all existing behavior unchanged). Non-null = direct/targeted invitation (BR-DIRECT-03 through 07) |

No new tables — `Request` and `Match` are reused entirely unchanged in shape; only their creation-time orchestration differs for the targeted case (auto-create + auto-select).

## Value Objects

- **CreateDirectInvitationInput**: same as `CreateInvitationInput` (date, type, restaurantId, message?) plus `targetUserId: string`
- **OpenToInviteUser** (new discovery shape): `{ id, name, age, photos, bio, profession, hobbies, distanceKm }` — deliberately the same shape as `CreatorSummary` plus distance, so the frontend can render these cards with minimal special-casing
- **MyRequest** (extended): gains `isDirect: boolean` and, when true, uses the inviter's info in place of the normal "who am I waiting on" framing

## Relationships

`Invitation.targetUserId` references `User`, nullable, no cascade behavior beyond what already exists for `Invitation.creatorId`.