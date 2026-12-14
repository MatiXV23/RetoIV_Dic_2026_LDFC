# Temporada y fixture

El cuerpo neutral crea la temporada, carga a mano su formato y programa cada partido. Todos los perfiles consultan el fixture y la temporada que eligen.

**7 historias**, 4 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-01 · Crear la temporada y cargar su formato](#hu-01) | Importante | ✅ | [F-13](../flujos/f-13-temporada.md) |
| [HU-02 · Programar y suspender un partido](#hu-02) | Importante | ✅ | [F-06](../flujos/f-06-programar.md), [S-05](../flujos/s-05-validar-programacion.md) |
| [HU-03 · Consultar el fixture](#hu-03) | Importante | ✅ | [F-06](../flujos/f-06-programar.md) |
| [HU-04 · Elegir la temporada que se consulta](#hu-04) | Importante | ✅ | [F-13](../flujos/f-13-temporada.md), [S-12](../flujos/s-12-temporada-en-vista.md) |
| [HU-05 · Fijar las fechas clave](#hu-05) | Posterior | — | [F-13](../flujos/f-13-temporada.md) |
| [HU-06 · Recibir avisos de la programación](#hu-06) | Posterior | — | — |
| [HU-07 · Sortear en la app](#hu-07) | Posterior | — | — |

<a id="hu-01"></a><a id="fix-01"></a>

## HU-01 · Crear la temporada y cargar su formato

Importante · **Entra en el MVP** · Flujos: [F-13 · Armar la temporada](../flujos/f-13-temporada.md)

> Como **integrante del cuerpo neutral**, quiero crear una temporada y cargar a mano sus ruedas, fechas y partidos, para reflejar el formato que se decide cada año.

- **Dado que** el formato cambia cada año, **cuando** creo la temporada, **entonces** cargo a mano sus ruedas, fechas y partidos, sin un formato fijo.
- **Dado que** agrego una rueda, **cuando** la guardo, **entonces** indico si suma en la tabla de la temporada o va aparte, como la Liguilla.

**Después del MVP:** Que lo quitado quede anulado en vez de borrarse, y que no se pueda quitar lo que ya tiene partidos jugados.  
**Resuelve:** [PE-3](../01-la-liga.md#pe-3)  
**Por confirmar:** [C-01](../11-pendientes.md#c-01), [C-02](../11-pendientes.md#c-02)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `FIX-01`

<a id="hu-02"></a><a id="fix-02"></a>

## HU-02 · Programar y suspender un partido

Importante · **Entra en el MVP** · Flujos: [F-06 · Programar o suspender un partido](../flujos/f-06-programar.md), [S-05 · Validar la programación](../flujos/s-05-validar-programacion.md)

> Como **integrante del cuerpo neutral**, quiero programar cada partido con cancha, día y hora, y poder suspenderlo, para tener la programación vigente en un solo lugar.

- **Dado que** un partido tiene sus dos equipos, **cuando** le asigno cancha, día y hora, **entonces** todos los perfiles ven esa programación.
- **Dado que** suspendo un partido, **cuando** se cuentan las fechas de sanción, **entonces** ese partido no cuenta como fecha cumplida.

**Después del MVP:** Avisar si dos partidos caen en la misma cancha, día y hora.  
**Resuelve:** [PE-3](../01-la-liga.md#pe-3)  
**Caso de uso:** [CU-02](../06-modelo-del-sistema.md#cu-02) · Código en la demo: `FIX-02`

<a id="hu-03"></a><a id="fix-03"></a>

## HU-03 · Consultar el fixture

Importante · **Entra en el MVP** · Flujos: [F-06 · Programar o suspender un partido](../flujos/f-06-programar.md)

> Como **delegado**, quiero ver el fixture con la próxima fecha primero, para saber dónde y cuándo jugamos.

- **Dado que** entro al sistema, **cuando** abro Inicio, **entonces** veo el fixture con la próxima fecha arriba.
- **Dado que** veo un partido en el fixture, **cuando** lo toco, **entonces** se abre su legajo.

**Después del MVP:** Destacar el partido del equipo del delegado.  
**Resuelve:** [PE-2](../01-la-liga.md#pe-2)  
**Caso de uso:** [CU-02](../06-modelo-del-sistema.md#cu-02) · Código en la demo: `FIX-03`

<a id="hu-04"></a><a id="fix-05"></a>

## HU-04 · Elegir la temporada que se consulta

Importante · **Entra en el MVP** · Flujos: [F-13 · Armar la temporada](../flujos/f-13-temporada.md), [S-12 · Elegir la temporada que se está viendo](../flujos/s-12-temporada-en-vista.md)

> Como **integrante del cuerpo neutral**, quiero elegir qué temporada estoy viendo, para consultar las anteriores sin poder modificarlas.

- **Dado que** elijo una temporada anterior, **cuando** recorro la app, **entonces** todas las pantallas muestran esa temporada.
- **Dado que** estoy viendo una temporada anterior, **cuando** intento modificar un dato, **entonces** la app no lo permite.

**Resuelve:** [PE-1](../01-la-liga.md#pe-1)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `FIX-05`

<a id="hu-05"></a><a id="fix-04"></a>

## HU-05 · Fijar las fechas clave

Posterior · Fuera del MVP · Flujos: [F-13 · Armar la temporada](../flujos/f-13-temporada.md)

> Como **integrante del cuerpo neutral**, quiero fijar el día de pases y el inicio de la Liguilla, que es el último día para inscribir jugadores, para que la app controle esos plazos.

- **Dado que** fijé el inicio de la Liguilla, **cuando** alguien intenta inscribir a un jugador después de esa fecha, **entonces** la app no lo permite.
- **Dado que** fijé el día de pases, **cuando** se registra un pase de ese período, **entonces** la app controla que sea ese día.

**Por confirmar:** [C-08](../11-pendientes.md#c-08), [C-09](../11-pendientes.md#c-09)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `FIX-04`

<a id="hu-06"></a><a id="fix-06"></a>

## HU-06 · Recibir avisos de la programación

Posterior · Fuera del MVP

> Como **delegado**, quiero recibir un aviso por WhatsApp o correo cuando cambia la programación de mi partido, para no depender del grupo.

- **Dado que** cambian la cancha, el día o la hora de mi partido, **cuando** se guarda el cambio, **entonces** recibo un aviso por WhatsApp o correo.

**Caso de uso:** [CU-02](../06-modelo-del-sistema.md#cu-02) · Código en la demo: `FIX-06`

<a id="hu-07"></a><a id="fix-07"></a>

## HU-07 · Sortear en la app

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero hacer en la app el sorteo de posiciones y el semanal de cancha, día y hora, para dejar de usar papelitos.

- **Dado que** hago el sorteo de posiciones en la app, **cuando** lo confirmo, **entonces** queda registrado el número de cada equipo.
- **Dado que** hago el sorteo semanal, **cuando** lo confirmo, **entonces** cada partido de la fecha queda con su cancha, día y hora.

**Por confirmar:** [C-02](../11-pendientes.md#c-02)  
**Caso de uso:** [CU-02](../06-modelo-del-sistema.md#cu-02) · Código en la demo: `FIX-07`

---

[Índice](README.md) · [Equipos, delegados y usuarios →](02-equipos-y-usuarios.md)
