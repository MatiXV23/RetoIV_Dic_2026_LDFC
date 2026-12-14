CREATE FUNCTION valor_unidad(p_unidad unidad, p_dia date)
RETURNS numeric LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN p_unidad = 'UYU' THEN 1::numeric ELSE (
    SELECT c.valor FROM cotizacion c
    WHERE c.unidad = p_unidad AND c.vigente_desde <= p_dia
    ORDER BY c.vigente_desde DESC
    LIMIT 1
  ) END
$$;

CREATE FUNCTION saldo_cargo(p_cargo_id integer, p_monto numeric)
RETURNS numeric LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN s.saldo > 0.000001 THEN s.saldo ELSE 0 END
  FROM (
    SELECT p_monto - coalesce(sum(m.monto_cancelado), 0) AS saldo
    FROM movimiento m
    WHERE m.cargo_id = p_cargo_id AND m.tipo = 'ingreso' AND m.anulacion_fecha IS NULL
  ) s
$$;

CREATE FUNCTION anulacion_json(p_motivo text, p_fecha timestamptz)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN p_fecha IS NULL THEN NULL ELSE jsonb_build_object('motivo', p_motivo, 'fecha', p_fecha) END
$$;
