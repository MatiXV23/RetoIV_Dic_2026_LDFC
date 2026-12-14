# Lista de buena fe e inscripciones

El delegado inscribe a sus jugadores y avisa qué documentos entregó. El cuerpo neutral los valida y consulta las listas con la habilitación de cada jugador.

**10 historias**, 6 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-12 · Inscribir a un jugador](#hu-12) | Imprescindible | ✅ | [F-03](../flujos/f-03-inscribir.md), [S-03](../flujos/s-03-validar-inscripcion.md) |
| [HU-13 · Avisar la documentación entregada](#hu-13) | Importante | ✅ | [F-04](../flujos/f-04-documentacion.md) |
| [HU-14 · Validar la documentación](#hu-14) | Importante | ✅ | [F-04](../flujos/f-04-documentacion.md) |
| [HU-15 · Consultar las listas con la habilitación](#hu-15) | Imprescindible | ✅ | [F-05](../flujos/f-05-listas.md) |
| [HU-16 · Consultar a los rivales](#hu-16) | Imprescindible | ✅ | [F-05](../flujos/f-05-listas.md), [S-02](../flujos/s-02-que-ve-cada-rol.md) |
| [HU-17 · Consultar la ficha del jugador](#hu-17) | Importante | ✅ | [F-02](../flujos/f-02-puede-jugar.md) |
| [HU-18 · Controlar cupos, pena externa y plazo](#hu-18) | Posterior | — | [F-03](../flujos/f-03-inscribir.md), [S-03](../flujos/s-03-validar-inscripcion.md) |
| [HU-19 · Marcar a un descartado](#hu-19) | Posterior | — | [F-04](../flujos/f-04-documentacion.md) |
| [HU-20 · Dar de baja a un jugador](#hu-20) | Posterior | — | [F-05](../flujos/f-05-listas.md) |
| [HU-21 · Emitir el carné](#hu-21) | Posterior | — | — |

<a id="hu-12"></a><a id="lbf-01"></a>

## HU-12 · Inscribir a un jugador

Imprescindible · **Entra en el MVP** · Flujos: [F-03 · Inscribir un jugador](../flujos/f-03-inscribir.md), [S-03 · Validar una inscripción](../flujos/s-03-validar-inscripcion.md)

> Como **delegado**, quiero inscribir jugadores en la lista de buena fe de mi equipo con su nombre, cédula, número y cupo, para que la liga sepa quiénes pueden jugar.

- **Dado que** ingreso una cédula, **cuando** el dígito verificador no coincide, **entonces** la app avisa que la cédula no es válida.
- **Dado que** el jugador no ocupa el cupo Juvenil, **cuando** lo inscribo, **entonces** no se pide su fecha de nacimiento.
- **Dado que** guardo la inscripción, **cuando** la registra el delegado, **entonces** se genera el cargo con el monto de la temporada; si la registra el cuerpo neutral, fija el monto y 0 significa que no se cobra.

**Después del MVP:** Reutilizar los datos de quien ya jugó otra temporada y aceptar la cédula con o sin puntos y guion.  
**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `LBF-01`

<a id="hu-13"></a><a id="lbf-03"></a>

## HU-13 · Avisar la documentación entregada

Importante · **Entra en el MVP** · Flujos: [F-04 · Presentar y validar la documentación](../flujos/f-04-documentacion.md)

> Como **delegado**, quiero avisar qué documentos entregué (cédula, foto y firma), para que la liga los valide.

- **Dado que** marco la cédula, la foto y la firma como entregadas, **cuando** veo mi lista, **entonces** el jugador figura «Pendiente de validación» hasta que la liga valida.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2), [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `LBF-03`

<a id="hu-14"></a><a id="lbf-04"></a>

## HU-14 · Validar la documentación

Importante · **Entra en el MVP** · Flujos: [F-04 · Presentar y validar la documentación](../flujos/f-04-documentacion.md)

> Como **integrante del cuerpo neutral**, quiero validar la cédula, la foto y la firma de cada jugador, para que la habilitación se calcule con datos verificados.

- **Dado que** el delegado avisó la documentación, **cuando** valido la cédula, la foto y la firma, **entonces** la habilitación del jugador se recalcula con esos datos.
- **Dado que** falta validar algún documento, **cuando** consulto la habilitación, **entonces** el jugador figura no habilitado con ese motivo.

**Después del MVP:** Validar la lista entera de una vez y avisar si el jugador quedó habilitado para el próximo partido.  
**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-07](../11-pendientes.md#c-07)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `LBF-04`

<a id="hu-15"></a><a id="lbf-05"></a>

## HU-15 · Consultar las listas con la habilitación

Imprescindible · **Entra en el MVP** · Flujos: [F-05 · Revisar las listas de buena fe](../flujos/f-05-listas.md)

> Como **integrante del cuerpo neutral**, quiero ver la lista de un equipo o de todos, con la habilitación y la sanción de cada jugador, para saber quiénes pueden jugar.

- **Dado que** abro la lista de un equipo o de todos, **cuando** la recorro, **entonces** veo la habilitación y la sanción de cada jugador.
- **Dado que** un jugador no está habilitado, **cuando** abro su fila, **entonces** veo el motivo.

**Después del MVP:** Buscar, filtrar por estado y ordenar por columna, para encontrar enseguida a los no habilitados.  
**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `LBF-05`

<a id="hu-16"></a><a id="acc-02"></a>

## HU-16 · Consultar a los rivales

Imprescindible · **Entra en el MVP** · Flujos: [F-05 · Revisar las listas de buena fe](../flujos/f-05-listas.md), [S-02 · Mostrar a cada rol lo que puede ver](../flujos/s-02-que-ve-cada-rol.md)

> Como **delegado**, quiero ver de los otros equipos solo el nombre, el número, la habilitación y la sanción de cada jugador, para preparar el partido sin acceder a datos personales ajenos.

- **Dado que** soy delegado, **cuando** abro la lista de otro equipo, **entonces** veo solo el nombre, el número, la habilitación y la sanción de cada jugador.
- **Dado que** soy delegado, **cuando** encuentro a un jugador de otro equipo en el buscador, un legajo o una alerta, **entonces** no veo su cédula, su cupo ni sus motivos.
- **Dado que** soy delegado y mi equipo tiene un partido programado, **cuando** abro Rivales, **entonces** aparece primero el próximo rival.

**Resuelve:** [PE-7](../01-la-liga.md#pe-7)  
**Por confirmar:** [C-18](../11-pendientes.md#c-18)  
**Caso de uso:** [CU-06](../06-modelo-del-sistema.md#cu-06) · Código en la demo: `ACC-02`

<a id="hu-17"></a><a id="his-02"></a>

## HU-17 · Consultar la ficha del jugador

Importante · **Entra en el MVP** · Flujos: [F-02 · Saber si un jugador puede jugar](../flujos/f-02-puede-jugar.md)

> Como **integrante del cuerpo neutral**, quiero ver en la ficha del jugador sus inscripciones, partidos jugados y sanciones, para reconstruir su historia.

- **Dado que** abro la ficha de un jugador, **cuando** la recorro, **entonces** veo sus inscripciones, sus partidos jugados y sus sanciones.
- **Dado que** veo un partido jugado en la ficha, **cuando** lo toco, **entonces** se abre su legajo.

**Después del MVP:** Sumar sus cargos y todas las temporadas.  
**Resuelve:** [PE-1](../01-la-liga.md#pe-1)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `HIS-02`

<a id="hu-18"></a><a id="lbf-02"></a>

## HU-18 · Controlar cupos, pena externa y plazo

Posterior · Fuera del MVP · Flujos: [F-03 · Inscribir un jugador](../flujos/f-03-inscribir.md), [S-03 · Validar una inscripción](../flujos/s-03-validar-inscripcion.md)

> Como **integrante del cuerpo neutral**, quiero que la inscripción controle los cupos, la pena externa y el plazo, para aplicar el reglamento sin revisarlo a mano.

- **Dado que** un equipo completó el tope de Primera, Oriundo o Juvenil, **cuando** inscribo a otro jugador en ese cupo, **entonces** la app no lo permite.
- **Dado que** un jugador tiene una pena externa de 10 partidos o más, **cuando** lo inscribo, **entonces** la app no lo permite.
- **Dado que** empezó la Liguilla, **cuando** intento inscribir a un jugador, **entonces** la app avisa que terminó el plazo.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-04](../11-pendientes.md#c-04), [C-09](../11-pendientes.md#c-09), [C-10](../11-pendientes.md#c-10)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `LBF-02`

<a id="hu-19"></a><a id="lbf-06"></a>

## HU-19 · Marcar a un descartado

Posterior · Fuera del MVP · Flujos: [F-04 · Presentar y validar la documentación](../flujos/f-04-documentacion.md)

> Como **integrante del cuerpo neutral**, quiero marcar como descartado a quien jugó en la liga oficial durante la temporada, para que no pueda jugar el resto del año.

- **Dado que** un jugador jugó en la liga oficial durante la temporada, **cuando** lo marco como descartado, **entonces** queda no habilitado el resto del año.

**Resuelve:** [PE-5](../01-la-liga.md#pe-5)  
**Por confirmar:** [C-08](../11-pendientes.md#c-08)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `LBF-06`

<a id="hu-20"></a><a id="lbf-07"></a>

## HU-20 · Dar de baja a un jugador

Posterior · Fuera del MVP · Flujos: [F-05 · Revisar las listas de buena fe](../flujos/f-05-listas.md)

> Como **integrante del cuerpo neutral**, quiero dar de baja a un jugador de una lista, con el arancel desde la sexta baja y el recambio de Primera, para aplicar el reglamento (art. 12, 15 y 16).

- **Dado que** un equipo ya hizo cinco bajas, **cuando** doy de baja a otro jugador, **entonces** se genera el cargo del arancel.
- **Dado que** doy de baja a un jugador de Primera, **cuando** inscribo a su reemplazo, **entonces** la app aplica el recambio de Primera del reglamento.

**Por confirmar:** [C-04](../11-pendientes.md#c-04), [C-14](../11-pendientes.md#c-14)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `LBF-07`

<a id="hu-21"></a><a id="lbf-08"></a>

## HU-21 · Emitir el carné

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero emitir e imprimir el carné del jugador con su foto, para no hacerlo aparte.

- **Dado que** un jugador tiene la foto validada, **cuando** emito su carné, **entonces** lo puedo imprimir con su foto.

**Por confirmar:** [C-07](../11-pendientes.md#c-07)  
**Caso de uso:** [CU-03](../06-modelo-del-sistema.md#cu-03) · Código en la demo: `LBF-08`

---

[← Equipos, delegados y usuarios](02-equipos-y-usuarios.md) · [Índice](README.md) · [Pases →](04-pases.md)
