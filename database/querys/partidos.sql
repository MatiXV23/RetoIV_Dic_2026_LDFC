-- ================================
-- GET Partidos(temporada_id, torneo_id, fecha_id, equipo_temporada_id, estado, desde, hasta)  => Devuelve type PartidoDetalle[]
-- ================================
SELECT p.id, p.fecha_id, p.local_id, p.visitante_id, p.cancha_id, p.dia,
       to_char(p.hora_inicio, 'HH24:MI') AS hora_inicio,
       p.goles_local, p.goles_visitante, p.estado,
       to_jsonb(el) AS local,
       to_jsonb(ev) AS visitante,
       to_jsonb(ca) AS cancha,
       f.numero AS fecha_numero,
       t.id AS torneo_id,
       t.nombre AS torneo_nombre,
       t.tipo AS torneo_tipo,
       t.temporada_id
FROM partido p
JOIN fecha f ON f.id = p.fecha_id
JOIN torneo t ON t.id = f.torneo_id
JOIN equipo_temporada etl ON etl.id = p.local_id
JOIN equipo el ON el.id = etl.equipo_id
JOIN equipo_temporada etv ON etv.id = p.visitante_id
JOIN equipo ev ON ev.id = etv.equipo_id
LEFT JOIN cancha ca ON ca.id = p.cancha_id
WHERE ($1::int IS NULL OR t.temporada_id = $1)
  AND ($2::int IS NULL OR t.id = $2)
  AND ($3::int IS NULL OR p.fecha_id = $3)
  AND ($4::int IS NULL OR $4 IN (p.local_id, p.visitante_id))
  AND ($5::estado_partido IS NULL OR p.estado = $5)
  AND ($6::date IS NULL OR p.dia >= $6)
  AND ($7::date IS NULL OR p.dia <= $7)
ORDER BY t.orden, f.numero, p.dia, p.hora_inicio, p.id;

-- ================================
-- GET Partido(id)  => Devuelve type PartidoDetalle
-- ================================
SELECT p.id, p.fecha_id, p.local_id, p.visitante_id, p.cancha_id, p.dia,
       to_char(p.hora_inicio, 'HH24:MI') AS hora_inicio,
       p.goles_local, p.goles_visitante, p.estado,
       to_jsonb(el) AS local,
       to_jsonb(ev) AS visitante,
       to_jsonb(ca) AS cancha,
       f.numero AS fecha_numero,
       t.id AS torneo_id,
       t.nombre AS torneo_nombre,
       t.tipo AS torneo_tipo,
       t.temporada_id
FROM partido p
JOIN fecha f ON f.id = p.fecha_id
JOIN torneo t ON t.id = f.torneo_id
JOIN equipo_temporada etl ON etl.id = p.local_id
JOIN equipo el ON el.id = etl.equipo_id
JOIN equipo_temporada etv ON etv.id = p.visitante_id
JOIN equipo ev ON ev.id = etv.equipo_id
LEFT JOIN cancha ca ON ca.id = p.cancha_id
WHERE p.id = $1;

-- ================================
-- GET CanchaOcupada(cancha_id, dia, hora_inicio, partido_id)  => Devuelve id[]
-- ================================
SELECT id
FROM partido
WHERE cancha_id = $1 AND dia = $2 AND hora_inicio = $3::time
  AND estado <> 'suspendido' AND id IS DISTINCT FROM $4::int;

-- ================================
-- GET EquipoYaJuegaEnFecha(fecha_id, equipo_temporada_id, partido_id)  => Devuelve id[]
-- ================================
SELECT id
FROM partido
WHERE fecha_id = $1 AND $2::int IN (local_id, visitante_id) AND id IS DISTINCT FROM $3::int;

-- ================================
-- POST Partido(fecha_id, local_id, visitante_id)  => Devuelve type Partido
-- ================================
INSERT INTO partido (fecha_id, local_id, visitante_id)
VALUES ($1, $2, $3)
RETURNING id, fecha_id, local_id, visitante_id, cancha_id, dia, to_char(hora_inicio, 'HH24:MI') AS hora_inicio,
          goles_local, goles_visitante, estado;

-- ================================
-- PATCH ProgramarPartido(id, cancha_id, dia, hora_inicio)  => Devuelve type Partido
-- ================================
UPDATE partido
SET cancha_id = $2, dia = $3, hora_inicio = $4, estado = 'programado'
WHERE id = $1
RETURNING id, fecha_id, local_id, visitante_id, cancha_id, dia, to_char(hora_inicio, 'HH24:MI') AS hora_inicio,
          goles_local, goles_visitante, estado;

-- ================================
-- PATCH ResultadoPartido(id, goles_local, goles_visitante)  => Devuelve type Partido
-- ================================
UPDATE partido
SET goles_local = $2, goles_visitante = $3, estado = 'jugado'
WHERE id = $1
RETURNING id, fecha_id, local_id, visitante_id, cancha_id, dia, to_char(hora_inicio, 'HH24:MI') AS hora_inicio,
          goles_local, goles_visitante, estado;

-- ================================
-- PATCH SuspenderPartido(id)  => Devuelve type Partido
-- ================================
UPDATE partido
SET estado = 'suspendido', goles_local = NULL, goles_visitante = NULL
WHERE id = $1
RETURNING id, fecha_id, local_id, visitante_id, cancha_id, dia, to_char(hora_inicio, 'HH24:MI') AS hora_inicio,
          goles_local, goles_visitante, estado;

-- ================================
-- DELETE Partido(id)  => Devuelve id
-- ================================
DELETE FROM partido
WHERE id = $1
RETURNING id;
