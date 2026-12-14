-- ================================
-- GET Temporadas()  => Devuelve type TemporadaResumen[]
-- ================================
SELECT id, anio, nombre, inicio, fin, dia_pases, inicio_liguilla
FROM temporada
ORDER BY anio DESC;

-- ================================
-- GET Temporada(id)  => Devuelve type Temporada
-- ================================
SELECT t.id, t.anio, t.nombre, t.inicio, t.fin, t.dia_pases, t.inicio_liguilla,
       to_jsonb(t) - ARRAY['id', 'anio', 'nombre', 'inicio', 'fin', 'dia_pases', 'inicio_liguilla'] AS parametros
FROM temporada t
WHERE t.id = $1;

-- ================================
-- GET TemporadaDelDia(dia)  => Devuelve type Temporada
-- ================================
SELECT t.id, t.anio, t.nombre, t.inicio, t.fin, t.dia_pases, t.inicio_liguilla,
       to_jsonb(t) - ARRAY['id', 'anio', 'nombre', 'inicio', 'fin', 'dia_pases', 'inicio_liguilla'] AS parametros
FROM temporada t
WHERE $1::date BETWEEN t.inicio AND t.fin
ORDER BY t.anio DESC
LIMIT 1;

-- ================================
-- POST Temporada(anio, nombre, inicio, fin, dia_pases, inicio_liguilla, parametros)  => Devuelve id
-- ================================
INSERT INTO temporada (
  anio, nombre, inicio, fin, dia_pases, inicio_liguilla,
  monto_inscripcion, monto_pase, monto_pase_especial, monto_confirmacion, monto_derecho_protesta, ur_equipo_nuevo,
  amarillas_por_fecha, amarillas_por_fecha_liguilla, roja_reinicia_amarillas, fechas_por_roja,
  rojas_por_multa, rojas_por_multa_liguilla, um_multa_rojas, expulsados_para_observacion,
  puntos_victoria, puntos_empate
)
SELECT $1, $2, $3, $4, $5, $6,
       r.monto_inscripcion, r.monto_pase, r.monto_pase_especial, r.monto_confirmacion, r.monto_derecho_protesta, r.ur_equipo_nuevo,
       r.amarillas_por_fecha, r.amarillas_por_fecha_liguilla, r.roja_reinicia_amarillas, r.fechas_por_roja,
       r.rojas_por_multa, r.rojas_por_multa_liguilla, r.um_multa_rojas, r.expulsados_para_observacion,
       r.puntos_victoria, r.puntos_empate
FROM jsonb_populate_record(NULL::temporada, $7::jsonb) r
RETURNING id;

-- ================================
-- PATCH Temporada(id, cambios)  => Devuelve id
-- ================================
UPDATE temporada t
SET (
  nombre, inicio, fin, dia_pases, inicio_liguilla,
  monto_inscripcion, monto_pase, monto_pase_especial, monto_confirmacion, monto_derecho_protesta, ur_equipo_nuevo,
  amarillas_por_fecha, amarillas_por_fecha_liguilla, roja_reinicia_amarillas, fechas_por_roja,
  rojas_por_multa, rojas_por_multa_liguilla, um_multa_rojas, expulsados_para_observacion,
  puntos_victoria, puntos_empate
) = (
  SELECT
    r.nombre, r.inicio, r.fin, r.dia_pases, r.inicio_liguilla,
    r.monto_inscripcion, r.monto_pase, r.monto_pase_especial, r.monto_confirmacion, r.monto_derecho_protesta, r.ur_equipo_nuevo,
    r.amarillas_por_fecha, r.amarillas_por_fecha_liguilla, r.roja_reinicia_amarillas, r.fechas_por_roja,
    r.rojas_por_multa, r.rojas_por_multa_liguilla, r.um_multa_rojas, r.expulsados_para_observacion,
    r.puntos_victoria, r.puntos_empate
  FROM jsonb_populate_record(t, $2::jsonb - 'id' - 'anio') r
)
WHERE t.id = $1
RETURNING id;

-- ================================
-- GET Torneos(temporada_id)  => Devuelve type Torneo[]
-- ================================
SELECT id, temporada_id, nombre, tipo, orden
FROM torneo
WHERE temporada_id = $1
ORDER BY orden;

-- ================================
-- POST Torneo(temporada_id, nombre, tipo, orden)  => Devuelve type Torneo
-- ================================
INSERT INTO torneo (temporada_id, nombre, tipo, orden)
VALUES ($1, $2, $3, $4)
RETURNING id, temporada_id, nombre, tipo, orden;

-- ================================
-- PUT Torneo(id, nombre, tipo, orden)  => Devuelve type Torneo
-- ================================
UPDATE torneo
SET nombre = $2, tipo = $3, orden = $4
WHERE id = $1
RETURNING id, temporada_id, nombre, tipo, orden;

-- ================================
-- DELETE Torneo(id)  => Devuelve id
-- ================================
DELETE FROM torneo
WHERE id = $1
RETURNING id;

-- ================================
-- GET Fechas(torneo_id)  => Devuelve type Fecha[]
-- ================================
SELECT id, torneo_id, numero, dia
FROM fecha
WHERE torneo_id = $1
ORDER BY numero;

-- ================================
-- POST Fecha(torneo_id, numero, dia)  => Devuelve type Fecha
-- ================================
INSERT INTO fecha (torneo_id, numero, dia)
VALUES ($1, $2, $3)
RETURNING id, torneo_id, numero, dia;

-- ================================
-- PUT Fecha(id, numero, dia)  => Devuelve type Fecha
-- ================================
UPDATE fecha
SET numero = $2, dia = $3
WHERE id = $1
RETURNING id, torneo_id, numero, dia;

-- ================================
-- DELETE Fecha(id)  => Devuelve id
-- ================================
DELETE FROM fecha
WHERE id = $1
RETURNING id;
