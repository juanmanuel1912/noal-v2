# Feature: Post-Date Reviews (Bad / Normal / Excellent) — Design Plan

## Context

New feature: after a date happens, the two people who went on it should be able to rate each other with one of 3 faces (😞 Bad / 😐 Normal / 😃 Excellent), so people browsing Discover can get a sense of what dates with someone are usually like before requesting/accepting.

## Questions

### Question 1: ¿Cuándo se puede calificar?

A) Solo después de que la cita ya pasó (la invitación llegó a estado "Finalizada" — la fecha/hora ya ocurrió) — tiene sentido calificar algo que realmente sucedió

B) Apenas se confirma el match (aunque la cita todavía no haya ocurrido)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 2: ¿Quién puede calificar a quién?

A) Solo los dos participantes de un match confirmado pueden calificarse mutuamente — uno al otro, una vez por cita

B) Cualquiera podría calificar a cualquiera (no tiene mucho sentido para este producto, pero lo listo como opción por completitud)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 3: ¿La calificación es anónima o con nombre?

A) Anónima — la persona calificada ve/sabe que fue calificada y con qué carita, pero no ve necesariamente asociado a un mensaje público con el nombre de quien calificó (solo se agrega al promedio/resumen general de su perfil)

B) Con nombre — se muestra públicamente quién calificó con qué carita (más parecido a una reseña de producto)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 4: ¿Es obligatorio calificar?

A) Opcional — se le puede pedir/sugerir al usuario después de una cita finalizada, pero puede omitirlo sin problema

B) Obligatorio — no puede seguir usando ciertas partes de la app hasta calificar su última cita finalizada

X) Other (please describe after [Answer]: tag below)

[Answer]: A

### Question 5: ¿Cómo se muestra el resumen a otras personas explorando el perfil?

A) La carita más frecuente + cuántas calificaciones tiene en total (ej. "😃 mayormente excelente (8 calificaciones)")

B) Desglose de porcentajes de las 3 caritas (ej. "70% excelente, 20% normal, 10% mala")

C) Fuera de alcance mostrar nada agregado por ahora — solo registrar las calificaciones en la base de datos, sin mostrarlas todavía en ninguna pantalla (para probarlo primero antes de decidir cómo mostrarlo)

X) Other (please describe after [Answer]: tag below)

[Answer]: A