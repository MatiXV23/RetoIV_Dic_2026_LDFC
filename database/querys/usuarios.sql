-- ================================
-- POST Login(username, contrasena)  => Devuelve type Usuario
-- ================================
SELECT u.id, u.username, u.nombre, u.rol, cn.cargo, d.equipo_id
FROM usuario u
JOIN usuario_contrasena c ON c.usuario_id = u.id
LEFT JOIN cuerpo_neutral cn ON cn.usuario_id = u.id
LEFT JOIN delegado d ON d.usuario_id = u.id
WHERE u.username = $1 AND c.hash = crypt($2, c.hash);

-- ================================
-- GET Usuarios(rol, equipo_id)  => Devuelve type UsuarioDetalle[]
-- ================================
SELECT u.id, u.username, u.nombre, u.rol, cn.cargo, d.equipo_id, to_jsonb(e) AS equipo
FROM usuario u
LEFT JOIN cuerpo_neutral cn ON cn.usuario_id = u.id
LEFT JOIN delegado d ON d.usuario_id = u.id
LEFT JOIN equipo e ON e.id = d.equipo_id
WHERE ($1::rol_usuario IS NULL OR u.rol = $1)
  AND ($2::int IS NULL OR d.equipo_id = $2)
ORDER BY u.rol, u.nombre;

-- ================================
-- GET Usuario(id)  => Devuelve type UsuarioDetalle
-- ================================
SELECT u.id, u.username, u.nombre, u.rol, cn.cargo, d.equipo_id, to_jsonb(e) AS equipo
FROM usuario u
LEFT JOIN cuerpo_neutral cn ON cn.usuario_id = u.id
LEFT JOIN delegado d ON d.usuario_id = u.id
LEFT JOIN equipo e ON e.id = d.equipo_id
WHERE u.id = $1;

-- ================================
-- POST CuerpoNeutral(username, nombre, cargo, contrasena)  => Devuelve type Usuario
-- ================================
WITH u AS (
  INSERT INTO usuario (username, nombre, rol) VALUES ($1, $2, 'cuerpo-neutral')
  RETURNING id, username, nombre, rol
), cn AS (
  INSERT INTO cuerpo_neutral (usuario_id, cargo)
  SELECT id, $3 FROM u
  RETURNING cargo
), clave AS (
  INSERT INTO usuario_contrasena (usuario_id, hash)
  SELECT id, crypt($4, gen_salt('bf')) FROM u
)
SELECT u.id, u.username, u.nombre, u.rol, cn.cargo, NULL::int AS equipo_id
FROM u, cn;

-- ================================
-- POST Delegado(username, nombre, equipo_id, contrasena)  => Devuelve type Usuario
-- ================================
WITH u AS (
  INSERT INTO usuario (username, nombre, rol) VALUES ($1, $2, 'delegado')
  RETURNING id, username, nombre, rol
), d AS (
  INSERT INTO delegado (usuario_id, equipo_id)
  SELECT id, $3 FROM u
  RETURNING equipo_id
), clave AS (
  INSERT INTO usuario_contrasena (usuario_id, hash)
  SELECT id, crypt($4, gen_salt('bf')) FROM u
)
SELECT u.id, u.username, u.nombre, u.rol, NULL::text AS cargo, d.equipo_id
FROM u, d;

-- ================================
-- PUT Usuario(id, username, nombre)  => Devuelve id
-- ================================
UPDATE usuario
SET username = $2, nombre = $3
WHERE id = $1
RETURNING id;

-- ================================
-- PUT Contrasena(usuario_id, contrasena)  => Devuelve id
-- ================================
INSERT INTO usuario_contrasena (usuario_id, hash)
VALUES ($1, crypt($2, gen_salt('bf')))
ON CONFLICT (usuario_id) DO UPDATE SET hash = EXCLUDED.hash
RETURNING usuario_id AS id;

-- ================================
-- PUT CargoCuerpoNeutral(usuario_id, cargo)  => Devuelve id
-- ================================
UPDATE cuerpo_neutral
SET cargo = $2
WHERE usuario_id = $1
RETURNING usuario_id AS id;

-- ================================
-- PUT EquipoDelegado(usuario_id, equipo_id)  => Devuelve id
-- ================================
UPDATE delegado
SET equipo_id = $2
WHERE usuario_id = $1
RETURNING usuario_id AS id;

-- ================================
-- DELETE Usuario(id)  => Devuelve id
-- ================================
DELETE FROM usuario
WHERE id = $1
RETURNING id;
