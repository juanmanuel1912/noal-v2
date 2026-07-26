# Requirements — MVP V1: Aplicación de Citas por Invitación

## Intent Analysis Summary

- **User Request**: Prompt detallado (proporcionado por el usuario) para construir un MVP de una app de citas por invitación — conectar dos personas para una cita real (almuerzo/cena) en un restaurante específico, con fecha y hora definidas. Incluye stack técnico obligatorio, 13 funcionalidades de producto, lineamientos de diseño, arquitectura modular y un plan de 10 fases.
- **Request Type**: Migración + Nuevo Producto — pivote de producto (de swipe-to-match a invitación-a-cita) combinado con migración de stack de backend (MongoDB → PostgreSQL/Prisma) y de modelo de autenticación (teléfono/OTP → email/password), ejecutado de forma incremental sobre el repositorio existente.
- **Scope Estimate**: Cross-system — afecta la app móvil (Expo), el backend (NestJS), y añade un sistema nuevo (panel administrativo Next.js).
- **Complexity Estimate**: Complex — múltiples subsistemas nuevos (invitaciones, restaurantes/Google Places, panel admin), migración de base de datos, y cambio de modelo de autenticación.

---

## Decisiones Arquitectónicas Confirmadas (de las preguntas de verificación)

1. **Relación con el código actual**: Migración incremental dentro del mismo repositorio `noal-v2`. Se reconstruye módulo por módulo (siguiendo las Fases 1–10 del prompt), reutilizando patrones/estructura donde tenga sentido (p. ej. patrón de interceptores de axios, estructura de componentes UI, patrón de gateway de Socket.IO para chat), pero **sin migrar datos** de MongoDB — cada módulo se reconstruye directamente sobre PostgreSQL/Prisma.
2. **Base de datos**: Migración completa a PostgreSQL + Prisma. Se abandona MongoDB/Mongoose por completo. No hay datos de producción críticos que preservar (el cluster actual solo tiene datos de prueba/seed).
3. **Autenticación**: 
   - **MVP/fase de pruebas actual**: registro e inicio de sesión únicamente con **email + password**.
   - **Producción (fase posterior)**: se añadirán los campos completos — documento de identidad (solo verificación de formato/unicidad, sin validación gubernamental), nombre, fecha de nacimiento, ciudad, fotografías — como se describe en la sección "Registro" original del prompt.
   - El modelo de datos de `User` debe diseñarse desde el inicio para soportar todos estos campos (aunque el formulario de registro del MVP solo pida email/password), de modo que agregar los campos restantes en producción no requiera una migración de esquema disruptiva.
4. **Panel administrativo**: Se crea dentro del mismo repositorio como monorepo: `/mobile` (o raíz actual), `/backend`, `/admin` (Next.js).
5. **Google Places API**: Para el MVP se usa una lista mock/hardcodeada de restaurantes de ejemplo. La integración real de Google Places queda pospuesta para una fase posterior (fuera de alcance de este MVP).
6. **Docker**: Solo para desarrollo local (docker-compose con PostgreSQL). No se definen Dockerfiles de producción en este MVP.
7. **Fidelidad al diseño de Stitch**: El export de Stitch (`stitch_noal_app_date/`, sistema de diseño "Vibrant Social") se usa como **referencia general de estilo** (colores, tipografía, spacing, componentes descritos en `DESIGN.md`) — no como especificación pixel-perfect obligatoria. Hay libertad de ajustar detalles durante la implementación en React Native/NativeWind.
8. **Extensiones AI-DLC habilitadas**:
   - Security Baseline: **No** (proyecto en fase de prototipo/MVP)
   - Resiliency Baseline: **No** (proyecto en fase de prototipo/MVP)
   - Property-Based Testing: **Parcial** — solo se aplican como bloqueantes las reglas PBT-02 (round-trip), PBT-03 (invariantes), PBT-07 (calidad de generadores), PBT-08 (shrinking/reproducibilidad) y PBT-09 (selección de framework — `fast-check` para TypeScript). El resto de reglas PBT son solo advisory.

---

## Requerimientos Funcionales

### RF-1: Registro (MVP simplificado)
- Registro con email + password (validación de formato de email, password con longitud mínima).
- El esquema de datos de usuario debe incluir desde el inicio (aunque no se usen todavía en el formulario del MVP): número de documento de identidad, nombre, fecha de nacimiento, ciudad, fotografías — para soportar la fase de producción sin romper el esquema.
- Unicidad de email obligatoria a nivel de base de datos.

### RF-2: Login
- Autenticación JWT (access token + refresh token, siguiendo el patrón ya usado en el backend actual).
- Persistencia de sesión en el cliente (SecureStore, como en el patrón actual).

### RF-3: Ubicación
- Solicitar permiso de ubicación al iniciar la app (Expo Location).
- Guardar ciudad y coordenadas GPS del usuario en su perfil.

### RF-4: Perfil
- Mostrar y permitir editar: fotografías, edad (derivada de fecha de nacimiento cuando esté disponible), profesión, hobbies, biografía, ciudad.

### RF-5: Crear invitación
- Campos: fecha, hora, tipo de cita (almuerzo/cena), restaurante (de la lista mock), mensaje opcional.
- Estados: Borrador → Disponible → Cerrada → Confirmada → Finalizada / Cancelada (máquina de estados explícita en el backend).

### RF-6: Selección de restaurante (mock para MVP)
- Lista hardcodeada de restaurantes de ejemplo (nombre, dirección, coordenadas, un "place ID" simulado) en lugar de la integración real de Google Places.
- El modelo de datos de `Restaurant` debe tener la misma forma que tendría con datos reales de Google Places, para facilitar el reemplazo posterior sin cambios de esquema.

### RF-7: Explorar invitaciones
- Tarjetas estilo Tinder (reutilizando el patrón de `react-native-deck-swiper` ya usado en la app actual) mostrando: foto, nombre, edad, restaurante, fecha, hora, distancia (calculada desde la ubicación guardada del usuario).
- Swipe derecha = interesado, swipe izquierda = omitir.

### RF-8: Solicitar participar
- Al swipe derecha, se registra una solicitud contra la invitación.
- Límite de 4 solicitudes activas simultáneas por usuario (validación en backend).

### RF-9: Selección de participante
- El creador de la invitación ve todas las solicitudes recibidas y selecciona exactamente una persona.

### RF-10: Confirmación
- La persona seleccionada puede aceptar o rechazar.
- El Match solo se crea cuando ambas partes han aceptado.

### RF-11: Pantalla de Match
- Muestra fotos de ambos usuarios, restaurante, fecha, hora y cuenta regresiva hasta la cita.

### RF-12: Notificaciones
- Notificaciones locales únicamente (Expo Notifications), sin integración de Firebase Cloud Messaging en este MVP.

### RF-13: Panel Administrativo (Next.js)
- Dashboard: usuarios registrados, invitaciones creadas, matches realizados, citas programadas.
- Gestión: ver usuarios, suspender usuarios, ver invitaciones, ver reportes.
- Acceso exclusivo para administradores (rol separado en el modelo de usuario o tabla de admins independiente — a definir en Application Design).

---

## Requerimientos No Funcionales

- **Plataforma móvil**: Debe poder ejecutarse inmediatamente con Expo Go (sin custom native modules que rompan Expo Go, salvo los ya en uso — reanimated, gesture-handler, etc., que son compatibles).
- **Arquitectura modular**: Organización por features (`/features/auth`, `/features/profile`, `/features/invitations`, `/features/matches`, `/features/restaurants`, `/features/admin`) más `/shared` (components, hooks, services, types).
- **Tamaño de archivo**: Ningún archivo debe superar 300 líneas — si un módulo crece más allá, debe dividirse.
- **Testing (PBT parcial)**: Framework `fast-check` para TypeScript (frontend y backend). Reglas bloqueantes: round-trip (serialización de formularios/DTOs), invariantes de negocio (p. ej. "una invitación nunca tiene más de 4 solicitudes activas por usuario", "un match requiere aceptación de ambas partes"), calidad de generadores (generadores de dominio realistas, no primitivos crudos), shrinking/reproducibilidad, y selección de framework documentada.
- **Entrega por fases**: Se sigue el plan de 10 fases del prompt original (estructura → navegación → pantallas vacías → auth → perfiles → invitaciones → Google Maps/mock → match → panel admin → pruebas), esperando confirmación explícita del usuario después de cada fase antes de continuar — consistente con el modelo de aprobación por etapas de AI-DLC.
- **Diseño visual**: Inspirado en Tinder/Bumble/Airbnb — colores claros, animaciones suaves, botones grandes, tarjetas modernas. Se usa el sistema de diseño "Vibrant Social" (Stitch) como referencia de tokens (paleta, tipografía Inter, radios, espaciado) sin exigir fidelidad pixel-perfect.
- **Contenerización**: Docker Compose para desarrollo local (PostgreSQL); sin Dockerfiles de producción en este MVP.

---

## Fuera de Alcance (explícitamente diferido)

- Validación gubernamental real del documento de identidad.
- Integración real de Google Places API (se usa mock).
- Firebase Cloud Messaging (se usa notificaciones locales).
- Pagos o reservas reales en restaurantes.
- Reglas de seguridad y resiliencia "baseline" de AI-DLC (opt-out explícito para este MVP).
- Migración de datos existentes de MongoDB (no aplica — se parte de cero en PostgreSQL).

---

## Resumen

Este es un pivote de producto y de stack, ejecutado de forma incremental sobre el repositorio `noal-v2` existente, module por módulo según las 10 fases del prompt original. El MVP prioriza velocidad de iteración (auth simplificada, restaurantes mock, sin Docker de producción, sin reglas de seguridad/resiliencia bloqueantes) mientras diseña los esquemas de datos con margen para los campos completos de producción.
