-- ================================
-- GET Jugador(id)  => Devuelve type Jugador
-- ================================
SELECT id, cedula, nombre, apellido, fecha_nacimiento
FROM jugador
WHERE id = $1;

-- ================================
-- GET JugadorPorCedula(cedula)  => Devuelve type Jugador
-- ================================
SELECT id, cedula, nombre, apellido, fecha_nacimiento
FROM jugador
WHERE cedula = regexp_replace($1, '[^0-9]', '', 'g');

-- ================================
-- GET BuscarJugadores(texto, temporada_id, limite)  => Devuelve type JugadorBusqueda[]
-- ================================
SELECT j.id, j.cedula, j.nombre, j.apellido, j.fecha_nacimiento,
       i.equipo_temporada_id, to_jsonb(e) AS equipo, i.numero_lbf
FROM jugador j
LEFT JOIN LATERAL (
  SELECT i.equipo_temporada_id, i.numero_lbf
  FROM inscripcion i
  JOIN equipo_temporada et ON et.id = i.equipo_temporada_id
  WHERE i.jugador_id = j.id AND et.temporada_id = $2
  ORDER BY i.baja_fecha IS NULL DESC, i.fecha DESC
  LIMIT 1
) i ON true
LEFT JOIN equipo_temporada et ON et.id = i.equipo_temporada_id
LEFT JOIN equipo e ON e.id = et.equipo_id
WHERE (regexp_replace($1, '[^0-9]', '', 'g') <> '' AND j.cedula LIKE regexp_replace($1, '[^0-9]', '', 'g') || '%')
   OR translate(lower(j.nombre || ' ' || j.apellido), 'áéíóúüñ', 'aeiouun')
      LIKE '%' || translate(lower($1), 'áéíóúüñ', 'aeiouun') || '%'
ORDER BY j.apellido, j.nombre
LIMIT $3;

-- ================================
-- GET HistorialJugador(jugador_id)  => Devuelve type ParticipacionJugador[]
-- ================================
SELECT t.id AS temporada_id, t.anio, i.equipo_temporada_id, to_jsonb(e) AS equipo,
       i.numero_lbf, i.cupo, i.fecha, i.descartado_desde,
       CASE WHEN i.baja_fecha IS NULL THEN NULL
            ELSE jsonb_build_object('fecha', i.baja_fecha, 'motivo', i.baja_motivo) END AS baja
FROM inscripcion i
JOIN equipo_temporada et ON et.id = i.equipo_temporada_id
JOIN temporada t ON t.id = et.temporada_id
JOIN equipo e ON e.id = et.equipo_id
WHERE i.jugador_id = $1
ORDER BY t.anio DESC, i.fecha DESC;

-- ================================
-- POST Jugador(cedula, nombre, apellido, fecha_nacimiento)  => Devuelve type Jugador
-- ================================
INSERT INTO jugador (cedula, nombre, apellido, fecha_nacimiento)
VALUES (regexp_replace($1, '[^0-9]', '', 'g'), $2, $3, $4)
RETURNING id, cedula, nombre, apellido, fecha_nacimiento;

-- ================================
-- PUT Jugador(id, nombre, apellido, fecha_nacimiento)  => Devuelve type Jugador
-- ================================
UPDATE jugador
SET nombre = $2, apellido = $3, fecha_nacimiento = $4
WHERE id = $1
RETURNING id, cedula, nombre, apellido, fecha_nacimiento;

-- ================================
-- DELETE Jugador(id)  => Devuelve id
-- ================================
DELETE FROM jugador
WHERE id = $1
RETURNING id;
