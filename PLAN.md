# Plan de la demo: gestión de la Liga Salteña de Fútbol Comercial

> **Estado:** demo armada, **iteraciones 0 a 4** (base, temporada, fixture, equipos, usuarios, listas de buena fe, legajo del partido, tabla, sanciones según el estatuto, habilitaciones, pagos e historial del jugador). Próximo paso: ensayar el guion con la Liga.
> Fuentes: reunión interna, [notas de la entrevista del 02/12/2026](docs/reuniones/2026-12-02-entrevista-1.md) y [relevamiento de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md).
> Consultá el [índice de la documentación](docs/README.md#etapas-del-proyecto) para ubicar la referencia de cada tema.
> Para opinar, abrí un issue o una PR que modifique este archivo. Si cambiás el alcance o una suposición, actualizá también la tabla de pendientes.

---

## Pendiente de confirmar

Los supuestos de la demo se documentan junto a cada requisito. En el código, su referencia es `// TODO(C-xx)`, usando el ID de esta tabla.

**Estados:** ✅ aclarado en la entrevista (igual conviene validarlo) · 🟡 sabemos una parte · ⏳ sin información.

| ID | Tema | Qué queda por confirmar | Referencia | Confirma | Estado |
|---|---|---|---|---|---|
| C-01 | Formato de la temporada | El cliente confirmó que la cantidad de ruedas, fechas y partidos **se decide cada año**, así que se cargan a mano en Temporada. Falta confirmar qué ruedas suman en el acumulado y cómo se clasifica a la Liguilla. La demo deja elegir si una rueda suma en la tabla de la temporada o va aparte; en 2026 suman Apertura y Clausura, y la Liguilla es un ejemplo con los 6 primeros del Clausura, como en la [planilla de control](docs/planillas/2026-12-04-planilla-control-2026.md#torneos-y-tabla). El reglamento (art. 85 bis) prevé una Liguilla de 4 o de 6 equipos y una final extra para el ganador de las dos primeras ruedas; la demo no modela esa final. | [Temporada y fases](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | 🟡 |
| C-02 | Fixture | Responsabilidades de programación. El cuerpo neutral sigue sorteando los cruces fuera del sistema y carga a mano todas las fechas y los partidos (2026-12-11), así que la demo no guarda el sorteo ni arma cruces. El reglamento (art. 43) confirma el número por sorteo y que el primero del cruce es local. | [Programación actual](docs/02-analisis-del-negocio.md#procesos-actuales) | Cliente | 🟡 |
| C-03 | Datos del jugador | Campos mínimos, respaldo de la fecha de nacimiento para el cupo Juvenil y necesidad de otros datos de contacto. | [Jugador e inscripción](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | 🟡 |
| C-04 | Cupos | Definición oficial de Primera, Oriundo y Juvenil. Confirmar continuidad, edad de corte, compatibilidad y topes. El reglamento (art. 13 a 19 y 23) define Libre, Primera (hasta 3 por equipo, 4 si es nuevo), Oriundo (hasta 3) y Juvenil (hasta 3 si jugó en el Consejo Único Juvenil ese año; sin tope si cumple 18). La demo controla esos topes. Falta confirmar cómo se acredita que un juvenil jugó en el Consejo Único Juvenil (la demo lo supone si no cumple 18 en la temporada) y sumar el recambio de Primera (art. 15 y 16), que necesita la baja de jugadores. | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-05 | Número de lista y N.º LSF | Determinar la relación entre ambos números y cuál se conserva entre temporadas. | [Modelo de lista](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | ⏳ |
| C-06 | Habilitación | Validar cada condición, su vigencia y el efecto de correcciones posteriores sobre un partido pasado. | [Regla de habilitación](docs/03-ingenieria-de-requisitos.md#regla-de-habilitación) | Cliente | 🟡 |
| C-07 | Documentación | Confirmar controles, vigencia del documento, evidencia de firma y si hace falta que el carné ya esté emitido. | [Inscripción y controles](docs/03-ingenieria-de-requisitos.md#regla-de-habilitación) | Cliente | 🟡 |
| C-08 | Pases y participación externa | Ventanas y excepciones, evidencia admitida y acceso institucional para verificar participación externa. El reglamento (art. 20 bis) fija el período especial después del Apertura: hasta 3 pases por club y solo jugadores libres. La demo aplica las dos cosas. | [Reglas de inscripción y pases](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Cliente | 🟡 |
| C-09 | Plazos de inscripción | La lista de buena fe no tiene fecha de cierre propia (2026-12-11): se inscribe hasta el inicio de la Liguilla. Falta confirmar esa fecha tope y quién autoriza un alta tardía. | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-10 | Tipos de sanción y pena externa | Umbral, alcance y evidencia admitida de una sanción externa al inscribir. El reglamento (art. 34) impide inscribir con una pena **de 10 partidos o más** de cualquier organización deportiva, y la demo lo aplica. Falta confirmar con qué se acredita. | [Reglas de disciplina](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Reglamento | 🟡 |
| C-11 | Amarillas y expulsiones | Confirmado por el estatuto (art. 70 y 71): 5 amarillas = 1 partido; la roja vuelve a cero las amarillas y su pena la fija el Tribunal de Penas; en la Liguilla suspenden 2; con 5 o más expulsados en un partido el equipo queda observado. La demo lo aplica con parámetros de la temporada. Falta confirmar si en la Liguilla también reinicia la roja y si cuentan los expulsados del cuerpo técnico. | [Estatuto, art. 70 a 72](docs/estatuto/estatuto-lsfc.md#art-70) · [Planilla de control](docs/planillas/2026-12-04-planilla-control-2026.md) | Estatuto | ✅ |
| C-12 | Cumplimiento y arrastre de sanción | Cómputo de aplazamientos, libres, pases y cambio de temporada. El estatuto (art. 71) dice que la pena se cumple enseguida y no se puede pagar; la planilla de control cuenta jornadas del torneo y sigue en la Liguilla. El reglamento (art. 80) confirma que la pena pendiente sigue en la temporada siguiente, y el art. 20 bis, que las sanciones y las amarillas acompañan al jugador en el pase especial. | [Escenarios de validación](docs/06-validacion-con-el-cliente.md#escenarios-para-revisar) · [Estatuto, art. 71](docs/estatuto/estatuto-lsfc.md#art-71) | Reglamento | 🟡 |
| C-13 | Formularios y cierre de partido | Firmas por documento, responsables de validar, corregir y publicar, y resolución de discrepancias. | [Legajo del partido](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | 🟡 |
| C-14 | Montos y vigencias | Tabla de aranceles, diferencia entre UM y UR, valores vigentes y si el pase incluye la inscripción. El estatuto fija afiliación 1 UM, equipo nuevo 5 UM, recargo del 25 % fuera de plazo, protesta 1 UM y las multas del art. 72 ([estatuto](docs/estatuto/estatuto-lsfc.md#referencia-rapida)). El reglamento fija la inscripción en ¼ UM (art. 5), el pase en ¼ UM **adicional** a la inscripción (art. 20), el pase especial en ½ UM (art. 20 bis) y la baja en ¼ UM desde la sexta (art. 12). La demo aplica la inscripción y los dos pases; supone que el pase especial no suma la inscripción. La baja no está en la demo. No presentarse a jugar son 4 UM en el reglamento (art. 48) y 3 UM en el estatuto (art. 72), que tiene mayor jerarquía (art. 87). | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-15 | Deuda y habilitación | Obligaciones exigibles, vencimiento, pagos parciales y quién aplica o levanta cada impedimento. La planilla de control registra partidos «no fijados» por deuda, ganados 3 a 0 por el rival; el estatuto (art. 13) suspende la afiliación con deudas. | [Reglas de tesorería](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Cliente | 🟡 |
| C-16 | Lista de buena fe | La distinción entre lista anual y planillas por encuentro se aclaró en la entrevista. | [Vínculos del modelo](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | ✅ |
| C-17 | Formularios del delegado | Quién puede registrar, revisar y corregir cada formulario y cómo se resuelven conflictos de información. | [Permisos de la demo](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) | Cliente | 🟡 |
| C-18 | Qué ve cada delegado | Campos, motivos y documentos que puede consultar, descargar o editar para su club y para un rival. | [Permisos de la demo](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) | Cliente | 🟡 |
| C-19 | Multas por rojas | Confirmado por el estatuto (art. 70 d y e): cada 5 expulsados en el acumulado, 2 UM que se duplican si reincide; en la Liguilla se cuenta de cero, cada 3. Implementado con parámetros de la temporada. | [Estatuto, art. 70](docs/estatuto/estatuto-lsfc.md#art-70) | Estatuto | ✅ |
| C-20 | Protestas | Inicio de plazos, falta de descargo, aplazamientos, firmeza y efectos del fallo. El estatuto (art. 73 a 75) fija 1 UM, 48 h de descargo y fallo del Tribunal Arbitral en 14 días ([estatuto](docs/estatuto/estatuto-lsfc.md#art-73)). | [Validación del expediente](docs/06-validacion-con-el-cliente.md#escenarios-para-revisar) | Cliente | 🟡 |
| C-21 | Transparencia económica | Si el delegado accede también a balance, resumen de gastos o recibos propios. | [Permisos de la demo](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) | Cliente | 🟡 |
| C-22 | Archivo histórico | Cobertura por fuente, custodia, vigencia y retención de documentos personales. | [Contexto](docs/01-relevamiento-de-informacion.md#contexto-del-negocio) · [Migración](docs/07-diseno-tecnico-y-arquitectura.md#migración-y-verificación-de-datos) | Cliente | 🟡 |
| C-23 | Equipos nuevos | Orden de presentación y cobro, unidad del cargo, forma de votación y evidencia de aprobación. El estatuto (art. 6) dice 5 UM para un nuevo afiliado; la demo usa 4 UR. | [Requisitos funcionales](docs/03-ingenieria-de-requisitos.md#requisitos-funcionales) | Cliente | 🟡 |
| C-24 | Logo y colores | Vectorial oficial, códigos de color, tipografía del logotipo y escudos en buena calidad. | [Identidad visual](AGENTS.md#estética-y-ux) · [Archivos provisorios](docs/branding/provisorio/README.md) | Cliente | 🟡 |
| C-25 | Planillas actuales | Obtener muestras anonimizadas y acordar criterio para reconciliar identificadores, totales y faltantes. Se recibió la planilla de control 2026, anonimizada y [analizada](docs/planillas/2026-12-04-planilla-control-2026.md). | [Migración](docs/07-diseno-tecnico-y-arquitectura.md#migración-y-verificación-de-datos) | Cliente | 🟡 |
| C-26 | Normativa y vigencia | Copias oficiales, fecha de vigencia y artículo de cada regla. Resolver qué edición correspondía a la entrevista. Se recibió el [estatuto vigente](docs/estatuto/estatuto-lsfc.md) (agosto de 2025) y el [reglamento general](src/assets/documentos/reglamento-lsfc.pdf) (marzo de 2026); falta el Código de Penas de OFI que aplica el Tribunal. | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-27 | Posiciones y estadísticas | Puntuación, desempates, fair play, criterio de resultado firme y recálculo tras correcciones y fallos. El reglamento (art. 83) define el desempate: entre dos equipos, un partido definitorio; entre más de dos, gol average o diferencia de goles según decida el Consejo Superior. La demo ordena por diferencia de gol. El goleador se define antes de la Liguilla (art. 52). | [Reglas de negocio](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Cliente y reglamento | 🟡 |
| C-28 | Equipo que se retira | Qué pasa con los partidos jugados y los que le quedan a un equipo que se da de baja durante la temporada, y con sus jugadores. La demo conserva todo lo cargado, y el cuerpo neutral quita o cambia a mano los partidos pendientes. El reglamento (art. 50 y 51) dice que un equipo que se retira no puede afiliarse por dos temporadas y que sus jugadores quedan inhabilitados por el mismo período, salvo resolución del Consejo Superior; si se lo desafilia por ausencias, los puntos en disputa van a sus rivales. Falta confirmar si eso alcanza a los partidos ya jugados. | [Requisitos funcionales](docs/03-ingenieria-de-requisitos.md#requisitos-funcionales) | Cliente | 🟡 |

### Próxima entrevista

Consultá las [preguntas de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#próxima-entrevista) y el [guion de validación](docs/06-validacion-con-el-cliente.md). Anotá en cada fila la evidencia que permite cerrarla.

| Tema | Preguntas | Pendientes del plan |
|---|---|---|
| Normativa, inscripción y pases | P01–P05 | C-03 a C-10, C-14 a C-16 y C-26 |
| Partido, disciplina, estadísticas y permisos | P06–P10 | C-01, C-11 a C-13, C-17, C-18 y C-27 |
| Ingreso de clubes, programación, protestas y tesorería | P11–P16 | C-02, C-14, C-15, C-19 a C-21, C-23 y D-04 |
| Publicación, datos, operación y validación | P17–P20 | C-05, C-18, C-22, C-25, D-01 y D-03 |

### Documentos que faltan

Consultar la [política para datos reales y muestras](AGENTS.md#datos-y-privacidad) antes de agregar los insumos al repo.

- [x] Estatuto vigente (agosto de 2025): [transcripto e indexado](docs/estatuto/estatuto-lsfc.md). El original queda en `docs/_privado/`.
- [x] [Reglamento general](src/assets/documentos/reglamento-lsfc.pdf), actualizado en marzo de 2026 (C-26).
- [ ] Código de Penas de OFI con fecha de vigencia (C-26).
- [ ] Tabla de aranceles y multas, y criterios oficiales de puntuación, clasificación y desempate (C-14, C-19, C-27).
- [ ] Planillas de buena fe, participación, tarjetas, sanciones y clasificación. Incluir modelo de carné y conservar identificadores ficticios coherentes entre archivos (C-07, C-25). Ya está la [planilla de control 2026](docs/planillas/2026-12-04-planilla-control-2026.md) anonimizada.
- [ ] Las dos planillas de jugadores y el formulario arbitral de un mismo partido, con un resultado que se pueda comparar con su publicación (C-13, C-27).
- [ ] Fallo con saldo de suspensión entre temporadas y expediente de protesta con notificación, descargo, resolución y efectos (C-12, C-20).
- [ ] Recibo, asiento, balance y reporte que se ofrece a los clubes (C-21).
- [ ] Inventario de fuentes y muestras históricas que permitan conciliar altas, partidos y sanciones (C-22, C-25). Los ejemplos de trabajo van en [planillas](docs/planillas/).
- [ ] Logo oficial vectorial o PNG transparente en blanco y circular naranja, escudos de los clubes y piezas de difusión de referencia (C-24). Organizar en [branding](docs/branding/).

### Decisiones abiertas del equipo (internas)

| ID | Tema | Propuesta |
|---|---|---|
| D-01 | Dónde publicar la demo | Elegir entre GitHub Pages y un servidor estático en la VM. |
| D-02 | Librería de componentes | Ninguna: componentes propios en `shared/ui` sobre elementos nativos (`<dialog>`, `popover`, `<details>`), con estética propia y coherente. |
| D-03 | Fecha de la demo al cliente | A definir. |
| D-04 | Prioridad posterior al MVP | Revisar con la Liga cuándo incorporar el expediente completo de protesta. |
| D-05 | Nombres de equipos en el seed | Usar los **12 equipos reales** (Delta FC, Dale Verde, Deportivo VJ, Burton FC, La Mecánica, La Cafetera, Pistoleros FC, La Resaka FC, La Academia, La República FC, Villa España, Seven 24 FC). Son públicos y hacen la demo más reconocible para el cliente. Los **jugadores siempre ficticios**. |

---

## Referencias de trabajo

### Contexto

[Contexto, fuentes y necesidades](docs/01-relevamiento-de-informacion.md) · [Procesos y prioridades de mejora](docs/02-analisis-del-negocio.md)

### Roles y permisos

[Matriz de permisos por rol y equipo](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo)

### Modelo de datos (borrador)

[Diagrama de entidades, atributos y relaciones](docs/04-modelado-del-sistema.md#modelo-conceptual)

### Regla de habilitación

[Condiciones provisionales y evaluación por partido](docs/03-ingenieria-de-requisitos.md#regla-de-habilitación)

### Alertas por partido

[Alertas y visibilidad de motivos](docs/03-ingenieria-de-requisitos.md#alertas-por-partido)

### Alcance

[Entrega de cada requisito en la demo y en el producto](docs/03-ingenieria-de-requisitos.md#requisitos-funcionales) · [Historias de usuario, prioridad y MVP](docs/historias-de-usuario.md)

### Pantallas de la demo

[Navegación y bocetos](docs/05-diseno-funcional.md) · [Guion, escenarios y acta](docs/06-validacion-con-el-cliente.md)

Menú (pedido del cliente, 04/12/2026):
- **Cuerpo neutral:** Inicio (el fixture), Listas de buena fe, Tabla, **Pagos**, **Sanciones**, Temporada, Equipos y canchas, Usuarios y Documentos. En el celular, Sanciones va primero en "Más".
- **Delegado:** Inicio, **Mi equipo** (solo su lista), **Rivales** (los demás equipos, empezando por el próximo rival), Tabla y Documentos: entran los 5 en la barra inferior del celular.
- **Listas:** por equipo o "Todos los equipos", con la **habilitación** y la **sanción** de cada jugador (ordenables). La documentación se abre desde los tres puntos de cada fila.
- **Sanciones:** pantalla de **solo consulta** para el cuerpo neutral, con el historial de todas las temporadas: cada sanción, el total por equipo y el total por jugador, con filtros de temporada, equipo, tipo y estado. Las acciones no se mueven: las automáticas salen del formulario arbitral; las de jugadores (y el fallo del Tribunal) se cargan en la ficha del jugador; las multas y las suspensiones al cuerpo técnico, en Equipos.
- **Temporada:** arriba se elige **qué temporada se está viendo** (por defecto, la actual). Inicio, Listas, Tabla y Equipos muestran esa misma temporada, con un aviso para volver; las anteriores son solo para consultar. Acá se agregan, se cambian y se quitan las **ruedas, fechas y partidos**, siempre a mano (los cruces se sortean fuera del sistema), y se crea la temporada siguiente.
- **Equipos:** alta, edición y baja de equipos en la temporada que se está viendo.
- **Documentos:** el estatuto y el reglamento en PDF, para los dos roles.
- **Sitio público** (sin sesión): **Partidos**, con el fixture y los resultados, y **Noticias**, fuera del MVP. Al entrar se pasa a la app, y al **cerrar sesión** se vuelve al sitio público.
- **Pagos:** dos vistas. **Movimientos**: cobros (flecha verde hacia arriba) y pagos (flecha roja hacia abajo); un cobro puede asociarse a lo que debe un equipo (inscripción, multa) para que se actualice la habilitación. **Cargos**: lo que deben los equipos y sus jugadores, pendientes, pagados o anulados, con el total por cobrar. Casi todos se generan al guardar una inscripción, un pase o un formulario arbitral, con el monto que fija el cuerpo neutral; el cuerpo neutral también puede cargar uno a mano para un equipo, en pesos, UM o UR, y anularlo mientras no tenga cobros. Desde un cargo pendiente se registra su cobro.
- **Pases** queda fuera del menú por ahora. Habilitaciones por fecha también: la consulta por fecha está en la ficha del jugador.

## Plan de iteraciones

Está pensado para **dos personas en paralelo** (A y B). Las reglas para no pisarse están en [AGENTS.md](AGENTS.md#trabajo-en-paralelo).

| Iteración | Persona A | Persona B |
|---|---|---|
| **0. Base compartida** (una persona implementa y la otra revisa) | Preparar [capas y estructura inicial](docs/07-diseno-tecnico-y-arquitectura.md#arquitectura-de-la-demo), rutas vacías y firmas de `habilitacion.js` y `deuda.js`. | Revisar la PR y cargar el conjunto ficticio por entidad para los casos de la demo. |
| **1** | Equipos, delegados, canchas y **lista de buena fe e inscripciones** | Temporada con sus parámetros, sorteo de posiciones, fixture y programación semanal |
| **2** | **Sanciones**: manuales, automáticas, multas por rojas y seguimiento | **Legajo del partido**: planillas y formulario arbitral, tabla y goleadores |
| **3** | **Habilitaciones**, alertas, buscador de jugador y pases | **Contabilidad**: movimientos, cargos y deudas |
| **4** (juntos) | Inicio por rol, pulido con [los principios de UX](docs/principios-ux-animacion.md), revisión en mobile, ensayo del guion de demo | ídem |

Las reglas de dominio dependen unas de otras: las sanciones usan los eventos del formulario arbitral y la habilitación usa inscripciones, sanciones y deuda. Por eso sus **firmas** (entradas y salida) se fijan en la iteración 0 y cada una se prueba con datos del seed, sin esperar la pantalla de la otra persona.

## Decisiones técnicas

[Arquitectura, ejecución y decisiones de producto](docs/07-diseno-tecnico-y-arquitectura.md) · [Convenciones del repositorio](AGENTS.md)

## Datos personales y repo público

[Datos y privacidad](AGENTS.md#datos-y-privacidad)

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-03 | Primer borrador del plan a partir de la reunión interna y de la entrevista 1 con el cliente (02/12/2026). Demo en JS puro; logo provisorio recreado. |
| 2026-12-03 | Se incorporó el relevamiento de la entrevista, se señalaron divergencias en las reglas y se vinculó la próxima entrevista con los pendientes del plan. |
| 2026-12-03 | Se completó la documentación de las siete etapas, con modelos, bocetos y un guion para validar el alcance con la Liga. |
| 2026-12-03 | Se asignó una referencia por tema y se consolidaron el modelo, los requisitos y los escenarios de validación. |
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
| 2026-12-08 | Vuelve una pantalla de Sanciones, ahora como **historial de solo consulta para el cuerpo neutral**: vistas por sanción, por equipo y por jugador, con filtros de temporada (o todas), equipo, tipo y estado. La carga y la anulación siguen en la ficha del jugador y en Equipos. El delegado no la ve. |
| 2026-12-08 | Se define el stack del producto: Angular, API en Node.js con Fastify y PostgreSQL. Se agrega el [diagrama de despliegue](docs/07-diseno-tecnico-y-arquitectura.md#diagrama-de-despliegue) con nodos genéricos y sin servidor de respaldos. En principio solo se completan formularios, sin subir archivos ni imágenes: el almacenamiento de archivos queda como posible expansión. Proveedor, identidad y entornos siguen abiertos. |
| 2026-12-09 | Los formularios del partido se descargan en blanco como PDF, recreados a partir de los formularios en papel de la liga. En el legajo de un partido sin jugar hay un único botón: el cuerpo neutral baja el **formulario arbitral y las dos planillas de jugadores** en un solo archivo, y el delegado, la planilla de su equipo. En Listas de buena fe, con un equipo elegido, se descarga su planilla indicando la fecha y si es local o visitante; se sugieren los datos de su próximo partido. Si una lista no entra en una hoja, los datos del partido van en la primera y el resultado en la última. |
| 2026-12-09 | Las ruedas pasan a llamarse **Apertura** y **Clausura** en toda la demo. La **Liguilla** deja de estar vacía: tiene un fixture de ejemplo con 6 equipos, 5 fechas y 3 partidos por fecha, y su propia tabla. Los equipos salen del Clausura hasta la fecha 9 y no se recalculan. La temporada de ejemplo termina el 30/12 para que entren esas fechas. Los datos de la demo pasan a la versión 4 del almacenamiento. |
| 2026-12-09 | El cliente aclaró que las ruedas, las fechas y los partidos **se deciden cada año** (C-01). Temporada suma su alta, edición y baja manual; la plantilla de todos contra todos queda como opción para una rueda vacía, y ahí se carga el sorteo. Lo que se quita queda anulado, y no se puede quitar lo que tiene partidos jugados o con planilla. Se puede **elegir la temporada que se está viendo** y crear una nueva; el seed suma una temporada 2025 ficticia, solo con resultados y con otro formato. **Equipos** suma alta y baja. Se agrega C-28. Los datos de la demo pasan a la versión 5 del almacenamiento. |
| 2026-12-09 | Se agrega **Documentos**, con el estatuto y el reglamento general en PDF para ver y descargar. Los PDF se generaron desde los Word que entregó la liga, con el mismo texto y sin los datos de autor. El reglamento (marzo de 2026) se comparó con los supuestos de la demo y las diferencias quedaron anotadas en C-01, C-02, C-04, C-08, C-10, C-12, C-14, C-27 y C-28. |
| 2026-12-09 | Los **pases**, los **cupos** y la **pena externa** siguen el reglamento (art. 5, 13 a 23 y 34), con parámetros de la temporada. El pase entre temporadas cuesta ¼ UM además de la inscripción, también si el jugador se inscribe desde la lista; el del día de pases, ½ UM, hasta 3 por equipo y solo jugadores libres. Se controlan los topes de Primera, Oriundo y Juvenil. "Sin cupo especial" pasa a llamarse **Libre**. Los datos de la demo pasan a la versión 6 del almacenamiento. |
| 2026-12-09 | Se agrega el **sitio público**, que es la vista sin sesión: al entrar se pasa a la app y al cerrar sesión se vuelve ahí. Muestra el fixture y los resultados de cada temporada, sin habilitaciones, listas, sanciones ni deudas. Suma una sección de **noticias de ejemplo**, con textos inventados, que **no entra en el MVP**. |
| 2026-12-10 | Se agrega un **tutorial** con capturas, que se abre en un diálogo desde un botón flotante en todas las pantallas, con o sin sesión. Empieza por saber quién puede jugar y por encontrar la documentación de un partido. |
| 2026-12-10 | Se unifica la **interfaz** con un solo estilo de referencia, el de las apps de resultados de fútbol. El fixture, el legajo, las listas y las tablas comparten los componentes `ui-partido`, `ui-plegable`, `ui-segmentos` y `ui-chips`, y en el celular las tablas se leen como listas de filas. No cambian las reglas ni los datos. Las capturas del tutorial se rehicieron con la interfaz nueva. |
| 2026-12-10 | Las **multas al equipo** se cargan a mano en Equipos: descripción, monto y artículo opcional (el artículo también se puede poner en una suspensión al cuerpo técnico o al delegado). Se quita el catálogo de multas del art. 72 de los parámetros de la temporada, de su sección en Temporada y del MER. La multa por expulsados (art. 70) sigue saliendo sola. |
| 2026-12-11 | La **UM y la UR** pasan a tener cotizaciones con historial (valor desde una fecha), en lugar de un valor fijo en los parámetros de la temporada. Un cargo guarda su unidad (pesos, UM o UR) y su monto restante. Al pagar, el monto en pesos se convierte con la cotización del día del pago y se descuenta del restante; anular el pago lo repone. Las multas por expulsados quedan en UM y las manuales se cargan en pesos, UM o UR, con el artículo u otros datos en observaciones. Temporada tiene un botón «Cambiar UM y UR» que agrega una cotización desde la fecha elegida. El número de la lista de buena fe pasa a llamarse `numero_lbf`. Suposición marcada con TODO(C-14): falta que la liga confirme que una deuda en UM o UR se paga al valor del día del pago. En el MER los atributos se escriben en snake_case. |
| 2026-12-11 | Los **atributos de las entidades** se escriben en snake_case en todo el código, igual que en el MER (`equipo_temporada_id`, `monto_restante`). Las variables y funciones siguen en camelCase. Regla nueva en AGENTS.md. Los datos guardados de la demo se regeneran. |
| 2026-12-11 | **Pagos** suma la vista **Cargos**: lista de lo que deben los equipos y sus jugadores, con estado (pendiente, pagado o anulado), búsqueda, filtros y el total por cobrar al valor de hoy. Se puede **crear un cargo a mano** para un equipo (concepto, pesos, UM o UR, monto y fecha), que cuenta como deuda del equipo (TODO(C-15)), y anularlo si no tiene cobros. Desde el detalle de un cargo pendiente se registra su cobro con el cargo ya elegido. Revierte la decisión del 2026-12-04 de no crear cargos a mano. |
| 2026-12-11 | Se quita el **sorteo de posiciones** del fixture: el cuerpo neutral lo sigue haciendo como hasta ahora, fuera del sistema, y carga todas las fechas y los partidos a mano. Temporada pierde «Usar la plantilla» (todos contra todos según la posición), Inicio pierde la sección «Sorteo de posiciones» y Equipos la columna Posición. El equipo en temporada ya no guarda `posicion`. Los cruces de todos contra todos quedan solo para fabricar el fixture ficticio del seed. |
| 2026-12-11 | **Temporada** pierde las secciones **Montos** y **Tarjetas, multas y tabla**, para simplificar el MVP. Los montos y las sanciones se fijan en cada acción: al **inscribir** y al **registrar un pase**, el cuerpo neutral escribe el monto de la inscripción y del pase (0 = no se cobra; al delegado se le cobra el de la temporada); al **guardar el formulario arbitral**, la app sugiere las suspensiones por roja y por amarillas y la multa por expulsados, y el cuerpo neutral fija las fechas y el monto o las descarta. Los parámetros de la temporada quedan como valores sugeridos, y también siguen fijos los cupos, la pena externa y los puntos de la tabla. Quedan sin uso `monto_confirmacion`, `monto_derecho_protesta` y `ur_equipo_nuevo`. |
| 2026-12-11 | Los partidos dejan de tener **hora de fin**: se programan con cancha, día y hora. Dos partidos chocan solo si son en la misma cancha, el mismo día y a la misma hora. Se quita el atributo `hora_fin` del MER y del modelo. |
| 2026-12-11 | Se agregan las [historias de usuario](docs/historias-de-usuario.md), escritas a partir de la revisión de la demo: 78 historias en 13 grupos, con prioridad del 1 al 4, si entran en el MVP y qué expansión se recomienda para cada una. El MVP lo van a hacer unos 6 estudiantes en 2 o 3 semanas: entran solo las de prioridad 1 y 2 (40), y quedan fuera el sitio público, Pases, Protestas, la auditoría (anular en vez de borrar, quién cargó cada dato) y lo que solo sirve desde la segunda temporada. Proponen sumar al MVP la corrección del formulario arbitral y la deuda y los gastos visibles para el delegado (C-21). Falta revisarlas con la Liga. |
| 2026-12-11 | La lista de buena fe deja de tener **fecha de cierre**: se quita `cierre_lista_buena_fe` de la temporada, de sus fechas clave, del MER y de la regla RN-03. Solo queda el cierre de inscripciones al empezar la Liguilla (C-09). Los datos de la demo pasan a la versión 10 del almacenamiento. |
| 2026-12-11 | La demo suma las historias del MVP que faltaban. El cuerpo neutral puede **corregir el formulario arbitral** (LEG-04): se recalcula el resultado, se anulan las sanciones que ya no corresponden y se crean las nuevas, y la versión anterior queda guardada. El delegado tiene **Cuentas del equipo** desde «Mi equipo» (PAG-06), con lo que debe y lo que pagó, y los **totales de la liga por rubro** y por período (PAG-07); los pagos piden un rubro y el de los cobros sale de lo que se paga. Los rubros son provisorios (`TODO(C-21)`). También se agregan el **fair play** en la tabla (TAB-04, orden provisorio por C-27) y la **tabla y los goleadores en el sitio público** (PUB-02). Los datos de la demo pasan a la versión 11 del almacenamiento. |
| 2026-12-11 | Se agrega el botón **MVP**, al lado del tutorial: abre un panel lateral (una hoja inferior en el celular) que explica, para la pantalla que se está viendo, qué entra en el MVP, qué es expansión recomendada y qué queda fuera, con la historia de usuario de cada punto y números sobre la pantalla. El **tutorial** se rehace como centro de ayuda: guías a la izquierda con búsqueda, una guía por vez con pasos numerados y capturas, y se abre en la guía de la pantalla actual. |
| 2026-12-11 | **Elegir la temporada que se está viendo** (FIX-05) entra en el MVP, con prioridad 2: el MVP pasa a tener 41 historias. |
| 2026-12-11 | En Pagos, la vista **Cobros y pagos** pasa a llamarse **Movimientos**, como en el glosario. |
| 2026-12-11 | Las **noticias de ejemplo** suman una imagen cada una: ilustraciones propias en `src/assets/noticias/`, sin fotos de terceros. Es adicional: queda como expansión recomendada de PUB-03, fuera del MVP. |
| 2026-12-11 | Las **historias de usuario** pasan al formato del backlog funcional v0.1 (HU-nn en 10 épicas, prioridad Imprescindible / Importante / Posterior, etapa y criterios Dado / Cuando / Entonces), con el alcance del MVP de las nuestras y su ampliación recomendada: [docs/historias/historias-de-usuario.pdf](docs/historias/historias-de-usuario.pdf), versión 0.2. |
| 2026-12-12 | **Noticias** pasa también al menú de la app, para los dos roles, con las mismas noticias del sitio público. El **cuerpo neutral** puede **publicar** noticias (título, categoría, resumen y texto, sin imagen): se ven enseguida en la app y en el sitio público. Sigue **fuera del MVP** (PUB-03). En la demo se guardan en el navegador, como el resto de los datos. |
| 2026-12-12 | La app toma los **colores de los documentos** del equipo (backlog de historias): azul marino `#0B0B6E` en los títulos y los encabezados de tabla, azul `#1717B0` y lila `#EEF0FC` en los avisos, durazno `#FFF2E8`, y grises azulados en el texto, los bordes y el fondo. El naranja de marca y el de los botones no cambian. Todo sale de `tokens.css` y respeta el contraste AA. Siguen provisorios hasta tener los colores oficiales (C-24). Las capturas del tutorial se rehicieron con los colores nuevos. |
| 2026-12-12 | Se documentan los **flujos de la app** en [docs/flujos-de-la-app.md](docs/flujos-de-la-app.md): 19 flujos principales y 12 subflujos, cada uno con sus pasos, sus errores, las historias que cubre, si entra en el MVP y un **diagrama de flujo** por carriles (SVG, con los colores de los documentos). Se generan con `node docs/flujos/generar.mjs` desde `docs/flujos/flujos.mjs`. La tabla de flujos del [diseño funcional](docs/05-diseno-funcional.md#flujos-y-respuesta-de-la-interfaz) pasa a los recorridos de la demo actual. |
| 2026-12-14 | Se agrega la **base de datos del producto** en [database/](database/): scripts para PostgreSQL 17 (tipos, tablas, índices, funciones, triggers y datos de prueba), las consultas de la API agrupadas por entidad en `database/querys/` y los tipos para el cliente en `database/types.ts`. Para el MVP se simplifica respecto de la demo: claves `serial`; `usuario` suma `username` y la contraseña va en otra tabla con bcrypt (pgcrypto); no se guarda quién hizo cada cosa (responsables, `cargada_por`, `validado_por`, versiones del legajo); la inscripción usa como clave `(jugador_id, equipo_temporada_id)` y de los documentos solo guarda `firma_registrada` (la cédula y la foto se revisan a mano); la anulación queda solo en cargos y movimientos, y lo demás se borra; la temporada pierde los parámetros de cupos y la pena externa. Los triggers recalculan el saldo de los cargos con la cotización del día del pago y anulan el cargo cuando se borra su multa, su pase o su inscripción. Se agrega el [modelo físico](docs/diagramas/modelo-fisico-db.md) y el MER pasa a los colores de los otros diagramas. El `pdfGenerator` recibe cada jugador como `{ numero_lbf, nombre, apellido }`, igual que la base. La demo en `src/` no cambia. |
