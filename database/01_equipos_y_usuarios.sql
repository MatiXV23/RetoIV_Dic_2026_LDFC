CREATE TABLE equipo (
  id serial PRIMARY KEY,
  nombre text NOT NULL UNIQUE,
  iniciales text NOT NULL,
  escudo text
);

CREATE TABLE usuario (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  nombre text NOT NULL,
  rol rol_usuario NOT NULL,
  UNIQUE (id, rol)
);

CREATE TABLE usuario_contrasena (
  usuario_id integer PRIMARY KEY REFERENCES usuario (id) ON DELETE CASCADE,
  hash text NOT NULL
);

CREATE TABLE cuerpo_neutral (
  usuario_id integer PRIMARY KEY,
  rol rol_usuario NOT NULL DEFAULT 'cuerpo-neutral' CHECK (rol = 'cuerpo-neutral'),
  cargo text,
  FOREIGN KEY (usuario_id, rol) REFERENCES usuario (id, rol) ON DELETE CASCADE
);

CREATE TABLE delegado (
  usuario_id integer PRIMARY KEY,
  rol rol_usuario NOT NULL DEFAULT 'delegado' CHECK (rol = 'delegado'),
  equipo_id integer NOT NULL REFERENCES equipo (id),
  FOREIGN KEY (usuario_id, rol) REFERENCES usuario (id, rol) ON DELETE CASCADE
);
