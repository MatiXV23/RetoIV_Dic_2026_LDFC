# 5. Reglas de negocio

[← Flujos de la app](flujos/README.md) · Siguiente: [Modelo del sistema →](06-modelo-del-sistema.md)

Las reglas salen del [estatuto](fuentes/estatuto-lsfc.md) (agosto de 2025), del [reglamento](../Demo/src/assets/documentos/reglamento-lsfc.pdf) (marzo de 2026) y de la [entrevista](fuentes/entrevista-2026-12-02.md). Lo que la liga todavía no confirmó está marcado con su **C-xx** y tiene un supuesto en [Pendientes](11-pendientes.md).

En la demo, cada regla es una **función pura con tests** en [`Demo/src/core/domain/`](../Demo/src/core/domain/): conviene portarlas a TypeScript con sus tests.

## Habilitación

Es el corazón de la app: [HU-40 · Calcular la habilitación](historias/06-disciplina-y-habilitacion.md#hu-40) · [S-01 · Calcular la habilitación](flujos/s-01-habilitacion.md)

Un jugador está **habilitado para un partido** si, **a la fecha de ese partido**:

1. Está en la **lista de buena fe** del equipo, inscripto antes de esa fecha y sin baja.
2. La liga validó su **cédula**, su **foto** y su **firma**. [C-07](11-pendientes.md#c-07)
3. No le quedan **fechas de suspensión** por cumplir.
4. No está **descartado** (no jugó en la liga oficial esa temporada).
5. No debe su **inscripción** ni su **pase**.
6. Su **equipo** no tiene deudas ni multas impagas. [C-15](11-pendientes.md#c-15)

Si no está habilitado, la app dice **por qué** («Falta validar la cédula vigente», «Le quedan 2 fechas de sanción»). Se calcula siempre para una fecha, nunca para «hoy», para poder reconstruir un partido pasado ante una protesta ([HU-42](historias/06-disciplina-y-habilitacion.md#hu-42)). [C-06](11-pendientes.md#c-06)

**Dónde se ve:** en el buscador ([HU-39](historias/06-disciplina-y-habilitacion.md#hu-39)), en las listas ([HU-15](historias/03-lista-de-buena-fe.md#hu-15)), en el legajo del partido ([HU-41](historias/06-disciplina-y-habilitacion.md#hu-41)) y al cargar la planilla: si firma alguien no habilitado, la app avisa.

## Lista de buena fe

- Es **anual** y por equipo. Cada renglón es una **inscripción**, con su **número** en la lista. [C-05](11-pendientes.md#c-05)
- La cédula se valida con su **dígito verificador** y se acepta con o sin puntos y guion.
- **Cupos** (reglamento, art. 13 a 19 y 23): Primera hasta 3 (4 si el equipo es nuevo), Oriundo hasta 3 y Juvenil hasta 3. Quien no ocupa cupo es **Libre**. [C-04](11-pendientes.md#c-04)
- No se inscribe a quien tenga una pena externa de **10 partidos o más** (art. 34). [C-10](11-pendientes.md#c-10)
- Se inscribe hasta el **inicio de la Liguilla**; la lista no tiene cierre propio. [C-09](11-pendientes.md#c-09)
- Al guardar la inscripción se genera su **cargo**: ¼ UM según el reglamento (art. 5). [C-14](11-pendientes.md#c-14)

En el MVP los cupos, la pena externa y el plazo **los controla el cuerpo neutral a mano** ([HU-18](historias/03-lista-de-buena-fe.md#hu-18) queda fuera).

## Partido y legajo

- Un partido tiene **dos planillas de jugadores** (una por equipo) y **un formulario arbitral**. Se cargan en cualquier orden.
- **Quien firma la planilla, jugó.** Solo firman jugadores inscriptos en ese equipo.
- El formulario arbitral registra terna, goles, amarillas, rojas y observaciones. Al guardarlo, el resultado se actualiza y la app **sugiere las sanciones** ([S-06 · Revisar las sanciones sugeridas](flujos/s-06-revisar-sanciones.md)).
- El cuerpo neutral puede **corregir** el formulario: se recalcula el resultado y las sanciones que cambian ([S-07 · Corregir el formulario arbitral](flujos/s-07-corregir-formulario.md)). [C-13](11-pendientes.md#c-13)
- Un partido **suspendido** no cuenta como fecha cumplida para las sanciones.
- Las planillas y el formulario se descargan **en blanco, en PDF**, para imprimir y firmar ([`pdf-generator/`](../pdf-generator/)).

## Sanciones

Según el estatuto ([art. 70 a 72](fuentes/estatuto-lsfc.md#art-70)). Todos los números son **parámetros de la temporada**, no constantes en el código.

| Caso | Regla |
|---|---|
| Amarillas | **5 amarillas** = 1 fecha de suspensión. En la Liguilla, **2**. |
| Roja | Suspende **1 fecha** de forma automática; la pena definitiva la fija el **Tribunal de Penas** y se carga después ([S-09 · Registrar el fallo del Tribunal](flujos/s-09-fallo-tribunal.md)). La roja vuelve a cero las amarillas. |
| Multa por expulsados | Cada **5 expulsados** acumulados, el equipo paga **2 UM**, que se duplican si reincide. En la Liguilla se cuenta de cero, cada 3. |
| Equipo observado | Con 5 o más expulsados en un partido. |
| Otras | Sanciones al cuerpo técnico, al delegado y multas al equipo, cargadas a mano. |

- Una suspensión descuenta **una fecha por cada partido que juega su equipo** ([S-08 · Descontar las fechas de una suspensión](flujos/s-08-descontar-fechas.md)). Estados: **vigente**, **cumplida** o **anulada**.
- Una multa se cumple al pagarse. Las sugeridas las confirma o descarta el cuerpo neutral: la app no sanciona sola. [C-11](11-pendientes.md#c-11), [C-12](11-pendientes.md#c-12), [C-19](11-pendientes.md#c-19)

```mermaid
stateDiagram-v2
    [*] --> Vigente: se carga la suspensión
    Vigente --> Vigente: su equipo juega y quedan fechas
    Vigente --> Cumplida: se cumple la última fecha
    Vigente --> Anulada: se carga por error
```

## Pagos

- Todo lo que alguien debe es un **cargo**: inscripción, pase, multa o uno cargado a mano. Tiene unidad (**pesos, UM o UR**), monto y **monto restante**.
- La **UM** y la **UR** tienen cotizaciones con historial: un valor desde una fecha ([HU-55](historias/08-tesoreria.md#hu-55)).
- Un **cobro** se aplica a un cargo y admite pagos parciales. Si el cargo está en UM o UR, se convierte con la **cotización del día del pago**. [C-14](11-pendientes.md#c-14)
- Pagar una deuda **habilita** al equipo o al jugador para los partidos siguientes.
- Un **movimiento** es un ingreso o un egreso de la caja, con rubro. Los cargos y los movimientos **se anulan, no se borran**, para que la caja cierre. [C-21](11-pendientes.md#c-21)

## Tabla y goleadores

- Salen **solos** de los resultados y goles cargados en el formulario arbitral; no se cargan aparte.
- Victoria 3 puntos, empate 1. Desempate por **diferencia de gol** hasta que la liga confirme el del reglamento (art. 83). [C-27](11-pendientes.md#c-27)
- Cada rueda dice si **suma en la tabla de la temporada** o va aparte, como la Liguilla. [C-01](11-pendientes.md#c-01)

---

[← Flujos de la app](flujos/README.md) · Siguiente: [Modelo del sistema →](06-modelo-del-sistema.md)
