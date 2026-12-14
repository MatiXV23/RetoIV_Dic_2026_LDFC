CREATE TABLE temporada (
  id serial PRIMARY KEY,
  anio smallint NOT NULL UNIQUE,
  nombre text NOT NULL,
  inicio date NOT NULL,
  fin date NOT NULL,
  dia_pases date NOT NULL,
  inicio_liguilla date NOT NULL,
  monto_inscripcion numeric(12, 2) NOT NULL CHECK (monto_inscripcion >= 0),
  monto_pase numeric(12, 2) NOT NULL CHECK (monto_pase >= 0),
  monto_pase_especial numeric(12, 2) NOT NULL CHECK (monto_pase_especial >= 0),
  monto_confirmacion numeric(12, 2) CHECK (monto_confirmacion >= 0),
  monto_derecho_protesta numeric(12, 2) CHECK (monto_derecho_protesta >= 0),
  ur_equipo_nuevo numeric(8, 2) NOT NULL CHECK (ur_equipo_nuevo >= 0),
  amarillas_por_fecha smallint NOT NULL CHECK (amarillas_por_fecha > 0),
  amarillas_por_fecha_liguilla smallint NOT NULL CHECK (amarillas_por_fecha_liguilla > 0),
  roja_reinicia_amarillas boolean NOT NULL,
  fechas_por_roja smallint NOT NULL CHECK (fechas_por_roja >= 0),
  rojas_por_multa smallint NOT NULL CHECK (rojas_por_multa > 0),
  rojas_por_multa_liguilla smallint NOT NULL CHECK (rojas_por_multa_liguilla > 0),
  um_multa_rojas numeric(8, 2) NOT NULL CHECK (um_multa_rojas >= 0),
  expulsados_para_observacion smallint NOT NULL CHECK (expulsados_para_observacion > 0),
  puntos_victoria smallint NOT NULL CHECK (puntos_victoria >= 0),
  puntos_empate smallint NOT NULL CHECK (puntos_empate >= 0),
  CHECK (inicio < fin),
  CHECK (dia_pases BETWEEN inicio AND fin),
  CHECK (inicio_liguilla BETWEEN inicio AND fin),
  CHECK (dia_pases <= inicio_liguilla)
);

CREATE TABLE torneo (
  id serial PRIMARY KEY,
  temporada_id integer NOT NULL REFERENCES temporada (id),
  nombre text NOT NULL,
  tipo tipo_torneo NOT NULL,
  orden smallint NOT NULL CHECK (orden > 0),
  UNIQUE (temporada_id, nombre)
);

CREATE TABLE fecha (
  id serial PRIMARY KEY,
  torneo_id integer NOT NULL REFERENCES torneo (id) ON DELETE CASCADE,
  numero smallint NOT NULL CHECK (numero > 0),
  dia date,
  UNIQUE (torneo_id, numero)
);

CREATE TABLE cancha (
  id serial PRIMARY KEY,
  nombre text NOT NULL UNIQUE
);

CREATE TABLE equipo_temporada (
  id serial PRIMARY KEY,
  equipo_id integer NOT NULL REFERENCES equipo (id),
  temporada_id integer NOT NULL REFERENCES temporada (id),
  confirmado boolean NOT NULL DEFAULT false,
  estado estado_equipo_temporada NOT NULL DEFAULT 'activo',
  UNIQUE (equipo_id, temporada_id)
);

CREATE TABLE equipo_temporada_baja (
  id serial PRIMARY KEY,
  equipo_temporada_id integer NOT NULL REFERENCES equipo_temporada (id) ON DELETE CASCADE,
  motivo text NOT NULL,
  fecha date NOT NULL DEFAULT current_date,
  vigente boolean NOT NULL DEFAULT true
);
