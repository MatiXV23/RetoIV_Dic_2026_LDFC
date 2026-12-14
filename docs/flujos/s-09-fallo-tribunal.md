# S-09 · Registrar el fallo del Tribunal

**Quién:** Cuerpo neutral · **Dónde empieza:** Ficha del jugador → «Sanciones» → «Fallo del Tribunal o anular» · **MVP:** Sí

Una roja suspende por 1 fecha hasta que falla el Tribunal de Penas. Cuando llega el fallo, el cuerpo neutral lo registra y reemplaza las fechas. Mientras tanto, la lista y el historial dicen «falta el fallo del Tribunal».

**Historias:** [HU-34 · Cargar una sanción o un fallo](../historias/06-disciplina-y-habilitacion.md#hu-34)

**Lo usan:** [F-10 · Sancionar](f-10-sancionar.md)

[![Diagrama de flujo: Registrar el fallo del Tribunal](diagramas/s-09-fallo-tribunal.svg)](diagramas/s-09-fallo-tribunal.svg)

<details>
<summary>Pasos</summary>

1. En la ficha del jugador, chip «Sanciones» → tres puntos «Fallo del Tribunal o anular».
2. Escribe las «Fechas que fijó el Tribunal de Penas», el «Motivo» y el «Artículo (opcional)».
3. Toca «Guardar fallo». La app reemplaza las fechas, guarda el día del fallo y agrega a las observaciones «Fallo del Tribunal de Penas del dd/mm/aaaa: de X a Y fechas.»
4. La habilitación se recalcula con las fechas nuevas: «Guardaste el fallo: N fechas de suspensión.»

</details>

---

[← Todos los flujos](README.md)
