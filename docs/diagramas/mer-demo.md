# Modelo entidad-relación de la demo

Representa lo que la demo guarda hoy, según [`modelos.js`](../../src/core/domain/modelos.js) y los repositorios de [`core/data`](../../src/core/data/). Los supuestos sin confirmar con la Liga siguen en [PLAN.md](../../PLAN.md).

![Modelo entidad-relación de la demo](mer-demo.svg)

## Cómo leerlo

- Notación de Chen, con los atributos dentro de la entidad para que entren en una sola lámina.
- Los atributos se escriben en snake_case, con los mismos nombres que en el código (sin tildes en el código: `año` es `anio`, `día_pases` es `dia_pases`).
- El número junto a una entidad dice cuántas hay por cada una del otro lado: una FECHA incluye N PARTIDOS y cada PARTIDO es de 1 FECHA.
- `TORNEO` es lo que en pantalla se llama **rueda**.
- `anulación` es un atributo compuesto: motivo, responsable y fecha. Cada una de las `bajas` de un equipo tiene esos mismos datos.
- `numero_lbf` es el número del jugador en la lista de buena fe de su equipo. Su relación con el N.º LSF está pendiente (C-05).
- `unidad` dice en qué está expresado el monto de un CARGO o una MULTA: pesos, UM o UR. `monto_restante` es lo que falta pagar, en esa misma unidad.
- COTIZACIÓN guarda el valor en pesos de la UM y la UR desde cada fecha. No se pisa: cuando cambia se agrega una nueva, y vale la última con `vigente_desde` igual o anterior al día que importa.
- `cotización` y `monto_cancelado` de un MOVIMIENTO dicen con qué valor de la unidad se pagó y cuánto descontó del cargo. Solo se completan en los pagos a un cargo en UM o UR (`monto_cancelado` también en pesos).
- `{versiones}` de FORMULARIO_ARBITRAL guarda cómo era antes de cada corrección: terna, observaciones, eventos y quién y cuándo lo cargó.
- `documento` agrupa la cédula, la foto y la firma de cada inscripción: cuándo y quién las presentó y las validó.
- `parámetros` de TEMPORADA reúne:
  - **Valores y montos:** monto_inscripcion, monto_pase, monto_pase_especial, monto_confirmacion, monto_derecho_protesta, ur_equipo_nuevo.
  - **Cupos y pases:** cupos_primera, cupos_primera_equipo_nuevo, cupos_oriundo, cupos_juvenil, pases_especiales_por_equipo, pena_externa_minima.
  - **Tarjetas y multas:** amarillas_por_fecha, amarillas_por_fecha_liguilla, roja_reinicia_amarillas, fechas_por_roja, rojas_por_multa, rojas_por_multa_liguilla, um_multa_rojas, expulsados_para_observacion.
  - **Puntos:** puntos_victoria, puntos_empate.

## Restricciones no estructurales

**Temporada y fixture**

1. Un EQUIPO participa una sola vez en cada TEMPORADA.
2. Las fechas clave caen dentro de la temporada y en orden: día_pases ≤ inicio_liguilla.
3. Entre los registros no anulados, el nombre del TORNEO no se repite en la temporada y el número de FECHA no se repite en el torneo.
4. En un PARTIDO, el local y el visitante son distintos y participan en la temporada de ese partido.
5. Un equipo juega como máximo un partido por FECHA.
6. Dos partidos no suspendidos no pueden ocupar la misma CANCHA el mismo día a la misma hora. El partido no registra hora de fin.

**Lista de buena fe y pases**

7. Un JUGADOR tiene como máximo una INSCRIPCIÓN activa por temporada.
8. El numero_lbf de una INSCRIPCIÓN no se repite dentro del mismo EQUIPO_TEMPORADA.
9. Las inscripciones con cupo no superan los topes de los parámetros. El cupo Juvenil exige fecha_nacimiento.
10. Las inscripciones de origen y de destino de un PASE son del mismo jugador y de equipos distintos.
11. Una INSCRIPCIÓN es origen de un solo PASE no anulado como máximo.

**Legajo**

12. Un PARTIDO reúne hasta dos PLANILLAS, una por cada equipo que lo juega.
13. Solo firman una PLANILLA las inscripciones del equipo que la presenta.
14. Quien protagoniza un EVENTO está inscripto en uno de los dos equipos del partido.

**Sanciones y pagos**

15. Una SUSPENSIÓN es a una INSCRIPCIÓN o a una `persona` del cuerpo técnico, nunca a las dos.
16. Si una SUSPENSIÓN o un CARGO corresponde a una INSCRIPCIÓN, el equipo es el de esa inscripción.
17. Un CARGO proviene de una MULTA o de un PASE, no de los dos.
18. El MOVIMIENTO que cancela un CARGO es un ingreso, no es anterior al cargo y no supera su saldo. Se admiten pagos parciales.
19. Un pago a un CARGO en UM o UR se convierte con la COTIZACIÓN vigente el día del pago. Si no hay cotización para ese día, no se puede registrar.
20. El `monto_restante` de un CARGO es su `monto` menos el `monto_cancelado` de sus pagos no anulados. Se recalcula al registrar o anular un pago, como lo haría un trigger de la base.

## Qué no aparece y por qué

- **Datos que se calculan:** habilitación, estado de la sanción (vigente o cumplida), deuda, tabla de posiciones y goleadores.
- **Referencias repetidas:** la demo guarda `jugador_id` en pases, sanciones y eventos, `equipo_temporada_id` en eventos y `temporada_id` en sanciones y cargos. Se deducen de otras relaciones, así que no se dibujan.
- **Noticias y documentos oficiales:** son contenido fijo en el código, no datos que se carguen.
- **Protestas:** quedan fuera de la demo.
