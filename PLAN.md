# Plan de la demo: gestión de la Liga Salteña de Fútbol Comercial

> **Estado:** borrador para discusión del equipo. Están armadas las **iteraciones 0, 1, 2 y 3** (base, temporada, fixture, equipos, usuarios, lista de buena fe, legajo del partido, tabla, sanciones, habilitaciones, pases, contabilidad e historial del jugador). Falta la 4 (inicio por rol y pulido).
> Fuentes: reunión interna, [notas de la entrevista del 02/12/2026](docs/reuniones/2026-12-02-entrevista-1.md) y [relevamiento de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md).
> Para opinar, abrí un issue o una PR que modifique este archivo. Si cambiás el alcance o una suposición, actualizá también la tabla de pendientes.

---

## ⚠️ Pendiente de confirmar

Todo lo que no está confirmado se **supone** para poder avanzar con la demo. En el código, cada suposición se marca con `// TODO(C-xx)` usando el ID de esta tabla.

**Estados:** ✅ aclarado en la entrevista (igual conviene validarlo) · 🟡 sabemos una parte · ⏳ sin información.

| ID | Tema | Lo que sabemos | Qué suponemos para la demo | Confirma | Estado |
|---|---|---|---|---|---|
| C-01 | Formato de la temporada | La temporada descrita va de abril a mediados de diciembre y tuvo 22 fechas regulares. Se mencionan Apertura (primeras 11 fechas), Clausura, acumulado y Liguilla. | La demo usa dos ruedas todos contra todos y Liguilla aparte. Confirmar cómo se corresponden los torneos con las ruedas y cómo se clasifica a la Liguilla. | Cliente | 🟡 |
| C-02 | Fixture | En el lanzamiento se sortean las posiciones del 1 al 12; los cruces ya están planificados por posición. Cada semana se sortea cancha, día y horario (de 14:00 a 18:00). | El cuerpo neutral carga el sorteo de posiciones y la app genera los cruces con una plantilla estándar. Cancha y horario se cargan a mano cada semana. **Falta la plantilla de cruces que usan.** La pieza "Fixture Temporada 2026" muestra las fechas 1 a 4; con el fixture completo podemos deducir la plantilla. | Cliente | 🟡 |
| C-03 | Datos del jugador | Nombre, cédula, equipo, número en la lista de buena fe, cupo y foto. | Además, **fecha de nacimiento**, necesaria para el cupo Juvenil. ¿Teléfono? ¿Dirección? | Cliente | 🟡 |
| C-04 | Cupos | Primera se vincula a haber jugado el año anterior en una liga oficial o afiliada a OFI. Juvenil se vincula a menores de 18 del ámbito juvenil de la Liga Salteña. Para Oriundo, las notas dicen las tres últimas temporadas y el ejemplo apunta a haber jugado dentro de ese período. | Registrar el cupo declarado. Confirmar definiciones, continuidad exigida, edad de corte, compatibilidad y límites por lista o partido. | Cliente | 🟡 |
| C-05 | Número de lista y N° LSF | En la lista de buena fe se asigna un número a cada jugador. | Suponemos que el "N° LSF" es ese número de lista. ¿Es así? ¿Se mantiene entre temporadas? | Cliente | ⏳ |
| C-06 | Regla de habilitación | La Liga necesita saber si el jugador puede disputar un partido concreto y por qué. En la lista de buena fe se registra la fecha de habilitación. | Aplicar las condiciones provisionales de la [regla de habilitación](#regla-de-habilitación) a la fecha del partido. Confirmar el efecto de cada condición y de las correcciones posteriores. | Cliente | 🟡 |
| C-07 | Documentación | El delegado reúne y presenta a la liga la cédula vigente al inscribir, una foto para el carné y la firma del jugador; el cuerpo neutral las valida. Según el relato, el vencimiento posterior de la cédula no impide jugar en el procedimiento actual. | En la demo el delegado registra la entrega con checks y el cuerpo neutral revisa cada jugador o usa «Validar lista». Los faltantes siguen pendientes y se conservan las validaciones previas. Adjuntar archivos queda fuera del MVP. En un pase se mantienen cédula y foto ya validadas y se pide una nueva firma. Confirmar el carné como requisito y los controles que se repiten con el pase. | Cliente | 🟡 |
| C-08 | Pases y participación externa | El delegado tramita el pase. Se menciona una ventana de un día entre ruedas y que disputar un partido de liga oficial impide volver en esa temporada. | Configurar el día de pases y registrar manualmente la verificación externa. Confirmar las excepciones, la evidencia admitida y el acceso institucional a la fuente externa. | Cliente | 🟡 |
| C-09 | Plazos de inscripción | La lista inicial se entrega antes del inicio. La entrevista describe altas individuales ante Secretaría con firma y pago hasta la reunión entre las fechas 21 y 22. Las notas sitúan el cierre al inicio de la Liguilla. | Parametrizar por separado la entrega de la lista y el cierre de altas. Confirmar la fecha límite, excepciones y quién autoriza el trámite tardío. | Cliente | 🟡 |
| C-10 | Tipos de sanción y pena externa | Se mencionan suspensiones por fechas, multas de equipo y un límite de más de diez partidos de sanción externa para poder inscribir a un jugador. | Usar una marca manual de impedimento externo en la demo. Confirmar umbral, alcance y prueba admitida, y distinguir la sanción deportiva de la económica. | Reglamento | 🟡 |
| C-11 | Acumulación de amarillas y expulsiones | **Estatuto, art. 70 a 72:** 5 amarillas suspenden 1 partido en forma automática; la roja vuelve a cero la cuenta de amarillas y su pena la fija el Tribunal de Penas; en la Liguilla suspenden 2 amarillas. Con 5 o más expulsados o denunciados en un partido, el equipo queda observado y, si reincide, pierde 3 puntos. La planilla de control 2026 aplica las mismas reglas. | La demo aplica esas reglas con parámetros de la temporada. La roja deja una pena automática (1 fecha) hasta que se carga el fallo del Tribunal, con artículo y motivo. Se puede suspender al cuerpo técnico y al delegado. Queda por confirmar si en la Liguilla también reinicia la roja y si para el equipo observado cuentan los expulsados del cuerpo técnico, que el formulario arbitral no registra. | Estatuto | ✅ |
| C-12 | Cumplimiento y arrastre de sanción | Se mostró un caso de suspensión con fechas pendientes que pasan a la temporada siguiente. El estatuto (art. 71) dice que las penas por expulsión son automáticas, se empiezan a cumplir enseguida y no se pueden levantar pagando. La planilla de control cuenta jornadas del torneo, y las sanciones siguen en la Liguilla. | Para la demo, contar partidos disputados por el equipo. Confirmar el cómputo de aplazados, libres y pases, y cómo se traslada el saldo. | Reglamento | 🟡 |
| C-13 | Formularios y cierre de partido | Hay dos planillas de jugadores, una por equipo, y un formulario arbitral. La firma del jugador acredita participación en el procedimiento actual. | El delegado carga la planilla de su equipo y el cuerpo neutral el formulario arbitral. Confirmar las firmas de cada documento, quién valida, corrige y publica, y cómo se resuelven discrepancias. | Cliente | 🟡 |
| C-14 | Montos y vigencias | Se citan $450 de inscripción y una UM de $1.800. La entrevista cita otros $450 por el pase; las notas consignan $1.800 de pase. También se cobran confirmación y derecho de protesta. El estatuto fija: afiliación del equipo, 1 UM (art. 5); equipo nuevo, 5 UM (art. 6); recargo del 25 % fuera de plazo (art. 7); derecho de protesta, 1 UM, que se devuelve si prospera (art. 74); multas tipificadas del art. 72. | Configurar los montos de la demo por temporada. El derecho de protesta y las multas del art. 72 ya salen del estatuto. En la demo el cargo de pase reemplaza al de inscripción en destino, pendiente de confirmar. Pedir la tabla oficial para validar el pase, la diferencia entre UM y UR y el resto de los importes. | Cliente | 🟡 |
| C-15 | Deuda y habilitación | La deuda de un club se menciona como infracción que puede impedir jugar o motivar una protesta. Una multa impaga puede impedir que se le fije fecha. La planilla de control 2026 registra partidos "no fijados" por deuda, ganados 3 a 0 por el rival. El estatuto (art. 13) suspende la afiliación del equipo con deudas. | Aplicar provisionalmente deuda del club y deuda personal de inscripción o pase en la demo. Confirmar conceptos, vencimiento, pagos parciales y quién aplica o levanta cada impedimento. | Cliente | 🟡 |
| C-16 | Lista de buena fe | Es la **lista anual de jugadores** de cada equipo (número, nombre, cédula). El delegado carga los jugadores, genera y entrega la lista y gestiona documentos y pagos con la liga. La liga prácticamente no interactúa con los jugadores. **No es por partido.** | Botón «Validar lista» del cuerpo neutral; el estado se actualiza según la documentación validada de las inscripciones activas. | Cliente (aclaración del 03/12/2026) | ✅ |
| C-17 | Formularios del delegado | Lista de buena fe, planilla de partido, pases y protestas o descargos. | Para el MVP: lista de buena fe, planilla de partido y pases. | Cliente | 🟡 |
| C-18 | Qué ve cada delegado | Los datos personales son restringidos. Se plantea consultar cierta información deportiva de otros equipos. | Para el rival, mostrar solo nombre, número y estado de habilitación. Reservar datos personales y motivos de deuda o documentación al cuerpo neutral y, en lo que esté autorizado, al propio club. | Cliente | 🟡 |
| C-19 | Multas por rojas | **Estatuto, art. 70 d y e:** cada 5 expulsados del equipo en el campeonato acumulado, multa de 2 UM, que se duplica en cada reincidencia. En la Liguilla se cuenta de cero: cada 3 expulsados, 2 UM, y se duplica. Se paga en la sesión siguiente. | Implementado con parámetros de la temporada. | Estatuto | ✅ |
| C-20 | Protestas | Se citan la siguiente reunión como plazo de presentación, arancel, escrito y pruebas, aviso al denunciado, 48 h de descargo, fallo arbitral y devolución si prospera. El estatuto (art. 73 a 75) lo confirma: protesta al terminar el partido, escrito hasta la segunda sesión, 1 UM, 48 h de descargo, y el Tribunal Arbitral falla en 14 días con fallo inapelable (art. 40 y 42). | Flujo completo fuera del MVP (D-04). Confirmar cómo se cuentan los plazos, ausencia de descargo, aplazamientos, firmeza del fallo y efecto sobre puntos, marcador y devolución. | Cliente | 🟡 |
| C-21 | Transparencia económica | Los equipos quieren saber cuánto se gasta y en qué. Los delegados solicitan los movimientos de tesorería a Secretaría o Tesorería. | Para la demo, el delegado consulta la deuda de su equipo. Confirmar si en el sistema también accede a un balance, resumen de gastos o recibos propios. | Cliente | 🟡 |
| C-22 | Archivo histórico | Se mencionan unos tres años de registros mantenidos y, por separado, que el escaneo en Drive comenzó hace unos cinco años. | Inventariar cobertura y estado por fuente. La demo conserva anulaciones. Confirmar el historial que se migra, la custodia y la retención de documentos personales. | Cliente | 🟡 |
| C-23 | Equipos nuevos | Presentan escudo, contactos y autoridades, y se aprueban por mayoría simple según la entrevista. Se cita un cargo de cuatro unidades, con denominación por confirmar. El estatuto (art. 6) dice 5 UM para un nuevo afiliado, pero la demo usa 4 UR: hay que confirmarlo. | Registrar en la demo el estado pendiente de asamblea. Confirmar unidad, cobro y acta. El flujo completo queda fuera del MVP. | Cliente | 🟡 |
| C-24 | Logo y colores | Hay piezas de redes: logo blanco sobre naranja, versión circular naranja, y fixture y tabla sobre azul profundo. | Naranja `#FF6600` (medido sobre la imagen del logo) y azul `#0B2A7A` (a ojo). Hay un logo SVG **provisorio** recreado en `docs/branding/provisorio/`. Ver la identidad visual en AGENTS.md. **Falta el logo vectorial oficial, los códigos de color exactos y la tipografía del logotipo.** ¿Hay escudos de los 12 equipos en buena calidad? | Cliente | 🟡 |
| C-25 | Planillas actuales | Se mostraron planillas de buena fe, participación, tarjetas, sanciones y tablas. Se recibió la planilla de control 2026, ya anonimizada y [analizada](docs/planillas/2026-12-04-planilla-control-2026.md). Muestra la práctica actual en amarillas (la roja reinicia la cuenta), rojas y cumplimiento, no fijación por deuda, protestas, Liguilla y Copa de Plata. | Usar datos ficticios. Pedir exportaciones anonimizadas y conciliar identificadores, cantidades y faltantes antes de planificar la importación. | Cliente | 🟡 |
| C-26 | Normativa y vigencia | El estatuto está por encima del reglamento. Las notas atribuyen al reglamento la versión 2026 y la transcripción contiene referencias ambiguas a 2016 y 2020. Se recibió el estatuto vigente (última actualización: agosto de 2025). Para las penas remite al Código de Penas de OFI (art. 70). | Las reglas de sanciones y multas de la demo salen del estatuto, como parámetros de la temporada. Faltan el reglamento general y el Código de Penas que aplica el Tribunal. | Cliente | 🟡 |
| C-27 | Posiciones y estadísticas | Las planillas derivan las tablas del resultado. Se describen discrepancias entre el control interno y las cifras publicadas. | Derivar tabla y goleadores de los mismos registros del partido. Para la demo: victoria 3 puntos, empate 1 y desempate por puntos, diferencia de gol y goles a favor. Confirmar puntuación, desempates, fair play, resultado provisional o firme y recálculo tras correcciones y fallos. | Cliente y reglamento | 🟡 |

### Próxima entrevista

Usá las [20 preguntas y los casos para validar](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#próxima-entrevista) como guía. Al registrar una respuesta, anotá el documento o el caso que la respalda en la fila correspondiente.

| Tema | Preguntas | Pendientes del plan |
|---|---|---|
| Normativa, inscripción y pases | P01–P05 | C-03 a C-10, C-14 a C-16 y C-26 |
| Partido, disciplina, estadísticas y permisos | P06–P10 | C-01, C-11 a C-13, C-17, C-18 y C-27 |
| Ingreso de clubes, programación, protestas y tesorería | P11–P16 | C-02, C-14, C-15, C-19 a C-21, C-23 y D-04 |
| Publicación, datos, operación y validación | P17–P20 | C-05, C-18, C-22, C-25, D-01 y D-03 |

### Documentos que faltan

Se suben a [`docs/`](docs/README.md):

- [ ] Reglamento oficial vigente y versiones históricas aplicables, con fecha de vigencia → `docs/reglamento/` (C-26)
- [x] Estatuto oficial vigente (C-26). Recibido el 04/12/2026: [docs/estatuto/estatuto-lsfc.md](docs/estatuto/estatuto-lsfc.md), transcripto e indexado. El .docx original está en `docs/_privado/`.
- [x] Planillas actuales del Excel → `docs/planillas/` (**anonimizadas**). Se recibió la planilla de control 2026: [análisis](docs/planillas/2026-12-04-planilla-control-2026.md).
- [ ] Ejemplos en blanco de la **planilla de jugadores del partido** y del **formulario arbitral** → `docs/planillas/`
- [ ] Modelo de **lista de buena fe** y de la planilla de firma del jugador → `docs/planillas/`
- [ ] Plantilla de cruces del fixture por posición → `docs/planillas/`
- [ ] Logo en **SVG**, o PNG con fondo transparente, en versión blanca y circular naranja → `docs/branding/`
- [ ] Escudos de los 12 equipos → `docs/branding/escudos/`
- [ ] Piezas de redes de referencia (fixture 2026, tabla de posiciones) → `docs/branding/referencias/`
- [ ] Fixture 2026 completo (para deducir la plantilla de cruces, C-02) → `docs/planillas/`
- [ ] Tabla vigente de aranceles y multas (C-14, C-19) → `docs/reglamento/`
- [ ] Ejemplos anonimizados de fallos, protestas, comprobantes, asientos y balance para validar el procedimiento (C-12, C-20, C-21).

### Decisiones abiertas del equipo (internas)

| ID | Tema | Propuesta |
|---|---|---|
| D-01 | Dónde publicar la demo | Build estático (por ejemplo GitHub Pages, o un contenedor nginx en la VM). Se decide cuando haya algo para mostrar. |
| D-02 | Librería de componentes | Ninguna: componentes propios en `shared/ui` sobre elementos nativos (`<dialog>`, `popover`, `<details>`), con estética propia y coherente. |
| D-03 | Fecha de la demo al cliente | A definir. |
| D-04 | ¿Protestas dentro del MVP? | Para el cliente es un dolor importante. Propuesta: dejarlas **fuera** y que sean lo primero después del MVP. El legajo del partido, que sí entra, ya resuelve "buscar los antecedentes" cuando hay una protesta. |
| D-05 | Nombres de equipos en el seed | Usar los **12 equipos reales** (Delta FC, Dale Verde, Deportivo VJ, Burton FC, La Mecánica, La Cafetera, Pistoleros FC, La Resaka FC, La Academia, La República FC, Villa España, Seven 24 FC). Son públicos y hacen la demo más reconocible para el cliente. Los **jugadores siempre ficticios**. |

---

## Contexto

- **La liga:** tiene unos 40 años. La temporada descrita tuvo **12 equipos**. Se mostraron **523 inscripciones** y las notas recogen un estimado previo de **700 jugadores**. Falta verificar el total y si existe tope por equipo.
- **La temporada:** va de **abril a mediados de diciembre**, en varias canchas: Arsenal (2), Vaimaca (2), Universitario y Ferrocarril.
- **La organiza el cuerpo neutral:** presidente, vicepresidente, tesorero, secretario y vocales.
- **Reglas:** el **estatuto** está por encima del **reglamento**, que puede cambiar entre temporadas. Falta confirmar las versiones oficiales (C-26). Las reglas y los montos son **parámetros por temporada**.
- **Hoy:** usan papel (planillas de partido y formulario arbitral), un Excel y un Drive con escaneos. El fixture semanal se comunica por WhatsApp.
- **Interlocutor ante la liga:** el delegado carga jugadores, arma la lista de buena fe y reúne la documentación. Los jugadores pueden pagarle al delegado y este paga a la liga. La demo registra lo recibido por la liga, sin administrar los cobros internos del equipo.

### Qué necesita el cliente

En orden de prioridad, según la entrevista:

1. **Digitalizar la documentación de los partidos** y encontrarla rápido cuando hay una protesta o hay que verificar una habilitación. Es el mayor dolor.
2. **Verificar la habilitación de un jugador** sin buscar a mano.
3. **Conservar el historial** de jugadores y temporadas, "de forma perpetua".
4. **Transparencia** en documentación y en dinero.
5. **Estadísticas ordenadas:** tabla y goleadores.
6. **Comunicar** con una parte pública de noticias.

Pidió además algo **sencillo**: "Muy sencillo nada rebuscado". Apartados con pestañas, sin tener que buscar ni dar pasos de más.

## Roles y permisos

- **Cuerpo neutral:** presidente, vice, tesorero, secretario y vocales. Todos tienen el mismo permiso, que es acceso total.
- **Delegado de equipo:** pueden ser N por equipo. Los usuarios los crea la liga. Es el responsable del equipo ante la liga.
- **Público:** se mencionan noticias, posiciones y redes de los clubes. El equipo también propone mostrar el fixture. **Fuera del MVP** y con contenido por confirmar en P17.

| Módulo | Cuerpo neutral | Delegado: su equipo | Delegado: otros equipos |
|---|---|---|---|
| Temporada, parámetros y plazos | Gestiona | Ve fechas y plazos | Ve fechas y plazos |
| Fixture | Gestiona (sorteo y programación) | Ve | Ve |
| Legajo del partido: formulario arbitral | Carga | Ve | Ve |
| Legajo del partido: planilla de jugadores | Ve y corrige | Carga la de su equipo | Ve quién jugó |
| Tabla y goleadores | Ve | Ve | Ve |
| Lista de buena fe e inscripciones | Revisa y valida la lista y la documentación; conserva acceso para correcciones | Carga jugadores, arma la lista y presenta documentación | Solo nombre, número y estado (C-18) |
| Pases | Gestiona | Solicita en el período habilitado | — |
| Sanciones | Gestiona | Ve | Ve |
| Habilitaciones, alertas y buscador de jugador | Ve | Ve | Ve (con el límite de C-18) |
| Contabilidad (movimientos) | Gestiona | — | — |
| Deudas | Gestiona | Ve **solo la de su equipo** | No ve (C-21) |
| Usuarios, equipos y canchas | Gestiona | — | — |

La carga del delegado queda guardada y visible, **pendiente de validación documental por el cuerpo neutral**. «Validar lista» confirma la revisión de los documentos presentados; no aprueba los faltantes. El estado de la lista se obtiene de la documentación de sus inscripciones activas: una nueva inscripción sin validar vuelve a dejarla pendiente. La habilitación sigue calculándose por jugador, partido y fecha, incluyendo deudas y sanciones (C-06, C-07). No se agrega una aprobación independiente que cambie esa regla. El cierre y publicación de los documentos del partido para el uso real queda pendiente (C-13).

## Modelo de datos (borrador)

```mermaid
erDiagram
    TEMPORADA ||--o{ TORNEO : "tiene (rueda 1, rueda 2, Liguilla)"
    TEMPORADA ||--o{ EQUIPO_TEMPORADA : participa
    EQUIPO ||--o{ EQUIPO_TEMPORADA : participa
    TORNEO ||--o{ FECHA : tiene
    FECHA ||--o{ PARTIDO : tiene
    CANCHA ||--o{ PARTIDO : "se juega en"
    EQUIPO_TEMPORADA ||--o{ PARTIDO : "local / visitante"
    EQUIPO_TEMPORADA ||--o{ INSCRIPCION : "lista de buena fe"
    JUGADOR ||--o{ INSCRIPCION : "se inscribe"
    INSCRIPCION ||--o| PASE : "puede venir de"
    PARTIDO ||--|{ PLANILLA_PARTIDO : "una por equipo"
    PLANILLA_PARTIDO }o--o{ INSCRIPCION : "firmaron (jugaron)"
    PARTIDO ||--o| FORMULARIO_ARBITRAL : tiene
    FORMULARIO_ARBITRAL ||--o{ EVENTO_PARTIDO : registra
    INSCRIPCION ||--o{ EVENTO_PARTIDO : protagoniza
    JUGADOR ||--o{ SANCION : recibe
    EQUIPO_TEMPORADA ||--o{ SANCION : recibe
    EQUIPO_TEMPORADA ||--o{ CARGO : debe
    INSCRIPCION ||--o{ CARGO : debe
    CARGO ||--o{ MOVIMIENTO : "se cancela con"
    USUARIO }o--o| EQUIPO : "delegado de"
```

| Entidad | Qué guarda |
|---|---|
| **Temporada** | Año, referencia al reglamento, fechas configurables de la lista de buena fe, pases y cierre de inscripciones, y **parámetros** de montos, tarjetas y multas (C-09, C-26). |
| **Torneo** | Primera rueda, segunda rueda o Liguilla (C-01). |
| **Equipo** | Datos permanentes: nombre, escudo, contactos, autoridades y directiva. |
| **EquipoTemporada** | El equipo en una temporada: posición sorteada (1 a 12), confirmación de participación, estado (por ejemplo "pendiente de asamblea" si es nuevo, C-23). |
| **Cancha** | Arsenal 1 y 2, Vaimaca 1 y 2, Universitario, Ferrocarril. |
| **Jugador** | La persona: cédula, nombre, fecha de nacimiento (C-03). Se mantiene entre temporadas: es el **historial**. |
| **Inscripción** | Un renglón de la lista de buena fe: número (C-05), cupo, fecha de inscripción y de habilitación registral cuando corresponda. Fechas de los controles de cédula al inscribir, foto y firma. Verificaciones externas y estado con su fecha de efecto, por ejemplo si cesó por un pase. |
| **Pase** | De qué inscripción a cuál, cuándo (entre temporadas o el día de pases) y el cargo que generó. |
| **Fecha / Partido** | Jornada. Partido con local, visitante, cancha, día, hora de inicio y fin, resultado y estado (programado, jugado o suspendido). |
| **PlanillaPartido** | Una por equipo y partido: inscripciones que **firmaron** (jugaron), técnico, ayudante y delegado. |
| **FormularioArbitral** | Terna (3 nombres), observaciones y los **EventoPartido** (gol, amarilla o roja de una inscripción). |
| **Sanción** | A un jugador (suspensión por fechas) o a un equipo (multa). Origen (acumulación, roja, multa por rojas o manual), fechas totales, partido que la originó, resolución cuando corresponda, vigencia, fechas cumplidas, saldo, observaciones y estado (vigente, cumplida o anulada). |
| **Cargo** | Lo que alguien debe: concepto, monto en UYU, a quién (equipo o inscripción) y origen (inscripción, pase, confirmación, multa o manual). |
| **Movimiento** | El asiento contable del tesorero: tipo (ingreso o egreso), fecha, responsable, concepto, rubro y subrubro, observaciones, N° de comprobante y, si corresponde, el cargo que cancela. **Deuda = cargos − movimientos que los cancelan.** |
| **Usuario** | Rol (cuerpo neutral o delegado) y equipo, si es delegado. |

**Principio de historial:** nada se borra. Los registros se **anulan** con motivo, responsable y fecha. Así queda el historial que pide el estatuto y la transparencia que pide el cliente.

## Regla de habilitación

Es el corazón de la app: de ella salen las habilitaciones, las alertas y el buscador de jugador. Se implementa como **una función pura** en `core/domain`, con tests, y nadie la reimplementa en otro lado.

Se calcula **para un partido** o una fecha dada, no solo para "hoy". Así, ante una protesta, se puede responder "¿estaba habilitado el día del partido?".

Para la demo, se asume que un jugador está **habilitado** si se cumplen las siguientes condiciones **a la fecha del partido**. Falta validarlas con la Liga (C-06):

1. Tiene una **inscripción activa** en la lista de buena fe de ese equipo para la temporada, hecha antes de la fecha del partido.
2. Ya se registraron el control de vigencia de su cédula al inscribir, la entrega de foto y la firma (C-07).
3. **No** tiene una sanción de suspensión con fechas pendientes (C-11, C-12).
4. **No** está descartado por haber jugado en la liga oficial esta temporada (C-08).
5. **No** tiene deuda propia, de inscripción o de pase (C-15).
6. **Su equipo no tiene deuda**, incluidas las multas impagas (C-15, C-19).

Aparte, al inscribir, se bloquea a quien tenga una pena de OFI mayor a 10 partidos (C-10), y no se puede inscribir fuera de los plazos (C-09).

La función usa las fechas de efecto de los datos para permitir consultas históricas. El tratamiento de correcciones con efecto sobre partidos anteriores queda pendiente (C-06, C-13). El resultado incluye el estado y los motivos. La vista filtra esos motivos según el perfil. Entre los motivos posibles están "Sanción: le quedan 2 de 3 fechas", "Falta firma", "El equipo tiene una multa impaga de $ 3.600".

## Alertas por partido

Solo dentro de la app; no hay notificaciones externas.

- **En el legajo de cada partido**, arriba de todo:
  - el cuerpo neutral ve el estado y los motivos de ambos equipos;
  - el delegado ve los motivos autorizados de su propio equipo y, para el rival, solo el estado permitido (C-18, C-21);
  - si un equipo está impedido por deuda, el detalle económico se muestra al cuerpo neutral y a los delegados autorizados de ese equipo.
- **En el inicio de cada usuario:** los próximos partidos con un indicador del tipo "3 no habilitados". El delegado ve primero los de su equipo.
- **Al cargar la planilla de jugadores:** aviso inmediato si firma un jugador no habilitado.
- **Información útil de sanciones:** "cumple su última fecha de sanción en este partido" o "una amarilla más y suspende".

## Alcance

### Dentro del MVP

★ = pedido explícito del cliente.

1. **Login simulado**: selector de usuarios demo (cuerpo neutral y delegados de varios equipos) para mostrar qué ve cada rol.
2. **Temporada**: rueda 1, rueda 2 y Liguilla; fechas clave y parámetros (montos, UM, umbrales).
3. **Equipos, delegados y canchas** (gestiona el cuerpo neutral).
4. ★ **Lista de buena fe e inscripciones**:
   - el delegado carga los jugadores dentro del plazo;
   - el delegado reúne y presenta la documentación de sus jugadores;
   - búsqueda por cédula para reutilizar jugadores de temporadas anteriores;
   - el cuerpo neutral valida cédula, foto y firma por jugador o con «Validar lista»;
   - se bloquea la inscripción por pena OFI mayor a 10 partidos;
   - el cargo de inscripción se genera solo.
5. **Pases**: entre temporadas y el día de pases. Generan su cargo. Incluye la marca de "descartado por liga oficial".
6. **Fixture**: sorteo de posiciones y cruces generados (C-02), más la programación semanal manual de cancha, día y hora.
7. ★ **Legajo digital del partido**:
   - planilla de jugadores por equipo (quién firmó, técnico, ayudante, delegado);
   - formulario arbitral (goles, tarjetas, terna, observaciones);
   - alertas de habilitación;
   - todo en una sola pantalla.
8. **Tabla de posiciones y goleadores**: se calculan a partir de los resultados y goles del mismo registro de partidos. La regla oficial y el efecto de correcciones o fallos quedan en C-27.
9. ★ **Sanciones y su seguimiento**:
   - manuales;
   - automáticas por roja y por acumulación de amarillas;
   - **multa automática al equipo** por rojas acumuladas (C-19);
   - el cumplimiento se descuenta fecha a fecha;
   - historial.
10. **Contabilidad básica**:
    - el tesorero registra movimientos (ingresos y egresos) con rubro, subrubro y comprobante;
    - cargos y estado de deuda por equipo y jugador.
11. **Habilitaciones**: lista por equipo, calculada para el próximo partido o para una fecha elegida.
12. ★ **Buscador de jugador**: siempre a mano, por nombre, cédula o número. Muestra al instante su estado de habilitación y su historial.
13. **Alertas por partido**: como se describen arriba.
14. **Datos ficticios realistas** y un botón "Reiniciar demo".

### Fuera del MVP (próximas iteraciones)

**Primeras candidatas después del MVP**
- **Protestas, reclamos, descargos y fallos del tribunal** (C-20, D-04).
- **Parte pública de noticias**, con tabla y fixture públicos.
- **Adjuntar escaneos y fotos** (formularios en papel, foto del jugador): necesita backend.

**Infraestructura**
- Backend, base de datos y autenticación real. La demo guarda en `localStorage`.

**Contabilidad y pagos**
- Balance anual, reportes, exportaciones y vista de transparencia económica para los equipos (C-21).
- Pasarela de pagos.

**Liga y partidos**
- Sorteo digital semanal de canchas y horarios. La programación es manual.
- Flujo de alta de equipos nuevos con asamblea (C-23).
- Formato de la Liguilla (C-01).
- Generación e impresión de carnés.

**Otros**
- Integración con OFI o Comet. Por ahora son marcas manuales.
- Notificaciones por WhatsApp, email o push.
- Importación desde las planillas Excel (se hace al recibirlas, C-25).

## Pantallas de la demo

La navegación es plana por **pestañas**, como pidió el cliente. Cualquier dato tiene que estar a 2 o 3 toques del inicio. El buscador de jugador está siempre visible.

Menú (pedido del cliente, 04/12/2026):
- **Cuerpo neutral:** Inicio (el fixture), Listas de buena fe, Tabla, **Pagos**, Temporada, Equipos y canchas, y Usuarios.
- **Delegado:** Inicio, **Mi equipo** (solo su lista), **Rivales** (los demás equipos, empezando por el próximo rival) y Tabla: entran los 4 en la barra inferior del celular.
- **Listas:** por equipo o "Todos los equipos", con la **habilitación** y la **sanción** de cada jugador (ordenables). La documentación se abre desde los tres puntos de cada fila.
- **Sanciones:** no hay pantalla propia. Las automáticas salen del formulario arbitral; las de jugadores (y el fallo del Tribunal) se cargan en la ficha del jugador; las multas y las suspensiones al cuerpo técnico, en Equipos.
- **Pagos:** solo cobros (flecha verde hacia arriba) y pagos (flecha roja hacia abajo). Un cobro puede asociarse a lo que debe un equipo (inscripción, multa) para que se actualice la habilitación. Lo que se debe se genera solo; no se crean cargos a mano.
- **Pases** queda fuera del menú por ahora. Habilitaciones por fecha también: la consulta por fecha está en la ficha del jugador.

**Comunes**
- Inicio: el fixture, con la próxima fecha primero
- Legajo de partido
- Tabla y goleadores
- Ficha del jugador, con la consulta por fecha plegada
- Buscador de jugador

**Cuerpo neutral**
- Temporada y parámetros
- Sorteo de posiciones y programación semanal
- Formulario arbitral
- Equipos, delegados y canchas
- Lista de buena fe: revisión de cédula, foto y firma y botón «Validar lista»
- Contabilidad
- Nueva sanción

**Delegado**
- Mi equipo: carga de jugadores, presentación de documentación y lista de buena fe con estados
- Inscribir jugador
- Planilla del partido
- Solicitar pase (oculto por ahora)
- Deuda de mi equipo

### Guion sugerido para mostrar al cliente

1. **Entra un delegado:**
   - carga un jugador en la lista de buena fe;
   - registra la documentación que entrega a la liga;
   - el jugador aparece como "no habilitado: falta firma";
   - se generó el cargo de $ 450.
2. **Entra el cuerpo neutral:**
   - revisa la documentación presentada y usa «Validar lista»; registra el pago recibido del delegado, y el jugador queda habilitado si cumple las demás condiciones;
   - carga el formulario arbitral de un partido con una roja;
   - se genera la suspensión automática;
   - era la 5.ª roja del equipo, así que se genera una **multa de 2 UM**.
3. **Vuelve el delegado:**
   - en el próximo partido ve "Equipo no habilitado: multa impaga";
   - ve también "Fulano: sancionado, le queda 1 fecha".
4. **El tesorero registra el pago de la multa** y el equipo vuelve a estar habilitado.
5. **Simulamos una protesta:**
   - se abre el legajo de un partido viejo;
   - se ve quién firmó la planilla y si cada jugador estaba habilitado **ese día**.
6. **Se comprueban permisos y resultados:**
   - el delegado puede consultar el estado permitido del rival y el detalle autorizado de su propio equipo;
   - se corrige un resultado de ejemplo y se vuelve a calcular la tabla desde el legajo.

## Plan de iteraciones

Está pensado para **dos personas en paralelo** (A y B). Las reglas para no pisarse están en [AGENTS.md](AGENTS.md#trabajo-en-paralelo).

| Iteración | Persona A | Persona B |
|---|---|---|
| **0. Base compartida** (una sola persona, el resto revisa) | Esqueleto en JS puro (`index.html`, router por hash, CSS global), tokens de diseño, layout con pestañas y buscador, componentes base de `shared/ui`, modelos de dominio, capa de datos mock con `localStorage`, login simulado, guards de rol, rutas de todas las features con páginas vacías. Firma de las funciones de dominio (`habilitacion.js`, `deuda.js`). | Revisa la PR y arma los **datos ficticios**: 12 equipos de ejemplo, listas largas, canchas, fixture, formularios y movimientos, en archivos por entidad. |
| **1** | Equipos, delegados, canchas y **lista de buena fe e inscripciones** | Temporada con sus parámetros, sorteo de posiciones, fixture y programación semanal |
| **2** | **Sanciones**: manuales, automáticas, multas por rojas y seguimiento | **Legajo del partido**: planillas y formulario arbitral, tabla y goleadores |
| **3** | **Habilitaciones**, alertas, buscador de jugador y pases | **Contabilidad**: movimientos, cargos y deudas |
| **4** (juntos) | Inicio por rol, pulido con [los principios de UX](docs/principios-ux-animacion.md), revisión en mobile, ensayo del guion de demo | ídem |

Las reglas de dominio dependen unas de otras: las sanciones usan los eventos del formulario arbitral y la habilitación usa inscripciones, sanciones y deuda. Por eso sus **firmas** (entradas y salida) se fijan en la iteración 0 y cada una se prueba con datos del seed, sin esperar la pantalla de la otra persona.

## Decisiones técnicas

- **La demo es HTML, CSS y JavaScript puros** (módulos ES): sin frameworks, sin dependencias y sin build. Se abre con cualquier servidor estático.
- **El producto final se hará en Angular**, y lo hace el equipo de desarrollo. La demo **no** imita Angular; solo deja listo lo que se reutiliza:
  - **CSS dividido como en Angular:** estilos globales (tokens, base, motion, layout) y un archivo por componente y por pantalla, con clases con prefijo (`ui-…`, `f-…`).
  - **Reglas de dominio** como funciones puras con JSDoc y tests (`node --test`), que pasan casi sin cambios a TypeScript.
- **Solo front-end.** Las pantallas acceden a los datos con repositorios que devuelven Promesas. Hoy leen `localStorage`; cuando haya backend se reemplaza solo esa capa.
- **Reglas y montos parametrizados por temporada**, porque el reglamento cambia cada año.
- **Mobile-first.** Los delegados la van a usar desde el celular, muchas veces en la cancha.
- **Listas largas:** búsqueda, filtros y paginación o scroll virtual. Usar un plantel ficticio de 65 como caso de prueba; el ejemplo no fija un límite.
- **Estética y UX:** siguen [docs/principios-ux-animacion.md](docs/principios-ux-animacion.md), bajada a reglas concretas en [AGENTS.md](AGENTS.md).
- **Montos en pesos uruguayos (UYU).** Algunos se expresan en UM o UR y se convierten con el valor de la temporada.

## Datos personales y repo público

Este repositorio es **público**. Las planillas reales tienen cédulas y datos personales, protegidos por la Ley 18.331 de Protección de Datos Personales. El cliente además pidió explícitamente que la información personal de los jugadores sea restringida.

- **No** subir datos personales reales al repo, tampoco nombres de las personas entrevistadas.
- Antes de subir una planilla, anonimizarla: cambiar nombres y cédulas.
- Los originales se guardan en `docs/_privado/`, que está en `.gitignore`, o fuera del repo.
- Los jugadores y cualquier dato personal de la demo son siempre ficticios. Los nombres de los equipos son públicos y se pueden usar (D-05).

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-03 | Primer borrador del plan a partir de la reunión interna y de la entrevista 1 con el cliente (02/12/2026). Demo en JS puro; logo provisorio recreado. |
| 2026-12-03 | Se incorporó el relevamiento de la entrevista, se señalaron divergencias en las reglas y se vinculó la próxima entrevista con los pendientes del plan. |
| 2026-12-03 | Iteración 0: esqueleto, tokens, layout con pestañas y buscador, `shared/ui`, reglas de dominio con tests, datos ficticios (temporada 2026 simulada) y login simulado con accesos rápidos por rol. Se agrega el supuesto de puntuación, integrado ahora en C-27. |
| 2026-12-03 | Iteraciones 1 y 2: temporada y parámetros, fixture con programación semanal y sorteo, equipos y canchas, usuarios, lista de buena fe (inscripción y documentación), legajo del partido (planillas y formulario arbitral con sanciones automáticas), tabla y goleadores, y sanciones con seguimiento. Los pasos 1 a 3 del guion funcionan; el 4 (registrar el pago) espera a contabilidad, en la iteración 3. |
| 2026-12-03 | Aclaración del flujo de la lista de buena fe: el delegado carga jugadores y gestiona documentos y pagos con la liga. Se agrega presentación de documentación por el delegado y «Validar lista» para el cuerpo neutral, conservando validaciones previas, faltantes pendientes y la regla de habilitación existente. C-07 y C-16 actualizados. |
| 2026-12-03 | Iteración 3: consulta de habilitaciones por equipo y fecha, motivos según permisos en el buscador y el jugador, pases con cargo y anulación conservando el historial, contabilidad con pagos parciales, ingresos, egresos y balance, deuda propia del delegado e historial del jugador. Se verifican los flujos de pago de multa, habilitación histórica y anulación con tests de integración. |
| 2026-12-03 | Se integran los cambios publicados en `origin/main` con las iteraciones 1 a 3. El supuesto de puntuación pasa de C-26 a C-27 para conservar el pendiente de normativa y vigencia del relevamiento. |
| 2026-12-04 | Se recibió y anonimizó la planilla de control 2026 de la liga (`docs/planillas/`). Su análisis contrasta la práctica actual con C-01, C-02, C-04, C-06, C-11, C-12, C-15, C-20, C-25 y C-27. Todavía no cambia ningún supuesto de la demo. |
| 2026-12-04 | Se recibió el estatuto vigente (agosto de 2025). Las sanciones siguen el art. 70 a 72: la roja reinicia las amarillas, en la Liguilla suspenden 2 amarillas y la multa es cada 3 expulsados, se registra el fallo del Tribunal con artículo y motivo, hay suspensiones al cuerpo técnico y al delegado, multas tipificadas del art. 72 y aviso de equipo observado. Se agrega el control de amarillas. La inscripción admite "sin cupo especial" y procedencia, y pide la fecha de nacimiento solo para Juvenil. C-11 y C-19 pasan a confirmadas. |
| 2026-12-04 | Iteración 4: el inicio por rol incluye el fixture, con accesos directos, pendientes y "N no habilitados" por partido. El menú se simplifica: "Listas" con Habilitaciones y Sanciones como sub-pestañas, y Pases fuera del menú. Revisión en 375 px y en desktop con los dos roles. Los datos de la demo pasan a la versión 2 del almacenamiento. |
| 2026-12-04 | Ajustes pedidos sobre la iteración 4: sin sub-pestañas en las listas, que muestran la habilitación y la sanción de cada jugador (ordenables). El delegado tiene "Mi equipo" y "Rivales" por separado, y de los rivales no ve el cupo. "Contabilidad" pasa a llamarse "Pagos". |
| 2026-12-04 | Temporada sale del menú del delegado para que Deuda quede en la barra inferior del celular. |
| 2026-12-04 | Simplificación pedida por el cliente: el inicio es solo el fixture (sin panel ni indicadores); se elimina la pantalla de Sanciones (sus acciones pasan a la ficha del jugador y a Equipos); Listas suma "Todos los equipos" y pierde textos y columnas repetidas; Pagos queda en cobros y pagos con flechas, sin cargos manuales ni vista de deudas; el delegado ya no tiene Deuda en el menú. Revisión visual de todas las pantallas: acciones por fila con tres puntos, selectores de torneo iguales y cortos, Temporada con secciones plegadas, y celdas vacías ocultas en las tarjetas de mobile. |
