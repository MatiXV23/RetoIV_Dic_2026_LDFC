# Flujos de la app

<!-- Generado con `node docs/flujos/generar.mjs` a partir de docs/flujos/flujos.mjs. No lo edites a mano: cambiá los datos y volvé a generarlo. -->

Este documento recorre lo que hace cada persona en la app, pantalla por pantalla, tal como funciona la demo hoy. Los **flujos principales** son las tareas completas; los **subflujos** son pedazos que se repiten en varios flujos o que tienen reglas propias.

Complementa los [diagramas de flujo de los procesos](04-modelado-del-sistema.md#diagramas-de-flujo), que siguen cada proceso de la liga (un partido, una sanción, un pase) aunque ocurra fuera de la app. Acá el foco es la app: qué toca la persona, qué decide y qué hace la app sola. Las historias de usuario están en [historias-de-usuario.md](historias-de-usuario.md).

## Cómo leer los diagramas

- **Carriles:** cada columna es quién hace el paso: el **cuerpo neutral**, el **delegado**, quien entra **sin sesión** o el **sistema** (la app sola, en el carril lila).
- **Inicio y fin:** las cápsulas azul marino.
- **Paso:** un rectángulo. Si tiene borde azul, lo hace la app sola.
- **Decisión:** un rombo, con sus salidas rotuladas.
- **Subflujo:** un rectángulo con dos barras a los costados. Su detalle está en su propio diagrama.
- **Fuera del MVP:** borde punteado y fondo durazno. Está en la demo, pero el MVP sale sin eso.

## Índice

### Flujos principales

| ID | Flujo | Quién | MVP | Historias |
|---|---|---|---|---|
| [F-01](#f-01-entrar-y-moverse-por-la-app) | Entrar y moverse por la app | Cualquiera | Sí | HU-67 (ACC-01), HU-68 (ACC-06) |
| [F-02](#f-02-saber-si-un-jugador-puede-jugar) | Saber si un jugador puede jugar | Cuerpo neutral y delegado | Sí | HU-39 (HAB-01), HU-40 (HAB-02), HU-42 (HAB-04), HU-17 (HIS-02) |
| [F-03](#f-03-inscribir-un-jugador) | Inscribir un jugador | Delegado (su equipo) y cuerpo neutral | Sí | HU-12 (LBF-01), HU-18 (LBF-02), HU-52 (PAG-01) |
| [F-04](#f-04-presentar-y-validar-la-documentación) | Presentar y validar la documentación | Delegado presenta, cuerpo neutral valida | En parte | HU-13 (LBF-03), HU-14 (LBF-04), HU-19 (LBF-06) |
| [F-05](#f-05-revisar-las-listas-de-buena-fe) | Revisar las listas de buena fe | Cuerpo neutral y delegado | Sí | HU-15 (LBF-05), HU-16 (ACC-02), HU-20 (LBF-07) |
| [F-06](#f-06-programar-o-suspender-un-partido) | Programar o suspender un partido | Cuerpo neutral | Sí | HU-02 (FIX-02), HU-03 (FIX-03) |
| [F-07](#f-07-preparar-un-partido) | Preparar un partido | Cuerpo neutral y delegado | Sí | HU-27 (LEG-01), HU-31 (LEG-05), HU-41 (HAB-03), HU-43 (HAB-05) |
| [F-08](#f-08-cargar-la-planilla-de-jugadores) | Cargar la planilla de jugadores | Delegado (su equipo) y cuerpo neutral (los dos) | Sí | HU-28 (LEG-02), HU-32 (LEG-06) |
| [F-09](#f-09-cargar-el-formulario-arbitral) | Cargar el formulario arbitral | Cuerpo neutral | Sí | HU-29 (LEG-03), HU-30 (LEG-04), HU-33 (SAN-01), HU-47 (TAB-01), HU-48 (TAB-02) |
| [F-10](#f-10-sancionar) | Sancionar | Cuerpo neutral | Sí | HU-34 (SAN-02), HU-35 (SAN-03), HU-36 (SAN-05), HU-37 (SAN-06), HU-38 (SAN-07) |
| [F-11](#f-11-llevar-la-caja) | Llevar la caja | Cuerpo neutral | Sí | HU-52 (PAG-01), HU-53 (PAG-02), HU-54 (PAG-03), HU-55 (PAG-04), HU-56 (PAG-05) |
| [F-12](#f-12-consultar-las-cuentas-del-equipo) | Consultar las cuentas del equipo | Delegado | Sí | HU-57 (PAG-06), HU-58 (PAG-07) |
| [F-13](#f-13-armar-la-temporada) | Armar la temporada | Cuerpo neutral | Sí | HU-01 (FIX-01), HU-05 (FIX-04), HU-04 (FIX-05), HU-55 (PAG-04) |
| [F-14](#f-14-gestionar-equipos-canchas-y-usuarios) | Gestionar equipos, canchas y usuarios | Cuerpo neutral | Sí | HU-08 (EQU-01), HU-10 (EQU-02), HU-11 (EQU-03), HU-09 (ACC-04) |
| [F-15](#f-15-consultar-la-tabla-y-los-goleadores) | Consultar la tabla y los goleadores | Cualquiera | En parte | HU-47 (TAB-01), HU-48 (TAB-02), HU-49 (TAB-03), HU-50 (TAB-04), HU-76 (PUB-02) |
| [F-16](#f-16-seguir-la-liga-sin-entrar) | Seguir la liga sin entrar | Hincha (sin sesión) | En parte | HU-75 (PUB-01), HU-76 (PUB-02) |
| [F-17](#f-17-leer-y-publicar-noticias) | Leer y publicar noticias | Cualquiera lee; el cuerpo neutral publica | No | HU-77 (PUB-03) |
| [F-18](#f-18-registrar-un-pase) | Registrar un pase | Cuerpo neutral y delegado | No | HU-22 (PAS-01), HU-23 (PAS-02), HU-24 (PAS-03), HU-25 (PAS-04) |
| [F-19](#f-19-consultar-el-estatuto-y-el-reglamento) | Consultar el estatuto y el reglamento | Cuerpo neutral y delegado | No | HU-71 (HIS-03) |

### Subflujos

| ID | Subflujo | Quién | MVP | Historias |
|---|---|---|---|---|
| [S-01](#s-01-calcular-la-habilitación) | Calcular la habilitación | Sistema | Sí | HU-40 (HAB-02), HU-42 (HAB-04), HU-43 (HAB-05), HU-35 (SAN-03) |
| [S-02](#s-02-mostrar-a-cada-rol-lo-que-puede-ver) | Mostrar a cada rol lo que puede ver | Sistema | Sí | HU-16 (ACC-02), HU-39 (HAB-01) |
| [S-03](#s-03-validar-una-inscripción) | Validar una inscripción | Sistema | En parte | HU-12 (LBF-01), HU-18 (LBF-02) |
| [S-04](#s-04-generar-un-cargo) | Generar un cargo | Sistema | Sí | HU-52 (PAG-01), HU-43 (HAB-05) |
| [S-05](#s-05-validar-la-programación) | Validar la programación | Sistema | Sí | HU-02 (FIX-02) |
| [S-06](#s-06-revisar-las-sanciones-sugeridas) | Revisar las sanciones sugeridas | Cuerpo neutral y sistema | Sí | HU-33 (SAN-01) |
| [S-07](#s-07-corregir-el-formulario-arbitral) | Corregir el formulario arbitral | Cuerpo neutral | Sí | HU-30 (LEG-04) |
| [S-08](#s-08-descontar-las-fechas-de-una-suspensión) | Descontar las fechas de una suspensión | Sistema | Sí | HU-35 (SAN-03) |
| [S-09](#s-09-registrar-el-fallo-del-tribunal) | Registrar el fallo del Tribunal | Cuerpo neutral | Sí | HU-34 (SAN-02) |
| [S-10](#s-10-cobrar-un-cargo) | Cobrar un cargo | Cuerpo neutral | Sí | HU-53 (PAG-02), HU-55 (PAG-04), HU-43 (HAB-05) |
| [S-11](#s-11-anular-un-registro) | Anular un registro | Cuerpo neutral | Sí | HU-37 (SAN-06), HU-56 (PAG-05), HU-24 (PAS-03) |
| [S-12](#s-12-elegir-la-temporada-que-se-está-viendo) | Elegir la temporada que se está viendo | Cuerpo neutral | Sí | HU-04 (FIX-05) |

## Flujos principales

### F-01. Entrar y moverse por la app

**Quién:** Cualquiera · **Dónde empieza:** Al abrir la app · **MVP:** Sí · **Historias:** HU-67 (ACC-01), HU-68 (ACC-06)

Sin sesión se ve el sitio público. Al entrar se elige el rol, sin contraseña porque es una demo, y la app arma el menú de ese rol. Cerrar sesión vuelve al sitio público.

**Pasos**

1. La app busca una sesión guardada en el navegador. Si no hay, muestra el sitio público ([F-16](#f-16-seguir-la-liga-sin-entrar)).
2. La persona toca «Entrar» y elige «Entrar como cuerpo neutral», «Entrar como delegado» o «Entrar con otro usuario».
3. La app guarda la sesión, abre el Inicio y arma el menú del rol: el cuerpo neutral ve 10 secciones y el delegado 6 (Inicio, Mi equipo, Rivales, Tabla y goleadores, Documentos y Noticias). En el celular, las cuatro primeras van en la barra de abajo y el resto en «Más».
4. Desde el menú del usuario, arriba a la derecha, puede «Cerrar sesión» (vuelve al sitio público, sin pedir confirmación) o «Reiniciar demo».

**Alternativas y errores**

- «Reiniciar demo» pide confirmación («¿Reiniciar la demo?») y vuelve a los datos ficticios originales: «Listo: la demo volvió a los datos originales.»
- Si la persona abre una sección que su rol no puede ver: «No tenés acceso a esta sección», con el botón «Ir al inicio».
- Si el enlace no existe, la app vuelve al Inicio. Sin sesión, cualquier enlace de la app lleva al login y, al entrar, se va siempre al Inicio.

![Diagrama de flujo: Entrar y moverse por la app](flujos/diagramas/f-01-entrar.svg)

### F-02. Saber si un jugador puede jugar

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** «Buscar jugador», arriba en todas las pantallas · **MVP:** Sí · **Historias:** HU-39 (HAB-01), HU-40 (HAB-02), HU-42 (HAB-04), HU-17 (HIS-02)

Es el primer problema de la entrevista. Se escribe el nombre, el número o la cédula y la app dice enseguida si el jugador está habilitado para el próximo partido de su equipo y, si no, por qué. En la ficha se puede consultar cualquier otro día, para reconstruir una protesta.

**Pasos**

1. Escribe en «Buscar jugador»: de 1 a 3 dígitos busca el número; 4 dígitos o más, la cédula; si no, el nombre y el apellido.
2. La app busca en la temporada actual y calcula la habilitación de cada resultado para el próximo partido de su equipo, o para hoy si no tiene ([S-01](#s-01-calcular-la-habilitación)).
3. Cada resultado muestra «Habilitado» o «No habilitado» con el primer motivo, filtrado según el rol ([S-02](#s-02-mostrar-a-cada-rol-lo-que-puede-ver)).
4. Al tocar un resultado se abre la ficha del jugador: lo primero es el estado, con todos los motivos y los avisos («Tiene N amarillas: una más y suspende»).
5. En «Consultar otra fecha o temporada» elige la temporada y el día y toca «Consultar estado»: la app recalcula para ese día.

**Alternativas y errores**

- Sin resultados: «No encontramos jugadores con … Probá con el apellido o el número.» Con más de 8: «Mostrando X de Y. Escribí más para afinar.»
- El delegado solo puede buscar por cédula a los jugadores de su equipo.
- Día mal escrito: «Revisá la fecha. Usá por ejemplo 1/12/2026.»

**Subflujos:** [S-01 Calcular la habilitación](#s-01-calcular-la-habilitación), [S-02 Mostrar a cada rol lo que puede ver](#s-02-mostrar-a-cada-rol-lo-que-puede-ver)

![Diagrama de flujo: Saber si un jugador puede jugar](flujos/diagramas/f-02-puede-jugar.svg)

### F-03. Inscribir un jugador

**Quién:** Delegado (su equipo) y cuerpo neutral · **Dónde empieza:** «Mi equipo» o «Listas de buena fe» con un equipo elegido → «Inscribir jugador» · **MVP:** Sí · **Historias:** HU-12 (LBF-01), HU-18 (LBF-02), HU-52 (PAG-01)

Agrega un renglón a la lista de buena fe. El número se asigna solo y se genera el cargo de la inscripción. El jugador queda inscripto pero **no habilitado** hasta que se valide su documentación ([F-04](#f-04-presentar-y-validar-la-documentación)) y se pague la inscripción ([F-11](#f-11-llevar-la-caja)).

**Pasos**

1. Toca «Inscribir jugador». El botón está si hay un equipo elegido, el equipo no está de baja y la temporada no es anterior.
2. Escribe la cédula como quiera (12345678 o 1.234.567-8) y toca «Buscar». Si ya jugó en la liga, la app reutiliza sus datos; si no, pide «Nombre», «Apellido» y «Fecha de nacimiento».
3. Elige el «Cupo» (Libre, Primera, Oriundo o Juvenil, con los lugares usados) y, si corresponde, «Viene de» y «Pena en otra liga».
4. Si es del cuerpo neutral, fija el «Monto de la inscripción» (sugerido $ 450) y, si viene de otro equipo, el «Monto del pase». El delegado no ve montos: se aplica el de la temporada.
5. Toca «Inscribir jugador». La app valida ([S-03](#s-03-validar-una-inscripción)), crea la inscripción con el número siguiente y los documentos sin validar, y genera los cargos ([S-04](#s-04-generar-un-cargo)).
6. Aviso final: «Inscribiste a … con el N° …», con el cargo que se generó.

**Alternativas y errores**

- Si no pasa la validación, el error aparece en el campo (cédula, pena) o en la alerta «No se pudo inscribir», y la persona corrige sin perder lo cargado.
- Si ya está en otro equipo esta temporada, hay que hacer un pase ([F-18](#f-18-registrar-un-pase)).

**Subflujos:** [S-03 Validar una inscripción](#s-03-validar-una-inscripción), [S-04 Generar un cargo](#s-04-generar-un-cargo)

![Diagrama de flujo: Inscribir un jugador](flujos/diagramas/f-03-inscribir.svg)

### F-04. Presentar y validar la documentación

**Quién:** Delegado presenta, cuerpo neutral valida · **Dónde empieza:** Tres puntos del jugador en la lista → «Documentación de …» · **MVP:** En parte · **Historias:** HU-13 (LBF-03), HU-14 (LBF-04), HU-19 (LBF-06)

La documentación tiene dos pasos: el delegado avisa lo que entregó y el cuerpo neutral lo valida. Solo la validación, con su fecha, cuenta para la habilitación: los días anteriores el jugador sigue figurando no habilitado, lo que sirve para una protesta.

**Pasos**

1. El delegado abre «Documentación del jugador», marca lo que entrega (cédula vigente, foto, firma) y toca «Presentar documentación»: «Queda pendiente de validación por la liga.» No cambia la habilitación.
2. El cuerpo neutral ve en la lista del equipo «N documentos para validar».
3. Puede validar toda la lista con «Validar lista (N)», que valida solo lo presentado, o un jugador por vez: marca cédula, foto y firma y toca «Guardar validación».
4. Si el jugador jugó en la liga oficial, lo marca como descartado (pide confirmar: no va a estar habilitado el resto de la temporada).
5. La app guarda cada documento con la fecha de hoy y recalcula la habilitación ([S-01](#s-01-calcular-la-habilitación)): «… quedó habilitado para el dd/mm» o «… sigue no habilitado: {motivo}».

**Alternativas y errores**

- Lo ya presentado no se puede «despresentar». El cuerpo neutral sí puede desmarcar una validación.
- El cuerpo neutral puede validar un documento aunque el delegado no lo haya presentado.

**Subflujos:** [S-01 Calcular la habilitación](#s-01-calcular-la-habilitación)

![Diagrama de flujo: Presentar y validar la documentación](flujos/diagramas/f-04-documentacion.svg)

### F-05. Revisar las listas de buena fe

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** «Listas de buena fe» (cuerpo neutral), «Mi equipo» o «Rivales» (delegado) · **MVP:** Sí · **Historias:** HU-15 (LBF-05), HU-16 (ACC-02), HU-20 (LBF-07)

Una misma pantalla con tres vistas. El cuerpo neutral ve la lista de un equipo o de todos. El delegado ve su equipo con todo el detalle y a los rivales solo con lo público, empezando por el próximo rival.

**Pasos**

1. El cuerpo neutral abre «Listas de buena fe» y elige un equipo o «Todos los equipos». El delegado abre «Mi equipo» (con la tarjeta «Cuentas del equipo») o «Rivales» (arranca en el próximo rival).
2. La app calcula la habilitación de cada jugador para el próximo partido de su equipo ([S-01](#s-01-calcular-la-habilitación)) y muestra lo que cada rol puede ver ([S-02](#s-02-mostrar-a-cada-rol-lo-que-puede-ver)).
3. La lista muestra N°, jugador, habilitación (con el primer motivo) y sanción («Suspendido: le quedan N fechas», «En capilla: una amarilla más»).
4. Busca por nombre, número o cédula y filtra con «Todos», «Habilitados», «No habilitados» o «Bajas». Las columnas se ordenan con un toque.
5. Toca un jugador para abrir su ficha ([F-02](#f-02-saber-si-un-jugador-puede-jugar)).

**Alternativas y errores**

- Desde la lista de un equipo salen otros flujos: «Inscribir jugador» ([F-03](#f-03-inscribir-un-jugador)), «Validar lista» y la documentación ([F-04](#f-04-presentar-y-validar-la-documentación)) y «Descargar planilla para firmar».
- Si el equipo del delegado no juega la temporada: «Tu equipo no participa en la …».

**Subflujos:** [S-01 Calcular la habilitación](#s-01-calcular-la-habilitación), [S-02 Mostrar a cada rol lo que puede ver](#s-02-mostrar-a-cada-rol-lo-que-puede-ver), [S-12 Elegir la temporada que se está viendo](#s-12-elegir-la-temporada-que-se-está-viendo)

![Diagrama de flujo: Revisar las listas de buena fe](flujos/diagramas/f-05-listas.svg)

### F-06. Programar o suspender un partido

**Quién:** Cuerpo neutral · **Dónde empieza:** Inicio → tres puntos del partido · **MVP:** Sí · **Historias:** HU-02 (FIX-02), HU-03 (FIX-03)

El cuerpo neutral fija cancha, día y hora de cada partido, o lo suspende. Programar cambia el «próximo partido» de los dos equipos, que es la fecha para la que se calcula la habilitación en el buscador, las listas y la ficha.

**Pasos**

1. En el Inicio, toca los tres puntos del partido («Programar … vs …»). Solo aparecen en partidos sin jugar y en la temporada actual.
2. Para programar: elige «Cancha», «Día» y «Hora» (de 14:00 a 18:00) y toca «Guardar programación». La app valida ([S-05](#s-05-validar-la-programación)) y avisa «Programaste … vs …».
3. Para suspender: toca «Suspender partido» y confirma. El partido queda «Suspendido»: no descuenta fechas de sanción y se puede reprogramar después.

**Alternativas y errores**

- Si falta un dato, la hora está fuera de horario o la cancha ya tiene un partido a esa hora, la alerta «Revisá estos datos» dice qué corregir.
- Un partido jugado no se puede reprogramar ni suspender.

**Subflujos:** [S-05 Validar la programación](#s-05-validar-la-programación)

![Diagrama de flujo: Programar o suspender un partido](flujos/diagramas/f-06-programar.svg)

### F-07. Preparar un partido

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** Tocar un partido en el Inicio: abre el legajo del partido · **MVP:** Sí · **Historias:** HU-27 (LEG-01), HU-31 (LEG-05), HU-41 (HAB-03), HU-43 (HAB-05)

Antes de jugar, el legajo del partido muestra arriba las alertas: quién no está habilitado en cada equipo, si un equipo debe y si hay alguien del cuerpo técnico suspendido. Desde ahí se bajan los papeles ya armados.

**Pasos**

1. Toca el partido en el Inicio. Se abre el legajo, con el enlace «Volver al fixture».
2. La app calcula la habilitación de los dos equipos para el día del partido ([S-01](#s-01-calcular-la-habilitación)) y la muestra según el rol ([S-02](#s-02-mostrar-a-cada-rol-lo-que-puede-ver)).
3. Arriba van las alertas: «{equipo}: N no habilitados» con el motivo de cada uno, «Equipo no habilitado» si hay deuda del equipo, «Cuerpo técnico suspendido» y «A tener en cuenta».
4. El cuerpo neutral toca «Descargar formularios»: un PDF con el formulario arbitral y las dos planillas con la lista de buena fe vigente. El delegado toca «Descargar planilla para firmar» y baja solo la de su equipo.

**Alternativas y errores**

- Si el partido está suspendido, el legajo solo muestra «Partido suspendido».
- El delegado ve el estado de los rivales sin el motivo: «Los motivos los ven su equipo y el cuerpo neutral.»

**Subflujos:** [S-01 Calcular la habilitación](#s-01-calcular-la-habilitación), [S-02 Mostrar a cada rol lo que puede ver](#s-02-mostrar-a-cada-rol-lo-que-puede-ver)

![Diagrama de flujo: Preparar un partido](flujos/diagramas/f-07-preparar-partido.svg)

### F-08. Cargar la planilla de jugadores

**Quién:** Delegado (su equipo) y cuerpo neutral (los dos) · **Dónde empieza:** Legajo del partido → «Cargar planilla de jugadores» · **MVP:** Sí · **Historias:** HU-28 (LEG-02), HU-32 (LEG-06)

Después del partido se marca quién firmó la planilla: quien firma, jugó. Si firmó alguien que no estaba habilitado ese día, la app avisa, pero deja guardar: es la base de una protesta.

**Pasos**

1. En el legajo toca «Cargar planilla de jugadores» (o «Corregir planilla» si ya está). Se puede también con el partido ya jugado.
2. La app muestra la lista de buena fe de ese día con el estado de cada jugador ([S-01](#s-01-calcular-la-habilitación)).
3. Marca a los que firmaron (con el buscador «Buscar por nombre o N°») y completa técnico, ayudante y delegado.
4. Si marca a un no habilitado, la fila dice «Firmó sin estar habilitado: …» y el resumen avisa «Revisá la planilla: si jugaron sin estar habilitados, el rival puede protestar.»
5. Toca «Guardar planilla». La app la guarda (la anterior queda como versión) y avisa «Planilla de … guardada», o «…, con N jugadores no habilitados».

**Alternativas y errores**

- Sin ningún jugador marcado: «Marcá al menos un jugador que firmó la planilla.»

**Subflujos:** [S-01 Calcular la habilitación](#s-01-calcular-la-habilitación)

![Diagrama de flujo: Cargar la planilla de jugadores](flujos/diagramas/f-08-planilla.svg)

### F-09. Cargar el formulario arbitral

**Quién:** Cuerpo neutral · **Dónde empieza:** Legajo del partido → «Cargar formulario arbitral» · **MVP:** Sí · **Historias:** HU-29 (LEG-03), HU-30 (LEG-04), HU-33 (SAN-01), HU-47 (TAB-01), HU-48 (TAB-02)

Se carga la terna, los goles y las tarjetas. El resultado se calcula, no se escribe. Al guardar, la app propone las sanciones que corresponden y, con eso, se actualizan la tabla, los goleadores y la habilitación.

**Pasos**

1. En el legajo toca «Cargar formulario arbitral». Si el partido no tiene día: «Primero hay que programar el partido» ([F-06](#f-06-programar-o-suspender-un-partido)).
2. Completa «Integrante 1/2/3 de la terna» y agrega cada evento con «Agregar gol», «Agregar amarilla» o «Agregar roja»: equipo, jugador (de los que firmaron) y minuto.
3. La app muestra el resultado en vivo: «Resultado: … x – y …».
4. Toca «Guardar formulario arbitral». Si faltan datos, la alerta «Revisá el formulario» dice cuáles.
5. Si las tarjetas generan sanciones, se abre «Revisá las sanciones» ([S-06](#s-06-revisar-las-sanciones-sugeridas)).
6. La app guarda el formulario, deja el partido «Jugado», crea las sanciones aceptadas (cada multa con su cargo) y avisa «Formulario guardado. Se generaron N sanciones…».
7. Si después hay un error, se corrige con «Corregir formulario arbitral» ([S-07](#s-07-corregir-el-formulario-arbitral)).

**Alternativas y errores**

- Faltan datos: «Completá los tres integrantes de la terna.», «Elegí el jugador de cada gol o tarjeta.», «El minuto tiene que ser un número, por ejemplo 23.»
- «Volver al formulario» cierra la revisión de sanciones sin guardar nada.

**Subflujos:** [S-06 Revisar las sanciones sugeridas](#s-06-revisar-las-sanciones-sugeridas), [S-07 Corregir el formulario arbitral](#s-07-corregir-el-formulario-arbitral)

![Diagrama de flujo: Cargar el formulario arbitral](flujos/diagramas/f-09-formulario-arbitral.svg)

### F-10. Sancionar

**Quién:** Cuerpo neutral · **Dónde empieza:** Ficha del jugador → «Sancionar», o Equipos → «Sancionar al equipo» · **MVP:** Sí · **Historias:** HU-34 (SAN-02), HU-35 (SAN-03), HU-36 (SAN-05), HU-37 (SAN-06), HU-38 (SAN-07)

Las sanciones automáticas salen del formulario arbitral ([F-09](#f-09-cargar-el-formulario-arbitral)). Las demás las carga el cuerpo neutral: suspensiones a jugadores en su ficha, y multas o suspensiones al cuerpo técnico en Equipos. La pantalla «Sanciones» es solo de consulta.

**Pasos**

1. A un jugador: en su ficha, «Sancionar» → «Fechas de suspensión», «Motivo», «Artículo (opcional)» y «Partido (opcional)».
2. A un equipo: en Equipos, tres puntos → «Sancionar al equipo» → «Multa al equipo» (descripción, unidad UM, UR o pesos, y monto).
3. Al cuerpo técnico o al delegado: el mismo diálogo → «Suspensión al cuerpo técnico o al delegado» (nombre, rol, fechas y motivo).
4. Toca «Guardar sanción». Una multa genera un cargo al equipo ([S-04](#s-04-generar-un-cargo)), que deja no habilitado a todo el equipo hasta que se pague.
5. Cada partido jugado descuenta una fecha de suspensión ([S-08](#s-08-descontar-las-fechas-de-una-suspensión)).
6. Más tarde se registra el fallo del Tribunal ([S-09](#s-09-registrar-el-fallo-del-tribunal)) o se anula la sanción ([S-11](#s-11-anular-un-registro)).
7. En «Sanciones» se consulta el historial de todas las temporadas, por sanción, por equipo o por jugador, con filtros.

**Alternativas y errores**

- Faltan datos: «Escribí cuántas fechas, por ejemplo 2.», «Escribí la descripción de la multa.», «Escribí el monto, por ejemplo 2.», «Escribí el nombre y el apellido.»
- Una suspensión al cuerpo técnico no inhabilita jugadores: aparece como alerta en el legajo.

**Subflujos:** [S-04 Generar un cargo](#s-04-generar-un-cargo), [S-08 Descontar las fechas de una suspensión](#s-08-descontar-las-fechas-de-una-suspensión), [S-09 Registrar el fallo del Tribunal](#s-09-registrar-el-fallo-del-tribunal), [S-11 Anular un registro](#s-11-anular-un-registro)

![Diagrama de flujo: Sancionar](flujos/diagramas/f-10-sancionar.svg)

### F-11. Llevar la caja

**Quién:** Cuerpo neutral · **Dónde empieza:** «Pagos», vistas «Movimientos» y «Cargos» · **MVP:** Sí · **Historias:** HU-52 (PAG-01), HU-53 (PAG-02), HU-54 (PAG-03), HU-55 (PAG-04), HU-56 (PAG-05)

El tesorero registra lo que entra (cobros) y lo que sale (pagos), y lleva lo que deben los equipos (cargos). Un cobro asociado a un cargo baja la deuda y, con eso, actualiza la habilitación.

**Pasos**

1. Abre «Pagos». En «Movimientos» ve «Cobros», «Pagos» y «Saldo de caja»; en «Cargos», «Por cobrar hoy», los cargos pendientes y los equipos con deuda.
2. Cobro: «Registrar cobro» → equipo y «Qué paga». Si paga un cargo, sigue [S-10](#s-10-cobrar-un-cargo); si no, elige «Otro concepto» y queda en el rubro «Otros cobros».
3. Pago: «Registrar pago» → concepto, «Rubro» (Arbitrajes, Canchas, Premios y trofeos, Administración u Otros gastos), monto y fecha.
4. Cargo a mano: «Cargos» → «Nuevo cargo» → equipo, concepto, unidad (pesos, UM o UR), monto y fecha ([S-04](#s-04-generar-un-cargo)).
5. La app guarda y actualiza los totales: «Registraste un cobro de $X», «Registraste un pago de $X» o «Cargo guardado: … debe …».
6. Si se equivocó, anula el movimiento o el cargo con un motivo ([S-11](#s-11-anular-un-registro)).

**Alternativas y errores**

- Errores del formulario: «Escribí el concepto.», «Escribí un monto, por ejemplo 1.500.», «Revisá la fecha. Usá por ejemplo 1/12/2026.», «Elegí el equipo que debe.»
- Un cobro sin cargo no cambia ninguna deuda.
- Los valores de la UM y la UR se cargan en Temporada ([F-13](#f-13-armar-la-temporada)).

**Subflujos:** [S-04 Generar un cargo](#s-04-generar-un-cargo), [S-10 Cobrar un cargo](#s-10-cobrar-un-cargo), [S-11 Anular un registro](#s-11-anular-un-registro)

![Diagrama de flujo: Llevar la caja](flujos/diagramas/f-11-caja.svg)

### F-12. Consultar las cuentas del equipo

**Quién:** Delegado · **Dónde empieza:** «Mi equipo» → tarjeta «Cuentas del equipo» · **MVP:** Sí · **Historias:** HU-57 (PAG-06), HU-58 (PAG-07)

El delegado ve lo que debe su equipo, lo que ya pagó y, por transparencia, los totales de la caja de la liga por rubro, sin el detalle de cada equipo. Es solo de lectura: los pagos se hacen al cuerpo neutral.

**Pasos**

1. En «Mi equipo» toca la tarjeta «Cuentas del equipo» («Debe $X hoy» o «No debe nada»).
2. En «Mi equipo» ve «Debe hoy», «Ya pagó» y «Cargos pendientes», con la lista de cargos (filtros «Pendientes», «Pagados» y «Todos»). Lo que está en UM o UR se muestra también en pesos de hoy.
3. Si debe, la alerta explica «Lo pendiente cuenta para la habilitación».
4. En «La liga» elige el «Período» (toda la temporada o un mes) y ve cobros, pagos y saldo por rubro, con barras.

**Alternativas y errores**

- Si su equipo no juega la temporada: «Tu equipo no juega esta temporada».

![Diagrama de flujo: Consultar las cuentas del equipo](flujos/diagramas/f-12-cuentas.svg)

### F-13. Armar la temporada

**Quién:** Cuerpo neutral · **Dónde empieza:** «Temporada» · **MVP:** Sí · **Historias:** HU-01 (FIX-01), HU-05 (FIX-04), HU-04 (FIX-05), HU-55 (PAG-04)

Se crea la temporada y se cargan a mano sus ruedas, fechas y partidos: los cruces se sortean fuera del sistema, como hasta ahora. También se ajustan las fechas clave y los valores de la UM y la UR.

**Pasos**

1. Si la temporada no existe, toca «Crear temporada»: «Año», «Traer los equipos de …» y fechas clave propuestas. La app copia los parámetros y los equipos (pendientes de asamblea) y la deja en vista: «Creaste la temporada. Ahora agregale las ruedas.»
2. Si existe, la elige en «Temporada que estás viendo» ([S-12](#s-12-elegir-la-temporada-que-se-está-viendo)).
3. «Agregar rueda»: nombre (Apertura, Clausura, Liguilla) y «Cómo cuenta» (suma en la tabla o va aparte).
4. «Agregar fecha»: número y día previsto (sugiere el siguiente, 7 días después).
5. «Agregar partido»: local y visitante (solo equipos libres en esa fecha) y, si ya se sabe, cancha, día y hora ([S-05](#s-05-validar-la-programación)). «Agregar y cargar otro» sigue con el próximo.
6. Si hace falta, «Editar fechas» (inicio, fin, día de pases, inicio de la Liguilla) y «Cambiar UM y UR» (valor y desde qué día vale).

**Alternativas y errores**

- «{Equipo} ya tiene un partido en esta fecha.», «El local y el visitante tienen que ser equipos distintos.», «La rueda ya tiene una fecha N. Usá otro número.»
- Ruedas, fechas y partidos se quitan desde su formulario ([S-11](#s-11-anular-un-registro)). Lo que ya se jugó o tiene planilla no se cambia ni se quita.
- Las temporadas anteriores son solo de consulta.

**Subflujos:** [S-05 Validar la programación](#s-05-validar-la-programación), [S-11 Anular un registro](#s-11-anular-un-registro), [S-12 Elegir la temporada que se está viendo](#s-12-elegir-la-temporada-que-se-está-viendo)

![Diagrama de flujo: Armar la temporada](flujos/diagramas/f-13-temporada.svg)

### F-14. Gestionar equipos, canchas y usuarios

**Quién:** Cuerpo neutral · **Dónde empieza:** «Equipos y canchas» y «Usuarios» · **MVP:** Sí · **Historias:** HU-08 (EQU-01), HU-10 (EQU-02), HU-11 (EQU-03), HU-09 (ACC-04)

El cuerpo neutral da de alta los equipos de la temporada (nuevos o de otra temporada), las canchas y los usuarios que entran a la app. Nada se borra: un equipo se da de baja y conserva su historia.

**Pasos**

1. Equipos: «Agregar equipo» → «Equipo nuevo» (nombre e iniciales) o uno de otra temporada, y su estado («Activo» o «Pendiente de asamblea»).
2. Canchas: «Agregar cancha» o «Renombrar».
3. Usuarios: «Crear usuario» → «Nombre y apellido», «Rol» y, según el rol, «Equipo» (delegado) o «Cargo» (cuerpo neutral). «Ya puede entrar desde el login de la demo.»
4. La app guarda y avisa: «Agregaste a … a la temporada», «Agregaste la cancha …», «Creaste el usuario de …».
5. Dar de baja un equipo: tres puntos → «Dar de baja» con motivo. No puede inscribir jugadores ni recibir pases; se conservan sus partidos, su lista, sus sanciones y su deuda. Se revierte con «Volver a sumar a la temporada».

**Alternativas y errores**

- Nombre repetido: «Ya hay un equipo que se llama “…”. Usá otro nombre.» (lo mismo con las canchas). Iniciales: «Escribí las iniciales, hasta 4 letras.»
- Desde las opciones del equipo también se edita («Editar datos del equipo») y se sanciona ([F-10](#f-10-sancionar)).

![Diagrama de flujo: Gestionar equipos, canchas y usuarios](flujos/diagramas/f-14-equipos-usuarios.svg)

### F-15. Consultar la tabla y los goleadores

**Quién:** Cualquiera · **Dónde empieza:** «Tabla y goleadores» o, sin sesión, «Tabla» en el sitio público · **MVP:** En parte · **Historias:** HU-47 (TAB-01), HU-48 (TAB-02), HU-49 (TAB-03), HU-50 (TAB-04), HU-76 (PUB-02)

Nada se carga a mano: la tabla, los goleadores y el fair play salen de los partidos jugados y de los formularios arbitrales, y se recalculan cada vez que se abren.

**Pasos**

1. Con sesión abre «Tabla y goleadores»; sin sesión, «Tabla» en el sitio público.
2. La app cuenta los partidos jugados y los eventos de los formularios.
3. Ordena por puntos, diferencia de gol y goles a favor. Es un orden provisorio: el desempate oficial lo define el reglamento (art. 83, C-27).
4. En la app se elige «Temporada» (todas las ruedas, sin la Liguilla) o una rueda, y se ven posiciones (con PG, PE, PP, GF y GC en la computadora), goleadores y fair play.
5. En el sitio público se ven posiciones (PJ, DIF, PTS) y los 10 primeros goleadores.

**Alternativas y errores**

- La temporada que se muestra es la que está en vista ([S-12](#s-12-elegir-la-temporada-que-se-está-viendo)).

**Subflujos:** [S-12 Elegir la temporada que se está viendo](#s-12-elegir-la-temporada-que-se-está-viendo)

![Diagrama de flujo: Consultar la tabla y los goleadores](flujos/diagramas/f-15-tabla.svg)

### F-16. Seguir la liga sin entrar

**Quién:** Hincha (sin sesión) · **Dónde empieza:** Al abrir la app sin sesión · **MVP:** En parte · **Historias:** HU-75 (PUB-01), HU-76 (PUB-02)

Sin entrar se ve el fixture, los resultados, la tabla y las noticias. Nunca se muestran jugadores, listas, habilitaciones, sanciones ni deudas. Todo el sitio queda fuera del MVP, salvo el botón para entrar.

**Pasos**

1. La app muestra «Fixture y resultados»: elige la «Temporada» y ve la «Próxima fecha», los «Últimos resultados» y «Todas las fechas» por rueda.
2. En el menú del sitio puede ir a «Tabla» ([F-15](#f-15-consultar-la-tabla-y-los-goleadores)) o a «Noticias» ([F-17](#f-17-leer-y-publicar-noticias)).
3. Con «Entrar» pasa al login ([F-01](#f-01-entrar-y-moverse-por-la-app)).

**Alternativas y errores**

- Los partidos sin programar dicen «Día, hora y cancha a confirmar». El sitio no abre el legajo.

![Diagrama de flujo: Seguir la liga sin entrar](flujos/diagramas/f-16-sitio-publico.svg)

### F-17. Leer y publicar noticias

**Quién:** Cualquiera lee; el cuerpo neutral publica · **Dónde empieza:** «Noticias» en el menú de la app o del sitio público · **MVP:** No · **Historias:** HU-77 (PUB-03)

Fuera del MVP. Todos leen las mismas noticias, en la app o en el sitio público. El cuerpo neutral publica nuevas, que se ven enseguida en los dos lugares. Las de ejemplo traen una ilustración; las nuevas, todavía no.

**Pasos**

1. Abre «Noticias»: la lista va de la más nueva a la más vieja.
2. Toca una noticia para leerla; «Ver todas las noticias» vuelve a la lista.
3. El cuerpo neutral toca «Publicar noticia» y completa «Título», «Categoría», «Resumen» y «Texto» (una línea en blanco empieza otro párrafo).
4. La app la publica con la fecha de hoy, primera en la lista: «Publicaste «…». Ya se ve en el sitio público.»

**Alternativas y errores**

- «Escribí el título.», «Elegí la categoría.», «Escribí el resumen: es lo que se ve en la lista.», «Escribí el texto de la noticia.» El título admite hasta 120 caracteres y el resumen hasta 200.
- No se pueden editar ni borrar, ni subir una imagen.

![Diagrama de flujo: Leer y publicar noticias](flujos/diagramas/f-17-noticias.svg)

### F-18. Registrar un pase

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** «Pases» (la ruta existe, pero está fuera del menú) · **MVP:** No · **Historias:** HU-22 (PAS-01), HU-23 (PAS-02), HU-24 (PAS-03), HU-25 (PAS-04)

Fuera del MVP: en la primera temporada no hay de dónde pasar. Cambia a un jugador de equipo entre temporadas o el día de pases. El pase se aplica al guardarlo, sin un paso de aprobación (también cuando lo «solicita» el delegado).

**Pasos**

1. El cuerpo neutral toca «Registrar pase»: fecha, jugador, equipo de destino y montos. El delegado toca «Solicitar pase»: el destino es su equipo y la fecha es hoy.
2. La app revisa el período: antes del inicio de la temporada es «entre temporadas»; el día de pases (01/08 en la demo), «día de pases»; fuera de eso, cerrado.
3. Revisa las reglas: que no esté ya en ese equipo, que no esté descartado, que el día de pases sea libre y el equipo no haya sumado 3, los cupos y que el destino no esté de baja.
4. Si pasa, inscribe al jugador en el destino (conserva la cédula y la foto validadas; pide de nuevo la firma), genera los cargos ([S-04](#s-04-generar-un-cargo)) y da de baja la inscripción de origen («Baja por pase»).
5. «Pase registrado. Se generó lo que hay que pagar; falta la firma en el nuevo equipo.»

**Alternativas y errores**

- «No es período de pases.», «El jugador ya está en la lista de buena fe de ese equipo.», «Está descartado por jugar en la liga oficial…», «El equipo ya sumó 3 jugadores el día de pases, que es el máximo.»
- El cuerpo neutral puede anular un pase desde «Ver detalle» ([S-11](#s-11-anular-un-registro)): se anulan el pase, la inscripción de destino y sus cargos, y se restaura la de origen.

**Subflujos:** [S-04 Generar un cargo](#s-04-generar-un-cargo), [S-11 Anular un registro](#s-11-anular-un-registro)

![Diagrama de flujo: Registrar un pase](flujos/diagramas/f-18-pase.svg)

### F-19. Consultar el estatuto y el reglamento

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** «Documentos» · **MVP:** No · **Historias:** HU-71 (HIS-03)

Fuera del MVP. Los dos roles abren o descargan el estatuto y el reglamento vigentes en PDF, sin pedirlos a la liga.

**Pasos**

1. Abre «Documentos»: las fichas «Estatuto general» y «Reglamento general», con su descripción y vigencia.
2. Toca «Abrir PDF» (se abre en otra pestaña) o «Descargar».

**Alternativas y errores**

- Si falta el archivo: «Todavía no está disponible». Los PDF no se suben desde la app.

![Diagrama de flujo: Consultar el estatuto y el reglamento](flujos/diagramas/f-19-documentos.svg)

## Subflujos

### S-01. Calcular la habilitación

**Quién:** Sistema · **Dónde empieza:** Cada vez que se muestra el estado de un jugador · **MVP:** Sí · **Historias:** HU-40 (HAB-02), HU-42 (HAB-04), HU-43 (HAB-05), HU-35 (SAN-03)

**Se usa en:** [F-02 Saber si un jugador puede jugar](#f-02-saber-si-un-jugador-puede-jugar), [F-04 Presentar y validar la documentación](#f-04-presentar-y-validar-la-documentación), [F-05 Revisar las listas de buena fe](#f-05-revisar-las-listas-de-buena-fe), [F-07 Preparar un partido](#f-07-preparar-un-partido), [F-08 Cargar la planilla de jugadores](#f-08-cargar-la-planilla-de-jugadores)

Aplica la [regla de habilitación](03-ingenieria-de-requisitos.md#regla-de-habilitación) para una fecha. Junta todos los motivos, salvo que el jugador no esté en la lista: ahí corta. Nada queda guardado: se calcula cada vez, así que un cobro o una validación se ven enseguida.

**Pasos**

1. Elige la fecha: el día que se consulta, o el del próximo partido programado del equipo, o hoy si no tiene.
2. Si no está en la lista de buena fe ese día: «No está en la lista de buena fe del equipo.» y termina.
3. Revisa si se inscribió después, si se dio de baja, si tiene pena en otra liga y si está descartado («Descartado: jugó en la liga oficial esta temporada.»).
4. Revisa la documentación validada antes de esa fecha: «Falta validar la cédula vigente.», «Falta la foto.», «Falta la firma.»
5. Revisa las suspensiones con fechas pendientes ([S-08](#s-08-descontar-las-fechas-de-una-suspensión)): «Sanción: le quedan N fechas de M.»
6. Revisa la deuda a esa fecha: «Debe inscripción ($ 450).» y «El equipo tiene deuda: …».
7. Sin motivos, «Habilitado»; con alguno, «No habilitado» con todos. Agrega los avisos, que no inhabilitan: «Tiene N amarillas: una más y suspende.», «Cumple su última fecha de sanción en este partido.»

**Subflujos:** [S-08 Descontar las fechas de una suspensión](#s-08-descontar-las-fechas-de-una-suspensión)

![Diagrama de flujo: Calcular la habilitación](flujos/diagramas/s-01-habilitacion.svg)

### S-02. Mostrar a cada rol lo que puede ver

**Quién:** Sistema · **Dónde empieza:** Antes de mostrar los datos de un jugador o de un equipo · **MVP:** Sí · **Historias:** HU-16 (ACC-02), HU-39 (HAB-01)

**Se usa en:** [F-02 Saber si un jugador puede jugar](#f-02-saber-si-un-jugador-puede-jugar), [F-05 Revisar las listas de buena fe](#f-05-revisar-las-listas-de-buena-fe), [F-07 Preparar un partido](#f-07-preparar-un-partido)

La liga pidió restringir los datos personales (Ley 18.331). Las sanciones son públicas, pero los motivos de habilitación, la cédula y la deuda solo los ven el equipo del jugador y el cuerpo neutral. Los permisos están en un solo lugar (`core/auth/permisos.js`).

**Pasos**

1. Si quien mira es del cuerpo neutral, ve todo.
2. Si es delegado y el jugador es de su equipo, ve todo lo de su equipo.
3. Si es delegado de otro equipo, ve nombre, número, «Habilitado» o «No habilitado» y las sanciones vigentes.
4. La app oculta los motivos («Los motivos los ven su equipo y el cuerpo neutral.»), la cédula, la deuda y los avisos de «en capilla».

![Diagrama de flujo: Mostrar a cada rol lo que puede ver](flujos/diagramas/s-02-que-ve-cada-rol.svg)

### S-03. Validar una inscripción

**Quién:** Sistema · **Dónde empieza:** Al tocar «Inscribir jugador» · **MVP:** En parte · **Historias:** HU-12 (LBF-01), HU-18 (LBF-02)

**Se usa en:** [F-03 Inscribir un jugador](#f-03-inscribir-un-jugador)

Antes de guardar una inscripción, la app revisa las reglas en orden y frena en la primera que no se cumple, con un mensaje que dice qué pasó y cómo seguir.

**Pasos**

1. El equipo no está de baja: «El equipo está de baja en la temporada: no puede inscribir jugadores.»
2. La cédula es válida (dígito verificador): «La cédula no es válida. Revisá el dígito verificador.»
3. Todavía no empezó la Liguilla: «Las inscripciones cerraron el dd/mm/aaaa, al empezar la Liguilla.»
4. La pena en otra liga es menor a 10 partidos: «Tiene una pena de N partidos: con 10 o más no se puede inscribir.»
5. Hay lugar en el cupo (3 de Primera, más 1 si el equipo es nuevo; 3 de Oriundo; 3 de Juvenil, con fecha de nacimiento): «El equipo ya usó sus 3 lugares de Primera.»
6. No está en la lista de otro equipo esta temporada: «Ya está en la lista de buena fe de un equipo esta temporada. Para cambiar de equipo, hacé un pase.»

![Diagrama de flujo: Validar una inscripción](flujos/diagramas/s-03-validar-inscripcion.svg)

### S-04. Generar un cargo

**Quién:** Sistema · **Dónde empieza:** Al guardar una inscripción, un pase, una multa o un cargo a mano · **MVP:** Sí · **Historias:** HU-52 (PAG-01), HU-43 (HAB-05)

**Se usa en:** [F-03 Inscribir un jugador](#f-03-inscribir-un-jugador), [F-10 Sancionar](#f-10-sancionar), [F-11 Llevar la caja](#f-11-llevar-la-caja), [F-18 Registrar un pase](#f-18-registrar-un-pase)

Todo lo que alguien le debe a la liga es un cargo, y los cargos con saldo frenan la habilitación. Un cargo de un jugador frena solo a ese jugador; uno del equipo frena a todo el equipo.

**Pasos**

1. Si el monto es 0, no se genera nada.
2. Inscripción y pase: cargo del jugador, ligado a su inscripción.
3. Multa (del formulario arbitral o de Equipos) y cargo a mano: cargo del equipo (TODO C-15: falta confirmar si toda deuda del equipo inhabilita a todos).
4. Se guarda en pesos, UM o UR, con el saldo completo. En UM o UR se cobra al valor del día del pago.
5. Aparece en «Pagos» → «Cargos» y en las cuentas del equipo, y cuenta para la habilitación hasta que se pague ([S-10](#s-10-cobrar-un-cargo)) o se anule.

![Diagrama de flujo: Generar un cargo](flujos/diagramas/s-04-generar-cargo.svg)

### S-05. Validar la programación

**Quién:** Sistema · **Dónde empieza:** Al guardar la cancha, el día y la hora de un partido · **MVP:** Sí · **Historias:** HU-02 (FIX-02)

**Se usa en:** [F-06 Programar o suspender un partido](#f-06-programar-o-suspender-un-partido), [F-13 Armar la temporada](#f-13-armar-la-temporada)

Se usa al programar desde el Inicio y al agregar o editar un partido en Temporada. Revisa en orden y junta los errores en la alerta «Revisá estos datos».

**Pasos**

1. El partido no se jugó: «El partido ya se jugó: no se puede reprogramar.»
2. Están la cancha, el día y la hora: «Elegí una cancha.», «Elegí el día.», «Completá la hora.»
3. La hora está entre las 14:00 y las 18:00 (las 18:00 en punto no): «Los partidos se juegan entre las 14:00 y las 18:00.»
4. La cancha no tiene otro partido ese día a la misma hora (sin contar los suspendidos): «{Cancha} ya tiene un partido a las HH:MM ese día.»

**Alternativas y errores**

- La app no controla que un equipo juegue dos veces el mismo día.

![Diagrama de flujo: Validar la programación](flujos/diagramas/s-05-validar-programacion.svg)

### S-06. Revisar las sanciones sugeridas

**Quién:** Cuerpo neutral y sistema · **Dónde empieza:** Al guardar el formulario arbitral, si las tarjetas generan sanciones · **MVP:** Sí · **Historias:** HU-33 (SAN-01)

**Se usa en:** [F-09 Cargar el formulario arbitral](#f-09-cargar-el-formulario-arbitral)

La app propone las sanciones que salen del estatuto (art. 70 y 71) y el cuerpo neutral decide: confirma, cambia o descarta cada una. La Liguilla cuenta aparte.

**Pasos**

1. La app cuenta las tarjetas de la misma competencia y propone: por cada roja, 1 fecha «hasta el fallo del Tribunal de Penas»; cada 5 amarillas (2 en la Liguilla), 1 fecha; cada 5 expulsados del equipo (3 en la Liguilla), una multa de 2 UM que se duplica si reincide.
2. Se abre «Revisá las sanciones» con cada sanción tildada.
3. Para confirmar, la deja tildada; para cambiar, edita «Fechas de suspensión» o «Monto (UM)»; para descartar, la destilda.
4. Toca «Guardar formulario». Si una fecha es menor a 1 o un monto no es mayor que 0, la app pide revisarlo.
5. La app crea las sanciones tildadas; cada multa genera su cargo ([S-04](#s-04-generar-un-cargo)).

**Alternativas y errores**

- «Volver al formulario» cierra la revisión sin guardar nada.

**Subflujos:** [S-04 Generar un cargo](#s-04-generar-un-cargo)

![Diagrama de flujo: Revisar las sanciones sugeridas](flujos/diagramas/s-06-revisar-sanciones.svg)

### S-07. Corregir el formulario arbitral

**Quién:** Cuerpo neutral · **Dónde empieza:** Legajo del partido → «Corregir formulario arbitral» · **MVP:** Sí · **Historias:** HU-30 (LEG-04)

**Se usa en:** [F-09 Cargar el formulario arbitral](#f-09-cargar-el-formulario-arbitral)

Un error en el formulario cambia el resultado, la tabla, los goleadores y las sanciones. Corregirlo recalcula todo y deja guardada la versión anterior. Las sanciones que no cambian se conservan.

**Pasos**

1. Toca «Corregir formulario arbitral». Se abre el formulario cargado con el aviso «Estás corrigiendo un formulario ya guardado».
2. Cambia la terna, los goles o las tarjetas y toca «Guardar corrección». Pasa de nuevo por la revisión de sanciones ([S-06](#s-06-revisar-las-sanciones-sugeridas)).
3. La app guarda la versión anterior y recalcula el resultado.
4. Compara cada sanción automática: si es igual, la conserva; si cambió o ya no corresponde, la anula («Se corrigió el formulario arbitral») y crea la nueva. Las que tienen fallo del Tribunal se conservan siempre; las cargadas a mano no se tocan.
5. Anular una multa anula también su cargo. Se recalculan la tabla, los goleadores y la habilitación.
6. «Corregiste el formulario. Sanciones nuevas: …; anuladas: ….»

**Subflujos:** [S-06 Revisar las sanciones sugeridas](#s-06-revisar-las-sanciones-sugeridas)

![Diagrama de flujo: Corregir el formulario arbitral](flujos/diagramas/s-07-corregir-formulario.svg)

### S-08. Descontar las fechas de una suspensión

**Quién:** Sistema · **Dónde empieza:** Al calcular la habilitación o mostrar una sanción · **MVP:** Sí · **Historias:** HU-35 (SAN-03)

**Se usa en:** [F-10 Sancionar](#f-10-sancionar)

No hay un proceso que corra cada semana: las fechas pendientes se calculan cada vez. Cada partido jugado del equipo después de la sanción descuenta una fecha; los suspendidos y las fechas libres no cuentan (TODO C-12: falta confirmar si lo pendiente pasa a la temporada siguiente).

**Pasos**

1. Toma los partidos del equipo posteriores a la sanción y anteriores a la fecha consultada.
2. Por cada partido jugado, descuenta una fecha. Un partido suspendido o una fecha libre no cuentan.
3. Si le quedan fechas, la sanción está vigente («le quedan N fechas») y el jugador no está habilitado.
4. Si no le quedan, la sanción queda cumplida. En el partido en que cumple la última, la app avisa «Cumple su última fecha de sanción en este partido.»

![Diagrama de flujo: Descontar las fechas de una suspensión](flujos/diagramas/s-08-descontar-fechas.svg)

### S-09. Registrar el fallo del Tribunal

**Quién:** Cuerpo neutral · **Dónde empieza:** Ficha del jugador → «Sanciones» → «Fallo del Tribunal o anular» · **MVP:** Sí · **Historias:** HU-34 (SAN-02)

**Se usa en:** [F-10 Sancionar](#f-10-sancionar)

Una roja suspende por 1 fecha hasta que falla el Tribunal de Penas. Cuando llega el fallo, el cuerpo neutral lo registra y reemplaza las fechas. Mientras tanto, la lista y el historial dicen «falta el fallo del Tribunal».

**Pasos**

1. En la ficha del jugador, chip «Sanciones» → tres puntos «Fallo del Tribunal o anular».
2. Escribe las «Fechas que fijó el Tribunal de Penas», el «Motivo» y el «Artículo (opcional)».
3. Toca «Guardar fallo». La app reemplaza las fechas, guarda el día del fallo y agrega a las observaciones «Fallo del Tribunal de Penas del dd/mm/aaaa: de X a Y fechas.»
4. La habilitación se recalcula con las fechas nuevas: «Guardaste el fallo: N fechas de suspensión.»

![Diagrama de flujo: Registrar el fallo del Tribunal](flujos/diagramas/s-09-fallo-tribunal.svg)

### S-10. Cobrar un cargo

**Quién:** Cuerpo neutral · **Dónde empieza:** «Registrar cobro» en Pagos, o desde el detalle de un cargo pendiente · **MVP:** Sí · **Historias:** HU-53 (PAG-02), HU-55 (PAG-04), HU-43 (HAB-05)

**Se usa en:** [F-11 Llevar la caja](#f-11-llevar-la-caja)

Cobrar un cargo baja la deuda y, con eso, actualiza la habilitación desde la fecha del cobro. Se puede pagar en partes. Lo que está en UM o UR se convierte con el valor del día del pago.

**Pasos**

1. Abre «Registrar cobro» (o «Registrar cobro» en el detalle del cargo, que ya trae el equipo y el cargo).
2. Elige el equipo y, en «Qué paga», el cargo (los del equipo y los de sus jugadores). La app completa el concepto y el saldo en pesos de hoy.
3. Ajusta el monto (puede ser un pago parcial) y la fecha, y toca «Guardar cobro».
4. La app valida: «El pago supera el saldo pendiente del cargo. Revisá el monto.», «El pago no puede ser anterior al cargo.», «No hay valor de la UM para esa fecha. Cargalo en Temporada.»
5. Si el cargo es en UM o UR, lo convierte con el valor de ese día.
6. Guarda el cobro con el rubro que corresponde al cargo (Inscripciones, Pases, Multas…) y actualiza el saldo.
7. Si cubre todo, el cargo queda «Pagado» y deja de frenar la habilitación; si no, queda con saldo.

![Diagrama de flujo: Cobrar un cargo](flujos/diagramas/s-10-cobrar-cargo.svg)

### S-11. Anular un registro

**Quién:** Cuerpo neutral · **Dónde empieza:** El detalle de una sanción, un cargo, un movimiento, un pase o un elemento del fixture · **MVP:** Sí · **Historias:** HU-37 (SAN-06), HU-56 (PAG-05), HU-24 (PAS-03)

**Se usa en:** [F-10 Sancionar](#f-10-sancionar), [F-11 Llevar la caja](#f-11-llevar-la-caja), [F-13 Armar la temporada](#f-13-armar-la-temporada), [F-18 Registrar un pase](#f-18-registrar-un-pase)

Nada se borra: lo que se cargó por error se anula, con motivo, responsable y fecha, y queda en el historial. Anular algo anula también lo que depende de eso.

**Pasos**

1. Abre el detalle y toca «Anular …» (sanción, cargo, movimiento o pase) o «Quitar …» (rueda, fecha o partido). Escribe el motivo.
2. La app revisa si se puede: un cargo con cobros, un partido jugado o con planilla, o un pase con otro pase posterior no se anulan, y explica por qué.
3. Pide confirmar («¿Anular la sanción?», «¿Anular este cargo?», «¿Anular este movimiento?», «¿Anular el pase?»).
4. Lo marca anulado y anula lo que depende: el cargo de una multa; la inscripción de destino y los cargos de un pase. Anular un cobro devuelve la deuda.
5. Deja de contar en la habilitación, la tabla y los totales: «La sanción quedó anulada.», «El cargo quedó anulado.», «El movimiento quedó anulado.»

![Diagrama de flujo: Anular un registro](flujos/diagramas/s-11-anular.svg)

### S-12. Elegir la temporada que se está viendo

**Quién:** Cuerpo neutral · **Dónde empieza:** Temporada → «Temporada que estás viendo» · **MVP:** Sí · **Historias:** HU-04 (FIX-05)

**Se usa en:** [F-05 Revisar las listas de buena fe](#f-05-revisar-las-listas-de-buena-fe), [F-13 Armar la temporada](#f-13-armar-la-temporada), [F-15 Consultar la tabla y los goleadores](#f-15-consultar-la-tabla-y-los-goleadores)

Para consultar temporadas anteriores sin cambiar de pantalla. La temporada elegida vale para Inicio, Listas, Tabla y Equipos hasta recargar la página; Pagos, Sanciones y el buscador siguen en la actual.

**Pasos**

1. En Temporada elige otra en «Temporada que estás viendo».
2. La app la deja en vista. Si es anterior a la actual, queda solo para consultar: se ocultan inscribir, programar, cargar planillas y formularios, y validar.
3. Inicio, Listas, Tabla y Equipos muestran esa temporada con el aviso «Estás viendo la …».
4. «Volver a la actual» deja todo como antes.

![Diagrama de flujo: Elegir la temporada que se está viendo](flujos/diagramas/s-12-temporada-en-vista.svg)
