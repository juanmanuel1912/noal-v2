# Unit of Work Plan

## Plan Checklist

- [ ] Resolve open questions below
- [ ] Generate `unit-of-work.md` with unit definitions and responsibilities
- [ ] Generate `unit-of-work-dependency.md` with dependency matrix
- [ ] Generate `unit-of-work-story-map.md` mapping requirements/features to units (no formal user stories exist — User Stories stage was skipped — so this maps the 13 numbered features from `requirements.md` instead)
- [ ] Document code organization strategy
- [ ] Validate unit boundaries and dependencies
- [ ] Ensure all features are assigned to a unit

---

## Context already resolved (no question needed)

- **Business Domain boundaries**: Already established in Application Design (Auth, Profile, Invitation, Request, Match, Restaurant, Admin components) — units will follow these boundaries.
- **Team Alignment**: Not applicable — single-developer project with AI-assisted implementation, no multi-team ownership concerns.

## Questions

### Question 1: Orden Restaurant vs Invitation

En Application Design, `InvitationComponent` depende de `RestaurantComponent` (una invitación necesita un restaurante válido al crearse). Pero tu plan original tiene Fase 6 (Invitaciones) antes de Fase 7 (Google Maps/Restaurantes) — en ese orden, el formulario de "crear invitación" no tendría restaurantes para seleccionar todavía.

A) Combinar Invitations + Restaurants en una sola unidad de trabajo (se construyen juntos, ya que el flujo de crear invitación requiere selección de restaurante desde el principio)

B) Mantener unidades separadas pero invertir el orden — construir primero Restaurants (mock), luego Invitations

C) Mantener el orden original (Invitations antes que Restaurants) y usar un placeholder temporal en el formulario de crear invitación hasta que Restaurants esté listo

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 2: Organización del monorepo

El prompt original sugiere una estructura `/features`, `/shared` — pero no aclara si esto va dentro de una carpeta `/mobile` nueva, o si el app de Expo se queda en la raíz del repo (como está actualmente) mientras `/backend` (ya existe) y `/admin` (nuevo) son carpetas hermanas.

A) El app de Expo permanece en la raíz del repositorio (como está hoy) con su propia carpeta `/features` y `/shared` dentro de la raíz; `/backend` y `/admin` son carpetas hermanas al mismo nivel

B) Mover el app de Expo a una carpeta `/mobile` nueva, de modo que la raíz del repo solo contenga `/mobile`, `/backend`, `/admin` (estructura simétrica)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 3: Unidad de "fundación" (Fases 1-3)

Las Fases 1-3 de tu plan (estructura del proyecto, navegación, pantallas vacías) son puramente de scaffolding — no tienen lógica de negocio que requiera un Functional Design formal.

A) Tratarlas como una "Unidad 0" propia que pasa directo a Code Generation (sin Functional Design, ya que no hay lógica de negocio que diseñar) — aparece en el plan como una unidad más, solo que ligera

B) No crear una unidad formal para esto — el scaffolding se hace como trabajo preparatorio antes de la Unidad 1 (Auth), sin pasar por el ciclo completo de unidad

X) Other (please describe after [Answer]: tag below)

[Answer]: A
