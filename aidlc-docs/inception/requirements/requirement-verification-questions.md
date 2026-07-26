# Preguntas de Verificación de Requerimientos

Por favor responde cada pregunta completando la letra de tu elección después de la etiqueta `[Answer]:`. Si ninguna opción se ajusta a lo que necesitas, elige la última opción (Other) y describe tu respuesta.

---

## Contexto importante detectado

Tu nuevo prompt describe una app de citas **por invitación** (organizar una cita real con fecha/hora/restaurante), mientras que el código actual ("Chance") implementa una app de **swipe-to-match** clásica (como Tinder) sobre **MongoDB**. Además, tu prompt pide un stack de backend distinto (**PostgreSQL + Prisma** en vez de MongoDB + Mongoose) y un modelo de autenticación distinto (email + contraseña + documento, en vez de teléfono + OTP).

Buena noticia: el diseño de Stitch que compartiste (`stitch_noal_app_date/`) ya incluye pantallas de "invitations_tab", "create_invitation_form", "invitation_details" y "match_confirmation_screen" — es decir, **el diseño ya está alineado con este nuevo concepto de invitaciones**, no con el swipe clásico. Esto confirma que ambos insumos (diseño + requerimientos) apuntan al mismo producto nuevo.

Las preguntas de abajo buscan resolver cómo manejar la transición desde el código/base de datos actual hacia este nuevo producto.

---

## Question 1: Relación con el código actual

El repo actual (`noal-v2`) ya tiene una app funcional "Chance" (swipe-to-match sobre MongoDB). Tu nuevo prompt describe esencialmente un producto distinto. ¿Cómo deben convivir?

A) Reemplazar completamente — el código actual (frontend y backend) se descarta/reescribe desde cero siguiendo el nuevo prompt, en el mismo repositorio `noal-v2`

B) Migración incremental — mantener el repo pero migrar módulo por módulo (auth, luego perfil, luego invitaciones, etc.), reutilizando lo que se pueda del código actual

C) Proyecto nuevo separado — crear esto como un repositorio/proyecto completamente distinto, dejando `noal-v2` (Chance) intacto como está

X) Other (please describe after [Answer]: tag below)

[Answer]: b

---

## Question 2: Migración de base de datos

Tu prompt especifica PostgreSQL + Prisma. El backend actual usa MongoDB + Mongoose (con datos de prueba ya sembrados). ¿Qué hacemos con esto?

A) Migrar completamente a PostgreSQL + Prisma — se abandona MongoDB, se define un esquema relacional nuevo desde cero, se pierde el dato de prueba actual (no hay nada crítico que preservar)

B) Migrar a PostgreSQL + Prisma pero primero exportar/documentar el esquema actual de MongoDB para referencia

C) Otro enfoque de base de datos (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 3: Modelo de autenticación

El backend actual usa teléfono + OTP (sin contraseña). El nuevo prompt pide documento de identidad + nombre + fecha de nacimiento + ciudad + email + contraseña + fotos.

A) Reemplazar completamente el login por teléfono/OTP con el nuevo modelo (email + contraseña), documento solo para verificación de unicidad de formato (sin validación gubernamental aún)

B) Mantener ambos métodos de login (teléfono/OTP Y email/contraseña) como alternativas

C) Otro enfoque de autenticación (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: X, for now to testing purpose only I used email and password but in production I will used document ID + name + date of birth + city + email + password + photos as you described in the prompt.
---


## Question 4: Panel administrativo (Next.js)

Tu prompt pide un Backoffice en Next.js — actualmente no existe ningún panel admin en el proyecto.

A) Crear el panel admin como una carpeta nueva dentro del mismo repo `noal-v2` (monorepo: `/mobile`, `/backend`, `/admin`)

B) Crear el panel admin como un repositorio de GitHub completamente separado

C) Otro enfoque (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 5: Google Places API

La funcionalidad de selección de restaurante requiere una API key de Google Places (Google Cloud Platform), que tiene costos asociados según uso.

A) Ya tengo una API key de Google Places lista para usar y la compartiré cuando la necesitemos

B) No tengo una API key todavía — necesito que me guíes paso a paso para crear una cuenta de Google Cloud y obtenerla

C) Prefiero usar una alternativa gratuita/mock para el MVP (lista de restaurantes de ejemplo hardcodeada) y posponer la integración real de Google Places

X) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 6: Docker

Tu prompt incluye Docker como parte del stack de backend.

A) Docker solo para desarrollo local (docker-compose con PostgreSQL) — sin definir despliegue a producción todavía

B) Docker completo incluyendo Dockerfiles listos para despliegue a producción (aunque el despliegue en sí no se ejecute todavía)

C) Omitir Docker por ahora, correr PostgreSQL localmente sin contenedores

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 7: Diseño como fuente de verdad

Para las pantallas, ¿debo seguir fielmente el HTML/CSS y las imágenes del export de Stitch (`stitch_noal_app_date/`), o son solo una referencia visual general?

A) Seguir fielmente el diseño de Stitch (colores, tipografía, espaciado, componentes) tal como está en `DESIGN.md` y cada `code.html`

B) Usar el diseño de Stitch como referencia general de estilo, pero con libertad de ajustar detalles durante la implementación en React Native

C) Otro enfoque (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Question: Security Extensions
Should security extension rules be enforced for this project?

A) Yes — enforce all SECURITY rules as blocking constraints (recommended for production-grade applications)

B) No — skip all SECURITY rules (suitable for PoCs, prototypes, and experimental projects)

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Question: Resiliency Extensions
Should the resiliency baseline be applied to this project?

**What this extension is.** Enabling it applies a set of **directional, design-time best practices** for building resilient systems, derived from the **AWS Well-Architected Framework (Reliability Pillar)** and resilience-review guidance. It steers requirements, design, and code toward fault tolerance, high availability, observability, and recoverability.

**What this extension is NOT.** Enabling it does **not** make your workload production-ready, nor does it certify or guarantee any availability, RTO, or RPO target.

A) Yes — apply the resiliency baseline as directional best practices and design-time guidance

B) No — skip the resiliency baseline (suitable for PoCs, prototypes, and experimental projects where rapid iteration matters more than reliability)

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Question: Property-Based Testing Extension
Should property-based testing (PBT) rules be enforced for this project?

A) Yes — enforce all PBT rules as blocking constraints (recommended for projects with business logic, data transformations, serialization, or stateful components)

B) Partial — enforce PBT rules only for pure functions and serialization round-trips (suitable for projects with limited algorithmic complexity)

C) No — skip all PBT rules (suitable for simple CRUD applications, UI-only projects, or thin integration layers with no significant business logic)

X) Other (please describe after [Answer]: tag below)

[Answer]: B
