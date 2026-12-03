# Plan de la demo: gestión de la Liga Salteña de Fútbol Comercial

> **Estado:** borrador para discusión del equipo. Están armadas las **iteraciones 0, 1, 2 y 3** (base, temporada, fixture, equipos, usuarios, lista de buena fe, legajo del partido, tabla, sanciones, habilitaciones, pases, contabilidad e historial del jugador). Falta la 4 (inicio por rol y pulido).
> Fuentes: reunión interna del equipo y [Entrevista 1 con el cliente (02/12/2026)](docs/reuniones/2026-12-02-entrevista-1.md).
> Para opinar, abrí un issue o una PR que modifique este archivo. Si cambiás el alcance o una suposición, actualizá también la tabla de pendientes.

---

## ⚠️ Pendiente de confirmar

Todo lo que no está confirmado se **supone** para poder avanzar con la demo. En el código, cada suposición se marca con `// TODO(C-xx)` usando el ID de esta tabla.

**Estados:** ✅ aclarado en la entrevista (igual conviene validarlo) · 🟡 sabemos una parte · ⏳ sin información.

| ID | Tema | Lo que sabemos | Qué suponemos para la demo | Confirma | Estado |
|---|---|---|---|---|---|
| C-01 | Formato de la temporada | Va de abril a mediados de diciembre. Hay primera rueda, segunda rueda y Liguilla. | Dos ruedas todos contra todos (11 fechas cada una con 12 equipos) y la Liguilla como torneo aparte, sin formato definido. ¿Apertura y Clausura son las dos ruedas? | Cliente | 🟡 |
| C-02 | Fixture | En el lanzamiento se sortean las posiciones del 1 al 12; los cruces ya están planificados por posición. Cada semana se sortea cancha, día y horario (de 14:00 a 18:00). | El cuerpo neutral carga el sorteo de posiciones y la app genera los cruces con una plantilla estándar. Cancha y horario se cargan a mano cada semana. **Falta la plantilla de cruces que usan.** La pieza "Fixture Temporada 2026" muestra las fechas 1 a 4; con el fixture completo podemos deducir la plantilla. | Cliente | 🟡 |
| C-03 | Datos del jugador | Nombre, cédula, equipo, número en la lista de buena fe, cupo y foto. | Además, **fecha de nacimiento**, necesaria para el cupo Juvenil. ¿Teléfono? ¿Dirección? | Cliente | 🟡 |
| C-04 | Cupos | Primera (jugó el año anterior en una liga de OFI), Oriundo (3 últimas temporadas en ese equipo) y Juvenil (menor de 18 en el Consejo Único Juvenil). | El cupo es un dato de la inscripción y la app no lo valida. ¿Hay límites por equipo o por partido? ¿Existe un jugador "sin cupo"? | Cliente | 🟡 |
| C-05 | Número de lista y N° LSF | En la lista de buena fe se asigna un número a cada jugador. | Suponemos que el "N° LSF" es ese número de lista. ¿Es así? ¿Se mantiene entre temporadas? | Cliente | ⏳ |
| C-06 | Regla de habilitación | Ver [Regla de habilitación](#regla-de-habilitación). | Todas las condiciones de esa sección. | Cliente | 🟡 |
| C-07 | Documentación | El delegado reúne y presenta a la liga la cédula vigente, una foto distinta a la de la cédula (para el carné) y la firma del jugador. El cuerpo neutral las valida. Si no firma, no queda habilitado. | En la demo el delegado registra la entrega con checks y el cuerpo neutral puede revisar cada jugador o usar «Validar lista» para la documentación presentada. Los faltantes siguen pendientes. Adjuntar archivos queda fuera del MVP. ¿Si la cédula vence durante la temporada el jugador queda inhabilitado? | Cliente | 🟡 |
| C-08 | Pases | Entre temporadas: hay que pagar el pase. Durante la temporada: un único día de pases, entre la primera y la segunda rueda; el trámite lo hace el delegado. Quien juega en la liga oficial durante la temporada queda **descartado** por el resto de esa temporada. | El día de pases se configura en la temporada. "Jugó en la liga oficial" es una marca manual del cuerpo neutral. | Cliente | 🟡 |
| C-09 | Plazos de inscripción | La lista de buena fe se entrega antes de una fecha establecida. Se puede inscribir hasta el inicio de la Liguilla. | Ambas fechas se configuran en la temporada. Faltan las fechas reales. | Cliente | 🟡 |
| C-10 | Tipos de sanción | Suspensión por fechas y multas al equipo. Un jugador con una pena mayor a 10 partidos (por ejemplo, de OFI) **no se puede inscribir**. | La pena de OFI es una marca manual al inscribir. ¿Cómo se consultan hoy las sanciones de OFI? El resto de los tipos espera al reglamento. | Reglamento | 🟡 |
| C-11 | Acumulación de amarillas y rojas | Hay acumulación de amarillas (dicho por el equipo). | 5 amarillas = 1 fecha. Una roja = 1 fecha automática que el cuerpo neutral puede ampliar. ¿Las amarillas se reinician entre ruedas? | Reglamento | 🟡 |
| C-12 | Cómo se cumple una fecha de sanción | — | Se descuenta una fecha por cada partido **jugado por su equipo**. Una fecha libre o suspendida no cuenta. | Reglamento | ⏳ |
| C-13 | Formularios del partido | Hay una **planilla de jugadores** por equipo: quien firma, jugó; también firman técnico, ayudante y delegado, y el rival firma. Hay un **formulario arbitral** con goles, amarillas, expulsiones, observaciones, terna, cancha y firmas. | El delegado carga la planilla de su equipo y el cuerpo neutral carga el formulario arbitral. ¿Son ejemplares separados para local y visitante? ¿Quién firma cada uno? | Cliente | 🟡 |
| C-14 | Montos | Inscripción: $ 450 por jugador. Pase: $ 1.800, o 1 UM. Equipo nuevo: 4 UR. 1 UM = $ 1.800. También se cobran la confirmación de participación y el derecho de protesta. | Todos los montos son **parámetros de la temporada**, nunca fijos en el código. ¿El pase incluye los $ 450 o se suman? ¿La UM es la UR o un valor que fija la liga? Faltan los montos de la confirmación y del derecho de protesta. | Cliente | 🟡 |
| C-15 | Deuda y habilitación | **Un equipo con deuda no juega**, y con una multa impaga no se le fija fecha. | Si un jugador tiene su inscripción o su pase sin pagar, ese jugador no juega (dicho por el equipo, falta confirmarlo con el cliente). | Cliente | 🟡 |
| C-16 | Lista de buena fe | Es la **lista anual de jugadores** de cada equipo (número, nombre, cédula). El delegado carga los jugadores, genera y entrega la lista y gestiona documentos y pagos con la liga. La liga prácticamente no interactúa con los jugadores. **No es por partido.** | Botón «Validar lista» del cuerpo neutral; el estado se actualiza según la documentación validada de las inscripciones activas. | Cliente (aclaración del 03/12/2026) | ✅ |
| C-17 | Formularios del delegado | Lista de buena fe, planilla de partido, pases y protestas o descargos. | Para el MVP: lista de buena fe, planilla de partido y pases. | Cliente | 🟡 |
| C-18 | Qué ve cada delegado | Los datos personales de los jugadores son restringidos. | De los jugadores de otros equipos, el delegado ve solo nombre, número y estado de habilitación. **No** ve cédulas ni deudas. | Cliente | ⏳ |
| C-19 | Multas por rojas | Cada 5 rojas, multa de 2 UM ($ 3.600). Si reincide, el monto se duplica. | Cuenta las rojas acumuladas del equipo en la temporada: la 5.ª roja genera 2 UM, la 10.ª 4 UM, la 15.ª 8 UM. ¿Qué otros conceptos generan deuda? | Cliente | 🟡 |
| C-20 | Protestas | Se presentan hasta la próxima reunión, pagando el derecho y con un escrito y pruebas. El protestado tiene 48 h para sus descargos; si no presenta, pierde. Después decide el tribunal arbitral; si el protestante gana, se le devuelve el derecho. | **Fuera del MVP** (ver D-04). ¿El plazo de 48 h es fijo? ¿Cómo se cuenta respecto de la reunión? | Cliente | 🟡 |
| C-21 | Transparencia económica | El cliente quiere que los equipos sepan "dónde y cuánto se gasta". | Choca con "los delegados no ven pagos". Suponemos que el delegado ve su propia deuda y **nada más**. ¿Deberían ver un resumen de gastos o el balance? | Cliente | ⏳ |
| C-22 | Archivo histórico | El estatuto exige conservar el historial; hoy solo hay datos de los últimos 3 años. Hoy el secretario escanea documentos a un Drive. | Nada se borra: se anula con motivo. ¿Qué hay que conservar y por cuánto tiempo? ¿El Drive se sigue usando? | Cliente | ⏳ |
| C-23 | Equipos nuevos | Pagan 4 UR y presentan escudo, contactos, autoridades y directiva. Se aprueban en asamblea. | El equipo nuevo tiene un estado "pendiente de asamblea" que marca el cuerpo neutral. El flujo completo queda fuera del MVP. | Cliente | 🟡 |
| C-24 | Logo y colores | Hay piezas de redes: logo blanco sobre naranja, versión circular naranja, y fixture y tabla sobre azul profundo. | Naranja `#FF6600` (medido sobre la imagen del logo) y azul `#0B2A7A` (a ojo). Hay un logo SVG **provisorio** recreado en `docs/branding/provisorio/`. Ver la identidad visual en AGENTS.md. **Falta el logo vectorial oficial, los códigos de color exactos y la tipografía del logotipo.** ¿Hay escudos de los 12 equipos en buena calidad? | Cliente | 🟡 |
| C-25 | Planillas actuales | — | Usamos datos ficticios. Con las planillas reales ajustamos campos y armamos datos de demo realistas (anonimizados). | Cliente | ⏳ |
| C-26 | Puntos y desempate de la tabla | — | 3 puntos por victoria y 1 por empate (parámetros de la temporada). Desempate: puntos, diferencia de gol y goles a favor. ¿Qué dice el reglamento? | Reglamento | ⏳ |

### Documentos que faltan

Se suben a [`docs/`](docs/README.md):

- [ ] Reglamento (la última versión es de 2026; cambia año a año) → `docs/reglamento/`
- [ ] Estatuto (sería de 1981) → `docs/estatuto/`
- [ ] Planillas actuales del Excel → `docs/planillas/` (**anonimizadas**)
- [ ] Ejemplos en blanco de la **planilla de jugadores del partido** y del **formulario arbitral** → `docs/planillas/`
- [ ] Modelo de **lista de buena fe** y de la planilla de firma del jugador → `docs/planillas/`
- [ ] Plantilla de cruces del fixture por posición → `docs/planillas/`
- [ ] Logo en **SVG**, o PNG con fondo transparente, en versión blanca y circular naranja → `docs/branding/`
- [ ] Escudos de los 12 equipos → `docs/branding/escudos/`
- [ ] Piezas de redes de referencia (fixture 2026, tabla de posiciones) → `docs/branding/referencias/`
- [ ] Fixture 2026 completo (para deducir la plantilla de cruces, C-02) → `docs/planillas/`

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

- **La liga:** tiene unos 40 años. Hoy tiene **12 equipos** y alrededor de **700 jugadores**, sin tope por equipo (uno inscribió 65 el año pasado).
- **La temporada:** va de **abril a mediados de diciembre**, en varias canchas: Arsenal (2), Vaimaca (2), Universitario y Ferrocarril.
- **La organiza el cuerpo neutral:** presidente, vicepresidente, tesorero, secretario y vocales.
- **Reglas:** se rige por un **estatuto** (de 1981, casi no cambia) y un **reglamento** (cambia año a año). Por eso las reglas y los montos tienen que ser **parámetros por temporada**.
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
- **Público:** solo ve noticias, tabla y fixture. **Fuera del MVP.**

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

La carga del delegado queda guardada y visible, **pendiente de validación documental por el cuerpo neutral**. «Validar lista» confirma la revisión de los documentos presentados; no aprueba los faltantes. El estado de la lista se obtiene de la documentación de sus inscripciones activas: una nueva inscripción sin validar vuelve a dejarla pendiente. La habilitación sigue calculándose por jugador, partido y fecha, incluyendo deudas y sanciones (C-06, C-07). No se agrega una aprobación independiente que cambie esa regla.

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
| **Temporada** | Año, fechas clave (cierre de la lista de buena fe, día de pases, cierre de inscripciones = inicio de la Liguilla) y **parámetros**: valor de la UM, montos de inscripción, pase y confirmación, umbrales de tarjetas, escala de multas. |
| **Torneo** | Primera rueda, segunda rueda o Liguilla (C-01). |
| **Equipo** | Datos permanentes: nombre, escudo, contactos, autoridades y directiva. |
| **EquipoTemporada** | El equipo en una temporada: posición sorteada (1 a 12), confirmación de participación, estado (por ejemplo "pendiente de asamblea" si es nuevo, C-23). |
| **Cancha** | Arsenal 1 y 2, Vaimaca 1 y 2, Universitario, Ferrocarril. |
| **Jugador** | La persona: cédula, nombre, fecha de nacimiento (C-03). Se mantiene entre temporadas: es el **historial**. |
| **Inscripción** | Un renglón de la lista de buena fe: número (C-05), cupo (Primera, Oriundo o Juvenil), cédula vigente, foto entregada, firma, marca de pena OFI mayor a 10 partidos, marca de "jugó en la liga oficial" (descartado), estado (activa o dada de baja por pase). |
| **Pase** | De qué inscripción a cuál, cuándo (entre temporadas o el día de pases) y el cargo que generó. |
| **Fecha / Partido** | Jornada. Partido con local, visitante, cancha, día, hora de inicio y fin, resultado y estado (programado, jugado o suspendido). |
| **PlanillaPartido** | Una por equipo y partido: inscripciones que **firmaron** (jugaron), técnico, ayudante y delegado. |
| **FormularioArbitral** | Terna (3 nombres), observaciones y los **EventoPartido** (gol, amarilla o roja de una inscripción). |
| **Sanción** | A un jugador (suspensión por fechas) o a un equipo (multa). Origen (acumulación, roja, multa por rojas o manual), fechas totales, partido que la originó, observaciones y estado (vigente, cumplida o anulada). |
| **Cargo** | Lo que alguien debe: concepto, monto en UYU, a quién (equipo o inscripción) y origen (inscripción, pase, confirmación, multa o manual). |
| **Movimiento** | El asiento contable del tesorero: tipo (ingreso o egreso), fecha, responsable, concepto, rubro y subrubro, observaciones, N° de comprobante y, si corresponde, el cargo que cancela. **Deuda = cargos − movimientos que los cancelan.** |
| **Usuario** | Rol (cuerpo neutral o delegado) y equipo, si es delegado. |

**Principio de historial:** nada se borra. Los registros se **anulan** con motivo, responsable y fecha. Así queda el historial que pide el estatuto y la transparencia que pide el cliente.

## Regla de habilitación

Es el corazón de la app: de ella salen las habilitaciones, las alertas y el buscador de jugador. Se implementa como **una función pura** en `core/domain`, con tests, y nadie la reimplementa en otro lado.

Se calcula **para un partido** o una fecha dada, no solo para "hoy". Así, ante una protesta, se puede responder "¿estaba habilitado el día del partido?".

Un jugador está **habilitado** para un partido si se cumplen todas estas condiciones (C-06):

1. Tiene una **inscripción activa** en la lista de buena fe de ese equipo para la temporada, hecha antes de la fecha del partido.
2. Tiene **cédula vigente, foto y firma** (C-07).
3. **No** tiene una sanción de suspensión con fechas pendientes (C-11, C-12).
4. **No** está descartado por haber jugado en la liga oficial esta temporada (C-08).
5. **No** tiene deuda propia, de inscripción o de pase (C-15).
6. **Su equipo no tiene deuda**, incluidas las multas impagas (C-15, C-19).

Aparte, al inscribir, se bloquea a quien tenga una pena de OFI mayor a 10 partidos (C-10), y no se puede inscribir fuera de los plazos (C-09).

La función devuelve el **estado** (habilitado o no habilitado) y la **lista de motivos**, por ejemplo: "Sanción: le quedan 2 de 3 fechas", "Falta firma", "El equipo tiene una multa impaga de $ 3.600".

## Alertas por partido

Solo dentro de la app; no hay notificaciones externas.

- **En el legajo de cada partido**, arriba de todo:
  - un panel por equipo con los jugadores no habilitados y sus motivos;
  - si el equipo entero no puede jugar por deuda, una alerta de equipo bien visible.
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
8. **Tabla de posiciones y goleadores**: se calculan a partir de los resultados.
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

**Comunes**
- Inicio (distinto según el rol)
- Fixture
- Legajo de partido
- Tabla y goleadores
- Sanciones
- Habilitaciones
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
- Solicitar pase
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

## Plan de iteraciones

Está pensado para **dos personas en paralelo** (A y B). Las reglas para no pisarse están en [AGENTS.md](AGENTS.md#trabajo-en-paralelo).

| Iteración | Persona A | Persona B |
|---|---|---|
| **0. Base compartida** (una sola persona, el resto revisa) | Esqueleto en JS puro (`index.html`, router por hash, CSS global), tokens de diseño, layout con pestañas y buscador, componentes base de `shared/ui`, modelos de dominio, capa de datos mock con `localStorage`, login simulado, guards de rol, rutas de todas las features con páginas vacías. Firma de las funciones de dominio (`habilitacion.ts`, `deuda.ts`). | Revisa la PR y arma los **datos ficticios**: 12 equipos, unos 700 jugadores, canchas, fixture, formularios y movimientos, en archivos por entidad. |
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
- **Listas largas** (hasta 65 jugadores por equipo y unos 700 en total): búsqueda, filtros y paginación o scroll virtual.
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
| 2026-12-03 | Iteración 0: esqueleto, tokens, layout con pestañas y buscador, `shared/ui`, reglas de dominio con tests, datos ficticios (temporada 2026 simulada) y login simulado con accesos rápidos por rol. Se agrega C-26. |
| 2026-12-03 | Iteraciones 1 y 2: temporada y parámetros, fixture con programación semanal y sorteo, equipos y canchas, usuarios, lista de buena fe (inscripción y documentación), legajo del partido (planillas y formulario arbitral con sanciones automáticas), tabla y goleadores, y sanciones con seguimiento. Los pasos 1 a 3 del guion funcionan; el 4 (registrar el pago) espera a contabilidad, en la iteración 3. |
| 2026-12-03 | Aclaración del flujo de la lista de buena fe: el delegado carga jugadores y gestiona documentos y pagos con la liga. Se agrega presentación de documentación por el delegado y «Validar lista» para el cuerpo neutral, conservando validaciones previas, faltantes pendientes y la regla de habilitación existente. C-07 y C-16 actualizados. |
| 2026-12-03 | Iteración 3: consulta de habilitaciones por equipo y fecha, motivos según permisos en el buscador y el jugador, pases con cargo y anulación conservando el historial, contabilidad con pagos parciales, ingresos, egresos y balance, deuda propia del delegado e historial del jugador. Se verifican los flujos de pago de multa, habilitación histórica y anulación con tests de integración. |
