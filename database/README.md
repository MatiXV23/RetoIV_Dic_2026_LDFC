# Base de datos

Esquema de **PostgreSQL 17** para el MVP. Las decisiones y las restricciones están en [Datos](../docs/07-datos.md).

## Diagramas

Tocá un diagrama para verlo en grande.

### Modelo físico

Las tablas que crean estos scripts.

[![Modelo físico de la base de datos](../docs/diagramas/modelo-fisico-db.svg)](../docs/diagramas/modelo-fisico-db.svg)

**Cómo leerlo:** `PK` clave primaria, `FK` foránea, `UQ` única; en cursiva, las columnas que admiten `NULL`. La pata de gallo marca el lado «muchos» y el círculo, una FK opcional. A la izquierda, los valores de cada `ENUM`; a la derecha, los triggers.

### Modelo entidad-relación de la demo

Es el de la demo, no el de estos scripts: incluye cosas que quedan fuera del MVP.

[![Modelo entidad-relación de la demo](../docs/diagramas/mer-demo.svg)](../docs/diagramas/mer-demo.svg)

## Levantarla con Docker (desarrollo)

Con Docker abierto, desde la raíz del repositorio:

```bash
docker compose up -d --wait
```

La primera vez crea la base `liga` y corre los scripts, incluidos los datos de prueba. Los datos de conexión están en [`compose.yaml`](../compose.yaml) y solo se puede entrar desde tu máquina.

| Para | Comando |
|---|---|
| Entrar con `psql` | `docker compose exec db psql -U liga -d liga` |
| Apagarla sin perder los datos | `docker compose down` |
| Borrar los datos | `docker compose down -v` |

Los scripts solo corren sobre una base vacía: si cambiás uno, o si alguno falla, borrá los datos y volvé a levantarla. Si el puerto 5432 está ocupado, usá otro:

```bash
LIGA_DB_PORT=5433 docker compose up -d --wait
```

## Crearla

Sin Docker, sobre un PostgreSQL propio: los scripts se corren en orden, sobre una base vacía.

```bash
for f in database/[0-9]*.sql; do psql -d liga -v ON_ERROR_STOP=1 -f "$f"; done
```

| Script | Qué crea |
|---|---|
| `00_tipos.sql` | La extensión `pgcrypto` y los tipos `ENUM` (rol, tipo de torneo, cupo, unidad…). |
| `01` a `06` | Las tablas: equipos y usuarios, temporadas, jugadores e inscripciones, partidos, sanciones y contabilidad. |
| `07_indices.sql` | Índices, incluidos los únicos parciales. |
| `08_funciones.sql` · `09_triggers.sql` | El saldo de los cargos (con la cotización del día del pago) y la anulación del cargo cuando se borra su multa, su pase o su inscripción. |
| `10_datos_de_prueba.sql` | Equipos, usuarios y una temporada ficticios. Las contraseñas son de prueba: no usar en producción. |

## Consultas de la API

[`querys/`](querys/) tiene una consulta por operación, agrupadas por entidad (`equipos.sql`, `legajo.sql`, `tabla.sql`…). Cada una arranca con un comentario que dice qué endpoint resuelve, sus parámetros (`$1`, `$2`…) y qué tipo devuelve:

```sql
-- GET PlanillasDePartido(partido_id)  => Devuelve type PlanillaPartido[]
```

Los tipos están en [`types.ts`](types.ts), con los mismos nombres en `snake_case` que las columnas.
