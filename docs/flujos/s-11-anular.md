# S-11 · Anular un registro

**Quién:** Cuerpo neutral · **Dónde empieza:** El detalle de una sanción, un cargo, un movimiento, un pase o un elemento del fixture · **MVP:** En parte

Nada se borra: lo que se cargó por error se anula, con motivo, responsable y fecha, y queda en el historial. Anular algo anula también lo que depende de eso.

**Historias:** [HU-37 · Borrar una sanción cargada por error](../historias/06-disciplina-y-habilitacion.md#hu-37) · [HU-56 · Borrar un movimiento o un cargo](../historias/08-tesoreria.md#hu-56) · [HU-24 · Anular un pase](../historias/04-pases.md#hu-24)

**Lo usan:** [F-10 · Sancionar](f-10-sancionar.md) · [F-11 · Llevar la caja](f-11-caja.md) · [F-13 · Armar la temporada](f-13-temporada.md) · [F-18 · Registrar un pase](f-18-pase.md)

[![Diagrama de flujo: Anular un registro](diagramas/s-11-anular.svg)](diagramas/s-11-anular.svg)

<details>
<summary>Pasos</summary>

1. Abre el detalle y toca «Anular …» (sanción, cargo, movimiento o pase) o «Quitar …» (rueda, fecha o partido). Escribe el motivo.
2. La app revisa si se puede: un cargo con cobros, un partido jugado o con planilla, o un pase con otro pase posterior no se anulan, y explica por qué.
3. Pide confirmar («¿Anular la sanción?», «¿Anular este cargo?», «¿Anular este movimiento?», «¿Anular el pase?»).
4. Lo marca anulado y anula lo que depende: el cargo de una multa; la inscripción de destino y los cargos de un pase. Anular un cobro devuelve la deuda.
5. Deja de contar en la habilitación, la tabla y los totales: «La sanción quedó anulada.», «El cargo quedó anulado.», «El movimiento quedó anulado.»

</details>

---

[← Todos los flujos](README.md)
