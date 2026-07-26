# Unit 5: Admin Panel — Functional Design Plan

## Plan Checklist

- [ ] Resolve open questions below
- [ ] Generate `business-logic-model.md`
- [ ] Generate `business-rules.md`
- [ ] Generate `domain-entities.md`
- [ ] Generate `frontend-components.md`

---

## Questions

Por favor responde completando la letra después de `[Answer]:`.

### Question 1: ¿Cómo se crea la primera cuenta admin?

Ahora mismo, el registro siempre crea usuarios con `role = USER` (nunca `ADMIN`). No existe ningún mecanismo para que alguien se vuelva admin.

A) Un script de seed/promoción (`npm run promote-admin -- email@ejemplo.com`) que cualquiera con acceso al servidor puede correr para convertir un usuario existente en admin — simple para MVP, sin UI

B) Una variable de entorno con un email específico (ej. `ADMIN_EMAIL`) — al registrarse con ese email exacto, automáticamente se le asigna `role = ADMIN`

C) Insertar manualmente en la base de datos por ahora (via `psql` o Prisma Studio) — no se construye ningún mecanismo automatizado en este MVP

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 2: ¿Qué significa exactamente "suspender usuario"?

A) Bloquea el login — el usuario no puede iniciar sesión mientras esté suspendido, pero sus invitaciones/matches existentes no se ocultan automáticamente

B) Bloquea el login Y oculta al usuario de los feeds de otros (no aparece en "explorar invitaciones", sus invitaciones existentes tampoco aparecen)

X) Other (please describe after [Answer]: tag below)

[Answer]: b

### Question 3: ¿Qué debe mostrar la página de "Reportes"?

Tu prompt no detalla qué reportes específicos se necesitan, y el Dashboard ya cubre los conteos totales (usuarios, invitaciones, matches, citas programadas).

A) Una lista simple de usuarios suspendidos/reportados (si en el futuro se agrega un sistema de reportes de usuarios por otros usuarios — por ahora, lista vacía o placeholder ya que no existe funcionalidad de "reportar" en el MVP)

B) Estadísticas básicas con tendencia temporal — ej. registros por día/semana, invitaciones creadas por día, matches por día (gráficos simples)

C) Fuera de alcance por ahora — solo un placeholder de "Próximamente" sin datos reales, ya que no hay requerimiento claro

X) Other (please describe after [Answer]: tag below)

[Answer]: a