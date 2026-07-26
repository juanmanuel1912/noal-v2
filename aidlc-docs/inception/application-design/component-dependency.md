# Component Dependency

## Dependency Matrix

| Component | Depends On | Reason |
|---|---|---|
| AuthComponent | ProfileComponent (User table) | Registration creates the base User record that ProfileComponent extends |
| ProfileComponent | AuthComponent (token verification) | Every profile operation requires an authenticated user |
| InvitationComponent | ProfileComponent, RestaurantComponent | Needs creator's location for distance display; needs a valid restaurant reference |
| RequestComponent | InvitationComponent | A request always targets an existing invitation in "Available" state |
| MatchComponent | RequestComponent, InvitationComponent | Orchestrates selection (from Requests) and state transition (on Invitations) |
| RestaurantComponent | (none) | Standalone, read-mostly mock data |
| AdminComponent | AuthComponent, ProfileComponent, InvitationComponent, MatchComponent | Reads/aggregates across all domains, role-gated via Auth |
| ValidationSchemas (shared) | (none — consumed by others) | Mobile and Backend both import from this shared package |

## Communication Patterns

- **Mobile ↔ Backend**: REST over HTTPS (dev: HTTP over LAN), JWT bearer auth, axios client with token-refresh interceptor (reusing the current app's pattern)
- **Admin Panel ↔ Backend**: REST over HTTPS, same JWT auth mechanism, scoped to admin-role-gated endpoints
- **Backend internal**: Direct NestJS dependency injection between services (monolith, no internal network calls)
- **Shared validation**: Both Mobile and Backend import the same Zod schema package at build time (no runtime coupling — schemas are duplicated into each build, not called over the network)

## Data Flow — Invitation → Request → Match

```mermaid
sequenceDiagram
    participant Creator
    participant Mobile as Mobile App
    participant API as Backend
    participant DB as PostgreSQL

    Creator->>Mobile: Fill invitation form
    Mobile->>API: POST /invitations (validated via shared Zod schema)
    API->>DB: Insert Invitation (state=Draft or Available)

    Note over Mobile,API: Explorer discovers invitation
    Mobile->>API: GET /invitations/available
    API->>DB: Query Available invitations near user

    Note over Mobile,API: Explorer requests to join
    Mobile->>API: POST /invitations/:id/requests
    API->>API: Check requester's global active-request count <= 4
    API->>DB: Insert Request

    Note over Creator,API: Creator selects one request
    Mobile->>API: POST /invitations/:id/select {requestId}
    API->>DB: Mark Request selected, Invitation state=Closed

    Note over API,DB: Selected participant responds
    Mobile->>API: POST /requests/:id/respond {accept}
    alt accepted
        API->>DB: Create Match, Invitation state=Confirmed
    else rejected
        API->>DB: Invitation state=Available again (creator can select another)
    end
```

## Component Grouping Rationale

Grouping follows the domain boundaries confirmed in Application Design questions: Match is deliberately separated from Invitation (Q3) despite being tightly coupled, because it has a distinct responsibility (mutual-consent orchestration) that would otherwise overload the Invitation state machine with participant-selection logic. Restaurant is a full component with its own table (Q7) specifically so the mock-to-real (Google Places) swap later only touches RestaurantComponent's internals, not its API contract.
