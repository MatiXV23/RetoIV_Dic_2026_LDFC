# S-07 · Corregir el formulario arbitral

**Quién:** Cuerpo neutral · **Dónde empieza:** Legajo del partido → «Corregir formulario arbitral» · **MVP:** Sí

Un error en el formulario cambia el resultado, la tabla, los goleadores y las sanciones. Corregirlo recalcula todo y deja guardada la versión anterior. Las sanciones que no cambian se conservan.

**Historias:** [HU-30 · Corregir el formulario arbitral](../historias/05-partidos-y-legajo.md#hu-30)

**Subflujos:** [S-06 · Revisar las sanciones sugeridas](s-06-revisar-sanciones.md)

**Lo usan:** [F-09 · Cargar el formulario arbitral](f-09-formulario-arbitral.md)

[![Diagrama de flujo: Corregir el formulario arbitral](diagramas/s-07-corregir-formulario.svg)](diagramas/s-07-corregir-formulario.svg)

<details>
<summary>Pasos</summary>

1. Toca «Corregir formulario arbitral». Se abre el formulario cargado con el aviso «Estás corrigiendo un formulario ya guardado».
2. Cambia la terna, los goles o las tarjetas y toca «Guardar corrección». Pasa de nuevo por la revisión de sanciones ([S-06](s-06-revisar-sanciones.md)).
3. La app guarda la versión anterior y recalcula el resultado.
4. Compara cada sanción automática: si es igual, la conserva; si cambió o ya no corresponde, la anula («Se corrigió el formulario arbitral») y crea la nueva. Las que tienen fallo del Tribunal se conservan siempre; las cargadas a mano no se tocan.
5. Anular una multa anula también su cargo. Se recalculan la tabla, los goleadores y la habilitación.
6. «Corregiste el formulario. Sanciones nuevas: …; anuladas: ….»

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p2-corregir.webp" alt="Captura de la demo: Corregir el formulario arbitral" width="560">

---

[← Todos los flujos](README.md)
