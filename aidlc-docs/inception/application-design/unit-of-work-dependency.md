# Unit of Work Dependency

## Dependency Matrix

| Unit | Depends On | Blocking Reason |
|---|---|---|
| Unit 0: Foundation | — | First unit, nothing precedes it |
| Unit 1: Auth | Unit 0 | Needs Prisma schema + navigation shell to exist |
| Unit 2: Profile | Unit 1 | Needs an authenticated user to attach a profile to |
| Unit 3: Invitations + Restaurants | Unit 2 | Discovery feed needs the viewer's location (Profile) |
| Unit 4: Match | Unit 3 | Operates on existing Invitations and Requests |
| Unit 5: Admin Panel | Units 1–4 | Dashboard/reports aggregate data produced by all prior units |

## Sequencing

Strictly sequential — no parallelization opportunities, since each unit's mobile screens and backend endpoints build directly on the previous unit's data model and auth context. This matches the user's explicit phase-by-phase approval process (confirm after each phase before continuing).

```mermaid
flowchart LR
    U0["Unit 0: Foundation"] --> U1["Unit 1: Auth"]
    U1 --> U2["Unit 2: Profile"]
    U2 --> U3["Unit 3: Invitations + Restaurants"]
    U3 --> U4["Unit 4: Match"]
    U4 --> U5["Unit 5: Admin Panel"]
    U5 --> BT["Build and Test (Fase 10)"]
```

## Coordination Points

- **Prisma schema**: Defined in full (all tables) during Unit 0, even though only Auth-related tables are actively used until later units — avoids repeated disruptive migrations later.
- **Shared Zod schemas**: Scaffolded in Unit 0, populated incrementally as each unit adds its own validation rules (registration in Unit 1, profile in Unit 2, invitation/request in Unit 3, etc.).
- **Admin Panel**: Deliberately last, since it has read/aggregate dependencies on every other unit's data.
