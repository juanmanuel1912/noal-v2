# Unit 3: Invitations + Restaurants — Functional Design Plan

## Plan Checklist

- [ ] Resolve open questions below
- [ ] Generate `business-logic-model.md`
- [ ] Generate `business-rules.md`
- [ ] Generate `domain-entities.md`
- [ ] Generate `frontend-components.md`

---

## Questions

Por favor responde completando la letra después de `[Answer]:`.

### Question 1: Estado inicial de una invitación (Draft)

Tu prompt lista "Borrador" como un estado posible. ¿Cuándo se usa realmente?

A) La creación de una invitación va directo a "Disponible" (publicada de inmediato) — "Borrador" no se usa activamente en este MVP, existe en el modelo pero no hay UI para guardar como borrador todavía

B) El usuario puede guardar como "Borrador" explícitamente (sin publicar) y luego "Publicar" en un paso separado para pasar a "Disponible"

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 2: Transición Confirmada → Finalizada

¿Cuándo pasa una invitación de "Confirmada" a "Finalizada"?

A) Automáticamente cuando la fecha/hora de la cita ya pasó (calculado al leer, no un job en background — se calcula al vuelo comparando con la fecha actual)

B) Manualmente — alguno de los dos usuarios marca la cita como "completada" después

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 3: Cancelación

¿Quién puede cancelar una invitación, y desde qué estados?

A) Solo el creador puede cancelar, y solo mientras está en "Disponible" o "Cerrada" (antes de confirmarse) — una vez "Confirmada", ya no se puede cancelar desde la app en este MVP

B) El creador puede cancelar en cualquier estado, incluso después de "Confirmada" (ej. si surge un imprevisto)

X) Other (please describe after [Answer]: tag below)

[Answer]: b

### Question 4: ¿Una solicitud aceptada (match) cuenta para el límite de 4 activas?

Tu prompt dice "cada usuario podrá tener un máximo de cuatro solicitudes activas simultáneamente."

A) No — una vez que una solicitud resulta en match (aceptada), deja de contar para el límite de 4 (el límite es sobre solicitudes "pendientes", no sobre citas ya confirmadas)

B) Sí — una solicitud aceptada sigue contando como "activa" hasta que la cita se marque como Finalizada o Cancelada

X) Other (please describe after [Answer]: tag below)

[Answer]: x, es decir que si yo pongo mi solicitud disponible para invitar a alguna chica a cenar, yo solo puedo tener maximo 4 candidatas que soliciten salir conmigo en la cena que yo invito, de las cuales si yo acepto una de ellas automaticamente las otras candidatas se quedan sin efecto y yo paso a estar a un estado de "comprometido en una cita" o sin aparecer en la lista de disponibles.

### Question 5: Feed de "explorar invitaciones"

¿Qué invitaciones se muestran al explorar?

A) Solo invitaciones en estado "Disponible", excluyendo las propias (creadas por el mismo usuario) y excluyendo invitaciones cuya fecha/hora ya pasó

B) Todas las invitaciones "Disponibles" sin excluir las propias (el usuario podría ver su propia invitación en el feed)

X) Other (please describe after [Answer]: tag below)

[Answer]: a
