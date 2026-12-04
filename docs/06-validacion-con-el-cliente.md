# 06. Validación con el cliente

**Estado actual:** validación con la Liga pendiente. La fecha de la sesión (D-03), las reglas definitivas y la aprobación del alcance están por acordar. Este guion se puede usar con los bocetos y repetir con la demo cuando esté disponible.

## Verificación interna de la especificación

Antes de presentar el alcance, el equipo revisa la documentación. La sesión con la Liga confirma que la solución responde al trabajo real.

- Comprobar que cada RF tenga un origen en la [evidencia de la entrevista](reuniones/2026-12-02-relevamiento-entrevista-1.md#fuente-y-trazabilidad), un [caso de uso](04-modelado-del-sistema.md#casos-de-uso) y un [escenario VA](#escenarios-para-revisar).
- Revisar que el criterio indique qué se debe observar. Si depende de una cifra, un plazo o una interpretación que la Liga aún no confirmó, enlazar el C-xx y distinguir el valor de ejemplo de la regla oficial.
- Contrastar permisos, alcance y fechas de efecto en los recorridos involucrados. Registrar la versión revisada y la observación que queda abierta.
- Al corregir una definición, actualizar su referencia, seguir los enlaces a los casos afectados y volver a ejecutar los escenarios que correspondan.

## Preparación

| Participante | Qué revisa |
| --- | --- |
| Referente de la Liga, a designar | Prioridades, alcance de la primera entrega y persona autorizada para dejar constancia del acuerdo (P20). |
| Secretaría y cuerpo neutral | Lista de buena fe, cierre de inscripciones, programación, formularios, habilitaciones y corrección de partidos. |
| Tesorería | Cargos, pagos, comprobantes, multas y visibilidad del saldo. |
| Delegados | Alta de jugadores, gestión del propio equipo, legajo de partido, alertas y visibilidad de equipos ajenos. |
| Referente de disciplina, según disponibilidad | Reglas de tarjetas, resolución, cumplimiento de fechas y arrastre de sanciones. |
| Equipo del proyecto | Facilita la sesión, registra discrepancias, prepara escenarios y actualiza el plan con la evidencia acordada. |

Usar los [insumos pendientes del plan](../PLAN.md#documentos-que-faltan). Para cada caso, registrar la temporada, la versión normativa y la referencia a la evidencia. Aplicar las [pautas de privacidad](../AGENTS.md#datos-y-privacidad).

Preparar un entorno de prueba con datos ficticios, un usuario del cuerpo neutral, dos delegados de clubes distintos y un partido de ejemplo. Acordar con la Liga el resultado esperado de los casos dependientes del reglamento. Para ejercicios con valores provisionales, registrar el parámetro usado y la decisión que aún debe tomarse.

## Orden sugerido de la sesión

1. **10 min.** Confirmar participantes, objetivo y versión del alcance que se va a revisar.
2. **25 min.** Recorrer lista de buena fe, fixture, legajo y habilitación para una fecha. Hacer que el delegado localice un partido y consulte el estado de un jugador.
3. **20 min.** Revisar una corrección o sanción, comprobar la tabla y comparar lo que ve cada rol.
4. **10 min.** Repasar dudas de normativa, registro contable y procesos previstos para versiones posteriores.
5. **10 min.** Acordar conclusiones, responsables y fecha de revisión de las correcciones.

## Escenarios para revisar

| Caso | Ejercicio | Evidencia esperada | Trazabilidad |
| --- | --- | --- | --- |
| VA-01 | El delegado inscribe a un jugador ficticio. Registrar una firma y un pago de ejemplo después de un encuentro. Consultar ese mismo partido y otro posterior. | La lista de buena fe y la consulta reflejan el estado que corresponde a cada fecha. La Liga indica la condición que permite habilitarlo. | RF-03, RF-07 · P02–P04 · C-06, C-07, C-09 |
| VA-02 | Cambiar el horario de un encuentro, abrir su legajo y revisar un dato faltante o contradictorio. Volver a guardar la planilla de uno de los clubes. | Fixture y legajo muestran la programación vigente. Las tres piezas pertenecen al encuentro. La participación consta una sola vez. Se registra quién entrega, firma y corrige cada dato. | RF-05, RF-06 · P06, P12 · C-02, C-13 |
| VA-03 | Registrar un evento que active la suspensión y alcance el primer umbral de multa de la demo. Consultar la habilitación para el próximo partido y para uno anterior. Revisar un saldo de sanción que cambia de temporada. | La suspensión y la multa de ejemplo se explican por [RN-05 y RN-06](03-ingenieria-de-requisitos.md#reglas-de-negocio). El primer partido habilitado se justifica con el origen de la sanción y las fechas cumplidas. La Liga indica qué pasa si hay aplazamiento, fecha libre, Liguilla o cambio de club. | RF-07, RF-10, RF-11 · P07, P08 · C-10–C-12, C-19, C-22 |
| VA-04 | Corregir un resultado de ejemplo y volver a consultar la tabla y los goleadores. | Coinciden el registro del partido y el reporte, y queda respaldo de la corrección. La Liga define quién valida el cambio, cuándo se publica y cómo afecta el marcador o los puntos. | RF-06, RF-08 · P09 · C-13, C-27 |
| VA-05 | Consultar el mismo jugador y partido con cuerpo neutral, delegado del club y delegado rival. | El resultado coincide con la [matriz de permisos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo). La revisión cubre también búsquedas, avisos y datos del otro club. | RF-07, RF-12 · P10, P17 · C-18, C-21 |
| VA-06 | Registrar un pago con su comprobante y revisar un cargo o multa antes y después. | El saldo se explica desde los movimientos aplicados al cargo. La Liga define qué deuda puede impedir jugar o fijar un partido y quién levanta el impedimento. | RF-07, RF-10 · P15, P16 · C-14, C-15, C-19, C-21 |
| VA-07 | Revisar el expediente anonimizado de una protesta y el tipo de información que se querría publicar. Ejercicio documental para el producto. | Se comprueban notificación, descargo o constancia y fallo. Si hubo devolución, se revisa su comprobante y su efecto en Tesorería. Se admite publicar solo el contenido acordado. | RF-09, RF-12 · P13, P14, P17 · C-20, D-04 |
| VA-08 | Preparar dos temporadas ficticias. Confirmar un club ya registrado, revisar un alta nueva y programar una jornada en una de ellas. | Cambiar el calendario o los parámetros de una edición conserva los de la otra. Se distinguen confirmación, ingreso e inscripción. La Liga revisa las fases, el dato de aprobación y el origen del fixture. El trámite completo de alta queda para revisar como proceso del producto. | RF-01, RF-02, RF-05 · P01, P11, P12 · C-01, C-02, C-23, C-26 |
| VA-09 | Solicitar un pase dentro y otro fuera del período de prueba. Revisar cómo se deja constancia de una participación o sanción externa. | Se identifican las inscripciones vinculadas y el cargo de un pase admitido. En el caso fuera de plazo se indica el motivo. La Liga indica las pruebas y excepciones posibles. | RF-04, RF-10 · P05, P15 · C-08, C-10, C-14 |
| VA-10 | Revisar una muestra histórica anonimizada y simular una jornada de trabajo desde un celular. | Se concilian totales por fuente y temporada, con faltantes y duplicados identificados. Se ensaya una anulación y se comprueba que conserva su respaldo. Queda registrado quién valida la carga y qué tareas dependen de la conexión. | RF-11 · P18–P20 · C-22, C-25, D-01, D-03 |

Para la sesión de análisis se puede usar una planilla o un boceto de baja fidelidad. En la revisión posterior de la demo se repiten los casos del alcance que ya estén implementados. Registrar **Pendiente de ejecutar** cuando falte un caso, una definición o una pantalla.

## Registro de hallazgos y correcciones

| Campo | Qué registrar |
| --- | --- |
| Referencia | Caso VA, requisito RF, pregunta P o pendiente C. |
| Esperado | Resultado o regla que la Liga indicó para el ejemplo y referencia de la fuente. |
| Observado | Resultado, pantalla o paso que se revisó. Adjuntar una captura anonimizada si aclara la diferencia. |
| Resultado | Conforme, requiere corrección o pendiente de definición. |
| Seguimiento | Cambio acordado, responsable, fecha de revisión y evidencia del nuevo resultado. |

1. Si una respuesta cambia una regla, registrar la versión y el período al que aplica. Actualizar la fila C en el plan y revisar los requisitos, modelos y casos afectados.
2. Si el resultado se aparta de una regla acordada, registrar el defecto con un ejemplo reproducible. Corregir y repetir el caso con los mismos datos y roles.
3. Si la Liga propone sumar un proceso, registrar la solicitud, su prioridad y el efecto sobre el alcance. Actualizar la versión del alcance cuando se acuerde el cambio.
4. Si aparecen versiones contradictorias del reglamento, dejar la regla abierta y anotar quién puede remitir el documento aplicable.

## Acta de revisión

- **Fecha y participantes por rol:** pendiente.
- **Versión revisada y alcance acordado:** pendiente.
- **Escenarios conformes y evidencia:** pendiente.
- **Correcciones, responsables y fechas:** pendiente.
- **Decisiones abiertas y próxima revisión:** pendiente.
- **Resultado y constancia de la Liga:** pendiente de validación. Registrar quién confirma el alcance, en qué fecha y qué condiciones quedan abiertas.

Para cerrar la revisión, debe quedar constancia del alcance aceptado y de quién decide sobre cada punto abierto. Los casos prioritarios necesitan un resultado documentado y, si hubo correcciones, evidencia de que se volvieron a comprobar. [Preguntas de la próxima entrevista](reuniones/2026-12-02-relevamiento-entrevista-1.md#próxima-entrevista) · [Ingeniería de requisitos](03-ingenieria-de-requisitos.md) · [Diseño funcional](05-diseno-funcional.md)
