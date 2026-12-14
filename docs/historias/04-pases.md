# Pases

Cambio de equipo de un jugador, entre temporadas o el día de pases. Toda la épica queda fuera del MVP.

**5 historias**, 0 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-22 · Registrar un pase](#hu-22) | Posterior | — | [F-18](../flujos/f-18-pase.md) |
| [HU-23 · Controlar el período de pases](#hu-23) | Posterior | — | [F-18](../flujos/f-18-pase.md) |
| [HU-24 · Anular un pase](#hu-24) | Posterior | — | [F-18](../flujos/f-18-pase.md), [S-11](../flujos/s-11-anular.md) |
| [HU-25 · Solicitar un pase](#hu-25) | Posterior | — | [F-18](../flujos/f-18-pase.md) |
| [HU-26 · Consultar la liga oficial](#hu-26) | Posterior | — | — |

<a id="hu-22"></a><a id="pas-01"></a>

## HU-22 · Registrar un pase

Posterior · Fuera del MVP · Flujos: [F-18 · Registrar un pase](../flujos/f-18-pase.md)

> Como **integrante del cuerpo neutral**, quiero registrar un pase, entre temporadas o el día de pases, vinculando la inscripción de origen con la de destino, para que el jugador quede en su nuevo equipo con su historial.

- **Dado que** registro un pase, **cuando** lo guardo, **entonces** se vinculan la inscripción de origen y la de destino, y el jugador conserva su historial.
- **Dado que** registro un pase, **cuando** lo guardo, **entonces** se genera el cargo al equipo de destino, y las sanciones y las amarillas acompañan al jugador.

**Resuelve:** [PE-1](../01-la-liga.md#pe-1), [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-14](../11-pendientes.md#c-14)  
**Caso de uso:** [CU-04](../06-modelo-del-sistema.md#cu-04) · Código en la demo: `PAS-01`

<a id="hu-23"></a><a id="pas-02"></a>

## HU-23 · Controlar el período de pases

Posterior · Fuera del MVP · Flujos: [F-18 · Registrar un pase](../flujos/f-18-pase.md)

> Como **integrante del cuerpo neutral**, quiero que la app controle el período de pases, el tope de 3 por equipo y que el día de pases sea solo para jugadores libres, para aplicar el reglamento (art. 20 bis).

- **Dado que** un equipo ya hizo 3 pases en el período, **cuando** registro otro, **entonces** la app no lo permite.
- **Dado que** es el día de pases, **cuando** registro el pase de un jugador que no es libre, **entonces** la app no lo permite.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-08](../11-pendientes.md#c-08)  
**Caso de uso:** [CU-04](../06-modelo-del-sistema.md#cu-04) · Código en la demo: `PAS-02`

<a id="hu-24"></a><a id="pas-03"></a>

## HU-24 · Anular un pase

Posterior · Fuera del MVP · Flujos: [F-18 · Registrar un pase](../flujos/f-18-pase.md), [S-11 · Anular un registro](../flujos/s-11-anular.md)

> Como **integrante del cuerpo neutral**, quiero anular un pase cargado por error, para corregirlo sin perder el historial.

- **Dado que** un pase se cargó por error, **cuando** lo anulo, **entonces** deja de tener efecto y queda en el historial como anulado.

**Resuelve:** [PE-1](../01-la-liga.md#pe-1)  
**Caso de uso:** [CU-04](../06-modelo-del-sistema.md#cu-04) · Código en la demo: `PAS-03`

<a id="hu-25"></a><a id="pas-04"></a>

## HU-25 · Solicitar un pase

Posterior · Fuera del MVP · Flujos: [F-18 · Registrar un pase](../flujos/f-18-pase.md)

> Como **delegado**, quiero solicitar un pase desde la app en el período habilitado, para no hacer el trámite en papel.

- **Dado que** está abierto el período de pases, **cuando** solicito un pase desde la app, **entonces** la solicitud le llega al cuerpo neutral.
- **Dado que** soy delegado, **cuando** abro los pases, **entonces** veo el historial de pases de mi equipo.

**Por confirmar:** [C-08](../11-pendientes.md#c-08)  
**Caso de uso:** [CU-04](../06-modelo-del-sistema.md#cu-04) · Código en la demo: `PAS-04`

<a id="hu-26"></a><a id="pas-05"></a>

## HU-26 · Consultar la liga oficial

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero consultar en OFI o COMET si un jugador jugó o tiene penas en la liga oficial, para no depender de lo que declara.

- **Dado que** voy a inscribir a un jugador, **cuando** lo consulto en OFI o COMET, **entonces** veo si jugó o tiene penas en la liga oficial.

**Por confirmar:** [C-08](../11-pendientes.md#c-08), [C-10](../11-pendientes.md#c-10)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `PAS-05`

---

[← Lista de buena fe e inscripciones](03-lista-de-buena-fe.md) · [Índice](README.md) · [Partidos y legajo →](05-partidos-y-legajo.md)
