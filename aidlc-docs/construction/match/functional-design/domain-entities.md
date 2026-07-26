# Unit 4: Match — Domain Entities

## Match (fully populated by this unit — schema already exists from Unit 0)

| Field | Type | Notes |
|---|---|---|
| `id` | String (UUID) | |
| `invitationId` | String, unique | One match per invitation |
| `requestId` | String, unique | One match per request |
| `user1Id` / `user2Id` | String (User refs) | The invitation creator and the accepted requester |
| `createdAt` | DateTime | |

## Request (status field now fully exercised by this unit)

`status` transitions handled by this unit: `PENDING → ACCEPTED` (BR-MATCH-04) or `PENDING → REJECTED` (BR-MATCH-04 for the non-selected ones, BR-MATCH-05 for a direct reject).

## Value Objects

- **RespondInput**: `{ accept: boolean }`
- **MatchDetail**: `{ id, restaurant: {name, address}, date, secondsUntil, otherUser: {name, age, photos} }` — `otherUser` is computed relative to whichever of `user1`/`user2` is NOT the requester

## Relationships

No schema changes needed — `Match`, `Request`, `Invitation`, `User` relations all already exist from Unit 0.