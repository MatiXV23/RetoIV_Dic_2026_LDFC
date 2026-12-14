CREATE TABLE cotizacion (
  id serial PRIMARY KEY,
  unidad unidad NOT NULL CHECK (unidad <> 'UYU'),
  vigente_desde date NOT NULL,
  valor numeric(12, 2) NOT NULL CHECK (valor > 0),
  UNIQUE (unidad, vigente_desde)
);

CREATE TABLE cargo (
  id serial PRIMARY KEY,
  equipo_temporada_id integer NOT NULL REFERENCES equipo_temporada (id),
  jugador_id integer,
  multa_id integer UNIQUE REFERENCES multa (sancion_id) ON DELETE SET NULL,
  pase_id integer UNIQUE REFERENCES pase (id) ON DELETE SET NULL,
  concepto text NOT NULL,
  unidad unidad NOT NULL DEFAULT 'UYU',
  monto numeric(14, 6) NOT NULL CHECK (monto > 0),
  monto_restante numeric(14, 6) NOT NULL DEFAULT 0,
  origen origen_cargo NOT NULL,
  fecha date NOT NULL,
  anulacion_motivo text,
  anulacion_fecha timestamptz,
  FOREIGN KEY (jugador_id, equipo_temporada_id) REFERENCES inscripcion (jugador_id, equipo_temporada_id) ON DELETE SET NULL (jugador_id),
  CHECK (num_nonnulls(multa_id, pase_id) <= 1),
  CHECK (multa_id IS NULL OR origen = 'multa'),
  CHECK (pase_id IS NULL OR origen = 'pase'),
  CHECK (monto_restante BETWEEN 0 AND monto),
  CHECK ((anulacion_motivo IS NULL) = (anulacion_fecha IS NULL))
);

CREATE TABLE movimiento (
  id serial PRIMARY KEY,
  tipo tipo_movimiento NOT NULL,
  fecha date NOT NULL,
  concepto text NOT NULL,
  rubro text NOT NULL,
  comprobante text NOT NULL DEFAULT '',
  observaciones text NOT NULL DEFAULT '',
  monto numeric(12, 2) NOT NULL CHECK (monto > 0),
  cargo_id integer REFERENCES cargo (id),
  cotizacion numeric(12, 2),
  monto_cancelado numeric(14, 6),
  anulacion_motivo text,
  anulacion_fecha timestamptz,
  CHECK (cargo_id IS NULL OR tipo = 'ingreso'),
  CHECK (cargo_id IS NOT NULL OR (cotizacion IS NULL AND monto_cancelado IS NULL)),
  CHECK ((anulacion_motivo IS NULL) = (anulacion_fecha IS NULL))
);
