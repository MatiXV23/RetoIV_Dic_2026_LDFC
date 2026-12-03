# Plan de la demo: gestión de la Liga Salteña de Fútbol Comercial

> **Estado:** borrador para discusión del equipo. **Todavía no hay código.**
> Fuentes: reunión interna, [notas de la entrevista del 02/12/2026](docs/reuniones/2026-12-02-entrevista-1.md) y [relevamiento de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md).
> Consultá el [índice de la documentación](docs/README.md#etapas-del-proyecto) para ubicar la referencia de cada tema.
> Para opinar, abrí un issue o una PR que modifique este archivo. Si cambiás el alcance o una suposición, actualizá también la tabla de pendientes.

---

## Pendiente de confirmar

Los supuestos de la demo se documentan junto a cada requisito. En el código, su referencia es `// TODO(C-xx)`, usando el ID de esta tabla.

**Estados:** ✅ aclarado en la entrevista (igual conviene validarlo) · 🟡 sabemos una parte · ⏳ sin información.

| ID | Tema | Qué queda por confirmar | Referencia | Confirma | Estado |
|---|---|---|---|---|---|
| C-01 | Formato de la temporada | Correspondencia de Apertura y Clausura con las ruedas, efecto en el acumulado y clasificación a Liguilla. | [Temporada y fases](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | 🟡 |
| C-02 | Fixture | Plantilla de cruces vigente y responsabilidades de programación. La referencia parcial del fixture cubre las primeras cuatro fechas. | [Programación actual](docs/02-analisis-del-negocio.md#procesos-actuales) | Cliente | 🟡 |
| C-03 | Datos del jugador | Campos mínimos, respaldo de la fecha de nacimiento para el cupo Juvenil y necesidad de otros datos de contacto. | [Jugador e inscripción](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | 🟡 |
| C-04 | Cupos | Definición oficial de Primera, Oriundo y Juvenil. Confirmar continuidad, edad de corte, compatibilidad y topes. | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-05 | Número de lista y N.º LSF | Determinar la relación entre ambos números y cuál se conserva entre temporadas. | [Modelo de lista](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | ⏳ |
| C-06 | Habilitación | Validar cada condición, su vigencia y el efecto de correcciones posteriores sobre un partido pasado. | [Regla de habilitación](docs/03-ingenieria-de-requisitos.md#regla-de-habilitación) | Cliente | 🟡 |
| C-07 | Documentación | Confirmar controles, vigencia del documento, evidencia de firma y si hace falta que el carné ya esté emitido. | [Inscripción y controles](docs/03-ingenieria-de-requisitos.md#regla-de-habilitación) | Cliente | 🟡 |
| C-08 | Pases y participación externa | Ventanas y excepciones, evidencia admitida y acceso institucional para verificar participación externa. | [Reglas de inscripción y pases](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Cliente | 🟡 |
| C-09 | Plazos de inscripción | Fecha tope de la lista y de las altas individuales. Resolver diferencias entre fuentes y quién autoriza un alta tardía. | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-10 | Tipos de sanción y pena externa | Umbral, alcance y evidencia admitida de una sanción externa al inscribir. | [Reglas de disciplina](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Reglamento | 🟡 |
| C-11 | Amarillas y expulsiones | Umbrales, reinicios, doble amonestación y distinción entre alerta, suspensión automática y resolución. | [Reglas de disciplina](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Reglamento | 🟡 |
| C-12 | Cumplimiento y arrastre de sanción | Fecha inicial y cómputo de aplazamientos, libres, Liguilla, pases y cambio de temporada. | [Escenarios de validación](docs/06-validacion-con-el-cliente.md#escenarios-para-revisar) | Reglamento | 🟡 |
| C-13 | Formularios y cierre de partido | Firmas por documento, responsables de validar, corregir y publicar, y resolución de discrepancias. | [Legajo del partido](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | 🟡 |
| C-14 | Montos y vigencias | Tabla de aranceles, diferencia entre UM y UR, valores vigentes y si el pase incluye la inscripción. | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-15 | Deuda y habilitación | Obligaciones exigibles, vencimiento, pagos parciales y quién aplica o levanta cada impedimento. | [Reglas de tesorería](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Cliente | 🟡 |
| C-16 | Lista de buena fe | La distinción entre lista anual y planillas por encuentro se aclaró en la entrevista. | [Vínculos del modelo](docs/04-modelado-del-sistema.md#modelo-conceptual) | Cliente | ✅ |
| C-17 | Formularios del delegado | Quién puede registrar, revisar y corregir cada formulario y cómo se resuelven conflictos de información. | [Permisos de la demo](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) | Cliente | 🟡 |
| C-18 | Qué ve cada delegado | Campos, motivos y documentos que puede consultar, descargar o editar para su club y para un rival. | [Permisos de la demo](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) | Cliente | 🟡 |
| C-19 | Multas por rojas | Qué expulsiones cuentan, escala, reinicio del acumulado y deuda que genera cada tramo. | [Reglas de disciplina y tesorería](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Cliente | 🟡 |
| C-20 | Protestas | Inicio de plazos, falta de descargo, aplazamientos, firmeza y efectos del fallo. | [Validación del expediente](docs/06-validacion-con-el-cliente.md#escenarios-para-revisar) | Cliente | 🟡 |
| C-21 | Transparencia económica | Si el delegado accede también a balance, resumen de gastos o recibos propios. | [Permisos de la demo](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) | Cliente | 🟡 |
| C-22 | Archivo histórico | Cobertura por fuente, custodia, vigencia y retención de documentos personales. | [Contexto](docs/01-relevamiento-de-informacion.md#contexto-del-negocio) · [Migración](docs/07-diseno-tecnico-y-arquitectura.md#migración-y-verificación-de-datos) | Cliente | 🟡 |
| C-23 | Equipos nuevos | Orden de presentación y cobro, unidad del cargo, forma de votación y evidencia de aprobación. | [Requisitos funcionales](docs/03-ingenieria-de-requisitos.md#requisitos-funcionales) | Cliente | 🟡 |
| C-24 | Logo y colores | Vectorial oficial, códigos de color, tipografía del logotipo y escudos en buena calidad. | [Identidad visual](AGENTS.md#estética-y-ux) · [Archivos provisorios](docs/branding/provisorio/README.md) | Cliente | 🟡 |
| C-25 | Planillas actuales | Obtener muestras anonimizadas y acordar criterio para reconciliar identificadores, totales y faltantes. | [Migración](docs/07-diseno-tecnico-y-arquitectura.md#migración-y-verificación-de-datos) | Cliente | 🟡 |
| C-26 | Normativa y vigencia | Copias oficiales, fecha de vigencia y artículo de cada regla. Resolver qué edición correspondía a la entrevista. | [Evidencia de la entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md#diferencias-entre-las-fuentes) | Cliente | 🟡 |
| C-27 | Posiciones y estadísticas | Puntuación, desempates, fair play, criterio de resultado firme y recálculo tras correcciones y fallos. | [Reglas de negocio](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) | Cliente y reglamento | 🟡 |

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

- [ ] Estatuto y reglamentos oficiales con fecha de vigencia (C-26). Guardar las versiones compartibles en [estatuto](docs/estatuto/) y [reglamento](docs/reglamento/).
- [ ] Tabla de aranceles y multas, y criterios oficiales de puntuación, clasificación y desempate (C-14, C-19, C-27).
- [ ] Planillas de buena fe, participación, tarjetas, sanciones y clasificación. Incluir modelo de carné y conservar identificadores ficticios coherentes entre archivos (C-07, C-25).
- [ ] Las dos planillas de jugadores y el formulario arbitral de un mismo partido, con un resultado que se pueda comparar con su publicación (C-13, C-27).
- [ ] Plantilla de cruces por posición y fixture completo de 2026 para reconstruir la lógica del sorteo (C-02).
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

[Entrega de cada requisito en la demo y en el producto](docs/03-ingenieria-de-requisitos.md#requisitos-funcionales)

### Pantallas de la demo

[Navegación y bocetos](docs/05-diseno-funcional.md) · [Guion, escenarios y acta](docs/06-validacion-con-el-cliente.md)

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
