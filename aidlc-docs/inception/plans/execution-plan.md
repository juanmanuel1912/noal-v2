# Execution Plan

## Detailed Analysis Summary

### Transformation Scope (Brownfield)
- **Transformation Type**: Architectural transformation + product pivot. Full backend database/ORM swap (MongoDB/Mongoose → PostgreSQL/Prisma), auth model swap (phone/OTP → email/password), and a new domain concept (invitations-to-a-date replacing swipe-to-match).
- **Primary Changes**: Monorepo restructure into `/mobile` (or app root), `/backend`, `/admin` (new Next.js app); feature-based folder reorganization (`/features/auth`, `/features/profile`, `/features/invitations`, `/features/matches`, `/features/restaurants`, `/features/admin`, `/shared`).
- **Related Components**: Entire backend rewritten on new ORM/DB; mobile app screens/navigation rebuilt around invitations instead of swipe deck; new admin web app from scratch.

### Change Impact Assessment
- **User-facing changes**: Yes — the entire product flow changes (registration fields, discovery becomes invitation browsing, matching becomes accept/reject on a selected participant).
- **Structural changes**: Yes — monorepo restructure, new feature-based frontend architecture, new backend data layer.
- **Data model changes**: Yes — full schema redesign in Prisma: User, Invitation, Request, Match, Restaurant (mock), Admin/role.
- **API changes**: Yes — new REST surface for invitations/requests/restaurants/admin; auth endpoints change shape (email/password vs phone/OTP).
- **NFR impact**: Minimal by explicit decision — Security and Resiliency baselines opted out (MVP/prototype framing), tech stack fully mandated already (no selection needed), infrastructure fixed to local Docker Compose only.

### Component Relationships (Brownfield)
- **Primary Components**: Mobile app (Expo Router, full rebuild of screens/navigation/state), Backend (NestJS, full rewrite of data layer and business logic), Admin Panel (Next.js, new).
- **Shared Components**: None currently exist; this project will need to decide whether Zod validation schemas are shared/mirrored between mobile forms and backend DTOs (recommend defining this convention during Application Design).
- **Dependent Components**: None external.
- **Supporting Components**: Docker Compose (new, PostgreSQL for local dev), `fast-check` (new, partial PBT enforcement).

For each related component:
| Component | Change Type | Change Reason | Change Priority |
|---|---|---|---|
| Backend data layer (Mongoose → Prisma/Postgres) | Major | Database/ORM migration | Critical (blocks everything else) |
| Backend auth module | Major | Auth model change (phone/OTP → email/password) | Critical |
| Backend invitations/requests/match modules | Major (new) | New domain concept | Critical |
| Backend restaurants module | Minor (mock) | New but simplified (no real Google Places yet) | Important |
| Mobile navigation/screens | Major | Product pivot, new feature-based structure | Critical |
| Mobile auth/onboarding screens | Major | New registration model | Critical |
| Mobile discovery/match screens | Major (replace) | Swipe deck now shows invitations, not people | Critical |
| Admin panel (Next.js) | Major (new) | New application | Important (can trail mobile/backend core) |
| Docker Compose (Postgres) | New | Local dev database | Critical (blocks backend work) |

### Risk Assessment
- **Risk Level**: High — system-wide impact across both existing packages plus a new one, though most major ambiguities were already resolved during Requirements Analysis.
- **Rollback Complexity**: Moderate — git history is preserved; the old MongoDB-based backend and swipe UI remain in history/branches if needed, but working tree will substantially diverge.
- **Testing Complexity**: Moderate — partial PBT enforcement (round-trip, invariants, generators, shrinking, framework selection) keeps testing scope bounded rather than comprehensive.

---

## Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph INCEPTION["🔵 INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>COMPLETED</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>SKIP</b>"]
        WP["Workflow Planning<br/><b>IN PROGRESS</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/>(Planning + Generation)<br/><b>EXECUTE</b>"]
    end

    subgraph CONSTRUCTION["🟢 CONSTRUCTION PHASE"]
        FD["Functional Design<br/>(per unit)<br/><b>EXECUTE</b>"]
        NFRA["NFR Requirements<br/><b>SKIP</b>"]
        NFRD["NFR Design<br/><b>SKIP</b>"]
        ID["Infrastructure Design<br/><b>SKIP</b>"]
        CG["Code Generation<br/>(Planning + Generation)<br/><b>EXECUTE</b>"]
        BT["Build and Test<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATIONS["🟡 OPERATIONS PHASE"]
        OPS["Operations<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WD
    WD --> RE --> RA
    RA -.-> US
    RA --> WP
    US --> WP
    WP --> AD --> UG
    UG --> FD
    FD -.-> NFRA -.-> NFRD -.-> ID
    FD --> CG
    CG -.->|Next Unit| FD
    CG --> BT
    BT -.-> OPS
    BT --> End(["Complete"])

    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RE fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style ID fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style OPS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style INCEPTION fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style CONSTRUCTION fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    style OPERATIONS fill:#FFF59D,stroke:#F57F17,stroke-width:3px,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

---

## Phases to Execute

### 🔵 INCEPTION PHASE
- [x] Workspace Detection (COMPLETED)
- [x] Reverse Engineering (COMPLETED)
- [x] Requirements Analysis (COMPLETED)
- [ ] User Stories — **SKIP**
  - **Rationale**: The requirements document already captures per-feature functional detail at a concrete level (13 numbered features with explicit fields/states/rules), and the user's own prompt already defines the two implicit personas (invitation creator, invitation participant) clearly enough to design against. Formal persona/story artifacts would add process overhead without changing implementation decisions at this MVP stage. Can be added later if requested.
- [x] Workflow Planning (IN PROGRESS)
- [ ] Application Design — **EXECUTE**
  - **Rationale**: Multiple brand-new domains (Invitations, Requests, Restaurants, Match, Admin) need component/service boundaries defined before decomposing into units — none of this exists in the current codebase.
- [ ] Units Generation — **EXECUTE**
  - **Rationale**: New data models, new API surface, multiple packages (mobile/backend/admin) affected, and the user explicitly wants phased delivery — units should mirror the 10-phase plan from the original prompt.

### 🟢 CONSTRUCTION PHASE (per unit)
- [ ] Functional Design — **EXECUTE**
  - **Rationale**: Non-trivial business logic exists (invitation state machine with 6 states, 4-active-requests-per-user limit, single-participant selection, mutual-acceptance matching) that needs explicit design before code generation.
- [ ] NFR Requirements — **SKIP**
  - **Rationale**: Tech stack is fully mandated by the user already (React Native/Expo/NestJS/PostgreSQL/Prisma/JWT/Docker/Next.js) — no tech stack selection decision to make. Security and Resiliency extensions were explicitly opted out for this MVP.
- [ ] NFR Design — **SKIP**
  - **Rationale**: Same as above — no resiliency/scalability patterns requested or needed for an MVP explicitly opting out of the resiliency baseline.
- [ ] Infrastructure Design — **SKIP**
  - **Rationale**: Infrastructure is already fully decided (Docker Compose for local PostgreSQL only, no cloud deployment target in scope for this MVP) — nothing to map.
- [x] Code Generation — **EXECUTE (ALWAYS)**
  - **Rationale**: Implementation planning and generation needed for every unit. Per your earlier instruction, the actual code-writing will be delegated to Fable-powered subagents; this thread handles planning/orchestration/review.
- [x] Build and Test — **EXECUTE (ALWAYS)**
  - **Rationale**: Verification needed per unit, including the partial PBT rules (round-trip, invariants, generator quality, shrinking, framework selection using `fast-check`).

### 🟡 OPERATIONS PHASE
- [ ] Operations — **PLACEHOLDER**
  - **Rationale**: Future deployment/monitoring workflows, out of scope for this MVP.

---

## Module Update Strategy

- **Update Approach**: Sequential with limited parallelization, mirroring the user's own 10-phase plan
- **Critical Path**: Backend foundation (Prisma schema + Docker Compose Postgres + email/password auth) blocks nearly everything else — mobile auth screens and the admin panel both need it first
- **Coordination Points**: Prisma schema is the single source of truth for data shape; recommend deciding during Application Design whether Zod schemas are shared/mirrored between mobile forms and backend DTOs
- **Testing Checkpoints**: End of each phase (per the user's explicit "wait for confirmation after each phase" instruction), plus a dedicated final testing phase

## Package Change Sequence

1. **Fase 1 — Estructura del proyecto**: Monorepo restructure (`/mobile`, `/backend`, `/admin`), Prisma schema draft, Docker Compose for Postgres
2. **Fase 2 — Navegación**: Expo Router navigation rebuilt around new feature set
3. **Fase 3 — Pantallas vacías**: Placeholder screens for all 21 Stitch-derived views
4. **Fase 4 — Autenticación**: Backend email/password + JWT, mobile login/register screens
5. **Fase 5 — Perfiles**: Backend profile endpoints, mobile profile view/edit
6. **Fase 6 — Invitaciones**: Backend invitation state machine + requests, mobile create/explore/request screens
7. **Fase 7 — Restaurantes (mock)**: Mock restaurant data layer, mobile restaurant picker
8. **Fase 8 — Match**: Participant selection, mutual confirmation, match screen with countdown
9. **Fase 9 — Panel Administrativo**: Next.js admin app (dashboard + management views)
10. **Fase 10 — Pruebas**: Build and Test stage, PBT partial coverage, manual verification pass

## Estimated Timeline
- **Total Phases**: 10 (mapped 1:1 to the user's original plan)
- **Estimated Duration**: Not time-boxed — paced by explicit user approval after each phase, per the user's own instruction

## Success Criteria
- **Primary Goal**: A working MVP running in Expo Go, backed by NestJS + PostgreSQL/Prisma, with a functioning Next.js admin panel — implementing all 13 numbered features from the requirements.
- **Key Deliverables**: Restructured monorepo, Prisma schema + migrations, new auth/profile/invitations/restaurants/match backend modules, rebuilt mobile app screens, admin panel with dashboard + management views, partial PBT test coverage.
- **Quality Gates**: Each of the 10 phases requires explicit user approval before proceeding to the next; Build and Test stage verifies PBT-02/03/07/08/09 compliance.
- **Integration Testing**: Mobile ↔ Backend ↔ PostgreSQL end-to-end flows working (register → onboard → create/explore invitation → request → select → confirm → match → countdown); Admin panel reading live data from the same database.
