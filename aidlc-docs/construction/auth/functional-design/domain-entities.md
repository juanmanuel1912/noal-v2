# Unit 1: Auth — Domain Entities

## User (subset of fields relevant to this unit)

Already fully defined in `backend/prisma/schema.prisma` (created in Unit 0). This unit is the FIRST to actually populate and use it — only these fields are in play for Auth:

| Field | Type | Notes |
|---|---|---|
| `id` | String (UUID) | Primary key |
| `email` | String, unique | Login identifier |
| `password` | String | bcrypt hash, never returned in any API response |
| `role` | Role enum (`USER`/`ADMIN`) | Defaults to `USER` on registration (BR-AUTH-11) |
| `createdAt` | DateTime | Set automatically |

All other `User` fields (`name`, `birthDate`, `city`, `documentId`, `photos`, `profession`, `hobbies`, `bio`, `latitude`, `longitude`, `isOnboarded`) exist in the schema already but are `null`/default until Unit 2: Profile populates them.

## Relationships

None owned by this unit — `User` is referenced by `Invitation`, `Request`, and `Match` (defined in Unit 0's schema), but those relations are irrelevant to Auth's own logic.

## Value Objects (not persisted, request/response shapes)

- **RegisterInput**: `{ email: string, password: string }`
- **LoginInput**: `{ email: string, password: string }`
- **AuthTokens**: `{ accessToken: string, refreshToken: string }`
- **JwtPayload**: `{ sub: string, email: string, role: string }`
