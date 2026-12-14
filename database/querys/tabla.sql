-- ================================
-- GET TablaPosiciones(temporada_id, torneo_id)  => Devuelve type FilaTabla[]
-- ================================
WITH jugados AS (
  SELECT p.local_id, p.visitante_id, p.goles_local, p.goles_visitante
  FROM partido p
  JOIN fecha f ON f.id = p.fecha_id
  JOIN torneo t ON t.id = f.torneo_id
  WHERE t.temporada_id = $1
    AND p.estado = 'jugado'
    AND (t.id = $2 OR ($2::int IS NULL AND t.tipo = 'rueda'))
), resultados AS (
  SELECT local_id AS equipo_temporada_id, goles_local AS gf, goles_visitante AS gc FROM jugados
  UNION ALL
  SELECT visitante_id, goles_visitante, goles_local FROM jugados
), filas AS (
  SELECT et.id AS equipo_temporada_id,
         to_jsonb(e) AS equipo,
         count(r.gf)::int AS pj,
         count(*) FILTER (WHERE r.gf > r.gc)::int AS pg,
         count(*) FILTER (WHERE r.gf = r.gc)::int AS pe,
         count(*) FILTER (WHERE r.gf < r.gc)::int AS pp,
         coalesce(sum(r.gf), 0)::int AS gf,
         coalesce(sum(r.gc), 0)::int AS gc
  FROM equipo_temporada et
  JOIN equipo e ON e.id = et.equipo_id
  LEFT JOIN resultados r ON r.equipo_temporada_id = et.id
  WHERE et.temporada_id = $1
    AND ($2::int IS NULL OR EXISTS (
      SELECT 1 FROM partido p
      WHERE p.fecha_id IN (SELECT id FROM fecha WHERE torneo_id = $2)
        AND et.id IN (p.local_id, p.visitante_id)
    ))
  GROUP BY et.id, e.id
), puntos AS (
  SELECT f.*, f.gf - f.gc AS dif, f.pg * t.puntos_victoria + f.pe * t.puntos_empate AS pts
  FROM filas f
  CROSS JOIN temporada t
  WHERE t.id = $1
)
SELECT (row_number() OVER (ORDER BY pts DESC, dif DESC, gf DESC, equipo_temporada_id))::int AS posicion,
       equipo_temporada_id, equipo, pj, pg, pe, pp, gf, gc, dif, pts
FROM puntos
ORDER BY posicion;

-- ================================
-- GET Goleadores(temporada_id, torneo_id, limite)  => Devuelve type Goleador[]
-- ================================
SELECT j.id AS jugador_id, j.nombre, j.apellido, to_jsonb(e) AS equipo, count(*)::int AS goles
FROM evento_partido ev
JOIN jugador j ON j.id = ev.jugador_id
JOIN equipo_temporada et ON et.id = ev.equipo_temporada_id
JOIN equipo e ON e.id = et.equipo_id
JOIN formulario_arbitral fa ON fa.id = ev.formulario_arbitral_id
JOIN partido p ON p.id = fa.partido_id
JOIN fecha f ON f.id = p.fecha_id
WHERE et.temporada_id = $1 AND ev.tipo = 'gol'
  AND ($2::int IS NULL OR f.torneo_id = $2)
GROUP BY j.id, e.id
ORDER BY goles DESC, j.apellido, j.nombre
LIMIT $3;

-- ================================
-- GET FairPlay(temporada_id, torneo_id)  => Devuelve type FairPlay[]
-- ================================
SELECT et.id AS equipo_temporada_id,
       to_jsonb(e) AS equipo,
       count(ev.tipo) FILTER (WHERE ev.tipo = 'amarilla')::int AS amarillas,
       count(ev.tipo) FILTER (WHERE ev.tipo = 'roja')::int AS rojas
FROM equipo_temporada et
JOIN equipo e ON e.id = et.equipo_id
LEFT JOIN (
  SELECT ev.equipo_temporada_id, ev.tipo
  FROM evento_partido ev
  JOIN formulario_arbitral fa ON fa.id = ev.formulario_arbitral_id
  JOIN partido p ON p.id = fa.partido_id
  JOIN fecha f ON f.id = p.fecha_id
  WHERE ev.tipo IN ('amarilla', 'roja') AND ($2::int IS NULL OR f.torneo_id = $2)
) ev ON ev.equipo_temporada_id = et.id
WHERE et.temporada_id = $1
GROUP BY et.id, e.id
ORDER BY rojas, amarillas, et.id;
