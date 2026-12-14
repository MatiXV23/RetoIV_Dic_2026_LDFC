# 03. Ingeniería de requisitos

Esta es la especificación de requisitos del sistema (SRS). Define qué capacidades se incluyen en la demo, qué queda por acordar para el producto y cómo se comprobará cada necesidad. La demo sirve para revisar las reglas y los recorridos con la Liga. Sus requisitos se prueban con datos de ejemplo y con los perfiles del proyecto.

### Documentos de referencia del SRS

| Contenido | Referencia |
| --- | --- |
| Contexto y perfiles | [Relevamiento de información](01-relevamiento-de-informacion.md#personas-y-necesidades) |
| Problema y prioridades del negocio | [Análisis del negocio](02-analisis-del-negocio.md) |
| Origen del requisito | [Tramos de entrevista por RF](reuniones/2026-12-02-relevamiento-entrevista-1.md#fuente-y-trazabilidad) |
| Definiciones y términos | [Glosario del proyecto](../AGENTS.md#textos-ui-copy) |
| Restricciones del alcance | [Pendientes del plan](../PLAN.md#pendiente-de-confirmar) y [arquitectura](07-diseno-tecnico-y-arquitectura.md) |
| Modelos y comprobación | [Casos de uso y diagramas](04-modelado-del-sistema.md) y [escenarios VA](06-validacion-con-el-cliente.md#escenarios-para-revisar) |
| Historias, prioridad y MVP | [Historias de usuario](historias-de-usuario.md) |

## Requisitos funcionales

La prioridad de la primera revisión es una propuesta basada en el relevamiento. **Imprescindible** identifica lo necesario para recorrer el partido, la habilitación y los permisos. **Importante** identifica otras capacidades de la demo que se revisan después de ese recorrido. **Posterior** indica una ampliación que se puede contrastar con documentación antes de implementarla. La Liga confirma el orden en la validación.

| ID | Alcance de la demo | Ampliación prevista o por confirmar | Prioridad de revisión | Validación y pendientes |
| --- | --- | --- | --- | --- |
| RF-01 | Crear temporadas y elegir cuál se consulta. Cargar, cambiar y quitar a mano sus ruedas, fechas y partidos, porque el formato se decide cada año. Configurar equipos participantes, fechas clave y parámetros por temporada. | Incorporar el historial operativo, la normativa vigente y el formato oficial de la Liguilla. | Importante | VA-08 · C-01, C-02, C-26 |
| RF-02 | Gestionar equipos (alta, edición y baja por temporada), delegados y canchas. Registrar confirmación y dejar a un equipo nuevo pendiente de asamblea. | Tramitar el ingreso completo, con presentación, cobros, votación y constancia de la decisión. | Importante | VA-08 · C-14, C-23, C-28 |
| RF-03 | Reutilizar la ficha de un jugador mediante los campos de búsqueda permitidos. Inscribirlo en la lista de buena fe por equipo y temporada, registrar cupo y controles documentales, y generar el cargo de inscripción. | Custodiar la documentación y formalizar las altas tardías. Revisar emisión e impresión de carnés. | Imprescindible | VA-01 · C-03 a C-07, C-09, C-15, C-16 |
| RF-04 | Registrar pases entre temporadas o dentro de la ventana habilitada. Vincular las inscripciones de origen y destino y generar el cargo configurado. Registrar el cupo declarado y la verificación externa de forma manual. | Evaluar una integración institucional con OFI o COMET. | Importante | VA-09 · C-04, C-08, C-10, C-14 |
| RF-05 | Cargar a mano los cruces que el cuerpo neutral sortea fuera del sistema. Programar manualmente cancha, día y hora. Consultar el fixture por fecha y equipo. | Evaluar el sorteo semanal digital y la comunicación de cambios según el procedimiento acordado. | Imprescindible | VA-02, VA-08 · C-01, C-02, C-15 |
| RF-06 | Consultar el legajo desde el fixture y registrar sus tres formularios como datos estructurados. Los campos del encuentro, las planillas y el formulario arbitral figuran en el [modelo del legajo](04-modelado-del-sistema.md#legajo-del-partido). | Incorporar adjuntos, firmas y proceso formal de validación, cierre y corrección según lo que confirme la Liga. | Imprescindible | VA-02, VA-04 · C-13, C-17, C-18, C-25 |
| RF-07 | Gestionar sanciones manuales y automatismos de ejemplo, multas, cumplimiento e historial. Consultar por jugador o equipo el estado para el próximo partido o una fecha elegida. La búsqueda muestra el estado y da acceso al historial según [permisos](#permisos-de-consulta-de-la-demo). | Aplicar las reglas reglamentarias verificadas y custodiar las resoluciones que correspondan. | Imprescindible | VA-01, VA-03, VA-05 · C-06 a C-08, C-10 a C-12, C-15, C-18, C-19 |
| RF-08 | Derivar posiciones y goleadores del mismo registro del partido según [RN-07](#reglas-de-negocio). | Confirmar puntuación, desempates, fair play, premiación y efectos oficiales de las correcciones o fallos. | Importante | VA-04 · C-01, C-13, C-27 |
| RF-09 | Consultar antecedentes desde el legajo. | Tramitar protestas, pruebas, notificaciones, descargos, fallos y efectos del expediente. | Posterior | VA-07 · C-13, C-20, C-27, D-04 |
| RF-10 | Registrar cargos, ingresos, egresos y comprobantes. Consultar deudas con los [permisos de la demo](#permisos-de-consulta-de-la-demo). | Evaluar balance anual, reportes, exportaciones, información financiera para los clubes y pasarela de pagos. | Imprescindible | VA-06, VA-09 · C-14, C-15, C-19, C-21 |
| RF-11 | Consultar el historial de jugadores, temporadas, legajos y registros anulados. | Migrar el archivo histórico verificado y ampliar la conservación de formularios, fallos y otros documentos oficiales. | Importante | VA-03, VA-10 · C-05, C-22, C-25, C-26 |
| RF-12 | Seleccionar una sesión simulada y aplicar el alcance de cada perfil indicado en la [matriz de permisos](#permisos-de-consulta-de-la-demo). | Definir la autenticación real y el alcance del sitio público. La demo muestra sin sesión el fixture y los resultados, y noticias de ejemplo que no entran en el MVP. La entrevista menciona también posiciones y redes de clubes. | Imprescindible | VA-05, VA-07 · C-17, C-18, C-21, P17 |

La instalación inicial, los datos de ejemplo y el reinicio se describen en [arquitectura de la demo](07-diseno-tecnico-y-arquitectura.md#arquitectura-de-la-demo). Las condiciones de almacenamiento, identidad y despliegue para el producto están en la [evolución técnica](07-diseno-tecnico-y-arquitectura.md#evolución-al-producto).

### Dependencias para validar

- RF-07 necesita la inscripción y sus controles (RF-03), el partido y sus eventos (RF-05, RF-06) y el saldo aplicable (RF-10). RF-12 limita el detalle visible.
- RF-08 toma el resultado y los goles registrados en RF-06. Para probar un recálculo, usar VA-04.
- La ampliación de RF-09 se apoya en el legajo (RF-06) y en los registros que el fallo puede modificar (RF-08, RF-10).

### Permisos de consulta de la demo

Los integrantes del [cuerpo neutral](01-relevamiento-de-informacion.md#personas-y-necesidades) comparten el acceso de gestión en la demo. Puede haber varios delegados por equipo y la Liga administra los usuarios. El alcance de los perfiles se valida en C-17, C-18 y C-21.

| Módulo | Cuerpo neutral | Delegado de su equipo | Delegado de otro equipo |
| --- | --- | --- | --- |
| Temporada, parámetros y plazos | Gestiona. | Consulta fechas y plazos. | Consulta fechas y plazos. |
| Fixture | Gestiona ruedas, fechas, partidos y programación. | Consulta. | Consulta. |
| Formulario arbitral | Carga y consulta. | Consulta. | Consulta. |
| Planilla de jugadores | Consulta y corrige. | Carga la de su equipo y consulta sus avisos autorizados. | Consulta quién jugó. |
| Tabla y goleadores | Consulta. | Consulta. | Consulta. |
| Lista de buena fe | Gestiona y verifica la documentación. | Consulta y carga la lista propia. | Consulta nombre, número y estado de habilitación. |
| Pases | Gestiona. | Solicita en el período habilitado. | — |
| Sanciones | Gestiona y consulta el historial de todas las temporadas, por equipo y por jugador. | Consulta los datos deportivos autorizados. | Consulta los datos deportivos autorizados. |
| Habilitaciones, alertas y búsqueda | Consulta estados y motivos. | Consulta estado y motivos autorizados. | Consulta el estado permitido (C-18). |
| Movimientos | Gestiona. | — | — |
| Deudas | Gestiona. | Consulta la deuda de su equipo. | — |
| Usuarios, equipos y canchas | Gestiona. | — | — |
| Estatuto y reglamento | Consulta. | Consulta. | Consulta. |

Sin sesión, el sitio público muestra solo el fixture y los resultados: equipos, día, hora, cancha y goles de cada partido, además de las noticias, que no entran en el MVP. No muestra jugadores, listas, habilitaciones, sanciones ni deudas.

En la demo, la carga del delegado se guarda directamente. El cuerpo neutral verifica la cédula al inscribir, la foto y la firma. La aprobación y el cierre para el uso real quedan por confirmar (C-07 y C-13). Los motivos documentales y económicos quedan restringidos al cuerpo neutral y, dentro del alcance aprobado, al delegado propio. La gestión de datos personales se rige por [las pautas de privacidad del repositorio](../AGENTS.md#datos-y-privacidad).

## Requisitos no funcionales

| ID | Criterio y referencia | Cómo verificarlo |
| --- | --- | --- |
| RNF-01 | Usabilidad según las [reglas de UX](../AGENTS.md#reglas-de-ux). | Medir el recorrido desde Inicio para localizar un partido, un jugador y sus alertas con ambos perfiles. |
| RNF-02 | Accesibilidad y adaptación según las [convenciones de accesibilidad](../AGENTS.md#accesibilidad-y-mobile) y de [movimiento](../AGENTS.md#reglas-de-animación). | Probar formularios y diálogos con teclado, verificar contraste, áreas de toque y respeto por la preferencia de movimiento reducido. |
| RNF-03 | Privacidad según la [matriz de permisos](#permisos-de-consulta-de-la-demo), también en filtros, búsquedas, legajos, alertas y salidas. | Ejecutar las consultas de VA-05. En el producto, comprobar la misma restricción al solicitar los datos directamente al servicio. |
| RNF-04 | Trazabilidad según [RN-09](#reglas-de-negocio). Vincular cada dato derivado a su registro de origen. | Rastrear una alerta o cifra hasta su formulario, sanción o movimiento. Verificar que una corrección conserva el antecedente y actualiza los efectos que correspondan. |
| RNF-05 | Rendimiento percibido y manejo de listas según las [reglas de UX](../AGENTS.md#reglas-de-ux). Los objetivos operativos del producto se acuerdan en P19. | Ensayar con un plantel ficticio de 65 personas y varias fechas. Revisar el resultado visible al filtrar, guardar y reintentar. |
| RNF-06 | Continuidad según el [almacenamiento previsto para la demo](07-diseno-tecnico-y-arquitectura.md#almacenamiento-de-la-demo) y los controles de recuperación del producto. | Recargar el navegador y comprobar el caso en curso. En el producto, ensayar una restauración de datos y adjuntos con sus permisos. |
| RNF-07 | Migración verificable según el [procedimiento de migración](07-diseno-tecnico-y-arquitectura.md#migración-y-verificación-de-datos). | Comparar totales e incidencias de una muestra anonimizada por fuente y temporada (VA-10). |
| RNF-08 | Mantenibilidad. Los plazos, aranceles y umbrales que cambian por temporada se actualizan como parámetros. | Ajustar un umbral de prueba en una temporada y volver a ejecutar el caso. La edición anterior conserva sus valores y resultados. |

## Reglas de negocio

| ID | Regla o supuesto para la demo | Estado o pendiente |
| --- | --- | --- |
| RN-01 | La lista de buena fe es anual por equipo. El número identifica la inscripción dentro del ámbito que confirme la Liga. | La distinción entre lista y planillas de partido surge de la entrevista. Pendiente la relación entre número de lista y N.º LSF (C-05 y C-16). |
| RN-02 | Aplicar la [regla de habilitación](#regla-de-habilitación) al partido o fecha consultados. | Predicados provisionales (C-06 a C-08, C-11, C-12, C-15, C-19). |
| RN-03 | Configurar por temporada el cierre de inscripciones (el inicio de la Liguilla) y el día de pases. La lista de buena fe no tiene fecha de cierre propia. Aplicar los topes de cupos (reglamento, art. 15 a 19 y 23), los límites y montos de los pases (art. 20 y 20 bis) y el impedimento por una pena externa de 10 partidos o más (art. 34). Durante la demo usar cupo declarado y constancia manual de la verificación externa. | Confirmar cortes, recambio de Primera, acreditación de juveniles y prueba externa (C-04, C-08 a C-10). |
| RN-04 | La firma del jugador es la evidencia usada en el procedimiento relatado para acreditar su participación. Una participación se cuenta una sola vez por encuentro. | Confirmar cómo tratar firmas faltantes o en conflicto, y cuál es el registro oficial (C-13). |
| RN-05 | Distinguir evento, sanción y cumplimiento. Configurar como ejemplo una suspensión por cinco amarillas y una fecha automática por roja. Conservar el saldo para revisar el cambio de temporada. | Confirmar doble amonestación, roja, reinicio, aplazados, fechas libres, Liguilla y arrastre (C-10 a C-12). |
| RN-06 | Calcular la deuda con los cargos vigentes y los movimientos aplicados a ellos. Parametrizar aranceles, valor de la UM y multas por temporada. Como ejemplo configurable, las multas por 5, 10 y 15 rojas son de 2, 4 y 8 UM respectivamente. | Confirmar montos, UM y UR, acumulación de rojas, exigibilidad y efecto de una regularización (C-14, C-15, C-19, C-21). |
| RN-07 | Derivar posiciones y goleadores del resultado y los goles del legajo. El efecto de un fallo se incorpora al registro según el procedimiento que apruebe la Liga. | Confirmar qué registro queda firme, las correcciones, puntos y desempates (C-13, C-20, C-27). |
| RN-08 | Los efectos deportivos y económicos de una protesta se aplican a partir de la resolución del órgano competente. | Regla para la etapa de producto. Confirmar plazos, trámite sin descargo, suspensión y devoluciones (C-20, D-04). |
| RN-09 | Conservar los registros anulados con motivo, responsable y fecha. La corrección mantiene el vínculo con su respaldo y la fecha de efecto. | Decisión de la demo. Confirmar retención y cómo se interpretan las correcciones históricas (C-06, C-13, C-22, C-27). |
| RN-10 | Asociar cada temporada con la normativa aplicable. Identificar los supuestos de la demo mediante los C-xx. | Confirmar estatuto, reglamento y vigencia con los [insumos solicitados](../PLAN.md#documentos-que-faltan) (C-26). |

### Regla de habilitación

Como supuesto de la demo, un jugador queda habilitado si reúne las siguientes condiciones **a la fecha del partido**:

1. Tiene una inscripción activa en la lista de buena fe del equipo para esa temporada, registrada antes de la fecha del partido.
2. Tiene registrado el control de vigencia de la cédula **al inscribir**, además de la foto y la firma.
3. Sus suspensiones tienen saldo cero de fechas pendientes en ese momento.
4. Carece de una marca de descarte vigente por participación en la liga oficial durante esa temporada.
5. Tiene saldo cero en sus cargos de inscripción o pase.
6. El equipo tiene saldo cero en su deuda, incluidas las multas.

El alta también está sujeta al plazo de RN-03 y al impedimento por sanción externa mayor a diez partidos, según lo mencionado en la entrevista (C-09, C-10). El cálculo usa fechas de efecto para reconstruir la habilitación histórica. El tratamiento de una corrección posterior sobre un partido anterior sigue abierto (C-06, C-13). El resultado incluye el estado y motivos como «Falta firma» o «Le quedan dos fechas de sanción». Su visibilidad sigue la [matriz de permisos](#permisos-de-consulta-de-la-demo).

### Alertas por partido

| Ubicación | Respuesta de la demo |
| --- | --- |
| Inicio | Mostrar próximos partidos con la cantidad de jugadores no habilitados. Priorizar los partidos del equipo del delegado. |
| Legajo | Mostrar el estado de ambos clubes y el detalle autorizado, incluidos los impedimentos económicos según la [matriz de permisos](#permisos-de-consulta-de-la-demo). |
| Carga de la planilla | Avisar cuando se registra la firma de un jugador no habilitado para el encuentro. |
| Consulta disciplinaria | Indicar, cuando se pueda derivar de los datos, que resta una amarilla para suspender o que el jugador cumple su última fecha en ese partido. |

Las alertas se muestran dentro de la demo. WhatsApp, correo y notificaciones push corresponden a una ampliación futura. Ver los [bocetos de estas vistas](05-diseno-funcional.md#bocetos-para-revisar).
