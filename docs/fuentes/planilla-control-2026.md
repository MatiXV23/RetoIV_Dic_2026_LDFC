# Planilla de control de la temporada 2026: qué hace hoy la liga

Análisis de la planilla con la que el cuerpo neutral controla la temporada 2026: un Google Sheets exportado a Excel, con 16 hojas. Sirve para ver **cómo trabaja la liga hoy** y es la base para migrar datos al producto.

- **Copia anonimizada:** [`planilla-control-2026-anonimizada.xlsx`](planilla-control-2026-anonimizada.xlsx). Cómo se anonimizó, al final.
- **Original:** no se sube al repositorio.

> Lo que sigue describe **la práctica que muestra la planilla**, no el reglamento. Sirve como evidencia para los [pendientes con la liga](../11-pendientes.md), pero no los confirma.

## Las hojas

| Hoja | Qué registra | Quién la llena |
|---|---|---|
| **Inscriptos** | La lista de buena fe de los 12 equipos (546 renglones): equipo, número (LBF), nombre, cédula, cupo (Juvenil, Primera u Oriundo, con una X), pase, procedencia, carné, habilitación, fecha de baja, fecha de inscripción y "período de pases". | A mano |
| **Partidos jugados** | Quién jugó cada jornada: jornada, equipo y número. El nombre se busca en Inscriptos por equipo y número. Unas 6.850 filas. | A mano, desde la planilla de jugadores |
| **Resultados** | Un renglón por partido: fecha, local, goles, visitante, más una nota (`PROTESTA`, `NO FIJACIÓN.`, `Falta cargar formulario`) y una explicación. | A mano |
| **Posiciones** | Tres tablas calculadas: **Acumulado**, **Clausura** y **Liguilla**. | Fórmula |
| **Goles convertidos** | Goles por jornada, equipo, número y cantidad. Tiene un control "ok / ver" que compara los goles de cada fecha con los de Resultados. | A mano |
| **Goleadores** | Ranking calculado desde Goles convertidos (en la exportación da error `#N/A`). | Fórmula |
| **Amarillas** / **Rojas** | Una fila por tarjeta: jornada, equipo, número, cantidad. | A mano, desde el formulario arbitral |
| **Amarillas RESUMEN** | Por jugador: amarillas activas e históricas, si tuvo roja y un semáforo de riesgo. | Fórmula |
| **Rojas RESUMEN** | Por jugador: rojas, última expulsión, fallos del tribunal y si cumplió la sanción o jugó estando suspendido. | Fórmula |
| **Tribunal de penas** | Los fallos: jornada, equipo, número, observación (motivo), pena en fechas y artículo. | A mano |
| **Control de sanciones** | Encabezados sin datos (abandonada o sin terminar). | — |
| **RESUMEN** | Goles, amarillas y rojas por equipo. | Fórmula |
| **Fixture liguilla** | Cruces de la Liguilla por posición (1 a 6). | A mano |
| **Varias** *(oculta)* | Compara la lista 2025 con la 2026 para sacar los **"libres con pase"**: quienes estaban en 2025 y no se reinscribieron. | Fórmula |
| **Hoja 17** *(oculta)* | Copia vieja de Inscriptos con fecha de nacimiento. | A mano |

La clave que usa todo es **equipo + número de lista (LBF)**. La cédula casi nunca se carga en las hojas de partido: en los resúmenes aparece "S/CI" y el jugador se identifica por "número - nombre".

## Las reglas que aplica

### Torneos y tabla

- **22 fechas regulares** (dos ruedas de 11). Además hay partidos `DESEMPATE`, `PLATA JORNADA 1 a 3` y `LIG. 1 a 5`.
- La tabla **Acumulado** solo cuenta las fechas 1 a 22 y deja afuera todo lo que diga PLATA, DESEMPATE, LIG o COPA.
- **Clausura** = fechas 12 a 22. No hay tabla de Apertura separada.
- **Puntos:** 3 por victoria, 1 por empate. **Orden:** puntos, diferencia de gol y goles a favor. Coincide con el supuesto de la demo (C-27).
- **Liguilla:** los 6 equipos del Fixture liguilla son exactamente los 6 primeros del **Clausura**. Se juega todos contra todos en 5 fechas con cruces por posición. La plantilla es la clásica de 6 (circular o de Berger): F1 1-6, 2-5, 3-4; F2 5-1, 6-4, 3-2; F3 1-4, 5-3, 2-6; F4 3-1, 4-2, 5-6; F5 1-2, 6-3, 4-5.
- **Copa de Plata:** 3 jornadas, probablemente para los otros 6.

> Los resultados de la Liguilla y su tabla tienen datos de prueba: las 5 fechas repiten los mismos marcadores, con equipos que no coinciden con el Fixture liguilla. No hay que sacar conclusiones de esa parte.

### Resultados que cambian por fuera de la cancha

| Nota | Ejemplo | Qué pasa |
|---|---|---|
| `NO FIJACIÓN.` | Dos partidos de un equipo con deuda | El partido no se programa y **se le da por ganado 3 a 0 al rival**. |
| `PROTESTA` | Un partido con protesta favorable | **Se cambia el marcador** y queda anotado el resultado original. |
| `PROTESTA` | Otro, desestimado | Se mantiene el resultado original. |
| `Falta cargar formulario` | — | Partido con el formulario arbitral pendiente. |

### Amarillas

- Se cuentan las **amarillas "activas": las que se recibieron después de la última roja**. **La roja reinicia la cuenta.**
- Semáforo: **4 = "En capilla"**, **5 o más = "A cumplir"**, menos de 4 = OK.
- **No registra si la suspensión por amarillas se cumplió.** Un jugador con 10 activas sigue mostrando "A cumplir (5)", y la cuenta no vuelve a cero después de cumplir.

### Rojas y Tribunal de penas

- La **pena la fija el Tribunal**, en fechas. Si no hay fallo cargado, la fórmula asume **1 fecha**.
- Penas vistas: de 1 a 13 fechas. Lo más común es 1 por **doble amonestación (art. 8)**. El resto cita artículos 9.x: agresión, juego brusco grave, insultos, protestas, etc.
- Hay correcciones del tribunal "post evaluación".
- **Cumplimiento:** se mira la **numeración de jornadas del torneo**, no los partidos del equipo. La sanción está cumplida si después de la expulsión hay un hueco de al menos *pena* jornadas seguidas en que el jugador no figura en Partidos jugados. Si figura en alguna de las jornadas siguientes dentro de la pena, marca **"INFRACCIÓN (Jugó en: …)"**. Es el control que la liga usa para detectar a alguien que jugó estando suspendido.
- Las jornadas de Liguilla continúan la numeración (la 23 es "Lig. F1"): **las sanciones pasan a la Liguilla**.
- Solo evalúa la **última** expulsión de cada jugador.
- **También se expulsa y sanciona al cuerpo técnico:** hay rojas y fallos para números como `PARCIAL/DT/AT` y `DT`.

### Lista de buena fe

- **Cupo:** solo se marca cuando es restrictivo. De 546 renglones, 473 no tienen cupo, 46 son Primera, 24 Oriundo y 3 Juvenil.
- **Baja:** quien tiene fecha de baja queda con **carné NO y habilitación NO**. En la práctica, la columna "habilitación" significa "inscripción activa", no "puede jugar el partido X".
- **Pase:** se marca con X y se anota la procedencia, que puede ser un equipo de la liga o uno de afuera, como "OLIMPO". La columna "PERIODO DE PASES" tiene un equipo en 7 casos, probablemente los pases hechos en el día de pases.
- **Altas durante el año:** las fechas de inscripción van de marzo a octubre. Las bajas, de abril a octubre. Hay 36 altas fechadas el 3 de diciembre, que seguramente son del 12 de marzo con el día y el mes invertidos.
- **"Libres con pase"** (hoja Varias): los jugadores de la lista 2025 que no aparecen en la 2026 quedan disponibles para otro equipo. Se marca si eran Primera.

## Problemas de calidad de datos (útiles para la migración, [C-25](../11-pendientes.md#c-25))

- Los **artículos** se convirtieron en fechas al cargarlos: `9.10` quedó como 9 de octubre.
- Las **fechas** están en dos formatos: fechas reales y textos como `3/19/2026`. Además, hay días y meses invertidos (12/03 leído como 3 de diciembre).
- La **procedencia** tiene variantes de escritura: `LA MECANICA` / `LA MENCANICA`, `SEVEN24FC` / `SEVEN 24`.
- **Rojas RESUMEN** da `#VALUE!` en 8 jugadores y **Goleadores** no calcula en la exportación.
- Las fórmulas mezclan jornadas numéricas y de texto (`DESEMPATE`, `PLATA JORNADA 1`), así que algunas comparaciones "después de la jornada X" no son confiables.
- El cruce por equipo + número se rompe si el número se reasigna o el jugador cambia de equipo: es la misma persona con dos claves distintas.

## Cómo se anonimizó

Lo hizo un script local que, igual que el mapa de correspondencias, **no** se sube:

- **Nombres** → nombres ficticios armados con las listas del seed. El mismo nombre real recibe siempre el mismo ficticio en todas las hojas, incluido el texto de respaldo que Google Sheets guarda dentro de las fórmulas.
- **Cédulas** → cédulas ficticias con dígito verificador válido, consistentes entre hojas.
- **Número de lista** → permutado dentro de cada equipo, de forma consistente, para que "equipo + número" no permita reidentificar a nadie con la lista real.
- **Fechas de nacimiento** → borradas.
- **Link a una carpeta de OneDrive** (hoja RESUMEN) y **autor del archivo** → borrados.
- **Se conservan:** equipos (sus nombres son públicos), resultados, tarjetas, fallos, fechas de inscripción y baja, y todas las fórmulas.

Verificación: en el XML del archivo resultante no aparece ninguno de los 899 nombres ni de las 818 cédulas originales, ni el link, ni el autor. Los cruces entre hojas dan lo mismo que en el original.
