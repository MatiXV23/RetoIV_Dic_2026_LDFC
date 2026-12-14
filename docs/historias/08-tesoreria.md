# Tesorería

Cargos, cobros y pagos de la liga, con su efecto en la habilitación y la transparencia hacia los equipos.

**10 historias**, 7 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-52 · Generar los cargos](#hu-52) | Imprescindible | ✅ | [F-03](../flujos/f-03-inscribir.md), [F-11](../flujos/f-11-caja.md), [S-04](../flujos/s-04-generar-cargo.md) |
| [HU-53 · Registrar un cobro](#hu-53) | Imprescindible | ✅ | [F-11](../flujos/f-11-caja.md), [S-10](../flujos/s-10-cobrar-cargo.md) |
| [HU-54 · Llevar la caja](#hu-54) | Importante | ✅ | [F-11](../flujos/f-11-caja.md) |
| [HU-55 · Cargar el valor de la UM y la UR](#hu-55) | Importante | ✅ | [F-11](../flujos/f-11-caja.md), [F-13](../flujos/f-13-temporada.md), [S-10](../flujos/s-10-cobrar-cargo.md) |
| [HU-56 · Borrar un movimiento o un cargo](#hu-56) | Importante | ✅ | [F-11](../flujos/f-11-caja.md), [S-11](../flujos/s-11-anular.md) |
| [HU-57 · Ver el estado de cuenta de mi equipo](#hu-57) | Importante | ✅ | [F-12](../flujos/f-12-cuentas.md) |
| [HU-58 · Ver el resumen de la liga por rubro](#hu-58) | Importante | ✅ | [F-12](../flujos/f-12-cuentas.md) |
| [HU-59 · Emitir recibos numerados](#hu-59) | Posterior | — | — |
| [HU-60 · Exportar el balance anual](#hu-60) | Posterior | — | — |
| [HU-61 · Pagar en línea](#hu-61) | Posterior | — | — |

<a id="hu-52"></a><a id="pag-01"></a>

## HU-52 · Generar los cargos

Imprescindible · **Entra en el MVP** · Flujos: [F-03 · Inscribir un jugador](../flujos/f-03-inscribir.md), [F-11 · Llevar la caja](../flujos/f-11-caja.md), [S-04 · Generar un cargo](../flujos/s-04-generar-cargo.md)

> Como **integrante del cuerpo neutral**, quiero que las inscripciones y las multas generen su cargo al guardarlas, y poder crear un cargo a mano para un equipo, para saber qué debe cada uno.

- **Dado que** guardo una inscripción o una multa, **cuando** se registra, **entonces** se genera su cargo.
- **Dado que** creo un cargo a mano para un equipo, **cuando** lo guardo, **entonces** queda en pesos, UM o UR.
- **Dado que** abro los cargos, **cuando** los recorro, **entonces** veo los pendientes y los pagados, y el total por cobrar al valor de hoy.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-15](../11-pendientes.md#c-15)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-01`

<a id="hu-53"></a><a id="pag-02"></a>

## HU-53 · Registrar un cobro

Imprescindible · **Entra en el MVP** · Flujos: [F-11 · Llevar la caja](../flujos/f-11-caja.md), [S-10 · Cobrar un cargo](../flujos/s-10-cobrar-cargo.md)

> Como **integrante del cuerpo neutral**, quiero registrar el cobro de un cargo, para que la habilitación se actualice sola.

- **Dado que** un equipo paga un cargo, **cuando** registro el cobro, **entonces** la habilitación se actualiza sola.
- **Dado que** el cargo está en UM o UR, **cuando** registro el cobro en pesos, **entonces** se convierte con el valor del día del pago.

**Después del MVP:** Cobros parciales de un mismo cargo.  
**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-14](../11-pendientes.md#c-14)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-02`

<a id="hu-54"></a><a id="pag-03"></a>

## HU-54 · Llevar la caja

Importante · **Entra en el MVP** · Flujos: [F-11 · Llevar la caja](../flujos/f-11-caja.md)

> Como **integrante del cuerpo neutral**, quiero registrar cada cobro y cada pago de la liga con fecha, responsable, concepto, rubro, observaciones y comprobante, para llevar la caja.

- **Dado que** registro un cobro o un pago, **cuando** lo guardo, **entonces** queda con fecha, responsable, concepto, rubro, observaciones y comprobante.
- **Dado que** abro los movimientos, **cuando** veo el resumen, **entonces** arriba están lo cobrado, lo pagado y el saldo.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-03`

<a id="hu-55"></a><a id="pag-04"></a>

## HU-55 · Cargar el valor de la UM y la UR

Importante · **Entra en el MVP** · Flujos: [F-11 · Llevar la caja](../flujos/f-11-caja.md), [F-13 · Armar la temporada](../flujos/f-13-temporada.md), [S-10 · Cobrar un cargo](../flujos/s-10-cobrar-cargo.md)

> Como **integrante del cuerpo neutral**, quiero cargar el valor de la UM y la UR desde una fecha, para que cada cobro use el valor vigente ese día.

- **Dado que** cargo un valor nuevo de la UM desde una fecha, **cuando** registro un cobro ese día o después, **entonces** usa ese valor.
- **Dado que** hay cobros anteriores a esa fecha, **cuando** cargo el valor nuevo, **entonces** conservan el valor que tenían.

**Por confirmar:** [C-14](../11-pendientes.md#c-14)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-04`

<a id="hu-56"></a><a id="pag-05"></a>

## HU-56 · Borrar un movimiento o un cargo

Importante · **Entra en el MVP** · Flujos: [F-11 · Llevar la caja](../flujos/f-11-caja.md), [S-11 · Anular un registro](../flujos/s-11-anular.md)

> Como **integrante del cuerpo neutral**, quiero borrar un movimiento o un cargo cargado por error, para corregir la caja.

- **Dado que** un cobro se cargó por error, **cuando** lo borro, **entonces** su cargo vuelve a quedar pendiente.

**Después del MVP:** Anularlo en vez de borrarlo, dejando el motivo, quién y cuándo.  
**Resuelve:** [PE-2](../01-la-liga.md#pe-2)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-05`

<a id="hu-57"></a><a id="pag-06"></a>

## HU-57 · Ver el estado de cuenta de mi equipo

Importante · **Entra en el MVP** · Flujos: [F-12 · Consultar las cuentas del equipo](../flujos/f-12-cuentas.md)

> Como **delegado**, quiero ver lo que debe mi equipo y lo que ya pagó, para saber qué falta para poder jugar.

- **Dado que** soy delegado, **cuando** abro las cuentas de mi equipo, **entonces** veo los cargos del equipo y de sus jugadores, con lo pagado y lo que se debe.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2), [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-21](../11-pendientes.md#c-21)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-06`

<a id="hu-58"></a><a id="pag-07"></a>

## HU-58 · Ver el resumen de la liga por rubro

Importante · **Entra en el MVP** · Flujos: [F-12 · Consultar las cuentas del equipo](../flujos/f-12-cuentas.md)

> Como **delegado**, quiero ver un resumen de los ingresos y los gastos de la liga por rubro, para saber dónde y cuánto se gasta.

- **Dado que** soy delegado, **cuando** abro el resumen de la liga, **entonces** veo los ingresos y los gastos por rubro y período.
- **Dado que** veo el resumen, **cuando** lo recorro, **entonces** no aparecen datos de otros equipos.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2)  
**Por confirmar:** [C-21](../11-pendientes.md#c-21)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-07`

<a id="hu-59"></a><a id="pag-08"></a>

## HU-59 · Emitir recibos numerados

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero emitir un recibo numerado al registrar un cobro, para entregárselo al delegado.

- **Dado que** registro un cobro, **cuando** lo guardo, **entonces** se emite un recibo con el número siguiente.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2)  
**Por confirmar:** [C-21](../11-pendientes.md#c-21)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-08`

<a id="hu-60"></a><a id="pag-09"></a>

## HU-60 · Exportar el balance anual

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero exportar el balance anual a PDF o Excel, para presentarlo en la asamblea.

- **Dado que** cierra el año, **cuando** exporto el balance, **entonces** lo obtengo en PDF o Excel.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2)  
**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-09`

<a id="hu-61"></a><a id="pag-10"></a>

## HU-61 · Pagar en línea

Posterior · Fuera del MVP

> Como **delegado**, quiero pagar en línea lo que debe mi equipo, para no ir a la reunión con el efectivo.

- **Dado que** mi equipo tiene cargos pendientes, **cuando** los pago en línea, **entonces** quedan registrados como cobrados.

**Caso de uso:** [CU-08](../06-modelo-del-sistema.md#cu-08) · Código en la demo: `PAG-10`

---

[← Resultados y estadísticas](07-resultados-y-estadisticas.md) · [Índice](README.md) · [Protestas y fallos →](09-protestas-y-fallos.md)
