# F-09 · Cargar el formulario arbitral

**Quién:** Cuerpo neutral · **Dónde empieza:** Legajo del partido → «Cargar formulario arbitral» · **MVP:** Sí

Se carga la terna, los goles y las tarjetas. El resultado se calcula, no se escribe. Al guardar, la app propone las sanciones que corresponden y, con eso, se actualizan la tabla, los goleadores y la habilitación.

**Historias:** [HU-29 · Cargar el formulario arbitral](../historias/05-partidos-y-legajo.md#hu-29) · [HU-30 · Corregir el formulario arbitral](../historias/05-partidos-y-legajo.md#hu-30) · [HU-33 · Confirmar las sanciones sugeridas](../historias/06-disciplina-y-habilitacion.md#hu-33) · [HU-47 · Consultar la tabla de posiciones](../historias/07-resultados-y-estadisticas.md#hu-47) · [HU-48 · Consultar los goleadores](../historias/07-resultados-y-estadisticas.md#hu-48)

**Subflujos:** [S-06 · Revisar las sanciones sugeridas](s-06-revisar-sanciones.md) · [S-07 · Corregir el formulario arbitral](s-07-corregir-formulario.md)

[![Diagrama de flujo: Cargar el formulario arbitral](diagramas/f-09-formulario-arbitral.svg)](diagramas/f-09-formulario-arbitral.svg)

<details>
<summary>Pasos y errores</summary>

1. En el legajo toca «Cargar formulario arbitral». Si el partido no tiene día: «Primero hay que programar el partido» ([F-06](f-06-programar.md)).
2. Completa «Integrante 1/2/3 de la terna» y agrega cada evento con «Agregar gol», «Agregar amarilla» o «Agregar roja»: equipo, jugador (de los que firmaron) y minuto.
3. La app muestra el resultado en vivo: «Resultado: … x – y …».
4. Toca «Guardar formulario arbitral». Si faltan datos, la alerta «Revisá el formulario» dice cuáles.
5. Si las tarjetas generan sanciones, se abre «Revisá las sanciones» ([S-06](s-06-revisar-sanciones.md)).
6. La app guarda el formulario, deja el partido «Jugado», crea las sanciones aceptadas (cada multa con su cargo) y avisa «Formulario guardado. Se generaron N sanciones…».
7. Si después hay un error, se corrige con «Corregir formulario arbitral» ([S-07](s-07-corregir-formulario.md)).

**Alternativas y errores**

- Faltan datos: «Completá los tres integrantes de la terna.», «Elegí el jugador de cada gol o tarjeta.», «El minuto tiene que ser un número, por ejemplo 23.»
- «Volver al formulario» cierra la revisión de sanciones sin guardar nada.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p2-formulario.webp" alt="Captura de la demo: Cargar el formulario arbitral" width="560">

---

[← Todos los flujos](README.md)
