-- ================================
-- GET Inscripciones(equipo_temporada_id, temporada_id, jugador_id, solo_activas)  => Devuelve type InscripcionDetalle[]
-- ================================
SELECT i.jugador_id, i.equipo_temporada_id, et.temporada_id, i.numero_lbf, i.cupo, i.procedencia, i.fecha,
       i.pena_ofi, i.firma_registrada, i.descartado_desde,
       CASE WHEN i.baja_fecha IS NULL THEN NULL
            ELSE jsonb_build_object('fecha', i.baja_fecha, 'motivo', i.baja_motivo) END AS baja,
       to_jsonb(j) AS jugador,
       (SELECT count(*)::int FROM cargo c
        WHERE c.jugador_id = i.jugador_id AND c.equipo_temporada_id = i.equipo_temporada_id
          AND c.anulacion_fecha IS NULL AND c.monto_restante > 0) AS cargos_pendientes
FROM inscripcion i
JOIN jugador j ON j.id = i.jugador_id
JOIN equipo_temporada et ON et.id = i.equipo_temporada_id
WHERE ($1::int IS NULL OR i.equipo_temporada_id = $1)
  AND ($2::int IS NULL OR et.temporada_id = $2)
  AND ($3::int IS NULL OR i.jugador_id = $3)
  AND (NOT $4::boolean OR i.baja_fecha IS NULL)
ORDER BY et.temporada_id, i.equipo_temporada_id, i.numero_lbf;

-- ================================
-- GET Inscripcion(jugador_id, equipo_temporada_id)  => Devuelve type InscripcionDetalle
-- ================================
SELECT i.jugador_id, i.equipo_temporada_id, et.temporada_id, i.numero_lbf, i.cupo, i.procedencia, i.fecha,
       i.pena_ofi, i.firma_registrada, i.descartado_desde,
       CASE WHEN i.baja_fecha IS NULL THEN NULL
            ELSE jsonb_build_object('fecha', i.baja_fecha, 'motivo', i.baja_motivo) END AS baja,
       to_jsonb(j) AS jugador,
       (SELECT count(*)::int FROM cargo c
        WHERE c.jugador_id = i.jugador_id AND c.equipo_temporada_id = i.equipo_temporada_id
          AND c.anulacion_fecha IS NULL AND c.monto_restante > 0) AS cargos_pendientes
FROM inscripcion i
JOIN jugador j ON j.id = i.jugador_id
JOIN equipo_temporada et ON et.id = i.equipo_temporada_id
WHERE i.jugador_id = $1 AND i.equipo_temporada_id = $2;

-- ================================
-- GET CuposUsados(equipo_temporada_id)  => Devuelve type CuposUsados
-- ================================
SELECT count(*) FILTER (WHERE cupo = 'primera')::int AS primera,
       count(*) FILTER (WHERE cupo = 'oriundo')::int AS oriundo,
       count(*) FILTER (WHERE cupo = 'juvenil')::int AS juvenil
FROM inscripcion
WHERE equipo_temporada_id = $1 AND baja_fecha IS NULL;

-- ================================
-- POST Inscripcion(jugador_id, equipo_temporada_id, cupo, procedencia, fecha, firma_registrada)  => Devuelve type Inscripcion
-- ================================
INSERT INTO inscripcion (jugador_id, equipo_temporada_id, numero_lbf, cupo, procedencia, fecha, firma_registrada)
SELECT $1, $2, coalesce(max(i.numero_lbf), 0) + 1, $3::cupo, $4, $5, $6
FROM inscripcion i
WHERE i.equipo_temporada_id = $2
RETURNING jugador_id, equipo_temporada_id, numero_lbf, cupo, procedencia, fecha, pena_ofi, firma_registrada, descartado_desde,
          NULL::jsonb AS baja;

-- ================================
-- PATCH FirmaInscripcion(jugador_id, equipo_temporada_id, firma_registrada)  => Devuelve type InscripcionClave
-- ================================
UPDATE inscripcion
SET firma_registrada = $3
WHERE jugador_id = $1 AND equipo_temporada_id = $2
RETURNING jugador_id, equipo_temporada_id;

-- ================================
-- PATCH Inscripcion(jugador_id, equipo_temporada_id, cupo, procedencia, pena_ofi, descartado_desde)  => Devuelve type InscripcionClave
-- ================================
UPDATE inscripcion
SET cupo = $3, procedencia = $4, pena_ofi = $5, descartado_desde = $6
WHERE jugador_id = $1 AND equipo_temporada_id = $2
RETURNING jugador_id, equipo_temporada_id;

-- ================================
-- PATCH BajaInscripcion(jugador_id, equipo_temporada_id, fecha, motivo)  => Devuelve type InscripcionClave
-- ================================
UPDATE inscripcion
SET baja_fecha = $3, baja_motivo = $4
WHERE jugador_id = $1 AND equipo_temporada_id = $2
RETURNING jugador_id, equipo_temporada_id;

-- ================================
-- DELETE Inscripcion(jugador_id, equipo_temporada_id)  => Devuelve type InscripcionClave
-- ================================
DELETE FROM inscripcion
WHERE jugador_id = $1 AND equipo_temporada_id = $2
RETURNING jugador_id, equipo_temporada_id;
