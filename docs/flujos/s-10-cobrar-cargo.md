# S-10 · Cobrar un cargo

**Quién:** Cuerpo neutral · **Dónde empieza:** «Registrar cobro» en Pagos, o desde el detalle de un cargo pendiente · **MVP:** Sí

Cobrar un cargo baja la deuda y, con eso, actualiza la habilitación desde la fecha del cobro. Se puede pagar en partes. Lo que está en UM o UR se convierte con el valor del día del pago.

**Historias:** [HU-53 · Registrar un cobro](../historias/08-tesoreria.md#hu-53) · [HU-55 · Cargar el valor de la UM y la UR](../historias/08-tesoreria.md#hu-55) · [HU-43 · Ver un equipo no habilitado por deuda](../historias/06-disciplina-y-habilitacion.md#hu-43)

**Lo usan:** [F-11 · Llevar la caja](f-11-caja.md)

[![Diagrama de flujo: Cobrar un cargo](diagramas/s-10-cobrar-cargo.svg)](diagramas/s-10-cobrar-cargo.svg)

<details>
<summary>Pasos</summary>

1. Abre «Registrar cobro» (o «Registrar cobro» en el detalle del cargo, que ya trae el equipo y el cargo).
2. Elige el equipo y, en «Qué paga», el cargo (los del equipo y los de sus jugadores). La app completa el concepto y el saldo en pesos de hoy.
3. Ajusta el monto (puede ser un pago parcial) y la fecha, y toca «Guardar cobro».
4. La app valida: «El pago supera el saldo pendiente del cargo. Revisá el monto.», «El pago no puede ser anterior al cargo.», «No hay valor de la UM para esa fecha. Cargalo en Temporada.»
5. Si el cargo es en UM o UR, lo convierte con el valor de ese día.
6. Guarda el cobro con el rubro que corresponde al cargo (Inscripciones, Pases, Multas…) y actualiza el saldo.
7. Si cubre todo, el cargo queda «Pagado» y deja de frenar la habilitación; si no, queda con saldo.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p1-cobro.webp" alt="Captura de la demo: Cobrar un cargo" width="560">

---

[← Todos los flujos](README.md)
