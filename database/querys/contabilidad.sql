-- ================================
-- GET Cotizaciones()  => Devuelve type Cotizacion[]
-- ================================
SELECT id, unidad, vigente_desde, valor
FROM cotizacion
ORDER BY vigente_desde DESC, unidad;

-- ================================
-- GET CotizacionVigente(unidad, dia)  => Devuelve type Cotizacion
-- ================================
SELECT id, unidad, vigente_desde, valor
FROM cotizacion
WHERE unidad = $1 AND vigente_desde <= $2
ORDER BY vigente_desde DESC
LIMIT 1;

-- ================================
-- POST Cotizacion(unidad, vigente_desde, valor)  => Devuelve type Cotizacion
-- ================================
INSERT INTO cotizacion (unidad, vigente_desde, valor)
VALUES ($1, $2, $3)
RETURNING id, unidad, vigente_desde, valor;

-- ================================
-- GET Cargos(temporada_id, equipo_temporada_id, jugador_id, solo_pendientes)  => Devuelve type CargoDetalle[]
-- ================================
SELECT c.id, c.equipo_temporada_id, et.temporada_id, c.jugador_id, c.multa_id, c.pase_id, c.concepto, c.unidad,
       c.monto, c.monto_restante, c.origen, c.fecha,
       anulacion_json(c.anulacion_motivo, c.anulacion_fecha) AS anulacion,
       to_jsonb(e) AS equipo,
       to_jsonb(j) AS jugador,
       CASE WHEN c.anulacion_fecha IS NOT NULL THEN 0
            ELSE round(c.monto_restante * valor_unidad(c.unidad, current_date), 2) END AS saldo_uyu
FROM cargo c
JOIN equipo_temporada et ON et.id = c.equipo_temporada_id
JOIN equipo e ON e.id = et.equipo_id
LEFT JOIN jugador j ON j.id = c.jugador_id
WHERE ($1::int IS NULL OR et.temporada_id = $1)
  AND ($2::int IS NULL OR c.equipo_temporada_id = $2)
  AND ($3::int IS NULL OR c.jugador_id = $3)
  AND (NOT $4::boolean OR (c.anulacion_fecha IS NULL AND c.monto_restante > 0))
ORDER BY c.fecha DESC, c.id;

-- ================================
-- GET Cargo(id)  => Devuelve type CargoDetalle
-- ================================
SELECT c.id, c.equipo_temporada_id, et.temporada_id, c.jugador_id, c.multa_id, c.pase_id, c.concepto, c.unidad,
       c.monto, c.monto_restante, c.origen, c.fecha,
       anulacion_json(c.anulacion_motivo, c.anulacion_fecha) AS anulacion,
       to_jsonb(e) AS equipo,
       to_jsonb(j) AS jugador,
       CASE WHEN c.anulacion_fecha IS NOT NULL THEN 0
            ELSE round(c.monto_restante * valor_unidad(c.unidad, current_date), 2) END AS saldo_uyu
FROM cargo c
JOIN equipo_temporada et ON et.id = c.equipo_temporada_id
JOIN equipo e ON e.id = et.equipo_id
LEFT JOIN jugador j ON j.id = c.jugador_id
WHERE c.id = $1;

-- ================================
-- POST Cargo(equipo_temporada_id, jugador_id, pase_id, concepto, unidad, monto, origen, fecha)  => Devuelve id
-- ================================
INSERT INTO cargo (equipo_temporada_id, jugador_id, pase_id, concepto, unidad, monto, origen, fecha)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING id;

-- ================================
-- PATCH AnularCargo(id, motivo)  => Devuelve id
-- ================================
UPDATE cargo
SET anulacion_motivo = $2, anulacion_fecha = now()
WHERE id = $1 AND anulacion_fecha IS NULL
RETURNING id;

-- ================================
-- GET DeudaPorEquipo(temporada_id)  => Devuelve type DeudaEquipo[]
-- ================================
SELECT et.id AS equipo_temporada_id,
       to_jsonb(e) AS equipo,
       count(c.id)::int AS cargos_pendientes,
       coalesce(sum(round(c.monto_restante * valor_unidad(c.unidad, current_date), 2)), 0) AS deuda_uyu
FROM equipo_temporada et
JOIN equipo e ON e.id = et.equipo_id
LEFT JOIN cargo c ON c.equipo_temporada_id = et.id AND c.anulacion_fecha IS NULL AND c.monto_restante > 0
WHERE et.temporada_id = $1
GROUP BY et.id, e.id
ORDER BY deuda_uyu DESC, e.nombre;

-- ================================
-- GET Movimientos(desde, hasta, cargo_id, equipo_temporada_id)  => Devuelve type Movimiento[]
-- ================================
SELECT m.id, m.tipo, m.fecha, m.concepto, m.rubro, m.comprobante, m.observaciones, m.monto, m.cargo_id,
       m.cotizacion, m.monto_cancelado,
       anulacion_json(m.anulacion_motivo, m.anulacion_fecha) AS anulacion
FROM movimiento m
LEFT JOIN cargo c ON c.id = m.cargo_id
WHERE ($1::date IS NULL OR m.fecha >= $1)
  AND ($2::date IS NULL OR m.fecha <= $2)
  AND ($3::int IS NULL OR m.cargo_id = $3)
  AND ($4::int IS NULL OR c.equipo_temporada_id = $4)
ORDER BY m.fecha DESC, m.id DESC;

-- ================================
-- GET Movimiento(id)  => Devuelve type Movimiento
-- ================================
SELECT m.id, m.tipo, m.fecha, m.concepto, m.rubro, m.comprobante, m.observaciones, m.monto, m.cargo_id,
       m.cotizacion, m.monto_cancelado,
       anulacion_json(m.anulacion_motivo, m.anulacion_fecha) AS anulacion
FROM movimiento m
WHERE m.id = $1;

-- ================================
-- GET TotalesPorRubro(desde, hasta)  => Devuelve type TotalRubro[]
-- ================================
SELECT tipo, rubro, sum(monto) AS total
FROM movimiento
WHERE fecha BETWEEN $1 AND $2 AND anulacion_fecha IS NULL
GROUP BY tipo, rubro
ORDER BY tipo, total DESC;

-- ================================
-- POST Movimiento(tipo, fecha, concepto, rubro, comprobante, observaciones, monto, cargo_id)  => Devuelve type Movimiento
-- ================================
INSERT INTO movimiento (tipo, fecha, concepto, rubro, comprobante, observaciones, monto, cargo_id)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING id, tipo, fecha, concepto, rubro, comprobante, observaciones, monto, cargo_id,
          cotizacion, monto_cancelado, NULL::jsonb AS anulacion;

-- ================================
-- PATCH AnularMovimiento(id, motivo)  => Devuelve type Movimiento
-- ================================
UPDATE movimiento
SET anulacion_motivo = $2, anulacion_fecha = now()
WHERE id = $1 AND anulacion_fecha IS NULL
RETURNING id, tipo, fecha, concepto, rubro, comprobante, observaciones, monto, cargo_id,
          cotizacion, monto_cancelado,
          anulacion_json(anulacion_motivo, anulacion_fecha) AS anulacion;
