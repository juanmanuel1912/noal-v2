# Unit 1: Auth — Functional Design Plan

## Plan Checklist

- [ ] Resolve open questions below
- [ ] Generate `business-logic-model.md`
- [ ] Generate `business-rules.md`
- [ ] Generate `domain-entities.md`
- [ ] Generate `frontend-components.md` (login/register screens)

---

## Questions

Por favor responde completando la letra después de `[Answer]:`.

### Question 1: Reglas de contraseña

A) Mínimo 8 caracteres, sin más requisitos (simple, apropiado para MVP)

B) Mínimo 8 caracteres + al menos una mayúscula, una minúscula y un número

C) Otro criterio (describe abajo)

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 2: Verificación de email

¿El registro requiere verificar el email (link o código) antes de poder usar la cuenta?

A) No — el registro es inmediato, sin verificación de email para el MVP

B) Sí — se envía un código/link de verificación y la cuenta queda limitada hasta confirmar

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 3: Recuperación de contraseña ("olvidé mi contraseña")

Tu prompt original no menciona esto explícitamente.

A) Fuera de alcance para este MVP — se agrega en una fase posterior

B) Incluir un flujo básico de recuperación por email en este MVP

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 4: Duración de tokens JWT

A) Access token 7 días, refresh token 30 días (igual que el patrón ya usado en el código anterior)

B) Access token más corto (ej. 1 hora) + refresh token 30 días (más seguro, requiere que el refresh funcione bien)

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 5: Logout

A) Logout puramente del lado del cliente — se borran los tokens de SecureStore, sin invalidar nada en el servidor (JWT stateless, simple)

B) El backend mantiene una lista negra ("blacklist") de tokens invalidados en logout

X) Other (please describe after [Answer]: tag below)

[Answer]: 
