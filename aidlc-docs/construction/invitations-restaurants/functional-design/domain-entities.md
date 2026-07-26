# Unit 3: Invitations + Restaurants — Domain Entities

## Restaurant (fully populated by this unit)

| Field | Type | Notes |
|---|---|---|
| `id` | String (UUID) | |
| `name` | String | |
| `address` | String | |
| `latitude`/`longitude` | Float | Used for distance calculation |
| `placeId` | String? | Mock value shaped like a real Google Place ID, for future swap compatibility |

Seeded with ~6-8 real Lima, Perú restaurants (mock data, not live).

## Invitation (fully populated by this unit)

| Field | Type | Notes |
|---|---|---|
| `id` | String (UUID) | |
| `creatorId` | String (User ref) | |
| `date` | DateTime | Combined date+time (per Unit 0's schema simplification) |
| `type` | Enum `LUNCH`/`DINNER` | |
| `restaurantId` | String (Restaurant ref) | |
| `message` | String? | |
| `state` | Enum `DRAFT`/`AVAILABLE`/`CLOSED`/`CONFIRMED`/`FINISHED`/`CANCELLED` | Only `AVAILABLE`/`CLOSED`/`CONFIRMED`(read-computed)/`FINISHED`(read-computed)/`CANCELLED` are reachable in this MVP; `DRAFT` unused |

## Request (fully populated by this unit)

| Field | Type | Notes |
|---|---|---|
| `id` | String (UUID) | |
| `invitationId` | String (Invitation ref) | |
| `userId` | String (User ref) | The requester |
| `status` | Enum `PENDING`/`ACCEPTED`/`REJECTED`/`WITHDRAWN` | This unit only produces/reads `PENDING`; `ACCEPTED`/`REJECTED` are set by Unit 4 (Match) |

Unique constraint already in schema: `(invitationId, userId)` — enforces BR-INV-14 at the database level too, not just application logic.

## Value Objects

- **InvitationInput**: `{ date, type, restaurantId, message? }`
- **InvitationCard** (discovery feed shape): `{ id, creator: { name, age, photos }, restaurant: { name, address }, date, type, distanceKm }`
- **InvitationDetail**: `InvitationCard` + `{ message, state, requestCount }`
- **RequestSummary** (for the owner's view): `{ requestId, requester: { name, age, bio, hobbies, photos }, requestedAt }`

## Relationships

Already fully defined in Unit 0's `schema.prisma` — no migration needed for this unit, just population of the CRUD/business logic around existing tables.