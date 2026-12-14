CREATE TABLE sancion (
  id serial PRIMARY KEY,
  tipo tipo_sancion NOT NULL,
  origen origen_sancion NOT NULL,
  equipo_temporada_id integer NOT NULL REFERENCES equipo_temporada (id),
  partido_id integer REFERENCES partido (id) ON DELETE SET NULL,
  fecha date NOT NULL,
  motivo text,
  articulo text,
  observaciones text NOT NULL DEFAULT '',
  UNIQUE (id, tipo),
  UNIQUE (id, equipo_temporada_id)
);

CREATE TABLE suspension (
  sancion_id integer PRIMARY KEY,
  tipo tipo_sancion NOT NULL DEFAULT 'suspension' CHECK (tipo = 'suspension'),
  equipo_temporada_id integer NOT NULL,
  fechas smallint NOT NULL CHECK (fechas >= 0),
  fallo_el date,
  jugador_id integer,
  persona_nombre text,
  persona_rol rol_persona_sancionada,
  FOREIGN KEY (sancion_id, tipo) REFERENCES sancion (id, tipo) ON DELETE CASCADE,
  FOREIGN KEY (sancion_id, equipo_temporada_id) REFERENCES sancion (id, equipo_temporada_id) ON DELETE CASCADE,
  FOREIGN KEY (jugador_id, equipo_temporada_id) REFERENCES inscripcion (jugador_id, equipo_temporada_id),
  CHECK ((jugador_id IS NULL) <> (persona_nombre IS NULL)),
  CHECK ((persona_nombre IS NULL) = (persona_rol IS NULL))
);

CREATE TABLE multa (
  sancion_id integer PRIMARY KEY,
  tipo tipo_sancion NOT NULL DEFAULT 'multa' CHECK (tipo = 'multa'),
  unidad unidad NOT NULL DEFAULT 'UYU',
  monto numeric(14, 6) NOT NULL CHECK (monto > 0),
  FOREIGN KEY (sancion_id, tipo) REFERENCES sancion (id, tipo) ON DELETE CASCADE
);
