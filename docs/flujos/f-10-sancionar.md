# F-10 · Sancionar

**Quién:** Cuerpo neutral · **Dónde empieza:** Ficha del jugador → «Sancionar», o Equipos → «Sancionar al equipo» · **MVP:** Sí

Las sanciones automáticas salen del formulario arbitral ([F-09](f-09-formulario-arbitral.md)). Las demás las carga el cuerpo neutral: suspensiones a jugadores en su ficha, y multas o suspensiones al cuerpo técnico en Equipos. La pantalla «Sanciones» es solo de consulta.

**Historias:** [HU-34 · Cargar una sanción o un fallo](../historias/06-disciplina-y-habilitacion.md#hu-34) · [HU-35 · Descontar las fechas cumplidas](../historias/06-disciplina-y-habilitacion.md#hu-35) · [HU-36 · Sancionar a un equipo o a un dirigente](../historias/06-disciplina-y-habilitacion.md#hu-36) · [HU-37 · Borrar una sanción cargada por error](../historias/06-disciplina-y-habilitacion.md#hu-37) · [HU-38 · Consultar las sanciones de la temporada](../historias/06-disciplina-y-habilitacion.md#hu-38)

**Subflujos:** [S-04 · Generar un cargo](s-04-generar-cargo.md) · [S-08 · Descontar las fechas de una suspensión](s-08-descontar-fechas.md) · [S-09 · Registrar el fallo del Tribunal](s-09-fallo-tribunal.md) · [S-11 · Anular un registro](s-11-anular.md)

[![Diagrama de flujo: Sancionar](diagramas/f-10-sancionar.svg)](diagramas/f-10-sancionar.svg)

<details>
<summary>Pasos y errores</summary>

1. A un jugador: en su ficha, «Sancionar» → «Fechas de suspensión», «Motivo», «Artículo (opcional)» y «Partido (opcional)».
2. A un equipo: en Equipos, tres puntos → «Sancionar al equipo» → «Multa al equipo» (descripción, unidad UM, UR o pesos, y monto).
3. Al cuerpo técnico o al delegado: el mismo diálogo → «Suspensión al cuerpo técnico o al delegado» (nombre, rol, fechas y motivo).
4. Toca «Guardar sanción». Una multa genera un cargo al equipo ([S-04](s-04-generar-cargo.md)), que deja no habilitado a todo el equipo hasta que se pague.
5. Cada partido jugado descuenta una fecha de suspensión ([S-08](s-08-descontar-fechas.md)).
6. Más tarde se registra el fallo del Tribunal ([S-09](s-09-fallo-tribunal.md)) o se anula la sanción ([S-11](s-11-anular.md)).
7. En «Sanciones» se consulta el historial de todas las temporadas, por sanción, por equipo o por jugador, con filtros.

**Alternativas y errores**

- Faltan datos: «Escribí cuántas fechas, por ejemplo 2.», «Escribí la descripción de la multa.», «Escribí el monto, por ejemplo 2.», «Escribí el nombre y el apellido.»
- Una suspensión al cuerpo técnico no inhabilita jugadores: aparece como alerta en el legajo.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/sancionar.webp" alt="Captura de la demo: Sancionar" width="560">

---

[← Todos los flujos](README.md)
