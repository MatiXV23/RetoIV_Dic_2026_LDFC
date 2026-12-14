# Protestas y fallos

El expediente de una protesta, junto al partido que la origina. Toda la épica queda fuera del MVP.

**5 historias**, 0 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-62 · Registrar una protesta](#hu-62) | Posterior | — | — |
| [HU-63 · Cobrar y devolver el derecho de protesta](#hu-63) | Posterior | — | — |
| [HU-64 · Controlar los plazos de la protesta](#hu-64) | Posterior | — | — |
| [HU-65 · Aplicar el fallo al resultado](#hu-65) | Posterior | — | — |
| [HU-66 · Presentar la protesta desde la app](#hu-66) | Posterior | — | — |

<a id="hu-62"></a><a id="pro-01"></a>

## HU-62 · Registrar una protesta

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero registrar en el legajo una protesta con su motivo, el descargo, el fallo del tribunal arbitral y sus fechas, para tener el expediente junto al partido.

- **Dado que** un equipo protesta un partido, **cuando** la registro en el legajo, **entonces** quedan el motivo, el descargo, el fallo y sus fechas.

**Por confirmar:** [C-20](../11-pendientes.md#c-20)  
**Caso de uso:** [CU-10](../06-modelo-del-sistema.md#cu-10) · Código en la demo: `PRO-01`

<a id="hu-63"></a><a id="pro-02"></a>

## HU-63 · Cobrar y devolver el derecho de protesta

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero que el derecho de protesta genere su cargo y se devuelva si el protestante gana, para no llevarlo aparte.

- **Dado que** registro una protesta, **cuando** la guardo, **entonces** se genera el cargo del derecho de protesta.
- **Dado que** el protestante gana, **cuando** cargo el fallo, **entonces** se le devuelve el derecho de protesta.

**Por confirmar:** [C-14](../11-pendientes.md#c-14), [C-20](../11-pendientes.md#c-20)  
**Caso de uso:** [CU-10](../06-modelo-del-sistema.md#cu-10) · Código en la demo: `PRO-02`

<a id="hu-64"></a><a id="pro-03"></a>

## HU-64 · Controlar los plazos de la protesta

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero que la app controle los plazos de la protesta (48 h para el descargo, 14 días para el fallo) y avise los vencimientos, para no perderlos.

- **Dado que** hay una protesta en trámite, **cuando** se acerca el vencimiento del descargo o del fallo, **entonces** la app avisa.

**Por confirmar:** [C-20](../11-pendientes.md#c-20)  
**Caso de uso:** [CU-10](../06-modelo-del-sistema.md#cu-10) · Código en la demo: `PRO-03`

<a id="hu-65"></a><a id="pro-04"></a>

## HU-65 · Aplicar el fallo al resultado

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero aplicar el fallo al resultado y a la tabla conservando el resultado original, para que la tabla refleje lo resuelto.

- **Dado que** el fallo cambia el resultado, **cuando** lo aplico, **entonces** la tabla refleja lo resuelto y el resultado original queda guardado.

**Resuelve:** [PE-6](../01-la-liga.md#pe-6)  
**Por confirmar:** [C-20](../11-pendientes.md#c-20), [C-27](../11-pendientes.md#c-27)  
**Caso de uso:** [CU-10](../06-modelo-del-sistema.md#cu-10) · Código en la demo: `PRO-04`

<a id="hu-66"></a><a id="pro-05"></a>

## HU-66 · Presentar la protesta desde la app

Posterior · Fuera del MVP

> Como **delegado**, quiero presentar la protesta y el descargo desde la app, para no hacerlo en papel.

- **Dado que** soy delegado, **cuando** presento la protesta o el descargo desde la app, **entonces** le llega al cuerpo neutral.

**Caso de uso:** [CU-10](../06-modelo-del-sistema.md#cu-10) · Código en la demo: `PRO-05`

---

[← Tesorería](08-tesoreria.md) · [Índice](README.md) · [Datos, administración y publicación →](10-datos-y-publicacion.md)
