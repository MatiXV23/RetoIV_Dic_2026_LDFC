# F-12 · Consultar las cuentas del equipo

**Quién:** Delegado · **Dónde empieza:** «Mi equipo» → tarjeta «Cuentas del equipo» · **MVP:** Sí

El delegado ve lo que debe su equipo, lo que ya pagó y, por transparencia, los totales de la caja de la liga por rubro, sin el detalle de cada equipo. Es solo de lectura: los pagos se hacen al cuerpo neutral.

**Historias:** [HU-57 · Ver el estado de cuenta de mi equipo](../historias/08-tesoreria.md#hu-57) · [HU-58 · Ver el resumen de la liga por rubro](../historias/08-tesoreria.md#hu-58)

[![Diagrama de flujo: Consultar las cuentas del equipo](diagramas/f-12-cuentas.svg)](diagramas/f-12-cuentas.svg)

<details>
<summary>Pasos y errores</summary>

1. En «Mi equipo» toca la tarjeta «Cuentas del equipo» («Debe $X hoy» o «No debe nada»).
2. En «Mi equipo» ve «Debe hoy», «Ya pagó» y «Cargos pendientes», con la lista de cargos (filtros «Pendientes», «Pagados» y «Todos»). Lo que está en UM o UR se muestra también en pesos de hoy.
3. Si debe, la alerta explica «Lo pendiente cuenta para la habilitación».
4. En «La liga» elige el «Período» (toda la temporada o un mes) y ve cobros, pagos y saldo por rubro, con barras.

**Alternativas y errores**

- Si su equipo no juega la temporada: «Tu equipo no juega esta temporada».

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/cuentas.webp" alt="Captura de la demo: Consultar las cuentas del equipo" width="560">

---

[← Todos los flujos](README.md)
