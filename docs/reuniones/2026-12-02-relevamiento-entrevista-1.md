# Sistema de gestión de la Liga Salteña de Fútbol Comercial

Relevamiento inicial para el análisis funcional, basado en la entrevista del 2 de diciembre de 2026. El documento sirve para revisar el alcance con la Liga, contrastar las reglas con sus fuentes y preparar casos verificables antes del desarrollo.

## Objetivos

1. **Saber quién puede jugar el próximo partido.** Reunir los formularios oficiales, las participaciones y las sanciones para consultar la habilitación de un jugador con su motivo y respaldo. Es el problema principal señalado en la entrevista.
2. **Publicar estadísticas coherentes.** Obtener posiciones, goles y otros indicadores del mismo registro de resultados y eventos validados, incluida la incidencia de correcciones y fallos.
3. **Conservar el historial de la Liga.** Recuperar los registros disponibles sobre jugadores y competiciones, mantener la continuidad entre temporadas y facilitar la consulta de documentos.
4. **Mejorar la gestión y la transparencia.** Facilitar la consulta de formularios, protestas, fallos y balances según el perfil de acceso, y reducir la recarga manual de información.

## Cómo trabaja la Liga hoy

- Organiza una temporada anual. En la temporada descrita se mencionan 12 equipos, seis partidos por jornada y 22 fechas de fase regular. Se llevan Apertura, Clausura, acumulado y Liguilla. Estos datos sirven de referencia para el análisis.
- Los delegados gestionan la participación de sus clubes y presentan las listas de buena fe. Secretaría recibe y conserva documentación. Tesorería registra cobros y movimientos. El cuerpo de neutrales organiza y supervisa el campeonato.
- Se sortean los cruces y luego se asignan semanalmente horarios y canchas según disponibilidad. La coordinación se comunica por WhatsApp. Cada encuentro genera dos formularios de equipo y uno arbitral.
- La participación se transcribe desde las firmas en papel. Varias planillas cruzan esa información con tarjetas, sanciones y resultados. Las publicaciones en redes pueden diferir de las cifras internas.
- Se mencionan aproximadamente tres años de historial gestionado y, por separado, unos cinco años desde el inicio del escaneo de documentos en Drive. La cobertura real de ambas fuentes debe inventariarse. [E1–E4](#fuente-y-trazabilidad)

## Requisitos funcionales

La columna **Necesidad** recoge lo expresado en la entrevista o su traducción directa a una función del sistema. La columna **Decisión pendiente** indica qué debe acordarse antes de aplicar una regla o cerrar su alcance.

| ID | Necesidad | Decisión pendiente | Fuente |
| --- | --- | --- | --- |
| RF-01 | Gestionar temporadas, competencias o fases, jornadas, equipos participantes y resultados. Consultar las ediciones anteriores y asociar a cada temporada la versión del reglamento que corresponda. | Formato por fase, cupo de equipos, calendario, clasificación a Liguilla, desempates y procedimiento de apertura, cierre y regularización de temporadas. | [E1, E3, E4](#fuente-y-trazabilidad) |
| RF-02 | Diferenciar la confirmación de un equipo existente y el ingreso de uno nuevo. Registrar pagos y entrega de la lista de buena fe. Para equipos nuevos, guardar escudo, contactos, autoridades y constancia de aprobación en asamblea por mayoría simple, según lo descrito. | Orden entre postulación, cobro, votación y alta. Documentación, quórum, registro del voto y tratamiento de solicitudes rechazadas. | [E1](#fuente-y-trazabilidad) |
| RF-03 | Gestionar jugadores y su inscripción en la lista de buena fe por equipo y temporada. Registrar número de lista, nombre, cédula, cupos, pase cuando corresponda, carné con foto, firma, pago, estado y fecha de habilitación. Contemplar altas individuales posteriores a la lista inicial. | Plazos exactos, campos obligatorios, verificación de cédula y foto, forma de la firma, entrega del carné, autorización de altas tardías y todas las condiciones de habilitación. | [E1, E2, E4](#fuente-y-trazabilidad) |
| RF-04 | Registrar cupos de primera, oriundo y juvenil, así como pases entre equipos, su fecha, procedencia, destino y cargos aplicables. Poder dejar constancia de una verificación de participación o sanción externa cuando incida en la inscripción. | Definiciones, topes, combinaciones, fechas de corte, autorización de pases y fuente institucional para la verificación externa. COMET se menciona como posible fuente, con acceso y uso por definir. | [E1, E2, E4](#fuente-y-trazabilidad) |
| RF-05 | Registrar cruces y programar cada encuentro con fecha, hora, cancha y terna arbitral. Consultar la programación y sus cambios por jornada y por equipo. | Si el sistema ejecuta los sorteos o registra lo sorteado. Quién confirma disponibilidad, reprograma y comunica. Qué hacer si hay solapamientos, protesta abierta o impedimento de un club. | [E2, E3](#fuente-y-trazabilidad) |
| RF-06 | Reunir los tres formularios oficiales en una ficha de partido, con carga estructurada de datos y acceso a documentos de respaldo según permisos. Registrar quién participó y los eventos relevantes. Permitir encontrar un partido por temporada, jornada o equipo. | Quién carga, valida, firma, cierra y corrige. Qué evidencia acredita participación si falta una firma o discrepan los formularios. Qué documento prevalece y cuándo se puede publicar. | [E2–E4](#fuente-y-trazabilidad) |
| RF-07 | Registrar amonestaciones, expulsiones y resoluciones disciplinarias. Consultar por jugador y próximo encuentro el estado, motivo, artículos o antecedentes, jornadas cumplidas, saldo y arrastre a otra temporada. Generar avisos desde los datos del partido y las resoluciones. | Distinguir alerta, suspensión automática y fallo del Tribunal de Penas. Confirmar acumulación, reinicios, inicio y cómputo del cumplimiento, alcance entre fases y tratamiento de correcciones. | [E2–E4](#fuente-y-trazabilidad) |
| RF-08 | Calcular posiciones por competencia y acumulado, goles a favor y en contra, goleadores y fair play si corresponde. Reflejar en las tablas los resultados y efectos de fallos una vez validados. | Puntos, desempates, definición de fair play, tratamiento de goles y estadísticas tras correcciones o protestas, responsable de publicación y visibilidad de cada reporte. Confirmar qué tablas sirven de base para la premiación. | [E2–E4](#fuente-y-trazabilidad) |
| RF-09 | Mantener un expediente de protesta con arancel, escrito, pruebas, constancia de notificación al denunciado, descargo, resolución y efectos deportivos o económicos. Dar acceso a los documentos según el perfil. | Vencimientos, casos sin descargo, medidas mientras el expediente está abierto, recursos, firmeza, restitución del arancel y marcador o puntos resultantes. El fallo corresponde al órgano humano competente. | [E1, E3, E4](#fuente-y-trazabilidad) |
| RF-10 | Registrar ingresos y egresos en pesos, recibos o comprobantes, pagos por club y balance a partir de los movimientos. Contemplar aranceles, multas, devoluciones y pagos a proveedores. Según la entrevista, una deuda puede motivar una protesta o impedir que se fije un partido. | Registro o emisión de recibos, conciliación, pagos parciales, vencimientos, reversas, alcance de la tesorería y quién aplica o levanta un impedimento económico. | [E1, E3](#fuente-y-trazabilidad) |
| RF-11 | Conservar y consultar listas, formularios, fallos, resultados, documentos de la Liga e historial de jugadores y competiciones. Recuperar los datos de las planillas y documentos disponibles. | Años y fuentes a importar, datos mínimos, responsables de corregir o aceptar faltantes, retención de documentos personales y criterios para validar la migración. | [E1–E4](#fuente-y-trazabilidad) |
| RF-12 | Ofrecer una zona de gestión para neutrales, un acceso de delegados y una sección pública. La entrevista propone noticias, posiciones y redes de clubes. Se mencionan resultados, goleadores, fair play y fichas de clubes como antecedentes de la web anterior. | Qué consulta o edita cada perfil, qué puede ver un delegado de otro club y qué contenido adicional se publica. Definir quién aprueba y corrige publicaciones. | [E1, E3, E4](#fuente-y-trazabilidad) |

### Perfiles y límites de acceso

| Perfil | Tareas o consultas identificadas | Alcance por acordar |
| --- | --- | --- |
| Cuerpo de neutrales | Presidente, vicepresidente, secretario, tesorero y vocal. Se solicita acceso amplio para estos cargos. En la práctica, Secretaría administra documentos y Tesorería gestiona pagos. | Distinguir consulta, carga, aprobación, corrección y publicación. Resolver acumulación de cargos y acceso cuando alguien también es delegado. |
| Delegados | Gestionan listas y pases de su club. Se plantea que consulten formularios y sanciones, y cierta información deportiva de otros equipos. Según la entrevista, solicitan información financiera a Secretaría o Tesorería. | Definir por campo qué pueden ver de su club y de otros, quién ve un expediente de protesta y qué resumen financiero se comparte. |
| Órganos de resolución | Se menciona un Tribunal de Penas para sanciones y un tribunal arbitral para protestas, habitualmente de tres integrantes en este último caso. | Confirmar competencias, posible relación entre órganos, acceso directo al sistema y quién incorpora el fallo oficial. |
| Árbitros | Registran y firman el formulario arbitral en el procedimiento actual. | Definir si cargan o firman en el sistema y quién valida el registro. |
| Jugadores | Presentan cédula, foto y firma para su inscripción. | Definir si necesitan una cuenta o si toda la gestión pasa por el delegado y Secretaría. |
| Público | Consulta contenido que la Liga autorice para publicación. | Confirmar el contenido deportivo que puede incluir nombres. Los documentos de identidad, las fotos de carné, las listas de habilitación y las sanciones pendientes requieren alcance restringido. |

### Qué debe reunir una ficha de partido

| Registro | Contenido identificado |
| --- | --- |
| Programación y resultado | Temporada, fase o competencia, jornada, fecha, cancha, horario programado, local, visitante, terna y resultado. Los formularios también recogen inicio y fin efectivos. |
| Formularios de local y visitante | Listado de jugadores con casilla de firma, identificación del encuentro y firmas de técnico, ayudante y delegado. En el proceso actual, la firma del jugador se toma como evidencia de participación. |
| Formulario arbitral | Goles, amarillas, expulsiones, observaciones, nombres y firmas de los árbitros, firmas de los delegados, cancha e inicio y fin. Puede quedar anunciada una nota posterior en observaciones. |
| Registros vinculados | Participantes, eventos, acumulados, sanciones, protestas, resoluciones, documentos y, si corresponde, el cambio del resultado oficial. |

La función principal de la ficha es poder ir del dato utilizado en una tabla o una alerta hasta el formulario o la resolución que lo respalda. [E2–E4](#fuente-y-trazabilidad)

## Reglas citadas que requieren contraste documental

Las cifras corresponden a ejemplos de la entrevista. La vigencia, las excepciones y el artículo aplicable deben confirmarse con la Liga antes de convertirlas en validaciones o cálculos.

| Tema | Lo que figura en la entrevista | Incertidumbre que afecta el diseño |
| --- | --- | --- |
| Alta inicial y tardía | La lista inicial se presenta antes de empezar. Luego se describe un alta individual ante Secretaría en reunión semanal, con pago y firma, hasta la reunión entre las fechas 21 y 22 en el caso relatado. | Determinar a quién aplica el alta tardía, a qué fase corresponde el cierre y si existen excepciones. |
| Habilitación y documento | Cédula vigente al momento de inscribirse, foto frontal para el carné, firma y pago. En el procedimiento actual la cédula que vence después del alta no deshabilita por sí sola. | Si el carné emitido, una revisión adicional u otra condición son obligatorios. Definir cómo se representa cada motivo por el que alguien no puede jugar. |
| Cupos | Primera se relaciona con haber jugado la temporada anterior en Liga Salteña o una liga afiliada a OFI. Oriundo se relaciona con haber jugado en el mismo equipo dentro de las últimas tres temporadas. Juvenil se describe como menor de 18 años vinculado al ámbito juvenil de la Liga Salteña. | Confirmar nombres y definiciones, continuidad exigida a oriundos, corte de edad, fuentes y topes por plantel o partido. |
| Pases y participación externa | Se mencionan pases entre temporadas y una ventana de un día entre ruedas para pases internos. Jugar al menos un minuto en una liga oficial impediría volver el resto de ese año. Se menciona una sanción externa mayor a diez partidos como impedimento para inscribirse. | Confirmar casos, umbrales, aranceles, excepciones, evidencias oficiales y acceso institucional. |
| Tarjetas y sanciones | Cinco amarillas se citan como ejemplo de un partido de suspensión. Aparece un caso distinto por dos amonestaciones. Se habla de limpieza de amarillas al cierre de temporada y por expulsión, y de arrastre de suspensiones pendientes. | Diferenciar amarillas acumuladas, doble amarilla y roja directa. Verificar qué tarjetas se reinician, qué órgano decide y qué encuentros computan. El ejemplo de arrastre requiere revisar la planilla y el fallo. |
| Protesta | Plazo hasta la siguiente reunión, habitualmente jueves después de un partido del sábado. Derecho de protesta, escrito y pruebas, copia al denunciado y 48 horas para el descargo. Se mencionan suspensión de programación, devolución si prospera y victoria por tres goles de diferencia. | Inicio y forma de contar el plazo, trámite sin respuesta, alcance del aplazamiento, resultado exacto y efectos sobre puntos y estadísticas. |
| Cobros y multas | Se citan una UM de $1.800, un cuarto de UM por inscripción y otro cuarto por pase, un cargo tentativo de cuatro unidades para un equipo nuevo y multas por acumulación de 5, 10 y 15 rojas de un equipo. | Confirmar qué significa UM, cómo se fija su valor y su vigencia, el cargo de ingreso, la regla de duplicación o acumulación y qué deuda impide fijar fecha o jugar. |
| Historial y normativa | El estatuto se describe como superior al reglamento, más estable y con mandato de conservar historial. El reglamento puede cambiar por temporada o por asamblea extraordinaria. | La versión vigente se escucha con referencias discrepantes a 2016 y 2020. Confirmar el documento oficial, vigencias y qué cambia al corregir registros históricos. |

Para dimensionar la migración, se menciona primero un estimado de 700 jugadores y luego se muestra un registro con 523. Conviene confirmar el universo y la temporada de ambas cifras. [E1–E4](#fuente-y-trazabilidad)

## Datos y reportes para el análisis

- **Competición.** Temporada, reglamento vigente, fase, equipo, jornada, cancha, terna, programación y partido. Conservar las fechas originales y sus cambios cuando afecten plazos o sanciones.
- **Personas e inscripciones.** Distinguir al jugador de cada alta en una lista. Usar un identificador interno es una propuesta para conservar su continuidad entre equipos y temporadas. El número de lista corresponde a una inscripción y su ámbito debe confirmarse.
- **Disciplina.** Distinguir la tarjeta o el evento del partido, la resolución del órgano competente y el cumplimiento de cada jornada. Esto permite explicar el estado actual y reconstruirlo para una fecha anterior.
- **Documentación y protestas.** Vincular formularios, anexos, avisos, descargos y resoluciones con el encuentro, el club o el jugador según corresponda. Conservar la versión del documento que respalda la decisión.
- **Tesorería.** Registrar fecha, importe, responsable o contraparte, concepto, rubro, subrubro, comprobante y observaciones. Los conceptos citados incluyen inscripciones, confirmaciones, pases, cuotas y protestas, además de árbitros, canchas, administración, hosting, trofeos, fotografía, difusión y actividades de camaradería. Si se confirma el control de morosidad, distinguir lo adeudado del movimiento de dinero y su comprobante.
- **Salidas.** Ficha y programación de partidos, informe de habilitados e impedidos por próximo encuentro, acumulados de tarjetas, suspensiones y saldo, expediente de protesta, tablas deportivas, balance anual y los reportes financieros que se autoricen. Definir filtros, formato de descarga y quién recibe cada salida.

## Requisitos operativos y de calidad

| Necesidad | Qué debe revisarse con la Liga |
| --- | --- |
| Uso sencillo | Acceso directo a la ficha de un partido y a los movimientos de tesorería. Validar con una persona delegada y las personas responsables de Secretaría y Tesorería. Confirmar dispositivos, conectividad en canchas y si hace falta captura móvil. |
| Permisos y privacidad | Acordar una matriz por rol, acción y tipo de dato. Aplicarla también en búsquedas, archivos y exportaciones. Definir custodia, retención y acceso a cédulas, fotos, firmas y datos de menores. |
| Trazabilidad e integridad | Para cambios que afectan habilitaciones, clasificaciones o saldos, se propone guardar autor, fecha, motivo y respaldo, con forma de saber qué versión se usó. Acordar quién puede corregir, cuándo se vuelve a calcular y cómo mostrar una habilitación pendiente de revisión por datos faltantes o en conflicto. |
| Respaldo y continuidad | Proponer copias y comprobación de restauración de registros y adjuntos. La Liga debe acordar dónde se alojan, quién opera el sistema y cuánto tiempo puede quedar interrumpido o perderse en un incidente. |
| Migración verificable | Inventariar planillas, carpetas, archivos escaneados y formatos. Importar primero una muestra anonimizada, conciliar totales y documentar duplicados, faltantes y discrepancias antes de la carga definitiva. |

## Primera entrega propuesta

El [alcance de la demo](../../PLAN.md#alcance) está documentado en el plan del equipo. La propuesta de esta sección orienta el análisis del sistema a partir de la entrevista.

Priorizar el flujo completo de **lista de buena fe → ficha de partido → participación y tarjetas → habilitación para la próxima fecha**, junto con la **tabla interna basada en resultados validados**. Usar una temporada de muestra, permisos internos y datos suficientes para comprobar partidos, jugadores y fallos. Incorporar el dato mínimo de pago o impedimento si se confirma que condiciona la habilitación o la programación.

Resolver con la Liga cuándo sumar la tramitación completa de protestas, el balance y los reportes de tesorería, la migración histórica completa y la sección pública. Para el calendario, la validación externa y los avisos, definir primero si basta con registrar el resultado del procedimiento vigente o si se necesita automatizarlo. Este orden de entrega es una propuesta de análisis.

### Escenarios de aceptación para validar

1. **Inscripción.** Una persona autorizada registra un jugador, consulta qué requisito falta y puede ver desde qué fecha queda habilitado al cumplirse las condiciones vigentes.
2. **Partido.** A partir de una jornada se localiza un encuentro con sus tres formularios, su resultado y la evidencia de cada participación. Un jugador aparece una sola vez como participante aunque se vuelva a cargar el mismo dato.
3. **Disciplina.** Con un caso real anonimizado, se reconstruye una suspensión desde las tarjetas o el fallo hasta las fechas cumplidas. Si queda saldo al final de la temporada, se verifica en qué jornada del año siguiente puede volver a jugar.
4. **Corrección.** Cuando una persona autorizada corrige una tarjeta o un resultado, queda constancia del cambio y se actualizan las alertas y las tablas que dependían de ese dato, según el estado de validación acordado.
5. **Protesta y tesorería.** Un caso validado muestra recepción, notificación, descargo y fallo. Los efectos sobre resultado, puntos o devolución se registran con respaldo del fallo y del movimiento correspondiente.
6. **Acceso y publicación.** Un visitante ve el contenido aprobado, un delegado consulta solo los datos autorizados, y una persona de Tesorería puede reconstruir el balance a partir de los movimientos. Cuando se publica una tabla, sus cifras coinciden con el resultado validado de origen.

## Próxima entrevista

### Preguntas que bloquean el análisis de la primera entrega

| ID | Pregunta |
| --- | --- |
| P01 | ¿Nos pueden compartir el estatuto y el reglamento vigentes? ¿Qué versión aplica a cada temporada disponible y qué artículos regulan altas, cupos, pases, habilitación, sanciones, protestas y puntos? |
| P02 | ¿Qué diferencia hay entre un jugador en lista, inscripto, habilitado y apto para un partido concreto? ¿Quién verifica firma, pago, documento, carné y sanciones, y en qué momento queda vigente la habilitación? |
| P03 | ¿Cuál es el plazo de la lista inicial y cuál el de las altas tardías? ¿Qué se hace con una solicitud en la última reunión, una cédula vencida al alta o un jugador menor de edad? ¿Hay un máximo de inscriptos por lista? |
| P04 | ¿Cómo se asignan los cupos primera, oriundo y juvenil? ¿Pueden coexistir en una persona? ¿Qué tope y documentos se exigen por equipo, por fase y por partido? |
| P05 | ¿Cuándo se admite un pase y quién lo autoriza? ¿Qué trámite y prueba oficial se aceptan para confirmar que el jugador actuó o fue sancionado en una liga externa? ¿Qué acceso institucional existe a esa información? |
| P06 | ¿Podemos seguir un partido real desde la programación hasta el cierre de sus tres formularios? ¿Quién carga, firma, valida y corrige? Si falta una firma o difieren los formularios, ¿qué prueba determina quién jugó y cuál es el resultado? |
| P07 | ¿Qué sanciones se generan por regla y cuáles requieren fallo? ¿Qué ocurre al llegar a cinco amarillas, con una doble amarilla o una roja directa, y al coincidir dos motivos en el mismo partido? ¿Qué datos se limpian y cuándo? |
| P08 | ¿Desde cuándo se cumple una sanción y qué encuentros cuentan si hay aplazamiento, fecha libre, partido no disputado, Liguilla, pase a otro club o cambio de temporada? ¿Podemos reconstruir un caso de arrastre con su fallo y sus fechas? |
| P09 | ¿Cómo se calculan posiciones, desempates, acumulado, clasificación a Liguilla, goleadores y fair play? ¿Qué resultados son provisionales o firmes y quién aprueba cada corrección o publicación? |
| P10 | ¿Qué puede ver, descargar, editar y aprobar cada cargo, delegado, árbitro o tribunal? Para un delegado, ¿qué cambia entre su club y uno ajeno? ¿Qué permisos se usan si alguien ocupa dos cargos? |

### Preguntas para cerrar el alcance de los demás procesos

| ID | Pregunta |
| --- | --- |
| P11 | ¿Qué información y pagos se exigen a un equipo nuevo y a uno que confirma? ¿Cómo se documenta su aprobación, qué se cobra antes o después y qué pasa si la asamblea rechaza la solicitud? |
| P12 | ¿El sistema debe realizar los sorteos o registrar sus resultados? ¿Quién confirma cancha, horario y terna, quién puede reprogramar y cómo se comunica un cambio? ¿Qué controles de disponibilidad hacen falta? |
| P13 | ¿Desde qué hecho se cuentan los plazos de protesta y descargo? ¿Cómo se acredita la notificación, qué ocurre si el equipo no responde y qué se suspende mientras el expediente está abierto? |
| P14 | ¿Tribunal de Penas y tribunal arbitral son órganos distintos? ¿Quién incorpora cada fallo al sistema, cuándo queda firme y qué recurso existe? ¿Cómo se aplica en un caso real la diferencia de goles, los puntos y la devolución del arancel? |
| P15 | ¿Cuáles son los conceptos, aranceles, valores y vigencias de la UM, incluidas las multas por rojas? ¿Qué obligaciones vencidas impiden fijar partido o jugar y quién levanta el impedimento tras un pago parcial o total? |
| P16 | ¿Se espera emitir recibos o registrar los que ya se usan? ¿Cómo se corrige un asiento, se concilia un pago o se registra una devolución? ¿Qué conciliación, cierre, saldo o resumen debe ver Tesorería, la directiva y cada club? |
| P17 | ¿Qué se publica sin iniciar sesión? ¿Noticias, resultados, tabla, goleadores, fair play y fichas de clubes? ¿Qué datos se muestran si un reporte incluye jugadores? ¿Quién publica y corrige ese contenido? |
| P18 | ¿Qué temporadas, archivos, planillas y escaneos existen y quién puede exportarlos? ¿Quién valida la importación? ¿Qué se hace con registros incompletos, duplicados y documentos que deban mantenerse bajo acceso restringido? |
| P19 | ¿Desde dónde se cargan actas y consultan avisos? ¿Qué operaciones deben funcionar desde el celular o con conexión limitada? ¿Quién será responsable del alojamiento, soporte, altas de usuarios y recuperación de datos? |
| P20 | ¿Con qué partido, sanción y tabla reales se aceptará la primera entrega? ¿Quién representa a la Liga para validar las reglas y decidir qué queda dentro de esa entrega? |

### Material para pedir en la próxima reunión

- Estatuto, reglamento vigente, versiones anteriores disponibles, calendario, tabla de aranceles y multas, ejemplo de fixture y criterios de desempate.
- Lista de buena fe y carné de ejemplo, planillas de participación, tarjetas, control de sanciones y clasificación, y los tres formularios de un mismo encuentro.
- Un fallo disciplinario con arrastre y una protesta completa con notificación, descargo, fallo y efectos deportivos o económicos.
- Recibo, asiento, balance y reporte ofrecido a clubes. Una publicación deportiva que pueda cotejarse con su registro de origen.
- Inventario inicial de archivos y muestras con los datos personales ocultos. Cuando un caso aparece en varias planillas, preservar identificadores ficticios coherentes para poder cruzarlo.

## Fuente y trazabilidad

La transcripción automática se usó como fuente para todo el relevamiento. La atribución por hablante, las expresiones confusas, los nombres propios, los montos y las referencias reglamentarias deben cotejarse con el audio o con la documentación oficial. Las notas del equipo son una fuente complementaria. Hay diferencias sobre el monto del pase, el criterio de oriundo, el cierre de inscripciones, la versión del reglamento y la cantidad de jugadores. Esos puntos siguen pendientes de validación. Las propuestas de implementación y de orden de entrega quedan sujetas a validación con la Liga. [Notas de la misma entrevista](2026-12-02-entrevista-1.md) · [Pendientes del proyecto](../../PLAN.md)

| Referencia | Tramo | Temas principales |
| --- | --- | --- |
| E1 | 00:00–13:29 | Organización, gastos, transparencia, histórico, roles, equipos, listas, cupos y pases. |
| E2 | 13:29–27:05 | Verificación externa, documentación, alta, habilitación, problemas prioritarios y programación. |
| E3 | 27:05–40:38 | Formularios, protestas, normativa, tesorería, multas, acceso y navegación. |
| E4 | 40:38–54:11 | Publicación, participación, planillas, sanciones, lista de buena fe, resultados y distintas tablas. |
