# 7. Datos

[← Modelo del sistema](06-modelo-del-sistema.md) · Siguiente: [Pantallas →](08-pantallas.md)

## Modelo físico del MVP

Las tablas que crean los scripts de [`database/`](../database/) en **PostgreSQL 17**. Es la base del producto, ya simplificada para el MVP.

[![Modelo físico de la base de datos](diagramas/modelo-fisico-db.svg)](diagramas/modelo-fisico-db.svg)

**Cómo leerlo:** `PK` clave primaria, `FK` foránea, `UQ` única; en cursiva, las columnas que admiten `NULL`. La pata de gallo marca el lado «muchos» y el círculo, una FK opcional. A la izquierda, los valores de cada `ENUM`; a la derecha, los triggers.

**Decisiones del MVP:**

- Claves `serial`. La inscripción usa como clave `(jugador_id, equipo_temporada_id)`: así la base rechaza, por ejemplo, la firma de alguien que no está en la lista de ese equipo.
- `usuario` tiene `username`; la contraseña va en `usuario_contrasena`, con bcrypt (`pgcrypto`).
- No se guarda quién hizo cada cosa ni versiones anteriores.
- Solo `cargo` y `movimiento` se **anulan**; lo demás se borra. Un trigger anula el cargo cuando se borra su multa, su pase o su inscripción.
- Otro trigger recalcula el saldo de un cargo con la **cotización del día del pago**.

## Modelo entidad-relación de la demo

Lo que guarda la demo hoy, en notación de Chen. Incluye cosas que quedan fuera del MVP (pases, anulaciones, versiones del formulario).

[![Modelo entidad-relación de la demo](diagramas/mer-demo.svg)](diagramas/mer-demo.svg)

- `TORNEO` es lo que en pantalla se llama **rueda**.
- `numero_lbf` es el número del jugador en la lista de buena fe. [C-05](11-pendientes.md#c-05)
- `monto_restante` de un cargo es lo que falta pagar, en su misma unidad (pesos, UM o UR).
- Una **cotización** no se pisa: cuando cambia se agrega otra, y vale la última con `vigente_desde` igual o anterior al día que importa.

## Restricciones que no se ven en el diagrama

| Tema | Restricción |
|---|---|
| Temporada | Un equipo participa una sola vez por temporada y juega como máximo un partido por fecha. Local y visitante son distintos. |
| Programación | Dos partidos no suspendidos no pueden ocupar la misma cancha el mismo día a la misma hora. |
| Lista | Un jugador tiene como máximo una inscripción activa por temporada. El número no se repite en el equipo. |
| Legajo | Hasta dos planillas por partido, una por equipo. Solo firman inscriptos de ese equipo. Quien tiene un evento (gol, tarjeta) juega en uno de los dos equipos. |
| Pagos | El cobro de un cargo es un ingreso, no es anterior al cargo y no supera su saldo. Si no hay cotización para el día, no se puede registrar. |

## Lo que se calcula, no se guarda

La **habilitación**, el **estado** de una sanción (vigente o cumplida), la **deuda**, la **tabla** y los **goleadores**. Ver [Reglas de negocio](05-reglas-de-negocio.md).

---

[← Modelo del sistema](06-modelo-del-sistema.md) · Siguiente: [Pantallas →](08-pantallas.md)
