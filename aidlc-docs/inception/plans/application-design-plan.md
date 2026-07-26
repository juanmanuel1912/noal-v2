# Application Design Plan

## Plan Checklist

- [ ] Resolve open component-boundary questions below
- [ ] Generate `components.md` with component definitions and high-level responsibilities
- [ ] Generate `component-methods.md` with method signatures
- [ ] Generate `services.md` with service definitions and orchestration patterns
- [ ] Generate `component-dependency.md` with dependency relationships and communication patterns
- [ ] Generate consolidated `application-design.md`
- [ ] Validate design completeness and consistency

---

## Questions

Por favor responde completando la letra después de `[Answer]:`. Si ninguna opción encaja, usa la última opción (Other).

### Question 1: Chat / mensajería

Tu lista de 13 funcionalidades no menciona chat ni mensajería, pero la app actual sí tiene chat en tiempo real entre matches (Socket.IO). La pantalla "Match" del nuevo diseño (Stitch) muestra fotos, restaurante, fecha/hora y cuenta regresiva — no muestra un chat.

A) No incluir chat en este MVP — el match solo muestra los detalles de la cita (restaurante, fecha, hora, cuenta regresiva), sin mensajería en la app. La coordinación adicional (si la hay) queda fuera de la app.

B) Sí incluir chat — reutilizar el patrón de Socket.IO existente para permitir mensajería entre los dos usuarios después del match, aunque no esté en la lista original de 13 funcionalidades

C) Incluirlo como funcionalidad futura (fuera de alcance del MVP), pero dejar el modelo de datos preparado para agregarlo después sin romper el esquema

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 2: Arquitectura de notificaciones locales

Las notificaciones son solo locales (Expo Notifications) para el MVP.

A) Notificaciones puramente del lado del cliente — el mobile app programa recordatorios locales (ej. "tu cita es en 1 hora") basado en datos que ya tiene localmente, sin que el backend dispare nada

B) El backend expone eventos/estados (ej. "invitación aceptada", "match confirmado") que el cliente detecta (via polling o respuesta de API) y en base a eso programa la notificación local

C) Otro enfoque (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 3: Match como componente independiente

¿El "Match" (confirmación mutua + pantalla de match) debe ser su propio componente/servicio en el backend, o debe vivir dentro del componente de Invitations (ya que un match es esencialmente el estado final del ciclo de vida de una invitación + solicitud)?

A) Componente/servicio independiente (`MatchModule`) que orquesta entre Invitations y Requests

B) Vive dentro del componente de Invitations — no se separa como módulo propio

C) Otro enfoque (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 4: Backend del panel administrativo

Tu prompt dice "Backoffice independiente" para el panel admin.

A) "Independiente" se refiere solo al frontend — el panel Next.js es una app separada, pero llama al MISMO backend NestJS (con un módulo `Admin` nuevo protegido por rol de administrador)

B) "Independiente" significa un backend completamente separado también — un segundo servicio NestJS (o similar) exclusivo para el panel admin, con su propia base de datos o acceso directo a la misma base de datos

C) Otro enfoque (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 5: Modelo de rol de administrador

¿Cómo se definen los administradores en el modelo de datos?

A) Un campo `role` (o `isAdmin`) en la misma tabla `User` — un admin es un usuario normal con un rol elevado

B) Una tabla/entidad `Admin` completamente separada de `User`, con su propio login independiente del login de usuarios de la app

C) Otro enfoque (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 6: Validación compartida entre mobile y backend (Zod)

Tu stack pide Zod para el mobile (con React Hook Form) y class-validator es el patrón típico de NestJS para el backend. ¿Cómo manejamos la validación entre ambos lados?

A) Definir los esquemas de validación de negocio (ej. reglas de una invitación, límites de solicitudes) una sola vez en Zod, y usarlos tanto en el mobile (React Hook Form) como en el backend NestJS (via un pipe de validación compatible con Zod), evitando duplicar reglas

B) Mantener validaciones separadas — Zod solo en el mobile (validación de formularios/UX), class-validator solo en el backend (validación de DTOs) — duplicando las reglas de negocio críticas en ambos lados

C) Otro enfoque (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 7: Restaurantes como componente

Ya que los restaurantes son datos mock para el MVP (no hay integración real de Google Places todavía):

A) Restaurant es un componente/módulo backend completo con su propia tabla en la base de datos, sembrada con datos de ejemplo (facilita el reemplazo posterior por integración real de Google Places sin cambiar el contrato de API)

B) Restaurant es solo un archivo de configuración estático en el mobile (JSON hardcodeado), sin tabla de base de datos ni endpoint de backend, ya que de todas formas se va a reemplazar después

X) Other (please describe after [Answer]: tag below)

[Answer]: A
