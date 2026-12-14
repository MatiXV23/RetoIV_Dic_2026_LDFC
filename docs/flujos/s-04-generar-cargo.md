# S-04 · Generar un cargo

**Quién:** Sistema · **Dónde empieza:** Al guardar una inscripción, un pase, una multa o un cargo a mano · **MVP:** Sí

Todo lo que alguien le debe a la liga es un cargo, y los cargos con saldo frenan la habilitación. Un cargo de un jugador frena solo a ese jugador; uno del equipo frena a todo el equipo.

**Historias:** [HU-52 · Generar los cargos](../historias/08-tesoreria.md#hu-52) · [HU-43 · Ver un equipo no habilitado por deuda](../historias/06-disciplina-y-habilitacion.md#hu-43)

**Lo usan:** [F-03 · Inscribir un jugador](f-03-inscribir.md) · [F-10 · Sancionar](f-10-sancionar.md) · [F-11 · Llevar la caja](f-11-caja.md) · [F-18 · Registrar un pase](f-18-pase.md) · [S-06 · Revisar las sanciones sugeridas](s-06-revisar-sanciones.md)

[![Diagrama de flujo: Generar un cargo](diagramas/s-04-generar-cargo.svg)](diagramas/s-04-generar-cargo.svg)

<details>
<summary>Pasos</summary>

1. Si el monto es 0, no se genera nada.
2. Inscripción y pase: cargo del jugador, ligado a su inscripción.
3. Multa (del formulario arbitral o de Equipos) y cargo a mano: cargo del equipo (TODO C-15: falta confirmar si toda deuda del equipo inhabilita a todos).
4. Se guarda en pesos, UM o UR, con el saldo completo. En UM o UR se cobra al valor del día del pago.
5. Aparece en «Pagos» → «Cargos» y en las cuentas del equipo, y cuenta para la habilitación hasta que se pague ([S-10](s-10-cobrar-cargo.md)) o se anule.

</details>

---

[← Todos los flujos](README.md)
