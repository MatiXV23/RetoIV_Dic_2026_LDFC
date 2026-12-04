# Planilla de control de la temporada 2026: qué hace hoy la liga

Análisis de la planilla con la que el cuerpo neutral controla la temporada 2026: un Google Sheets exportado a Excel, con 16 hojas. Sirve para ver **cómo trabaja la liga hoy** y contrastarlo con los supuestos de [PLAN.md](../../PLAN.md).

- **Copia anonimizada:** [`control-lsfc-2026-anonimizado.xlsx`](control-lsfc-2026-anonimizado.xlsx). Cómo se anonimizó, al final.
- **Original:** en `docs/_privado/`, ignorado por git. Nunca se sube.

> Lo que sigue describe **la práctica que muestra la planilla**, no el reglamento. Sirve como evidencia para las preguntas `C-xx`, pero no las confirma.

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

## Contraste con la demo y con PLAN.md

| Tema | Hoy en la planilla | Supuesto de la demo | Qué hacer |
|---|---|---|---|
| Formato (C-01) | Acumulado de 22 fechas, Clausura = fechas 12 a 22, Liguilla con los 6 primeros del Clausura, Copa de Plata y desempate. | Dos ruedas y Liguilla aparte. | Preguntar si la clasificación a la Liguilla por el Clausura es regla o pasó este año, y qué es la Copa de Plata. |
| Plantilla de cruces (C-02) | La Liguilla usa la plantilla circular de 6. | Plantilla supuesta. | Hipótesis: el fixture de 12 usa la misma plantilla circular de 12. Contrastarla con las fechas 1 a 4 de la pieza de redes. |
| Amarillas (C-11) | La roja **reinicia** la cuenta. Aviso a las 4 y suspensión a las 5. | Cada 5 amarillas de la temporada, 1 fecha, sin reinicio. Aviso "una más y suspende". | Confirmar el reinicio por roja. Si se confirma, agregarlo como parámetro de temporada. |
| Pena por roja (C-11) | La fija el Tribunal con un artículo; 1 fecha por defecto (doble amarilla, art. 8). | `fechasPorRoja` ampliable por el cuerpo neutral. | Coincide. Conviene guardar el **artículo** y el **motivo** en la sanción. |
| Cumplimiento (C-12) | Por jornadas del torneo seguidas sin jugar; continúa en la Liguilla. | Cuenta partidos disputados por el equipo. | Con 12 equipos y sin fechas libres da lo mismo. Confirmar qué pasa con partidos aplazados y "no fijación". |
| Cuerpo técnico | Expulsiones y fallos al DT, AT y "parcial". | Las sanciones son de jugadores. | Preguntar si las sanciones al cuerpo técnico tienen que estar en la app. |
| Deuda (C-15) | Deuda del equipo → **no fijación** → 3 a 0 para el rival. | La deuda del equipo deja no habilitados a los jugadores. | Es más fuerte de lo supuesto: se pierde el partido. Confirmar. |
| Protestas (C-20) | Cambian el marcador y se anota el original. | Fuera del MVP. | La demo podría guardar "resultado original + motivo" al corregir un resultado, sin modelar todo el flujo. |
| Cupos (C-04) | Solo se marcan Primera, Oriundo y Juvenil; el resto queda sin cupo. | El cupo se registra siempre. | Preguntar si existe un cupo "libre" o "común". |
| Habilitación (C-06) | Una columna SI/NO = inscripción activa. La suspensión se mira aparte, en los resúmenes. | Cálculo por jugador, partido y fecha. | La demo resuelve lo que hoy se cruza a mano entre 3 o 4 hojas. Es un buen argumento para la demo. |
| Posiciones (C-27) | 3/1/0; puntos, diferencia de gol y goles a favor. Control "ok / ver" entre goles y resultados. | Igual. | Coincide. El control "ok / ver" muestra de dónde salen las discrepancias de C-27: goles cargados en dos lugares. |
| Identificación | Equipo + número; casi nunca la cédula. | Jugador con cédula; inscripción con número. | Sin cambios. Para importar datos hay que conciliar por equipo + número + nombre. |
| Fecha de nacimiento (C-03) | Solo en una hoja oculta y vieja. | Se pide para Juvenil. | Sigue pendiente. |

## Problemas de calidad de datos (útiles para la importación, C-25)

- Los **artículos** se convirtieron en fechas al cargarlos: `9.10` quedó como 9 de octubre.
- Las **fechas** están en dos formatos: fechas reales y textos como `3/19/2026`. Además, hay días y meses invertidos (12/03 leído como 3 de diciembre).
- La **procedencia** tiene variantes de escritura: `LA MECANICA` / `LA MENCANICA`, `SEVEN24FC` / `SEVEN 24`.
- **Rojas RESUMEN** da `#VALUE!` en 8 jugadores y **Goleadores** no calcula en la exportación.
- Las fórmulas mezclan jornadas numéricas y de texto (`DESEMPATE`, `PLATA JORNADA 1`), así que algunas comparaciones "después de la jornada X" no son confiables.
- El cruce por equipo + número se rompe si el número se reasigna o el jugador cambia de equipo: es la misma persona con dos claves distintas.

## Cómo se anonimizó

Lo hizo un script local (guardado en `docs/_privado/`, junto al mapa de correspondencias, que **no** se sube):

- **Nombres** → nombres ficticios armados con las listas del seed. El mismo nombre real recibe siempre el mismo ficticio en todas las hojas, incluido el texto de respaldo que Google Sheets guarda dentro de las fórmulas.
- **Cédulas** → cédulas ficticias con dígito verificador válido, consistentes entre hojas.
- **Número de lista** → permutado dentro de cada equipo, de forma consistente, para que "equipo + número" no permita reidentificar a nadie con la lista real.
- **Fechas de nacimiento** → borradas.
- **Link a una carpeta de OneDrive** (hoja RESUMEN) y **autor del archivo** → borrados.
- **Se conservan:** equipos (públicos, D-05), resultados, tarjetas, fallos, fechas de inscripción y baja, y todas las fórmulas.

Verificación: en el XML del archivo resultante no aparece ninguno de los 899 nombres ni de las 818 cédulas originales, ni el link, ni el autor. Los cruces entre hojas dan lo mismo que en el original.
