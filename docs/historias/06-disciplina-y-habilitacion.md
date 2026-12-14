# Disciplina y habilitación

Las sanciones salen del formulario arbitral y de los fallos del Tribunal. La habilitación se calcula sola para la fecha de cada partido.

**14 historias**, 11 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-33 · Confirmar las sanciones sugeridas](#hu-33) | Imprescindible | ✅ | [F-09](../flujos/f-09-formulario-arbitral.md), [S-06](../flujos/s-06-revisar-sanciones.md) |
| [HU-34 · Cargar una sanción o un fallo](#hu-34) | Imprescindible | ✅ | [F-10](../flujos/f-10-sancionar.md), [S-09](../flujos/s-09-fallo-tribunal.md) |
| [HU-35 · Descontar las fechas cumplidas](#hu-35) | Imprescindible | ✅ | [F-10](../flujos/f-10-sancionar.md), [S-01](../flujos/s-01-habilitacion.md), [S-08](../flujos/s-08-descontar-fechas.md) |
| [HU-36 · Sancionar a un equipo o a un dirigente](#hu-36) | Importante | ✅ | [F-10](../flujos/f-10-sancionar.md) |
| [HU-37 · Borrar una sanción cargada por error](#hu-37) | Importante | ✅ | [F-10](../flujos/f-10-sancionar.md), [S-11](../flujos/s-11-anular.md) |
| [HU-38 · Consultar las sanciones de la temporada](#hu-38) | Importante | ✅ | [F-10](../flujos/f-10-sancionar.md) |
| [HU-39 · Buscar a un jugador](#hu-39) | Importante | ✅ | [F-02](../flujos/f-02-puede-jugar.md), [S-02](../flujos/s-02-que-ve-cada-rol.md) |
| [HU-40 · Calcular la habilitación](#hu-40) | Imprescindible | ✅ | [F-02](../flujos/f-02-puede-jugar.md), [S-01](../flujos/s-01-habilitacion.md) |
| [HU-41 · Ver los no habilitados en el legajo](#hu-41) | Imprescindible | ✅ | [F-07](../flujos/f-07-preparar-partido.md) |
| [HU-42 · Reconstruir la habilitación a una fecha](#hu-42) | Imprescindible | ✅ | [F-02](../flujos/f-02-puede-jugar.md), [S-01](../flujos/s-01-habilitacion.md) |
| [HU-43 · Ver un equipo no habilitado por deuda](#hu-43) | Importante | ✅ | [F-07](../flujos/f-07-preparar-partido.md), [S-01](../flujos/s-01-habilitacion.md), [S-04](../flujos/s-04-generar-cargo.md), [S-10](../flujos/s-10-cobrar-cargo.md) |
| [HU-44 · Arrastrar la suspensión](#hu-44) | Posterior | — | — |
| [HU-45 · Ver quiénes están en capilla](#hu-45) | Posterior | — | — |
| [HU-46 · Recibir avisos de no habilitación](#hu-46) | Posterior | — | — |

<a id="hu-33"></a><a id="san-01"></a>

## HU-33 · Confirmar las sanciones sugeridas

Imprescindible · **Entra en el MVP** · Flujos: [F-09 · Cargar el formulario arbitral](../flujos/f-09-formulario-arbitral.md), [S-06 · Revisar las sanciones sugeridas](../flujos/s-06-revisar-sanciones.md)

> Como **integrante del cuerpo neutral**, quiero que al guardar el formulario arbitral la app sugiera las suspensiones por amarillas y por roja y la multa por expulsados, y fijar o descartar cada una, para aplicar el estatuto sin contar a mano.

- **Dado que** un jugador llega a cinco amarillas (dos en la Liguilla), **cuando** guardo el formulario arbitral, **entonces** la app sugiere una fecha de suspensión y yo la fijo o la descarto.
- **Dado que** un jugador ve la roja, **cuando** guardo el formulario, **entonces** sus amarillas vuelven a cero y la pena queda a cargo del Tribunal de Penas.
- **Dado que** un equipo acumula cinco expulsados (tres en la Liguilla), **cuando** guardo el formulario, **entonces** la app sugiere una multa de 2 UM, que se duplica si reincide y genera su cargo.

**Después del MVP:** Avisar si un equipo queda observado por tener 5 expulsados en un partido.  
**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-11](../11-pendientes.md#c-11), [C-19](../11-pendientes.md#c-19)  
**Caso de uso:** [CU-07](../06-modelo-del-sistema.md#cu-07) · Código en la demo: `SAN-01`

<a id="hu-34"></a><a id="san-02"></a>

## HU-34 · Cargar una sanción o un fallo

Imprescindible · **Entra en el MVP** · Flujos: [F-10 · Sancionar](../flujos/f-10-sancionar.md), [S-09 · Registrar el fallo del Tribunal](../flujos/s-09-fallo-tribunal.md)

> Como **integrante del cuerpo neutral**, quiero cargar en la ficha del jugador una sanción o el fallo del Tribunal de Penas, con las fechas y el artículo, para que cuente en la habilitación.

- **Dado que** el Tribunal de Penas falla sobre una roja, **cuando** cargo el fallo, **entonces** reemplaza las fechas sugeridas y guarda el artículo del código de penas.
- **Dado que** cargo una sanción en la ficha del jugador, **cuando** consulto su habilitación, **entonces** la sanción cuenta.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-07](../06-modelo-del-sistema.md#cu-07) · Código en la demo: `SAN-02`

<a id="hu-35"></a><a id="san-03"></a>

## HU-35 · Descontar las fechas cumplidas

Imprescindible · **Entra en el MVP** · Flujos: [F-10 · Sancionar](../flujos/f-10-sancionar.md), [S-01 · Calcular la habilitación](../flujos/s-01-habilitacion.md), [S-08 · Descontar las fechas de una suspensión](../flujos/s-08-descontar-fechas.md)

> Como **integrante del cuerpo neutral**, quiero que las fechas de suspensión se descuenten solas a medida que el equipo juega, para saber cuándo el jugador vuelve a estar habilitado.

- **Dado que** un jugador tiene fechas de suspensión, **cuando** su equipo juega un partido, **entonces** se descuenta una fecha.
- **Dado que** el partido se suspende o el equipo tiene fecha libre, **cuando** se cuentan las fechas, **entonces** no se descuenta ninguna.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-12](../11-pendientes.md#c-12)  
**Caso de uso:** [CU-07](../06-modelo-del-sistema.md#cu-07) · Código en la demo: `SAN-03`

<a id="hu-36"></a><a id="san-05"></a>

## HU-36 · Sancionar a un equipo o a un dirigente

Importante · **Entra en el MVP** · Flujos: [F-10 · Sancionar](../flujos/f-10-sancionar.md)

> Como **integrante del cuerpo neutral**, quiero multar a un equipo y suspender a alguien del cuerpo técnico o al delegado, para registrar sanciones que no son de jugadores.

- **Dado que** multo a un equipo, **cuando** cargo la multa en pesos, UM o UR, **entonces** se genera el cargo al equipo.
- **Dado que** suspendo a alguien del cuerpo técnico o al delegado, **cuando** lo guardo, **entonces** la sanción queda registrada en su equipo.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-07](../06-modelo-del-sistema.md#cu-07) · Código en la demo: `SAN-05`

<a id="hu-37"></a><a id="san-06"></a>

## HU-37 · Borrar una sanción cargada por error

Importante · **Entra en el MVP** · Flujos: [F-10 · Sancionar](../flujos/f-10-sancionar.md), [S-11 · Anular un registro](../flujos/s-11-anular.md)

> Como **integrante del cuerpo neutral**, quiero borrar una sanción cargada por error, para que deje de contar en la habilitación.

- **Dado que** una sanción se cargó por error, **cuando** la borro, **entonces** deja de contar en la habilitación.

**Después del MVP:** Anularla en vez de borrarla, dejando el motivo, quién y cuándo.  
**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-07](../06-modelo-del-sistema.md#cu-07) · Código en la demo: `SAN-06`

<a id="hu-38"></a><a id="san-07"></a>

## HU-38 · Consultar las sanciones de la temporada

Importante · **Entra en el MVP** · Flujos: [F-10 · Sancionar](../flujos/f-10-sancionar.md)

> Como **integrante del cuerpo neutral**, quiero ver todas las sanciones de la temporada con su jugador o equipo y su estado, para responder rápido al Tribunal o a un delegado.

- **Dado que** abro Sanciones, **cuando** las recorro, **entonces** veo cada una con su jugador o equipo y su estado.
- **Dado que** veo una sanción, **cuando** la toco, **entonces** llego al partido donde empezó.
- **Dado que** soy delegado, **cuando** entro al sistema, **entonces** no tengo acceso a esta pantalla.

**Después del MVP:** Ver todas las temporadas juntas, el total por equipo y por jugador, y filtrar por tipo y estado.  
**Resuelve:** [PE-1](../01-la-liga.md#pe-1)  
**Caso de uso:** [CU-07](../06-modelo-del-sistema.md#cu-07) · Código en la demo: `SAN-07`

<a id="hu-39"></a><a id="hab-01"></a>

## HU-39 · Buscar a un jugador

Importante · **Entra en el MVP** · Flujos: [F-02 · Saber si un jugador puede jugar](../flujos/f-02-puede-jugar.md), [S-02 · Mostrar a cada rol lo que puede ver](../flujos/s-02-que-ve-cada-rol.md)

> Como **integrante del cuerpo neutral o delegado**, quiero buscar a un jugador por nombre, número o cédula y ver si está habilitado y por qué, para responder sin cruzar planillas.

- **Dado que** busco por nombre, número o cédula, **cuando** aparece el jugador, **entonces** veo si está habilitado y por qué.
- **Dado que** soy delegado, **cuando** encuentro a un jugador de otro equipo, **entonces** no veo su cédula ni sus motivos.

**Después del MVP:** Tener el buscador arriba en todas las pantallas.  
**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `HAB-01`

<a id="hu-40"></a><a id="hab-02"></a>

## HU-40 · Calcular la habilitación

Imprescindible · **Entra en el MVP** · Flujos: [F-02 · Saber si un jugador puede jugar](../flujos/f-02-puede-jugar.md), [S-01 · Calcular la habilitación](../flujos/s-01-habilitacion.md)

> Como **integrante del cuerpo neutral**, quiero que la habilitación se calcule sola para la fecha de cada partido, para no revisarla a mano.

- **Dado que** un jugador está en la lista, tiene validadas cédula, foto y firma, no le quedan fechas de sanción, no debe la inscripción y su equipo no tiene deudas ni multas impagas, **cuando** consulto un partido, **entonces** figura habilitado.
- **Dado que** no se cumple alguna de esas condiciones, **cuando** consulto al jugador, **entonces** figura no habilitado y el motivo se dice con palabras, por ejemplo «Le quedan dos fechas de sanción».

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-06](../11-pendientes.md#c-06)  
**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `HAB-02`

<a id="hu-41"></a><a id="hab-03"></a>

## HU-41 · Ver los no habilitados en el legajo

Imprescindible · **Entra en el MVP** · Flujos: [F-07 · Preparar un partido](../flujos/f-07-preparar-partido.md)

> Como **integrante del cuerpo neutral o delegado**, quiero ver en el legajo los no habilitados de cada equipo con el motivo, para avisar antes del partido.

- **Dado que** un equipo tiene jugadores no habilitados, **cuando** abro el legajo, **entonces** los veo arriba con su motivo.
- **Dado que** soy delegado, **cuando** veo los no habilitados del rival, **entonces** no veo sus motivos económicos ni documentales.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `HAB-03`

<a id="hu-42"></a><a id="hab-04"></a>

## HU-42 · Reconstruir la habilitación a una fecha

Imprescindible · **Entra en el MVP** · Flujos: [F-02 · Saber si un jugador puede jugar](../flujos/f-02-puede-jugar.md), [S-01 · Calcular la habilitación](../flujos/s-01-habilitacion.md)

> Como **integrante del cuerpo neutral**, quiero consultar si un jugador estaba habilitado en un día pasado, para resolver una protesta sobre un partido viejo.

- **Dado que** elijo un día pasado, **cuando** consulto a un jugador, **entonces** veo si estaba habilitado ese día.
- **Dado que** el jugador pagó o firmó después, **cuando** consulto ese día, **entonces** el resultado no cambia.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `HAB-04`

<a id="hu-43"></a><a id="hab-05"></a>

## HU-43 · Ver un equipo no habilitado por deuda

Importante · **Entra en el MVP** · Flujos: [F-07 · Preparar un partido](../flujos/f-07-preparar-partido.md), [S-01 · Calcular la habilitación](../flujos/s-01-habilitacion.md), [S-04 · Generar un cargo](../flujos/s-04-generar-cargo.md), [S-10 · Cobrar un cargo](../flujos/s-10-cobrar-cargo.md)

> Como **integrante del cuerpo neutral**, quiero ver cuándo un equipo entero no puede jugar por deuda, para no fijarle el partido.

- **Dado que** un equipo tiene deuda, **cuando** abro el legajo de su partido, **entonces** veo «Equipo no habilitado» con el motivo.
- **Dado que** soy delegado de otro equipo, **cuando** abro ese legajo, **entonces** no veo el motivo.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-15](../11-pendientes.md#c-15)  
**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `HAB-05`

<a id="hu-44"></a><a id="san-04"></a>

## HU-44 · Arrastrar la suspensión

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero que una suspensión pendiente siga en la temporada siguiente y acompañe al jugador si cambia de equipo, para que no se pierda al cerrar el año.

- **Dado que** a un jugador le quedan fechas al cerrar la temporada, **cuando** empieza la siguiente, **entonces** las sigue cumpliendo.
- **Dado que** el jugador cambia de equipo, **cuando** juega su nuevo equipo, **entonces** las fechas se descuentan ahí.

**Resuelve:** [PE-1](../01-la-liga.md#pe-1), [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-12](../11-pendientes.md#c-12)  
**Caso de uso:** [CU-07](../06-modelo-del-sistema.md#cu-07) · Código en la demo: `SAN-04`

<a id="hu-45"></a><a id="hab-06"></a>

## HU-45 · Ver quiénes están en capilla

Posterior · Fuera del MVP

> Como **delegado**, quiero saber qué jugadores de mi equipo quedan suspendidos con una amarilla más, para tenerlo en cuenta al armar el equipo.

- **Dado que** a un jugador de mi equipo le falta una amarilla para la suspensión, **cuando** veo mi lista o el legajo, **entonces** aparece marcado «En capilla».

**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `HAB-06`

<a id="hu-46"></a><a id="hab-07"></a>

## HU-46 · Recibir avisos de no habilitación

Posterior · Fuera del MVP

> Como **delegado**, quiero recibir una notificación cuando un jugador de mi equipo queda no habilitado, para enterarme antes del partido.

- **Dado que** un jugador de mi equipo queda no habilitado, **cuando** cambia su estado, **entonces** recibo una notificación con el motivo.

**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `HAB-07`

---

[← Partidos y legajo](05-partidos-y-legajo.md) · [Índice](README.md) · [Resultados y estadísticas →](07-resultados-y-estadisticas.md)
