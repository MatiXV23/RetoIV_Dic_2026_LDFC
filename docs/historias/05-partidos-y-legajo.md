# Partidos y legajo

Todo lo de un partido en una pantalla: la programación, las alertas, las dos planillas de jugadores y el formulario arbitral.

**6 historias**, 6 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-27 · Consultar el legajo del partido](#hu-27) | Imprescindible | ✅ | [F-07](../flujos/f-07-preparar-partido.md) |
| [HU-28 · Cargar la planilla de mi equipo](#hu-28) | Imprescindible | ✅ | [F-08](../flujos/f-08-planilla.md) |
| [HU-29 · Cargar el formulario arbitral](#hu-29) | Imprescindible | ✅ | [F-09](../flujos/f-09-formulario-arbitral.md) |
| [HU-30 · Corregir el formulario arbitral](#hu-30) | Importante | ✅ | [F-09](../flujos/f-09-formulario-arbitral.md), [S-07](../flujos/s-07-corregir-formulario.md) |
| [HU-31 · Descargar los formularios en PDF](#hu-31) | Importante | ✅ | [F-07](../flujos/f-07-preparar-partido.md) |
| [HU-32 · Consultar lo registrado en mis partidos](#hu-32) | Importante | ✅ | [F-08](../flujos/f-08-planilla.md) |

<a id="hu-27"></a><a id="leg-01"></a>

## HU-27 · Consultar el legajo del partido

Imprescindible · **Entra en el MVP** · Flujos: [F-07 · Preparar un partido](../flujos/f-07-preparar-partido.md)

> Como **integrante del cuerpo neutral**, quiero ver en una sola pantalla todo lo de un partido (programación, alertas, planillas, terna, goles y tarjetas), para responder rápido ante una protesta o una consulta de habilitación.

- **Dado que** abro un partido, **cuando** se carga el legajo, **entonces** veo primero las alertas de habilitación y después la programación, las planillas, la terna, los goles y las tarjetas.

**Después del MVP:** Mostrar quién cargó cada cosa y cuándo.  
**Resuelve:** [PE-3](../01-la-liga.md#pe-3)  
**Caso de uso:** [CU-05](../06-modelo-del-sistema.md#cu-05) · Código en la demo: `LEG-01`

<a id="hu-28"></a><a id="leg-02"></a>

## HU-28 · Cargar la planilla de mi equipo

Imprescindible · **Entra en el MVP** · Flujos: [F-08 · Cargar la planilla de jugadores](../flujos/f-08-planilla.md)

> Como **delegado**, quiero cargar desde el celular quiénes firmaron la planilla de mi equipo, para que quede registrado quién jugó.

- **Dado que** soy delegado, **cuando** marco desde el celular quiénes firmaron la planilla de mi equipo, **entonces** queda registrado quién jugó.
- **Dado que** una planilla falta o tiene un error, **cuando** abro el legajo como cuerpo neutral, **entonces** puedo cargarla o corregirla.

**Después del MVP:** Avisar en el momento si se marca a un jugador no habilitado.  
**Resuelve:** [PE-3](../01-la-liga.md#pe-3)  
**Caso de uso:** [CU-05](../06-modelo-del-sistema.md#cu-05) · Código en la demo: `LEG-02`

<a id="hu-29"></a><a id="leg-03"></a>

## HU-29 · Cargar el formulario arbitral

Imprescindible · **Entra en el MVP** · Flujos: [F-09 · Cargar el formulario arbitral](../flujos/f-09-formulario-arbitral.md)

> Como **integrante del cuerpo neutral**, quiero cargar el formulario arbitral (terna, goles, amarillas, rojas y observaciones), para que de ahí salgan el resultado, la tabla, los goleadores y las sanciones.

- **Dado que** cargo los goles, **cuando** guardo el formulario, **entonces** el resultado sale de los goles y no se escribe aparte.
- **Dado que** falta un árbitro de la terna, **cuando** intento guardar, **entonces** la app pide la terna completa.
- **Dado que** guardé el formulario, **cuando** abro la tabla o los goleadores, **entonces** ya reflejan lo cargado.

**Después del MVP:** Elegir los goles y las tarjetas solo entre los que firmaron la planilla.  
**Resuelve:** [PE-3](../01-la-liga.md#pe-3), [PE-6](../01-la-liga.md#pe-6)  
**Caso de uso:** [CU-05](../06-modelo-del-sistema.md#cu-05) · Código en la demo: `LEG-03`

<a id="hu-30"></a><a id="leg-04"></a>

## HU-30 · Corregir el formulario arbitral

Importante · **Entra en el MVP** · Flujos: [F-09 · Cargar el formulario arbitral](../flujos/f-09-formulario-arbitral.md), [S-07 · Corregir el formulario arbitral](../flujos/s-07-corregir-formulario.md)

> Como **integrante del cuerpo neutral**, quiero corregir un formulario arbitral ya guardado, para arreglar un error de carga.

- **Dado que** un formulario guardado tiene un error, **cuando** lo corrijo y guardo, **entonces** se recalculan la tabla, los goleadores y las sanciones.

**Después del MVP:** Guardar el motivo del cambio y mostrar las versiones anteriores en el legajo.  
**Resuelve:** [PE-3](../01-la-liga.md#pe-3), [PE-6](../01-la-liga.md#pe-6)  
**Por confirmar:** [C-13](../11-pendientes.md#c-13)  
**Caso de uso:** [CU-05](../06-modelo-del-sistema.md#cu-05) · Código en la demo: `LEG-04`

<a id="hu-31"></a><a id="leg-05"></a>

## HU-31 · Descargar los formularios en PDF

Importante · **Entra en el MVP** · Flujos: [F-07 · Preparar un partido](../flujos/f-07-preparar-partido.md)

> Como **integrante del cuerpo neutral**, quiero descargar en PDF el formulario arbitral y las dos planillas con los equipos y los jugadores ya escritos, para imprimirlos y firmarlos en la cancha.

- **Dado que** un partido está programado, **cuando** descargo el formulario arbitral o una planilla, **entonces** el PDF ya trae los equipos y los jugadores escritos.
- **Dado que** la lista no entra en una hoja, **cuando** descargo la planilla, **entonces** sigue en otra hoja.
- **Dado que** soy delegado, **cuando** descargo una planilla, **entonces** solo puedo bajar la de mi equipo.

**Después del MVP:** Que el delegado baje su planilla también desde su lista, eligiendo la fecha y si es local o visitante.  
**Resuelve:** [PE-3](../01-la-liga.md#pe-3)  
**Caso de uso:** [CU-05](../06-modelo-del-sistema.md#cu-05) · Código en la demo: `LEG-05`

<a id="hu-32"></a><a id="leg-06"></a>

## HU-32 · Consultar lo registrado en mis partidos

Importante · **Entra en el MVP** · Flujos: [F-08 · Cargar la planilla de jugadores](../flujos/f-08-planilla.md)

> Como **delegado**, quiero ver la planilla del rival y el formulario arbitral de los partidos de mi equipo, para controlar lo que registró la liga.

- **Dado que** mi equipo jugó un partido, **cuando** abro su legajo, **entonces** veo la planilla del rival y el formulario arbitral.
- **Dado que** veo la planilla del rival, **cuando** la recorro, **entonces** veo quién firmó, sin cédula ni motivos.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2), [PE-3](../01-la-liga.md#pe-3)  
**Por confirmar:** [C-18](../11-pendientes.md#c-18)  
**Caso de uso:** [CU-05](../06-modelo-del-sistema.md#cu-05) · Código en la demo: `LEG-06`

---

[← Pases](04-pases.md) · [Índice](README.md) · [Disciplina y habilitación →](06-disciplina-y-habilitacion.md)
