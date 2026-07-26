# Unit 4: Match — Functional Design Plan

## Plan Checklist

- [ ] Resolve open questions below
- [ ] Generate `business-logic-model.md`
- [ ] Generate `business-rules.md`
- [ ] Generate `domain-entities.md`
- [ ] Generate `frontend-components.md`

---

## Questions

Por favor responde completando la letra después de `[Answer]:`.

### Question 1: Otras solicitudes al momento de seleccionar

Cuando el creador selecciona una solicitud (`POST /invitations/:id/select`, ya implementado en Unit 3 — la solicitud seleccionada queda "pendiente de respuesta"), ¿qué pasa con las OTRAS solicitudes pendientes en ese momento?

A) Se marcan como rechazadas (`REJECTED`) inmediatamente al seleccionar — esos otros usuarios ven de inmediato que no fueron elegidos

B) Se quedan en estado "pendiente" tal cual, y solo se rechazan formalmente si/cuando la persona seleccionada ACEPTA (si la seleccionada rechaza, el creador puede elegir a otra de las que seguían pendientes)

X) Other (please describe after [Answer]: tag below)

[Answer]: b

### Question 2: Después de un rechazo, ¿selección automática o manual?

Si la persona seleccionada rechaza, y quedan otras solicitudes pendientes (según tu respuesta a la Q1):

A) El creador debe volver a seleccionar manualmente a otra persona (misma acción `select` de antes)

B) El sistema selecciona automáticamente a la siguiente solicitud pendiente (por orden de llegada) sin intervención del creador

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 3: Notificaciones locales — ¿qué recordatorio exactamente?

Ya decidimos que las notificaciones son 100% del lado del cliente (sin push real desde el backend). Dado que no hay push en tiempo real, el usuario no se enterará al instante de que alguien aceptó/rechazó — solo lo verá al abrir la app. La única notificación que tiene sentido programar localmente es un recordatorio de la cita ya confirmada.

A) Un solo recordatorio: 1 hora antes de la cita

B) Dos recordatorios: la noche anterior + 1 hora antes

C) Un solo recordatorio, el día anterior

X) Other (please describe after [Answer]: tag below)

[Answer]: b