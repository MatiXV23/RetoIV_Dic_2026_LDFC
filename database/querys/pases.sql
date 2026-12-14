-- ================================
-- GET Pases(temporada_id, jugador_id)  => Devuelve type PaseDetalle[]
-- ================================
SELECT p.id, p.jugador_id, p.equipo_temporada_origen_id, p.equipo_temporada_destino_id, p.fecha, p.tipo,
       c.id AS cargo_id,
       etd.temporada_id,
       to_jsonb(j) AS jugador,
       to_jsonb(eo) AS equipo_origen,
       to_jsonb(ed) AS equipo_destino
FROM pase p
JOIN jugador j ON j.id = p.jugador_id
JOIN equipo_temporada etd ON etd.id = p.equipo_temporada_destino_id
JOIN equipo ed ON ed.id = etd.equipo_id
LEFT JOIN equipo_temporada eto ON eto.id = p.equipo_temporada_origen_id
LEFT JOIN equipo eo ON eo.id = eto.equipo_id
LEFT JOIN cargo c ON c.pase_id = p.id
WHERE ($1::int IS NULL OR etd.temporada_id = $1)
  AND ($2::int IS NULL OR p.jugador_id = $2)
ORDER BY p.fecha DESC, p.id;

-- ================================
-- GET Pase(id)  => Devuelve type PaseDetalle
-- ================================
SELECT p.id, p.jugador_id, p.equipo_temporada_origen_id, p.equipo_temporada_destino_id, p.fecha, p.tipo,
       c.id AS cargo_id,
       etd.temporada_id,
       to_jsonb(j) AS jugador,
       to_jsonb(eo) AS equipo_origen,
       to_jsonb(ed) AS equipo_destino
FROM pase p
JOIN jugador j ON j.id = p.jugador_id
JOIN equipo_temporada etd ON etd.id = p.equipo_temporada_destino_id
JOIN equipo ed ON ed.id = etd.equipo_id
LEFT JOIN equipo_temporada eto ON eto.id = p.equipo_temporada_origen_id
LEFT JOIN equipo eo ON eo.id = eto.equipo_id
LEFT JOIN cargo c ON c.pase_id = p.id
WHERE p.id = $1;

-- ================================
-- GET PasesEspecialesUsados(equipo_temporada_id)  => Devuelve number
-- ================================
SELECT count(*)::int AS usados
FROM pase
WHERE equipo_temporada_destino_id = $1 AND tipo = 'dia-de-pases';

-- ================================
-- POST Pase(jugador_id, equipo_temporada_origen_id, equipo_temporada_destino_id, fecha, tipo)  => Devuelve type Pase
-- ================================
INSERT INTO pase (jugador_id, equipo_temporada_origen_id, equipo_temporada_destino_id, fecha, tipo)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, jugador_id, equipo_temporada_origen_id, equipo_temporada_destino_id, fecha, tipo, NULL::int AS cargo_id;

-- ================================
-- DELETE Pase(id)  => Devuelve id
-- ================================
DELETE FROM pase
WHERE id = $1
RETURNING id;
