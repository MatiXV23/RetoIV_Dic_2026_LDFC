# F-11 · Llevar la caja

**Quién:** Cuerpo neutral · **Dónde empieza:** «Pagos», vistas «Movimientos» y «Cargos» · **MVP:** Sí

El tesorero registra lo que entra (cobros) y lo que sale (pagos), y lleva lo que deben los equipos (cargos). Un cobro asociado a un cargo baja la deuda y, con eso, actualiza la habilitación.

**Historias:** [HU-52 · Generar los cargos](../historias/08-tesoreria.md#hu-52) · [HU-53 · Registrar un cobro](../historias/08-tesoreria.md#hu-53) · [HU-54 · Llevar la caja](../historias/08-tesoreria.md#hu-54) · [HU-55 · Cargar el valor de la UM y la UR](../historias/08-tesoreria.md#hu-55) · [HU-56 · Borrar un movimiento o un cargo](../historias/08-tesoreria.md#hu-56)

**Subflujos:** [S-04 · Generar un cargo](s-04-generar-cargo.md) · [S-10 · Cobrar un cargo](s-10-cobrar-cargo.md) · [S-11 · Anular un registro](s-11-anular.md)

[![Diagrama de flujo: Llevar la caja](diagramas/f-11-caja.svg)](diagramas/f-11-caja.svg)

<details>
<summary>Pasos y errores</summary>

1. Abre «Pagos». En «Movimientos» ve «Cobros», «Pagos» y «Saldo de caja»; en «Cargos», «Por cobrar hoy», los cargos pendientes y los equipos con deuda.
2. Cobro: «Registrar cobro» → equipo y «Qué paga». Si paga un cargo, sigue [S-10](s-10-cobrar-cargo.md); si no, elige «Otro concepto» y queda en el rubro «Otros cobros».
3. Pago: «Registrar pago» → concepto, «Rubro» (Arbitrajes, Canchas, Premios y trofeos, Administración u Otros gastos), monto y fecha.
4. Cargo a mano: «Cargos» → «Nuevo cargo» → equipo, concepto, unidad (pesos, UM o UR), monto y fecha ([S-04](s-04-generar-cargo.md)).
5. La app guarda y actualiza los totales: «Registraste un cobro de $X», «Registraste un pago de $X» o «Cargo guardado: … debe …».
6. Si se equivocó, anula el movimiento o el cargo con un motivo ([S-11](s-11-anular.md)).

**Alternativas y errores**

- Errores del formulario: «Escribí el concepto.», «Escribí un monto, por ejemplo 1.500.», «Revisá la fecha. Usá por ejemplo 1/12/2026.», «Elegí el equipo que debe.»
- Un cobro sin cargo no cambia ninguna deuda.
- Los valores de la UM y la UR se cargan en Temporada ([F-13](f-13-temporada.md)).

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/pagos.webp" alt="Captura de la demo: Llevar la caja" width="560">

---

[← Todos los flujos](README.md)
