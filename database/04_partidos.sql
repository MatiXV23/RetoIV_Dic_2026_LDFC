CREATE TABLE partido (
  id serial PRIMARY KEY,
  fecha_id integer NOT NULL REFERENCES fecha (id) ON DELETE CASCADE,
  local_id integer NOT NULL REFERENCES equipo_temporada (id),
  visitante_id integer NOT NULL REFERENCES equipo_temporada (id),
  cancha_id integer REFERENCES cancha (id),
  dia date,
  hora_inicio time,
  goles_local smallint CHECK (goles_local >= 0),
  goles_visitante smallint CHECK (goles_visitante >= 0),
  estado estado_partido NOT NULL DEFAULT 'sin-programar',
  CHECK (local_id <> visitante_id),
  CHECK ((goles_local IS NULL) = (goles_visitante IS NULL))
);

CREATE TABLE planilla_partido (
  id serial PRIMARY KEY,
  partido_id integer NOT NULL REFERENCES partido (id) ON DELETE CASCADE,
  equipo_temporada_id integer NOT NULL REFERENCES equipo_temporada (id),
  tecnico text NOT NULL DEFAULT '',
  ayudante text NOT NULL DEFAULT '',
  delegado text NOT NULL DEFAULT '',
  UNIQUE (partido_id, equipo_temporada_id),
  UNIQUE (id, equipo_temporada_id)
);

CREATE TABLE planilla_firma (
  planilla_partido_id integer NOT NULL,
  equipo_temporada_id integer NOT NULL,
  jugador_id integer NOT NULL,
  PRIMARY KEY (planilla_partido_id, jugador_id),
  FOREIGN KEY (planilla_partido_id, equipo_temporada_id) REFERENCES planilla_partido (id, equipo_temporada_id) ON DELETE CASCADE,
  FOREIGN KEY (jugador_id, equipo_temporada_id) REFERENCES inscripcion (jugador_id, equipo_temporada_id) ON DELETE CASCADE
);

CREATE TABLE formulario_arbitral (
  id serial PRIMARY KEY,
  partido_id integer NOT NULL UNIQUE REFERENCES partido (id) ON DELETE CASCADE,
  observaciones text NOT NULL DEFAULT ''
);

CREATE TABLE formulario_arbitral_arbitro (
  formulario_arbitral_id integer NOT NULL REFERENCES formulario_arbitral (id) ON DELETE CASCADE,
  orden smallint NOT NULL CHECK (orden BETWEEN 1 AND 3),
  nombre text NOT NULL,
  PRIMARY KEY (formulario_arbitral_id, orden)
);

CREATE TABLE evento_partido (
  formulario_arbitral_id integer NOT NULL REFERENCES formulario_arbitral (id) ON DELETE CASCADE,
  orden smallint NOT NULL CHECK (orden > 0),
  tipo tipo_evento NOT NULL,
  jugador_id integer NOT NULL,
  equipo_temporada_id integer NOT NULL,
  minuto smallint CHECK (minuto BETWEEN 0 AND 150),
  PRIMARY KEY (formulario_arbitral_id, orden),
  FOREIGN KEY (jugador_id, equipo_temporada_id) REFERENCES inscripcion (jugador_id, equipo_temporada_id)
);
