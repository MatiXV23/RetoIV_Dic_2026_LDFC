CREATE TABLE jugador (
  id serial PRIMARY KEY,
  cedula text NOT NULL UNIQUE CHECK (cedula ~ '^[0-9]{7,8}$'),
  nombre text NOT NULL,
  apellido text NOT NULL,
  fecha_nacimiento date
);

CREATE TABLE inscripcion (
  jugador_id integer NOT NULL REFERENCES jugador (id),
  equipo_temporada_id integer NOT NULL REFERENCES equipo_temporada (id),
  numero_lbf smallint NOT NULL CHECK (numero_lbf > 0),
  cupo cupo,
  procedencia text,
  fecha date NOT NULL,
  pena_ofi boolean NOT NULL DEFAULT false,
  firma_registrada boolean NOT NULL DEFAULT false,
  descartado_desde date,
  baja_fecha date,
  baja_motivo motivo_baja,
  PRIMARY KEY (jugador_id, equipo_temporada_id),
  UNIQUE (equipo_temporada_id, numero_lbf),
  CHECK ((baja_fecha IS NULL) = (baja_motivo IS NULL)),
  CHECK (baja_fecha IS NULL OR baja_fecha >= fecha)
);

CREATE TABLE pase (
  id serial PRIMARY KEY,
  jugador_id integer NOT NULL,
  equipo_temporada_origen_id integer,
  equipo_temporada_destino_id integer NOT NULL,
  fecha date NOT NULL,
  tipo tipo_pase NOT NULL,
  FOREIGN KEY (jugador_id, equipo_temporada_origen_id) REFERENCES inscripcion (jugador_id, equipo_temporada_id),
  FOREIGN KEY (jugador_id, equipo_temporada_destino_id) REFERENCES inscripcion (jugador_id, equipo_temporada_id) ON DELETE CASCADE,
  UNIQUE (jugador_id, equipo_temporada_origen_id),
  UNIQUE (jugador_id, equipo_temporada_destino_id),
  CHECK (equipo_temporada_origen_id IS DISTINCT FROM equipo_temporada_destino_id)
);
