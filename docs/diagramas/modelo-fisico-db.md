# Modelo físico de la base de datos

Representa las tablas que crean los scripts de [`database/`](../../database/) en PostgreSQL 17. Sale del esquema cargado, no del [MER de la demo](mer-demo.md), así que muestra las decisiones del producto: claves `serial`, inscripción con clave doble y anulación solo en cargos y movimientos.

![Modelo físico de la base de datos](modelo-fisico-db.svg)

## Cómo leerlo

- Cada caja es una tabla, con sus columnas en el orden en que se crean y el tipo de PostgreSQL a la derecha.
- `PK` es la clave primaria, `FK` una clave foránea y `UQ` un valor único. Las columnas en cursiva admiten `NULL`.
- Al pie de cada tabla van las restricciones únicas de varias columnas y los índices únicos parciales.
- Cada línea es una clave foránea:
  - del lado de la tabla que la tiene, la pata de gallo dice que muchas filas apuntan a una;
  - una barra en ese lado dice que la relación es de 1 a 1;
  - del lado de la tabla apuntada, las dos barras marcan su clave primaria;
  - un círculo dice que la FK admite `NULL`.
- Las FK compuestas, como `(jugador_id, equipo_temporada_id)` hacia `inscripcion`, se dibujan una vez. Hacen que la base rechace, por ejemplo, la firma o la suspensión de un jugador que no está inscripto en ese equipo.
- Las cajas de la izquierda muestran los valores de cada tipo `ENUM`. La de la derecha muestra los triggers de cargos y movimientos y los que anulan el cargo cuando se borra su multa, su pase o su inscripción.

## Diferencias con el MER de la demo

- **Usuarios:** `usuario` suma `username`, y la contraseña va en `usuario_contrasena`, guardada con bcrypt (`crypt` y `gen_salt('bf')` de pgcrypto).
- **Quién hizo cada cosa:** no se guarda. Se quitaron los responsables, `cargada_por`, `validado_por` y las versiones de la planilla y del formulario arbitral.
- **Inscripción:**
  - su clave es `(jugador_id, equipo_temporada_id)`;
  - de los documentos solo se guarda `firma_registrada`, porque la cédula y la foto se revisan a mano.
- **Anulación:** queda solo en `cargo` y `movimiento`. El resto se borra.
- **Temporada:** ya no tiene los parámetros de cupos ni la pena externa.
