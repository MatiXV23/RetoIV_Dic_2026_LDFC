-- ================================
-- GET PlanillasDePartido(partido_id)  => Devuelve type PlanillaPartido[]
-- ================================
SELECT pl.id, pl.partido_id, pl.equipo_temporada_id,
       coalesce((SELECT array_agg(f.jugador_id ORDER BY i.numero_lbf)
                 FROM planilla_firma f
                 JOIN inscripcion i ON i.jugador_id = f.jugador_id AND i.equipo_temporada_id = f.equipo_temporada_id
                 WHERE f.planilla_partido_id = pl.id), '{}'::int[]) AS firmaron,
       pl.tecnico, pl.ayudante, pl.delegado
FROM planilla_partido pl
WHERE pl.partido_id = $1;

-- ================================
-- POST PlanillaPartido(partido_id, equipo_temporada_id, tecnico, ayudante, delegado, firmaron)  => Devuelve id
-- ================================
WITH pl AS (
  INSERT INTO planilla_partido (partido_id, equipo_temporada_id, tecnico, ayudante, delegado)
  VALUES ($1, $2, $3, $4, $5)
  RETURNING id, equipo_temporada_id
), firmas AS (
  INSERT INTO planilla_firma (planilla_partido_id, equipo_temporada_id, jugador_id)
  SELECT pl.id, pl.equipo_temporada_id, x.jugador_id
  FROM pl, unnest($6::int[]) AS x (jugador_id)
)
SELECT id FROM pl;

-- ================================
-- PUT PlanillaPartido(id, tecnico, ayudante, delegado, firmaron)  => Devuelve id
-- ================================
WITH quitadas AS (
  DELETE FROM planilla_firma
  WHERE planilla_partido_id = $1 AND jugador_id <> ALL ($5::int[])
), agregadas AS (
  INSERT INTO planilla_firma (planilla_partido_id, equipo_temporada_id, jugador_id)
  SELECT pl.id, pl.equipo_temporada_id, x.jugador_id
  FROM planilla_partido pl, unnest($5::int[]) AS x (jugador_id)
  WHERE pl.id = $1
  ON CONFLICT DO NOTHING
)
UPDATE planilla_partido
SET tecnico = $2, ayudante = $3, delegado = $4
WHERE id = $1
RETURNING id;

-- ================================
-- DELETE PlanillaPartido(id)  => Devuelve id
-- ================================
DELETE FROM planilla_partido
WHERE id = $1
RETURNING id;

-- ================================
-- GET FormularioArbitral(partido_id)  => Devuelve type FormularioArbitral
-- ================================
SELECT fa.id, fa.partido_id,
       (SELECT array_agg(a.nombre ORDER BY a.orden)
        FROM formulario_arbitral_arbitro a
        WHERE a.formulario_arbitral_id = fa.id) AS terna,
       fa.observaciones,
       coalesce((SELECT jsonb_agg(jsonb_build_object(
                          'orden', ev.orden, 'tipo', ev.tipo, 'jugador_id', ev.jugador_id,
                          'equipo_temporada_id', ev.equipo_temporada_id, 'minuto', ev.minuto
                        ) ORDER BY ev.orden)
                 FROM evento_partido ev
                 WHERE ev.formulario_arbitral_id = fa.id), '[]'::jsonb) AS eventos
FROM formulario_arbitral fa
WHERE fa.partido_id = $1;

-- ================================
-- POST FormularioArbitral(partido_id, terna, observaciones, eventos)  => Devuelve id
-- ================================
WITH fa AS (
  INSERT INTO formulario_arbitral (partido_id, observaciones)
  VALUES ($1, $3)
  RETURNING id
), terna AS (
  INSERT INTO formulario_arbitral_arbitro (formulario_arbitral_id, orden, nombre)
  SELECT fa.id, a.orden, a.nombre
  FROM fa, unnest($2::text[]) WITH ORDINALITY AS a (nombre, orden)
), eventos AS (
  INSERT INTO evento_partido (formulario_arbitral_id, orden, tipo, jugador_id, equipo_temporada_id, minuto)
  SELECT fa.id, e.orden, e.tipo, e.jugador_id, e.equipo_temporada_id, e.minuto
  FROM fa,
       ROWS FROM (jsonb_to_recordset($4::jsonb) AS (tipo tipo_evento, jugador_id int, equipo_temporada_id int, minuto smallint))
       WITH ORDINALITY AS e (tipo, jugador_id, equipo_temporada_id, minuto, orden)
)
SELECT id FROM fa;

-- ================================
-- PUT FormularioArbitral(id, terna, observaciones, eventos)  => Devuelve id
-- ================================
WITH terna AS (
  UPDATE formulario_arbitral_arbitro a
  SET nombre = ($2::text[])[a.orden]
  WHERE a.formulario_arbitral_id = $1
), quitados AS (
  DELETE FROM evento_partido
  WHERE formulario_arbitral_id = $1 AND orden > jsonb_array_length($4::jsonb)
), eventos AS (
  INSERT INTO evento_partido (formulario_arbitral_id, orden, tipo, jugador_id, equipo_temporada_id, minuto)
  SELECT $1, e.orden, e.tipo, e.jugador_id, e.equipo_temporada_id, e.minuto
  FROM ROWS FROM (jsonb_to_recordset($4::jsonb) AS (tipo tipo_evento, jugador_id int, equipo_temporada_id int, minuto smallint))
       WITH ORDINALITY AS e (tipo, jugador_id, equipo_temporada_id, minuto, orden)
  ON CONFLICT (formulario_arbitral_id, orden)
  DO UPDATE SET tipo = EXCLUDED.tipo, jugador_id = EXCLUDED.jugador_id,
                equipo_temporada_id = EXCLUDED.equipo_temporada_id, minuto = EXCLUDED.minuto
)
UPDATE formulario_arbitral
SET observaciones = $3
WHERE id = $1
RETURNING id;

-- ================================
-- DELETE FormularioArbitral(id)  => Devuelve id
-- ================================
DELETE FROM formulario_arbitral
WHERE id = $1
RETURNING id;
