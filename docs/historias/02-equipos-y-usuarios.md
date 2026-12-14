# Equipos, delegados y usuarios

Alta y mantenimiento de los equipos de la temporada, sus delegados, las canchas y las cuentas que usan el sistema.

**4 historias**, 3 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-08 · Gestionar los equipos de la temporada](#hu-08) | Importante | ✅ | [F-14](../flujos/f-14-equipos-usuarios.md) |
| [HU-09 · Administrar los usuarios](#hu-09) | Importante | ✅ | [F-14](../flujos/f-14-equipos-usuarios.md) |
| [HU-10 · Registrar las canchas](#hu-10) | Importante | ✅ | [F-14](../flujos/f-14-equipos-usuarios.md) |
| [HU-11 · Registrar el ingreso de un equipo nuevo](#hu-11) | Posterior | — | [F-14](../flujos/f-14-equipos-usuarios.md) |

<a id="hu-08"></a><a id="equ-01"></a>

## HU-08 · Gestionar los equipos de la temporada

Importante · **Entra en el MVP** · Flujos: [F-14 · Gestionar equipos, canchas y usuarios](../flujos/f-14-equipos-usuarios.md)

> Como **integrante del cuerpo neutral**, quiero dar de alta y editar los equipos de la temporada, con su delegado, para saber quién participa.

- **Dado que** doy de alta un equipo en la temporada, **cuando** lo guardo, **entonces** aparece en la lista con su delegado.
- **Dado que** un equipo no tiene escudo, **cuando** se lo muestra, **entonces** aparecen sus iniciales en un círculo neutro.

**Después del MVP:** Dar de baja un equipo durante la temporada, con el motivo y conservando sus partidos.  
**Por confirmar:** [C-28](../11-pendientes.md#c-28)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `EQU-01`

<a id="hu-09"></a><a id="acc-04"></a>

## HU-09 · Administrar los usuarios

Importante · **Entra en el MVP** · Flujos: [F-14 · Gestionar equipos, canchas y usuarios](../flujos/f-14-equipos-usuarios.md)

> Como **integrante del cuerpo neutral**, quiero crear usuarios del cuerpo neutral y delegados de cada equipo, para manejar quién entra.

- **Dado que** creo un delegado, **cuando** le asigno su equipo, **entonces** queda con ese único equipo.
- **Dado que** un equipo ya tiene delegado, **cuando** creo otro para el mismo equipo, **entonces** el equipo queda con los dos.

**Después del MVP:** Editar usuarios y quitarle el acceso a quien deja el cargo, conservando lo que cargó.  
**Resuelve:** [PE-7](../01-la-liga.md#pe-7)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `ACC-04`

<a id="hu-10"></a><a id="equ-02"></a>

## HU-10 · Registrar las canchas

Importante · **Entra en el MVP** · Flujos: [F-14 · Gestionar equipos, canchas y usuarios](../flujos/f-14-equipos-usuarios.md)

> Como **integrante del cuerpo neutral**, quiero registrar las canchas, para programar los partidos en ellas.

- **Dado que** registré una cancha, **cuando** programo un partido, **entonces** la puedo elegir.

**Caso de uso:** [CU-02](../06-modelo-del-sistema.md#cu-02) · Código en la demo: `EQU-02`

<a id="hu-11"></a><a id="equ-03"></a>

## HU-11 · Registrar el ingreso de un equipo nuevo

Posterior · Fuera del MVP · Flujos: [F-14 · Gestionar equipos, canchas y usuarios](../flujos/f-14-equipos-usuarios.md)

> Como **integrante del cuerpo neutral**, quiero registrar el ingreso de un equipo nuevo con sus datos, su pago y la aprobación de la asamblea, para tener la constancia.

- **Dado que** un equipo nuevo pide ingresar, **cuando** registro sus datos y su pago, **entonces** queda «pendiente de asamblea».
- **Dado que** la asamblea lo aprueba, **cuando** registro la votación, **entonces** queda la constancia y el equipo puede participar.

**Por confirmar:** [C-23](../11-pendientes.md#c-23)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `EQU-03`

---

[← Temporada y fixture](01-temporada-y-fixture.md) · [Índice](README.md) · [Lista de buena fe e inscripciones →](03-lista-de-buena-fe.md)
