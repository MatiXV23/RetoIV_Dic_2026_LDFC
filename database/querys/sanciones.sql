-- ================================
-- GET Sanciones(temporada_id, equipo_temporada_id, jugador_id, partido_id)  => Devuelve type SancionDetalle[]
-- ================================
SELECT s.id, s.tipo, s.origen, s.equipo_temporada_id, et.temporada_id, s.partido_id, s.fecha, s.motivo, s.articulo,
       s.observaciones,
       su.fechas, su.fallo_el, su.jugador_id,
       CASE WHEN su.persona_nombre IS NULL THEN NULL
            ELSE jsonb_build_object('nombre', su.persona_nombre, 'rol', su.persona_rol) END AS persona,
       m.unidad, m.monto, c.id AS cargo_id,
       to_jsonb(e) AS equipo,
       to_jsonb(j) AS jugador
FROM sancion s
JOIN equipo_temporada et ON et.id = s.equipo_temporada_id
JOIN equipo e ON e.id = et.equipo_id
LEFT JOIN suspension su ON su.sancion_id = s.id
LEFT JOIN jugador j ON j.id = su.jugador_id
LEFT JOIN multa m ON m.sancion_id = s.id
LEFT JOIN cargo c ON c.multa_id = s.id
WHERE ($1::int IS NULL OR et.temporada_id = $1)
  AND ($2::int IS NULL OR s.equipo_temporada_id = $2)
  AND ($3::int IS NULL OR su.jugador_id = $3)
  AND ($4::int IS NULL OR s.partido_id = $4)
ORDER BY s.fecha DESC, s.id;

-- ================================
-- GET Sancion(id)  => Devuelve type SancionDetalle
-- ================================
SELECT s.id, s.tipo, s.origen, s.equipo_temporada_id, et.temporada_id, s.partido_id, s.fecha, s.motivo, s.articulo,
       s.observaciones,
       su.fechas, su.fallo_el, su.jugador_id,
       CASE WHEN su.persona_nombre IS NULL THEN NULL
            ELSE jsonb_build_object('nombre', su.persona_nombre, 'rol', su.persona_rol) END AS persona,
       m.unidad, m.monto, c.id AS cargo_id,
       to_jsonb(e) AS equipo,
       to_jsonb(j) AS jugador
FROM sancion s
JOIN equipo_temporada et ON et.id = s.equipo_temporada_id
JOIN equipo e ON e.id = et.equipo_id
LEFT JOIN suspension su ON su.sancion_id = s.id
LEFT JOIN jugador j ON j.id = su.jugador_id
LEFT JOIN multa m ON m.sancion_id = s.id
LEFT JOIN cargo c ON c.multa_id = s.id
WHERE s.id = $1;

-- ================================
-- GET TarjetasDeTemporada(temporada_id)  => Devuelve type TarjetaJugador[]
-- ================================
SELECT t.temporada_id, t.id AS torneo_id, ev.jugador_id, ev.equipo_temporada_id, ev.tipo,
       p.id AS partido_id, p.dia, t.tipo AS torneo_tipo
FROM evento_partido ev
JOIN formulario_arbitral fa ON fa.id = ev.formulario_arbitral_id
JOIN partido p ON p.id = fa.partido_id
JOIN fecha f ON f.id = p.fecha_id
JOIN torneo t ON t.id = f.torneo_id
WHERE t.temporada_id = $1 AND ev.tipo IN ('amarilla', 'roja')
ORDER BY p.dia, p.id, ev.orden;

-- ================================
-- POST Suspension(origen, equipo_temporada_id, partido_id, fecha, motivo, articulo, observaciones, fechas, jugador_id, persona_nombre, persona_rol)  => Devuelve id
-- ================================
WITH s AS (
  INSERT INTO sancion (tipo, origen, equipo_temporada_id, partido_id, fecha, motivo, articulo, observaciones)
  VALUES ('suspension', $1, $2, $3, $4, $5, $6, $7)
  RETURNING id, equipo_temporada_id
)
INSERT INTO suspension (sancion_id, equipo_temporada_id, fechas, jugador_id, persona_nombre, persona_rol)
SELECT s.id, s.equipo_temporada_id, $8, $9, $10, $11
FROM s
RETURNING sancion_id AS id;

-- ================================
-- POST Multa(origen, equipo_temporada_id, partido_id, fecha, motivo, articulo, observaciones, unidad, monto)  => Devuelve id
-- ================================
WITH s AS (
  INSERT INTO sancion (tipo, origen, equipo_temporada_id, partido_id, fecha, motivo, articulo, observaciones)
  VALUES ('multa', $1, $2, $3, $4, $5, $6, $7)
  RETURNING id
)
INSERT INTO multa (sancion_id, unidad, monto)
SELECT s.id, $8, $9
FROM s
RETURNING sancion_id AS id;

-- ================================
-- PATCH FalloSuspension(id, fechas, fallo_el, articulo, motivo, observaciones)  => Devuelve id
-- ================================
WITH su AS (
  UPDATE suspension
  SET fechas = $2, fallo_el = $3
  WHERE sancion_id = $1
  RETURNING sancion_id
)
UPDATE sancion
SET articulo = $4, motivo = $5, observaciones = $6
WHERE id IN (SELECT sancion_id FROM su)
RETURNING id;

-- ================================
-- DELETE Sancion(id)  => Devuelve id
-- ================================
DELETE FROM sancion
WHERE id = $1
RETURNING id;
