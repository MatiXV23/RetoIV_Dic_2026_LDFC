# Modelo entidad-relación de la demo

Representa lo que la demo guarda hoy, según [`modelos.js`](../../src/core/domain/modelos.js) y los repositorios de [`core/data`](../../src/core/data/). Los supuestos sin confirmar con la Liga siguen en [PLAN.md](../../PLAN.md).

![Modelo entidad-relación de la demo](mer-demo.svg)

## Cómo leerlo

- Notación de Chen, con los atributos dentro de la entidad para que entren en una sola lámina.
- El número junto a una entidad dice cuántas hay por cada una del otro lado: una FECHA incluye N PARTIDOS y cada PARTIDO es de 1 FECHA.
- `TORNEO` es lo que en pantalla se llama **rueda**.
- `anulación` es un atributo compuesto: motivo, responsable y fecha. Cada una de las `bajas` de un equipo tiene esos mismos datos.
- `numeroLBF` es el número del jugador en la lista de buena fe de su equipo. Su relación con el N.º LSF está pendiente (C-05).
- `documento` agrupa la cédula, la foto y la firma de cada inscripción: cuándo y quién las presentó y las validó.
- `parámetros` de TEMPORADA reúne:
  - **Valores y montos:** valorUm, valorUr, montoInscripcion, montoPase, montoPaseEspecial, montoConfirmacion, montoDerechoProtesta, urEquipoNuevo.
  - **Cupos y pases:** cuposPrimera, cuposPrimeraEquipoNuevo, cuposOriundo, cuposJuvenil, pasesEspecialesPorEquipo, penaExternaMinima.
  - **Tarjetas y multas:** amarillasPorFecha, amarillasPorFechaLiguilla, rojaReiniciaAmarillas, fechasPorRoja, rojasPorMulta, rojasPorMultaLiguilla, umMultaRojas, expulsadosParaObservacion.
  - **Puntos:** puntosVictoria, puntosEmpate.

## Restricciones no estructurales

**Temporada y fixture**

1. Un EQUIPO participa una sola vez en cada TEMPORADA.
2. Las fechas clave caen dentro de la temporada y en orden: cierreListaBuenaFe ≤ díaPases ≤ inicioLiguilla.
3. Entre los registros no anulados, el nombre del TORNEO no se repite en la temporada y el número de FECHA no se repite en el torneo.
4. En un PARTIDO, el local y el visitante son distintos y participan en la temporada de ese partido.
5. Un equipo juega como máximo un partido por FECHA.
6. Dos partidos no suspendidos no pueden ocupar la misma CANCHA el mismo día en horarios que se superponen.

**Lista de buena fe y pases**

7. Un JUGADOR tiene como máximo una INSCRIPCIÓN activa por temporada.
8. El numeroLBF de una INSCRIPCIÓN no se repite dentro del mismo EQUIPO_TEMPORADA.
9. Las inscripciones con cupo no superan los topes de los parámetros. El cupo Juvenil exige fechaNacimiento.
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

## Qué no aparece y por qué

- **Datos que se calculan:** habilitación, estado de la sanción (vigente o cumplida), deuda, tabla de posiciones y goleadores.
- **Referencias repetidas:** la demo guarda `jugadorId` en pases, sanciones y eventos, `equipoTemporadaId` en eventos y `temporadaId` en sanciones y cargos. Se deducen de otras relaciones, así que no se dibujan.
- **Noticias y documentos oficiales:** son contenido fijo en el código, no datos que se carguen.
- **Protestas:** quedan fuera de la demo.
