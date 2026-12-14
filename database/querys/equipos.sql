-- ================================
-- GET Equipos()  => Devuelve type Equipo[]
-- ================================
SELECT id, nombre, iniciales, escudo
FROM equipo
ORDER BY nombre;

-- ================================
-- GET Equipo(id)  => Devuelve type Equipo
-- ================================
SELECT id, nombre, iniciales, escudo
FROM equipo
WHERE id = $1;

-- ================================
-- POST Equipo(nombre, iniciales, escudo)  => Devuelve type Equipo
-- ================================
INSERT INTO equipo (nombre, iniciales, escudo)
VALUES ($1, $2, $3)
RETURNING id, nombre, iniciales, escudo;

-- ================================
-- PUT Equipo(id, nombre, iniciales, escudo)  => Devuelve type Equipo
-- ================================
UPDATE equipo
SET nombre = $2, iniciales = $3, escudo = $4
WHERE id = $1
RETURNING id, nombre, iniciales, escudo;

-- ================================
-- GET EquiposTemporada(temporada_id, equipo_id)  => Devuelve type EquipoTemporadaDetalle[]
-- ================================
SELECT et.id, et.equipo_id, et.temporada_id, et.confirmado, et.estado,
       (SELECT jsonb_build_object('id', b.id, 'motivo', b.motivo, 'fecha', b.fecha)
        FROM equipo_temporada_baja b
        WHERE b.equipo_temporada_id = et.id AND b.vigente) AS baja,
       coalesce((SELECT jsonb_agg(jsonb_build_object('id', b.id, 'motivo', b.motivo, 'fecha', b.fecha) ORDER BY b.fecha)
                 FROM equipo_temporada_baja b
                 WHERE b.equipo_temporada_id = et.id AND NOT b.vigente), '[]'::jsonb) AS bajas_anteriores,
       to_jsonb(e) AS equipo,
       (SELECT count(*)::int FROM inscripcion i
        WHERE i.equipo_temporada_id = et.id AND i.baja_fecha IS NULL) AS inscriptos
FROM equipo_temporada et
JOIN equipo e ON e.id = et.equipo_id
WHERE ($1::int IS NULL OR et.temporada_id = $1)
  AND ($2::int IS NULL OR et.equipo_id = $2)
ORDER BY e.nombre;

-- ================================
-- GET EquipoTemporada(id)  => Devuelve type EquipoTemporadaDetalle
-- ================================
SELECT et.id, et.equipo_id, et.temporada_id, et.confirmado, et.estado,
       (SELECT jsonb_build_object('id', b.id, 'motivo', b.motivo, 'fecha', b.fecha)
        FROM equipo_temporada_baja b
        WHERE b.equipo_temporada_id = et.id AND b.vigente) AS baja,
       coalesce((SELECT jsonb_agg(jsonb_build_object('id', b.id, 'motivo', b.motivo, 'fecha', b.fecha) ORDER BY b.fecha)
                 FROM equipo_temporada_baja b
                 WHERE b.equipo_temporada_id = et.id AND NOT b.vigente), '[]'::jsonb) AS bajas_anteriores,
       to_jsonb(e) AS equipo,
       (SELECT count(*)::int FROM inscripcion i
        WHERE i.equipo_temporada_id = et.id AND i.baja_fecha IS NULL) AS inscriptos
FROM equipo_temporada et
JOIN equipo e ON e.id = et.equipo_id
WHERE et.id = $1;

-- ================================
-- POST EquipoTemporada(equipo_id, temporada_id, estado)  => Devuelve id
-- ================================
INSERT INTO equipo_temporada (equipo_id, temporada_id, estado)
VALUES ($1, $2, $3)
RETURNING id;

-- ================================
-- PATCH ConfirmarEquipoTemporada(id, confirmado)  => Devuelve id
-- ================================
UPDATE equipo_temporada
SET confirmado = $2
WHERE id = $1
RETURNING id;

-- ================================
-- PATCH EstadoEquipoTemporada(id, estado)  => Devuelve id
-- ================================
UPDATE equipo_temporada
SET estado = $2
WHERE id = $1
RETURNING id;

-- ================================
-- POST BajaEquipoTemporada(equipo_temporada_id, motivo, fecha)  => Devuelve type BajaEquipo
-- ================================
INSERT INTO equipo_temporada_baja (equipo_temporada_id, motivo, fecha)
VALUES ($1, $2, $3)
RETURNING id, motivo, fecha;

-- ================================
-- PATCH LevantarBajaEquipoTemporada(equipo_temporada_id)  => Devuelve type BajaEquipo
-- ================================
UPDATE equipo_temporada_baja
SET vigente = false
WHERE equipo_temporada_id = $1 AND vigente
RETURNING id, motivo, fecha;

-- ================================
-- GET Canchas()  => Devuelve type Cancha[]
-- ================================
SELECT id, nombre
FROM cancha
ORDER BY nombre;

-- ================================
-- POST Cancha(nombre)  => Devuelve type Cancha
-- ================================
INSERT INTO cancha (nombre)
VALUES ($1)
RETURNING id, nombre;

-- ================================
-- PUT Cancha(id, nombre)  => Devuelve type Cancha
-- ================================
UPDATE cancha
SET nombre = $2
WHERE id = $1
RETURNING id, nombre;

-- ================================
-- DELETE Cancha(id)  => Devuelve id
-- ================================
DELETE FROM cancha
WHERE id = $1
RETURNING id;
