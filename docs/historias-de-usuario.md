# Historias de usuario

Las historias salen de revisar la demo (11/12/2026) contra los [problemas de la entrevista](reuniones/2026-12-02-entrevista-1.md#por-qué-quieren-un-sistema), los [requisitos funcionales](03-ingenieria-de-requisitos.md#requisitos-funcionales) y los [pendientes del plan](../PLAN.md#pendiente-de-confirmar). Cada una tiene una prioridad, dice si entra en el MVP, en qué estado está en la demo y qué se le puede sumar después. Las reglas que todavía no confirmó la Liga se citan con su C-xx: la historia no las fija.

Las mismas historias están en [historias/historias-de-usuario.pdf](historias/historias-de-usuario.pdf), con el formato del backlog funcional (HU-nn, épicas y criterios Dado / Cuando / Entonces). Ese PDF se genera con `node docs/historias/generar.mjs` a partir de [historias/historias.mjs](historias/historias.mjs): si cambia una historia, hay que cambiarla en los dos lados.

## Cómo leer las historias

### Problemas de la entrevista

El MVP es lo mínimo para resolver estos problemas. Cada historia indica a cuál responde.

| ID | Problema planteado por la Liga |
|---|---|
| PE-1 | **Historial.** El estatuto exige conservarlo, se perdió y hoy hay solo 3 años. Lo quieren guardar de forma perpetua. |
| PE-2 | **Transparencia** hacia los equipos, en documentación y en dinero (dónde y cuánto se gasta). |
| PE-3 | **Documentación de los partidos.** Hoy es papel; hay que consultarla rápido ante una protesta o para verificar una habilitación. Es lo más importante. |
| PE-5 | **Habilitación.** Saber si un jugador puede jugar sin búsquedas manuales. Un equipo con deuda no juega. |
| PE-6 | **Estadísticas.** Ordenar la tabla y los goleadores. |
| PE-7 | **Condiciones transversales.** Datos personales restringidos y una app sencilla, con pestañas y sin pasos de más. |

### Prioridad

| Nivel | Significado | MVP |
|---|---|---|
| **1 · Crítica** | Sin esto no se resuelven la habilitación ni el legajo del partido, o quedan expuestos datos personales. | Sí |
| **2 · Alta** | Hace falta para llevar la temporada en la app o resuelve otro problema de la entrevista. | Sí |
| **3 · Media** | Completa o mejora un problema; mientras tanto hay una forma manual aceptable. | No |
| **4 · Baja** | Ampliación o comodidad. | No |

### MVP

El MVP lo van a construir unos 6 estudiantes en 2 o 3 semanas, así que cada historia del MVP se recorta a lo indispensable:

- **Entran las de prioridad 1 y 2.** Resuelven un problema de la entrevista o las necesita otra historia del MVP.
- **Quedan fuera las de prioridad 3 y 4,** todo el sitio público, todo Pases y todo Protestas.
- **La auditoría queda fuera:** anular en vez de borrar, guardar quién cargó o cambió cada dato y cuándo, conservar versiones anteriores. En el MVP, lo cargado por error se corrige o se borra.
- **Lo que solo importa desde la segunda temporada queda fuera:** pasar saldos y sanciones de un año al otro. Consultar las temporadas anteriores sí entra (FIX-05).

### Expansión recomendada

Es lo que conviene sumarle a una historia del MVP después de entregarlo. La historia funciona sin eso: suele ser un filtro, un aviso, un atajo o el rastro de auditoría. En las historias que están fuera del MVP va «—», porque la historia entera es expansión.

### Estado en la demo

✅ Hecha · 🟡 En parte (el detalle va en la historia) · ⬜ No está

La demo suele hacer también la expansión: ✅ quiere decir que está al menos la parte del MVP.

Los ID no se renumeran, tampoco los de los problemas: los que faltan se quitaron en la revisión del 11/12/2026.

## Resumen

| Grupo | Historias | En el MVP | Fuera del MVP |
|---|---|---|---|
| [Acceso y plataforma](#acceso-y-plataforma) | 5 | 4 | 1 |
| [Temporada y fixture](#temporada-y-fixture) | 7 | 4 | 3 |
| [Equipos y canchas](#equipos-y-canchas) | 3 | 2 | 1 |
| [Lista de buena fe](#lista-de-buena-fe) | 8 | 4 | 4 |
| [Pases](#pases) | 5 | 0 | 5 |
| [Legajo del partido](#legajo-del-partido) | 6 | 6 | 0 |
| [Habilitación](#habilitación) | 7 | 5 | 2 |
| [Sanciones](#sanciones) | 7 | 6 | 1 |
| [Pagos](#pagos) | 10 | 7 | 3 |
| [Tabla y estadísticas](#tabla-y-estadísticas) | 5 | 2 | 3 |
| [Protestas](#protestas) | 5 | 0 | 5 |
| [Historial y documentos](#historial-y-documentos) | 6 | 1 | 5 |
| [Sitio público](#sitio-público) | 4 | 0 | 4 |
| **Total** | **78** | **41** | **37** |

De las 41 historias del MVP, 40 ya están hechas en la demo y 1 está en parte (ACC-01, porque el acceso es simulado). En cada pantalla de la demo, el botón **MVP** muestra qué de lo que se ve entra en el MVP, qué es expansión recomendada y qué queda fuera.

## Acceso y plataforma

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| ACC-01 | Como integrante del cuerpo neutral o delegado, quiero entrar con mi usuario y una contraseña, para que solo la gente autorizada vea los datos de los jugadores. | 1 | Sí | 🟡 | Recuperar la contraseña por correo. | PE-7 · RF-12 |
| ACC-02 | Como delegado, quiero ver de los otros equipos solo el nombre, el número, la habilitación y la sanción de cada jugador, para preparar el partido sin acceder a datos personales ajenos. | 1 | Sí | ✅ | — | PE-7 · RF-12 · C-18 |
| ACC-04 | Como integrante del cuerpo neutral, quiero crear usuarios del cuerpo neutral y delegados de cada equipo, para manejar quién entra. | 2 | Sí | ✅ | Editar usuarios y quitarle el acceso a quien deja el cargo, conservando lo que cargó. | PE-7 · RF-12 |
| ACC-05 | Como integrante del cuerpo neutral, quiero copias de respaldo automáticas de los datos, para no volver a perder el historial. | 3 | No | ⬜ | — | PE-1 · RNF-06 |
| ACC-06 | Como delegado, quiero usar la app en el celular con el mismo menú, para cargar y consultar desde la cancha. | 2 | Sí | ✅ | — | PE-7 · RNF-02 |

**Criterios de aceptación**

- **ACC-01:** sin sesión solo se ve el sitio público. Cada usuario entra con su contraseña. Al cerrar sesión se vuelve al sitio público. *Demo: el acceso es simulado, se elige el rol sin contraseña.*
- **ACC-02:** el delegado no ve cédula, cupo ni motivos de los jugadores de otro equipo, tampoco en el buscador, el legajo ni las alertas.
- **ACC-04:** un equipo puede tener varios delegados y cada delegado tiene un solo equipo.
- **ACC-06:** cada pantalla funciona a 375 px de ancho, con las áreas de toque y las acciones principales al alcance del pulgar.

## Temporada y fixture

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| FIX-01 | Como integrante del cuerpo neutral, quiero crear una temporada y cargar a mano sus ruedas, fechas y partidos, para reflejar el formato que se decide cada año. | 2 | Sí | ✅ | Que lo quitado quede anulado en vez de borrarse, y que no se pueda quitar lo que ya tiene partidos jugados. | PE-3 · RF-01, RF-05 · C-01, C-02 |
| FIX-02 | Como integrante del cuerpo neutral, quiero programar cada partido con cancha, día y hora, y poder suspenderlo, para tener la programación vigente en un solo lugar. | 2 | Sí | ✅ | Avisar si dos partidos caen en la misma cancha, día y hora. | PE-3 · RF-05 |
| FIX-03 | Como delegado, quiero ver el fixture con la próxima fecha primero, para saber dónde y cuándo jugamos. | 2 | Sí | ✅ | Destacar el partido del equipo del delegado. | PE-2 · RF-05 |
| FIX-04 | Como integrante del cuerpo neutral, quiero fijar el día de pases y el inicio de la Liguilla, que es el último día para inscribir jugadores, para que la app controle esos plazos. | 3 | No | ✅ | — | RF-01 · C-08, C-09 |
| FIX-05 | Como integrante del cuerpo neutral, quiero elegir qué temporada estoy viendo, para consultar las anteriores sin poder modificarlas. | 2 | Sí | ✅ | — | PE-1 · RF-01, RF-11 |
| FIX-06 | Como delegado, quiero recibir un aviso por WhatsApp o correo cuando cambia la programación de mi partido, para no depender del grupo. | 4 | No | ⬜ | — | RF-05 (ampliación) |
| FIX-07 | Como integrante del cuerpo neutral, quiero hacer en la app el sorteo de posiciones y el semanal de cancha, día y hora, para dejar de usar papelitos. | 4 | No | ⬜ | — | C-02 · P12 |

**Criterios de aceptación**

- **FIX-01:** cada rueda dice si suma en la tabla de la temporada o va aparte (como la Liguilla).
- **FIX-02:** un partido suspendido no cuenta como fecha cumplida para las sanciones.
- **FIX-03:** cada partido abre su legajo.
- **FIX-04:** fuera del MVP porque solo lo usan Pases y el control del plazo de inscripción (LBF-02), que también quedan fuera. La lista de buena fe no tiene fecha de cierre propia.
- **FIX-05:** entra en el MVP para consultar las temporadas anteriores (PE-1). La temporada elegida vale para toda la app y las anteriores no se modifican.

## Equipos y canchas

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| EQU-01 | Como integrante del cuerpo neutral, quiero dar de alta y editar los equipos de la temporada, con su delegado, para saber quién participa. | 2 | Sí | ✅ | Dar de baja un equipo durante la temporada, con el motivo y conservando sus partidos (C-28). | RF-02 |
| EQU-02 | Como integrante del cuerpo neutral, quiero registrar las canchas, para programar los partidos en ellas. | 2 | Sí | ✅ | — | RF-02 |
| EQU-03 | Como integrante del cuerpo neutral, quiero registrar el ingreso de un equipo nuevo con sus datos, su pago y la aprobación de la asamblea, para tener la constancia. | 3 | No | 🟡 | — | RF-02 · C-23 |

**Criterios de aceptación**

- **EQU-03:** fuera del MVP porque pasa una o dos veces por año y hoy se resuelve en papel. *Demo: el equipo nuevo queda «pendiente de asamblea», pero no se registran el escudo, los contactos, la directiva, el pago de ingreso ni la votación.*

## Lista de buena fe

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| LBF-01 | Como delegado, quiero inscribir jugadores en la lista de buena fe de mi equipo con su nombre, cédula, número y cupo, para que la liga sepa quiénes pueden jugar. | 1 | Sí | ✅ | Reutilizar los datos de quien ya jugó otra temporada y aceptar la cédula con o sin puntos y guion. | PE-5 · RF-03 |
| LBF-02 | Como integrante del cuerpo neutral, quiero que la inscripción controle los cupos, la pena externa y el plazo, para aplicar el reglamento sin revisarlo a mano. | 3 | No | ✅ | — | PE-5 · RN-03 · C-04, C-09, C-10 |
| LBF-03 | Como delegado, quiero avisar qué documentos entregué (cédula, foto y firma), para que la liga los valide. | 2 | Sí | ✅ | — | PE-2, PE-5 · RF-03 |
| LBF-04 | Como integrante del cuerpo neutral, quiero validar la cédula, la foto y la firma de cada jugador, para que la habilitación se calcule con datos verificados. | 2 | Sí | ✅ | Validar la lista entera de una vez y avisar si el jugador quedó habilitado para el próximo partido. | PE-5 · RF-03 · C-07 |
| LBF-05 | Como integrante del cuerpo neutral, quiero ver la lista de un equipo o de todos, con la habilitación y la sanción de cada jugador, para saber quiénes pueden jugar. | 1 | Sí | ✅ | Buscar, filtrar por estado y ordenar por columna, para encontrar enseguida a los no habilitados. | PE-5 · RF-03, RF-07 |
| LBF-06 | Como integrante del cuerpo neutral, quiero marcar como descartado a quien jugó en la liga oficial durante la temporada, para que no pueda jugar el resto del año. | 3 | No | ✅ | — | PE-5 · RF-04 · C-08 |
| LBF-07 | Como integrante del cuerpo neutral, quiero dar de baja a un jugador de una lista, con el arancel desde la sexta baja y el recambio de Primera, para aplicar el reglamento (art. 12, 15 y 16). | 3 | No | ⬜ | — | RF-03 · C-04, C-14 |
| LBF-08 | Como integrante del cuerpo neutral, quiero emitir e imprimir el carné del jugador con su foto, para no hacerlo aparte. | 4 | No | ⬜ | — | RF-03 (ampliación) · C-07 |

**Criterios de aceptación**

- **LBF-01:** se valida el dígito verificador de la cédula. La fecha de nacimiento se pide solo para el cupo Juvenil. Al guardar se genera el cargo de la inscripción: el cuerpo neutral fija el monto (0 = no se cobra) y al delegado se le cobra el de la temporada.
- **LBF-02:** fuera del MVP. Mientras tanto, el cuerpo neutral controla a mano los topes de Primera, Oriundo y Juvenil, la pena externa de 10 partidos o más y el plazo.
- **LBF-03:** el delegado ve «Pendiente de validación» hasta que la liga valida.
- **LBF-05:** el motivo de cada no habilitado se puede ver desde su fila.
- **LBF-06:** fuera del MVP. Mientras tanto, a un descartado se lo saca de la lista.

## Pases

Todo el grupo queda fuera del MVP. Mientras tanto, un jugador que cambia de equipo entre temporadas se inscribe en la lista de su nuevo equipo.

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| PAS-01 | Como integrante del cuerpo neutral, quiero registrar un pase, entre temporadas o el día de pases, vinculando la inscripción de origen con la de destino, para que el jugador quede en su nuevo equipo con su historial. | 3 | No | 🟡 | — | PE-1, PE-5 · RF-04 |
| PAS-02 | Como integrante del cuerpo neutral, quiero que la app controle el período de pases, el tope de 3 por equipo y que el día de pases sea solo para jugadores libres, para aplicar el reglamento (art. 20 bis). | 3 | No | ✅ | — | PE-5 · C-08 |
| PAS-03 | Como integrante del cuerpo neutral, quiero anular un pase cargado por error, para corregirlo sin perder el historial. | 3 | No | ✅ | — | PE-1 · RN-09 |
| PAS-04 | Como delegado, quiero solicitar un pase desde la app en el período habilitado, para no hacer el trámite en papel. | 3 | No | 🟡 | — | RF-04 · C-08 |
| PAS-05 | Como integrante del cuerpo neutral, quiero consultar en OFI o COMET si un jugador jugó o tiene penas en la liga oficial, para no depender de lo que declara. | 4 | No | ⬜ | — | RF-04 (ampliación) · C-08, C-10 |

**Notas**

- **PAS-01:** el pase genera el cargo al equipo de destino (¼ UM más la inscripción entre temporadas, ½ UM el día de pases; C-14) y las sanciones y amarillas acompañan al jugador. *Demo: funciona, pero la pantalla está fuera del menú; el pase entre temporadas también se hace al inscribir.*
- **PAS-04:** *Demo: el delegado ve el historial de pases de su equipo, pero la solicitud no tiene un circuito de aprobación.*

## Legajo del partido

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| LEG-01 | Como integrante del cuerpo neutral, quiero ver en una sola pantalla todo lo de un partido (programación, alertas, planillas, terna, goles y tarjetas), para responder rápido ante una protesta o una consulta de habilitación. | 1 | Sí | ✅ | Mostrar quién cargó cada cosa y cuándo. | PE-3 · RF-06 |
| LEG-02 | Como delegado, quiero cargar desde el celular quiénes firmaron la planilla de mi equipo, para que quede registrado quién jugó. | 1 | Sí | ✅ | Avisar en el momento si se marca a un jugador no habilitado. | PE-3 · RF-06 · RN-04 |
| LEG-03 | Como integrante del cuerpo neutral, quiero cargar el formulario arbitral (terna, goles, amarillas, rojas y observaciones), para que de ahí salgan el resultado, la tabla, los goleadores y las sanciones. | 1 | Sí | ✅ | Elegir los goles y las tarjetas solo entre los que firmaron la planilla. | PE-3, PE-6 · RF-06 |
| LEG-04 | Como integrante del cuerpo neutral, quiero corregir un formulario arbitral ya guardado, para arreglar un error de carga. | 2 | Sí | ✅ | Guardar el motivo del cambio y mostrar las versiones anteriores en el legajo. | PE-3, PE-6 · VA-04 · C-13 |
| LEG-05 | Como integrante del cuerpo neutral, quiero descargar en PDF el formulario arbitral y las dos planillas con los equipos y los jugadores ya escritos, para imprimirlos y firmarlos en la cancha. | 2 | Sí | ✅ | Que el delegado baje su planilla también desde su lista, eligiendo la fecha y si es local o visitante. | PE-3 |
| LEG-06 | Como delegado, quiero ver la planilla del rival y el formulario arbitral de los partidos de mi equipo, para controlar lo que registró la liga. | 2 | Sí | ✅ | — | PE-2, PE-3 · RF-06 |

**Criterios de aceptación**

- **LEG-01:** las alertas de habilitación van arriba, antes que cualquier otro dato.
- **LEG-02:** el cuerpo neutral puede cargar o corregir las dos planillas.
- **LEG-03:** el resultado no se escribe: sale de los goles. Pide la terna completa.
- **LEG-04:** al guardar la corrección se recalculan la tabla, los goleadores y las sanciones. *Demo: el formulario se abre con lo cargado; al guardar se recalcula el resultado, se anulan las sanciones que ya no corresponden (salvo las que tienen fallo), se crean las nuevas y la versión anterior queda guardada con quién la cambió.*
- **LEG-05:** el delegado baja solo la planilla de su equipo. Si la lista no entra en una hoja, sigue en otra.
- **LEG-06:** del rival ve quién firmó, sin cédula ni motivos.

## Habilitación

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| HAB-01 | Como integrante del cuerpo neutral o delegado, quiero buscar a un jugador por nombre, número o cédula y ver si está habilitado y por qué, para responder sin cruzar planillas. | 2 | Sí | ✅ | Tener el buscador arriba en todas las pantallas. | PE-5 · RF-07 |
| HAB-02 | Como integrante del cuerpo neutral, quiero que la habilitación se calcule sola para la fecha de cada partido, para no revisarla a mano. | 1 | Sí | ✅ | — | PE-5 · RN-02 · C-06 |
| HAB-03 | Como integrante del cuerpo neutral o delegado, quiero ver en el legajo los no habilitados de cada equipo con el motivo, para avisar antes del partido. | 1 | Sí | ✅ | — | PE-5 · RF-07 |
| HAB-04 | Como integrante del cuerpo neutral, quiero consultar si un jugador estaba habilitado en un día pasado, para resolver una protesta sobre un partido viejo. | 1 | Sí | ✅ | — | PE-5 · RF-07 |
| HAB-05 | Como integrante del cuerpo neutral, quiero ver cuándo un equipo entero no puede jugar por deuda, para no fijarle el partido. | 2 | Sí | ✅ | — | PE-5 · C-15 |
| HAB-06 | Como delegado, quiero saber qué jugadores de mi equipo quedan suspendidos con una amarilla más, para tenerlo en cuenta al armar el equipo. | 3 | No | ✅ | — | RF-07 · Alertas por partido |
| HAB-07 | Como delegado, quiero recibir una notificación cuando un jugador de mi equipo queda no habilitado, para enterarme antes del partido. | 4 | No | ⬜ | — | Alertas por partido (ampliación) |

**Criterios de aceptación**

- **HAB-01:** el delegado ve la cédula y los motivos solo de su equipo.
- **HAB-02:** está habilitado si, a la fecha del partido, está en la lista de buena fe, tiene validadas cédula, foto y firma, no le quedan fechas de sanción, no debe la inscripción y su equipo no tiene deudas ni multas impagas ([regla de habilitación](03-ingenieria-de-requisitos.md#regla-de-habilitación), C-06). Cada motivo se dice con palabras, por ejemplo «Le quedan dos fechas de sanción».
- **HAB-03:** los motivos económicos y documentales del rival no se muestran al delegado.
- **HAB-04:** un pago o una firma posteriores no cambian lo que pasó ese día.
- **HAB-05:** el legajo muestra «Equipo no habilitado» con el motivo, visible para su equipo y el cuerpo neutral.
- **HAB-06:** *ya está en el legajo («A tener en cuenta») y en las listas («En capilla»).*

## Sanciones

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| SAN-01 | Como integrante del cuerpo neutral, quiero que al guardar el formulario arbitral la app sugiera las suspensiones por amarillas y por roja y la multa por expulsados, y que yo fije o descarte cada una, para aplicar el estatuto sin contar a mano. | 1 | Sí | ✅ | Avisar si un equipo queda observado por tener 5 expulsados en un partido. | PE-5 · RF-07 · C-11, C-19 |
| SAN-02 | Como integrante del cuerpo neutral, quiero cargar en la ficha del jugador una sanción o el fallo del Tribunal de Penas, con las fechas y el artículo, para que cuente en la habilitación. | 1 | Sí | ✅ | — | PE-5 · RF-07 |
| SAN-03 | Como integrante del cuerpo neutral, quiero que las fechas de suspensión se descuenten solas a medida que el equipo juega, para saber cuándo el jugador vuelve a estar habilitado. | 1 | Sí | ✅ | — | PE-5 · RN-05 · C-12 |
| SAN-04 | Como integrante del cuerpo neutral, quiero que una suspensión pendiente siga en la temporada siguiente y acompañe al jugador si cambia de equipo, para que no se pierda al cerrar el año. | 3 | No | 🟡 | — | PE-1, PE-5 · RN-05 · C-12 |
| SAN-05 | Como integrante del cuerpo neutral, quiero multar a un equipo y suspender a alguien del cuerpo técnico o al delegado, para registrar sanciones que no son de jugadores. | 2 | Sí | ✅ | — | PE-5 · RF-07 |
| SAN-06 | Como integrante del cuerpo neutral, quiero borrar una sanción cargada por error, para que deje de contar en la habilitación. | 2 | Sí | ✅ | Anularla en vez de borrarla, dejando el motivo, quién y cuándo. | PE-5 · RN-09 |
| SAN-07 | Como integrante del cuerpo neutral, quiero ver todas las sanciones de la temporada con su jugador o equipo y su estado, para responder rápido al Tribunal o a un delegado. | 2 | Sí | ✅ | Ver todas las temporadas juntas, el total por equipo y por jugador, y filtrar por tipo y estado. | PE-1 · RF-07, RF-11 |

**Criterios de aceptación**

- **SAN-01:** cinco amarillas suspenden una fecha; la roja vuelve a cero las amarillas y su pena la fija el Tribunal; en la Liguilla suspenden dos amarillas; la multa por expulsados es de 2 UM cada 5 en el acumulado (cada 3 en la Liguilla) y se duplica si reincide. La multa genera su cargo. Los números salen de los parámetros de la temporada.
- **SAN-02:** el fallo reemplaza las fechas sugeridas por la roja y guarda el artículo del código de penas.
- **SAN-03:** se descuenta una fecha por cada partido jugado por el equipo; un partido suspendido o una fecha libre no cuentan (C-12).
- **SAN-04:** fuera del MVP porque recién sirve desde la segunda temporada, y el cambio de equipo depende de Pases. *Demo: las fechas se cuentan con los partidos del equipo en esa temporada; no está comprobado que el saldo pase a la temporada siguiente ni a otro equipo (reglamento, art. 80 y 20 bis).*
- **SAN-05:** la multa se carga en pesos, UM o UR, y genera el cargo al equipo.
- **SAN-07:** desde cada sanción se llega al partido donde empezó. El delegado no ve esta pantalla.

## Pagos

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| PAG-01 | Como integrante del cuerpo neutral, quiero que las inscripciones y las multas generen su cargo al guardarlas, y poder crear un cargo a mano para un equipo, para saber qué debe cada uno. | 1 | Sí | ✅ | — | PE-5 · RF-10 · C-15 |
| PAG-02 | Como integrante del cuerpo neutral, quiero registrar el cobro de un cargo, para que la habilitación se actualice sola. | 1 | Sí | ✅ | Cobros parciales de un mismo cargo. | PE-5 · RF-10 · C-14 |
| PAG-03 | Como integrante del cuerpo neutral, quiero registrar cada cobro y cada pago de la liga con fecha, responsable, concepto, rubro, observaciones y comprobante, para llevar la caja. | 2 | Sí | ✅ | — | PE-2 · RF-10 |
| PAG-04 | Como integrante del cuerpo neutral, quiero cargar el valor de la UM y la UR desde una fecha, para que cada cobro use el valor vigente ese día. | 2 | Sí | ✅ | — | RF-10 · C-14 |
| PAG-05 | Como integrante del cuerpo neutral, quiero borrar un movimiento o un cargo cargado por error, para corregir la caja. | 2 | Sí | ✅ | Anularlo en vez de borrarlo, dejando el motivo, quién y cuándo. | PE-2 · RN-09 |
| PAG-06 | Como delegado, quiero ver lo que debe mi equipo y lo que ya pagó, para saber qué falta para poder jugar. | 2 | Sí | ✅ | — | PE-2, PE-5 · RF-10 · C-21 |
| PAG-07 | Como delegado, quiero ver un resumen de los ingresos y los gastos de la liga por rubro, para saber dónde y cuánto se gasta. | 2 | Sí | ✅ | — | PE-2 · RF-10 · C-21 |
| PAG-08 | Como integrante del cuerpo neutral, quiero emitir un recibo numerado al registrar un cobro, para entregárselo al delegado. | 3 | No | ⬜ | — | PE-2 · P16 · C-21 |
| PAG-09 | Como integrante del cuerpo neutral, quiero exportar el balance anual a PDF o Excel, para presentarlo en la asamblea. | 3 | No | ⬜ | — | PE-2 · RF-10 (ampliación) |
| PAG-10 | Como delegado, quiero pagar en línea lo que debe mi equipo, para no ir a la reunión con el efectivo. | 4 | No | ⬜ | — | RF-10 (ampliación) |

**Criterios de aceptación**

- **PAG-01:** el cargo se guarda en pesos, UM o UR. La lista de cargos muestra los pendientes y los pagados, y el total por cobrar al valor de hoy.
- **PAG-02:** el cobro en pesos se convierte con el valor de la UM o la UR del día del pago (TODO C-14).
- **PAG-03:** arriba se ven lo cobrado, lo pagado y el saldo.
- **PAG-04:** los cobros anteriores a la fecha conservan el valor que tenían.
- **PAG-05:** borrar un cobro vuelve a dejar pendiente su cargo.
- **PAG-06:** *Demo: desde «Mi equipo», la tarjeta «Cuentas del equipo» lleva a los cargos del equipo y de sus jugadores, con lo pagado y lo que se debe.*
- **PAG-07:** el delegado ve totales por rubro y período, sin los datos de otros equipos. El nivel de detalle lo define la Liga (C-21). *Demo: en «Cuentas → La liga», con un período de la temporada o de un mes. El rubro de un cobro sale de lo que paga y el de un pago se elige al registrarlo; los rubros son provisorios (C-21).*

## Tabla y estadísticas

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| TAB-01 | Como integrante del cuerpo neutral o delegado, quiero ver la tabla de posiciones de la temporada o de cada rueda calculada con los formularios arbitrales, para que coincida con lo que se jugó. | 2 | Sí | ✅ | Mostrar también PG, PE, PP, GF y GC en escritorio. | PE-6 · RF-08 |
| TAB-02 | Como integrante del cuerpo neutral o delegado, quiero ver la tabla de goleadores, para seguir quién va primero. | 2 | Sí | ✅ | — | PE-6 · RF-08 |
| TAB-03 | Como integrante del cuerpo neutral, quiero que la tabla aplique los desempates del reglamento, para que el orden sea el oficial. | 3 | No | 🟡 | — | PE-6 · RF-08 · C-27 |
| TAB-04 | Como delegado, quiero ver una tabla de fair play con las tarjetas de cada equipo, para conocer el comportamiento de cada uno. | 4 | No | ✅ | — | RF-08 (ampliación) · P09 |
| TAB-05 | Como integrante del cuerpo neutral, quiero que la Liguilla se arme sola con los clasificados, para no cargar sus equipos a mano. | 3 | No | ⬜ | — | C-01 |

**Criterios de aceptación**

- **TAB-01:** columnas posición, escudo, equipo, PJ, DIF y PTS. Una rueda que va aparte, como la Liguilla, tiene su propia tabla. Se actualiza al guardar cada formulario.
- **TAB-02:** cuenta los goles cargados en los formularios arbitrales.
- **TAB-03:** fuera del MVP hasta que la Liga confirme el criterio (C-27); mientras tanto se ordena por diferencia de gol, como en la demo.
- **TAB-04:** *Demo: debajo de los goleadores, con las amarillas y las rojas de cada equipo; se ordena por menos rojas y después menos amarillas hasta que la Liga fije el criterio (C-27).*

## Protestas

Todo el grupo queda fuera del MVP. Mientras tanto, la protesta se tramita como hoy, y el legajo (LEG-01) y la consulta de habilitación en un día pasado (HAB-04) dan la información para resolverla. Si el fallo cambia el resultado, se corrige el formulario arbitral (LEG-04).

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| PRO-01 | Como integrante del cuerpo neutral, quiero registrar en el legajo una protesta con su motivo, el descargo, el fallo del tribunal arbitral y sus fechas, para tener el expediente junto al partido. | 3 | No | ⬜ | — | RF-09 · C-20 |
| PRO-02 | Como integrante del cuerpo neutral, quiero que el derecho de protesta genere su cargo y se devuelva si el protestante gana, para no llevarlo aparte. | 3 | No | ⬜ | — | C-14, C-20 |
| PRO-03 | Como integrante del cuerpo neutral, quiero que la app controle los plazos de la protesta (48 h para el descargo, 14 días para el fallo) y avise los vencimientos, para no perderlos. | 3 | No | ⬜ | — | C-20 |
| PRO-04 | Como integrante del cuerpo neutral, quiero aplicar el fallo al resultado y a la tabla conservando el resultado original, para que la tabla refleje lo resuelto. | 3 | No | ⬜ | — | PE-6 · RN-07, RN-08 · C-20, C-27 |
| PRO-05 | Como delegado, quiero presentar la protesta y el descargo desde la app, para no hacerlo en papel. | 4 | No | ⬜ | — | RF-09 (ampliación) |

## Historial y documentos

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| HIS-01 | Como integrante del cuerpo neutral, quiero que nada se borre y que lo anulado quede con el motivo, quién y cuándo, para conservar el historial como exige el estatuto. | 3 | No | ✅ | — | PE-1 · RN-09 |
| HIS-02 | Como integrante del cuerpo neutral, quiero ver en la ficha del jugador sus inscripciones, partidos jugados y sanciones, para reconstruir su historia. | 2 | Sí | ✅ | Sumar sus cargos y todas las temporadas. | PE-1 · RF-11 |
| HIS-03 | Como integrante del cuerpo neutral o delegado, quiero ver y descargar el estatuto y el reglamento vigentes, para consultarlos sin pedirlos. | 3 | No | ✅ | — | PE-2 · RN-10 |
| HIS-04 | Como integrante del cuerpo neutral, quiero importar las temporadas anteriores desde las planillas, con un informe de faltantes y duplicados, para no perder los 3 años que hay. | 3 | No | ⬜ | — | PE-1 · RNF-07 · C-22, C-25 |
| HIS-05 | Como integrante del cuerpo neutral, quiero asociar cada temporada con la versión del reglamento que la rige, para saber qué regla se aplicó. | 4 | No | ⬜ | — | RN-10 · C-26 |
| HIS-06 | Como integrante del cuerpo neutral, quiero exportar las listas, las sanciones y los movimientos a Excel, para trabajarlos fuera de la app. | 4 | No | ⬜ | — | P18 |

**Criterios de aceptación**

- **HIS-01:** es la auditoría de todo el sistema: inscripciones, sanciones, cargos, movimientos, ruedas, fechas y partidos. Fuera del MVP; ver [MVP](#mvp).
- **HIS-02:** desde la ficha se llega al legajo de cada partido jugado.
- **HIS-03:** fuera del MVP porque los PDF se pueden compartir como hoy, aunque sumarlo cuesta poco.
- **HIS-04:** fuera del MVP porque depende de la calidad de las planillas (C-22, C-25). Conviene hacerla apenas después del lanzamiento.

## Sitio público

Todo el grupo queda fuera del MVP. El sitio público nunca muestra jugadores, listas, habilitaciones, sanciones ni deudas.

| ID | Historia | Prioridad | MVP | Demo | Expansión recomendada | Responde a |
|---|---|---|---|---|---|---|
| PUB-01 | Como hincha, quiero ver el fixture y los resultados sin entrar, para seguir el campeonato. | 3 | No | ✅ | — | RF-12 · P17 |
| PUB-02 | Como hincha, quiero ver la tabla y los goleadores sin entrar, para saber cómo va cada equipo. | 3 | No | ✅ | — | RF-12 · P17 |
| PUB-03 | Como integrante del cuerpo neutral, quiero publicar noticias en el sitio, para que la gente se entere de lo que hace la liga. | 4 | No | ✅ | Una foto o imagen por noticia. | RF-12 · P17 |
| PUB-04 | Como hincha, quiero ver la ficha de cada club con su escudo y sus redes, para conocer a los equipos. | 4 | No | ⬜ | — | P17 |

*Demo: el cuerpo neutral publica noticias desde el menú **Noticias** de la app, con título, categoría, resumen y texto; se ven en la app, para los dos roles, y en el sitio público. La demo trae además cuatro noticias de ejemplo, cada una con una ilustración que muestra la expansión de las imágenes. Al publicar todavía no se sube una imagen.*

## Qué cambia respecto del catálogo actual

Estas decisiones se apartan del [catálogo de requisitos](03-ingenieria-de-requisitos.md#requisitos-funcionales) o de lo que hace la demo. Conviene confirmarlas con la Liga en la próxima revisión.

| Historia | Decisión | Qué cambia |
|---|---|---|
| Protestas (PRO-01 a PRO-05) | Fuera del MVP, y deja de contarse entre los problemas que resuelve. | La Liga lo pidió en la entrevista. Coincide con RF-09 («Posterior») y con D-04. |
| LEG-04 (corregir el formulario arbitral) | Entra en el MVP: sin corrección no hay resultados consistentes (PE-6). | La demo ya lo corrige (11/12/2026). |
| PAG-06 y PAG-07 (deuda y gastos para el delegado) | Entran en el MVP por el pedido de transparencia en dinero (PE-2). | El 04/12/2026 se quitó la deuda del menú del delegado; el 11/12/2026 volvió como «Cuentas del equipo», con los totales de la liga por rubro. El alcance depende de C-21. |
| HIS-01, SAN-06, PAG-05 y el resto de la auditoría | Fuera del MVP: lo cargado por error se borra. | RN-09 y RNF-04 piden conservar lo anulado con su respaldo; la demo ya lo hace. El estatuto exige conservar el historial (PE-1), así que conviene que sea lo primero después del MVP. |
| ACC-05 (respaldos) | Fuera del MVP. | Junto con la auditoría, es lo que protege el historial (PE-1). |
| Pases (PAS-01 a PAS-05) | Fuera del MVP. | RF-04 figuraba como «Importante». |

## Orden sugerido

1. **MVP, prioridad 1:** acceso (ACC-01, ACC-02), lista de buena fe (LBF-01, LBF-05), legajo (LEG-01 a LEG-03), habilitación (HAB-02 a HAB-04), sanciones (SAN-01 a SAN-03) y cobros (PAG-01, PAG-02).
2. **MVP, prioridad 2:** temporada y fixture, equipos, validación de documentos, corrección del formulario, tabla y pagos.
3. **Primera expansión:** auditoría (HIS-01 y la columna de expansión de LEG-01, LEG-04, SAN-06 y PAG-05), respaldos (ACC-05) e importación del historial (HIS-04), porque responden a PE-1.
4. **Después:** Pases, Protestas, el resto de prioridad 3 y, al final, la 4.
