# Unit 2: Profile — Functional Design Plan

## Plan Checklist

- [ ] Resolve open questions below
- [ ] Generate `business-logic-model.md`
- [ ] Generate `business-rules.md`
- [ ] Generate `domain-entities.md`
- [ ] Generate `frontend-components.md`

---

## Questions

Por favor responde completando la letra después de `[Answer]:`.

### Question 1: Almacenamiento de fotos

Tu prompt pide fotografías en el registro/perfil, pero ningún servicio de almacenamiento de imágenes (S3, Cloudinary, etc.) fue parte del stack obligatorio ni se decidió antes.

A) Solo almacenar la URI local del dispositivo (sin subir a ningún servidor) — funciona para probar en un solo dispositivo, pero no persiste ni es visible para otros usuarios (limitación real: en "explorar invitaciones" nadie más vería la foto real). Aceptable para pruebas iniciales.

B) Integrar un servicio de almacenamiento en la nube real ahora (ej. Cloudinary, tiene tier gratuito y es rápido de integrar) para que las fotos sean visibles entre usuarios desde ya

C) Usar una foto de ejemplo/mock (placeholder genérico) por ahora, sin subir nada — se implementa la subida real en una fase posterior

X) Other (please describe after [Answer]: tag below)

[Answer]: c

### Question 2: Permiso de ubicación obligatorio

Si el usuario niega el permiso de ubicación, ¿puede seguir usando la app?

A) Ubicación obligatoria — si no la otorga, no puede continuar más allá de esa pantalla (se le pide reintentar)

B) Ubicación opcional — si la niega, puede ingresar su ciudad manualmente (sin coordenadas GPS), y funciones que dependen de distancia simplemente no calculan distancia para ese usuario

X) Other (please describe after [Answer]: tag below)

[Answer]: a

### Question 3: Hobbies — lista predefinida o texto libre

A) Lista predefinida de selección múltiple, reutilizando el patrón ya existente de `INTERESTS` en `lib/constants.ts` (misma UX que "intereses" en el onboarding anterior)

B) Campo de texto libre, el usuario escribe sus hobbies como quiera

X) Other (please describe after [Answer]: tag below)

[Answer]: a
