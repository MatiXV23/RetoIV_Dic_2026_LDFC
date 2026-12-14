# Resultados y estadísticas

La tabla, los goleadores y el fair play salen de los formularios arbitrales, sin cargar nada aparte.

**5 historias**, 2 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-47 · Consultar la tabla de posiciones](#hu-47) | Importante | ✅ | [F-09](../flujos/f-09-formulario-arbitral.md), [F-15](../flujos/f-15-tabla.md) |
| [HU-48 · Consultar los goleadores](#hu-48) | Importante | ✅ | [F-09](../flujos/f-09-formulario-arbitral.md), [F-15](../flujos/f-15-tabla.md) |
| [HU-49 · Aplicar los desempates](#hu-49) | Posterior | — | [F-15](../flujos/f-15-tabla.md) |
| [HU-50 · Consultar el fair play](#hu-50) | Posterior | — | [F-15](../flujos/f-15-tabla.md) |
| [HU-51 · Armar la Liguilla](#hu-51) | Posterior | — | — |

<a id="hu-47"></a><a id="tab-01"></a>

## HU-47 · Consultar la tabla de posiciones

Importante · **Entra en el MVP** · Flujos: [F-09 · Cargar el formulario arbitral](../flujos/f-09-formulario-arbitral.md), [F-15 · Consultar la tabla y los goleadores](../flujos/f-15-tabla.md)

> Como **integrante del cuerpo neutral o delegado**, quiero ver la tabla de posiciones de la temporada o de cada rueda calculada con los formularios arbitrales, para que coincida con lo que se jugó.

- **Dado que** se guardó un formulario arbitral, **cuando** abro la tabla, **entonces** ya refleja ese resultado.
- **Dado que** abro la tabla, **cuando** la recorro, **entonces** veo posición, escudo, equipo, PJ, DIF y PTS.
- **Dado que** una rueda va aparte, como la Liguilla, **cuando** la elijo, **entonces** tiene su propia tabla.

**Después del MVP:** Mostrar también PG, PE, PP, GF y GC en escritorio.  
**Resuelve:** [PE-6](../01-la-liga.md#pe-6)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `TAB-01`

<a id="hu-48"></a><a id="tab-02"></a>

## HU-48 · Consultar los goleadores

Importante · **Entra en el MVP** · Flujos: [F-09 · Cargar el formulario arbitral](../flujos/f-09-formulario-arbitral.md), [F-15 · Consultar la tabla y los goleadores](../flujos/f-15-tabla.md)

> Como **integrante del cuerpo neutral o delegado**, quiero ver la tabla de goleadores, para seguir quién va primero.

- **Dado que** se cargaron goles en los formularios arbitrales, **cuando** abro los goleadores, **entonces** cada jugador suma los suyos.

**Resuelve:** [PE-6](../01-la-liga.md#pe-6)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `TAB-02`

<a id="hu-49"></a><a id="tab-03"></a>

## HU-49 · Aplicar los desempates

Posterior · Fuera del MVP · Flujos: [F-15 · Consultar la tabla y los goleadores](../flujos/f-15-tabla.md)

> Como **integrante del cuerpo neutral**, quiero que la tabla aplique los desempates del reglamento, para que el orden sea el oficial.

- **Dado que** dos o más equipos empatan en puntos, **cuando** se ordena la tabla, **entonces** se aplica el desempate que confirme la Liga.

**Resuelve:** [PE-6](../01-la-liga.md#pe-6)  
**Por confirmar:** [C-27](../11-pendientes.md#c-27)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `TAB-03`

<a id="hu-50"></a><a id="tab-04"></a>

## HU-50 · Consultar el fair play

Posterior · Fuera del MVP · Flujos: [F-15 · Consultar la tabla y los goleadores](../flujos/f-15-tabla.md)

> Como **delegado**, quiero ver una tabla de fair play con las tarjetas de cada equipo, para conocer el comportamiento de cada uno.

- **Dado que** se cargaron tarjetas en los formularios arbitrales, **cuando** abro el fair play, **entonces** veo las amarillas y las rojas de cada equipo.

**Por confirmar:** [C-27](../11-pendientes.md#c-27)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `TAB-04`

<a id="hu-51"></a><a id="tab-05"></a>

## HU-51 · Armar la Liguilla

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero que la Liguilla se arme sola con los clasificados, para no cargar sus equipos a mano.

- **Dado que** terminó la rueda que clasifica, **cuando** armo la Liguilla, **entonces** se carga sola con los equipos clasificados.

**Por confirmar:** [C-01](../11-pendientes.md#c-01)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `TAB-05`

---

[← Disciplina y habilitación](06-disciplina-y-habilitacion.md) · [Índice](README.md) · [Tesorería →](08-tesoreria.md)
