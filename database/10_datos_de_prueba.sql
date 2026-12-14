INSERT INTO equipo (nombre, iniciales, escudo) VALUES
  ('Delta FC', 'DFC', NULL),
  ('Dale Verde', 'DV', NULL),
  ('Deportivo VJ', 'DVJ', NULL),
  ('Burton FC', 'BFC', NULL);

INSERT INTO usuario (username, nombre, rol) VALUES
  ('rmendez', 'Ricardo Méndez', 'cuerpo-neutral'),
  ('lsosa', 'Laura Sosa', 'cuerpo-neutral'),
  ('macosta', 'Martín Acosta', 'cuerpo-neutral'),
  ('aviera', 'Andrés Viera', 'delegado'),
  ('btechera', 'Bruno Techera', 'delegado'),
  ('dlarrosa', 'Diego Larrosa', 'delegado'),
  ('epiriz', 'Esteban Piriz', 'delegado');

INSERT INTO usuario_contrasena (usuario_id, hash)
SELECT id, crypt('liga2026', gen_salt('bf')) FROM usuario;

INSERT INTO cuerpo_neutral (usuario_id, cargo) VALUES
  (1, 'Presidente'),
  (2, 'Tesorera'),
  (3, 'Secretario');

INSERT INTO delegado (usuario_id, equipo_id) VALUES
  (4, 1),
  (5, 2),
  (6, 3),
  (7, 4);

INSERT INTO temporada (
  anio, nombre, inicio, fin, dia_pases, inicio_liguilla,
  monto_inscripcion, monto_pase, monto_pase_especial, monto_confirmacion, monto_derecho_protesta, ur_equipo_nuevo,
  amarillas_por_fecha, amarillas_por_fecha_liguilla, roja_reinicia_amarillas, fechas_por_roja,
  rojas_por_multa, rojas_por_multa_liguilla, um_multa_rojas, expulsados_para_observacion,
  puntos_victoria, puntos_empate
) VALUES (
  2026, 'Temporada 2026', '2026-04-01', '2026-12-30', '2026-08-01', '2026-12-19',
  450, 450, 900, NULL, 1800, 4,
  5, 2, true, 1,
  5, 3, 2, 5,
  3, 1
);

INSERT INTO torneo (temporada_id, nombre, tipo, orden) VALUES
  (1, 'Apertura', 'rueda', 1),
  (1, 'Clausura', 'rueda', 2);

INSERT INTO fecha (torneo_id, numero, dia) VALUES
  (1, 1, '2026-04-12'),
  (1, 2, '2026-04-19'),
  (1, 3, '2026-04-26'),
  (2, 1, NULL);

INSERT INTO cancha (nombre) VALUES
  ('Arsenal 1'),
  ('Arsenal 2'),
  ('Vaimaca 1');

INSERT INTO equipo_temporada (equipo_id, temporada_id, confirmado, estado) VALUES
  (1, 1, true, 'activo'),
  (2, 1, true, 'activo'),
  (3, 1, true, 'activo'),
  (4, 1, false, 'pendiente-asamblea');

INSERT INTO jugador (cedula, nombre, apellido, fecha_nacimiento) VALUES
  ('45123013', 'Santiago', 'Rodríguez', '1995-03-14'),
  ('45136745', 'Matías', 'Fernández', '1998-07-02'),
  ('45150474', 'Nicolás', 'González', NULL),
  ('45164207', 'Federico', 'Silva', '1992-11-20'),
  ('45177939', 'Agustín', 'Pereira', NULL),
  ('45191668', 'Rodrigo', 'Martínez', '1990-01-30'),
  ('45205396', 'Emiliano', 'Sosa', '2008-05-09'),
  ('45219129', 'Lucas', 'Díaz', NULL),
  ('45232854', 'Gonzalo', 'Núñez', '1997-09-17'),
  ('45246580', 'Facundo', 'Cabrera', NULL),
  ('45260316', 'Joaquín', 'Suárez', '1993-04-25'),
  ('45274042', 'Bruno', 'López', NULL);

INSERT INTO inscripcion (jugador_id, equipo_temporada_id, numero_lbf, cupo, procedencia, fecha, baja_fecha, baja_motivo) VALUES
  (1, 1, 1, 'primera', 'Club Atlético Salto', '2026-04-01', NULL, NULL),
  (2, 1, 2, NULL, NULL, '2026-04-01', NULL, NULL),
  (3, 1, 3, NULL, NULL, '2026-04-02', '2026-08-01', 'pase'),
  (4, 2, 1, 'oriundo', NULL, '2026-04-01', NULL, NULL),
  (5, 2, 2, NULL, NULL, '2026-04-02', NULL, NULL),
  (6, 2, 3, NULL, NULL, '2026-04-02', NULL, NULL),
  (7, 3, 1, 'juvenil', NULL, '2026-04-03', NULL, NULL),
  (8, 3, 2, NULL, NULL, '2026-04-03', NULL, NULL),
  (9, 3, 3, NULL, NULL, '2026-04-03', NULL, NULL),
  (10, 4, 1, NULL, NULL, '2026-04-04', NULL, NULL),
  (11, 4, 2, 'primera', NULL, '2026-04-04', NULL, NULL),
  (12, 4, 3, NULL, NULL, '2026-04-04', NULL, NULL),
  (3, 2, 4, NULL, 'Delta FC', '2026-08-01', NULL, NULL);

UPDATE inscripcion SET firma_registrada = true WHERE jugador_id <> 12;

INSERT INTO pase (jugador_id, equipo_temporada_origen_id, equipo_temporada_destino_id, fecha, tipo) VALUES
  (3, 1, 2, '2026-08-01', 'dia-de-pases');

INSERT INTO cotizacion (unidad, vigente_desde, valor) VALUES
  ('UM', '2026-01-01', 1800),
  ('UR', '2026-01-01', 1850.75),
  ('UR', '2026-07-01', 1890.20);

INSERT INTO cargo (equipo_temporada_id, jugador_id, concepto, unidad, monto, origen, fecha)
SELECT i.equipo_temporada_id, i.jugador_id, 'Inscripción', 'UYU', 450, 'inscripcion', i.fecha
FROM inscripcion i
WHERE NOT (i.jugador_id = 3 AND i.equipo_temporada_id = 2)
ORDER BY i.jugador_id;

INSERT INTO cargo (equipo_temporada_id, jugador_id, pase_id, concepto, unidad, monto, origen, fecha) VALUES
  (2, 3, 1, 'Pase', 'UYU', 900, 'pase', '2026-08-01');

INSERT INTO cargo (equipo_temporada_id, concepto, unidad, monto, origen, fecha) VALUES
  (4, 'Afiliación de equipo nuevo', 'UR', 4, 'manual', '2026-04-04');

INSERT INTO partido (fecha_id, local_id, visitante_id, cancha_id, dia, hora_inicio, goles_local, goles_visitante, estado) VALUES
  (1, 1, 2, 1, '2026-04-12', '15:00', 2, 1, 'jugado'),
  (1, 3, 4, 2, '2026-04-12', '15:00', 0, 0, 'jugado'),
  (2, 1, 3, 1, '2026-04-19', '15:00', NULL, NULL, 'programado'),
  (2, 2, 4, 1, '2026-04-19', '17:00', NULL, NULL, 'programado'),
  (3, 1, 4, NULL, NULL, NULL, NULL, NULL, 'sin-programar'),
  (3, 2, 3, NULL, NULL, NULL, NULL, NULL, 'sin-programar');

INSERT INTO planilla_partido (partido_id, equipo_temporada_id, tecnico, ayudante, delegado) VALUES
  (1, 1, 'Raúl Benítez', 'Pedro Olivera', 'Andrés Viera'),
  (1, 2, 'Hugo Castro', 'Mario Rivero', 'Bruno Techera'),
  (2, 3, 'Carlos Ferreira', 'Luis Acuña', 'Diego Larrosa'),
  (2, 4, 'Jorge Méndez', 'Alberto Ríos', 'Esteban Piriz');

INSERT INTO planilla_firma (planilla_partido_id, equipo_temporada_id, jugador_id) VALUES
  (1, 1, 1), (1, 1, 2), (1, 1, 3),
  (2, 2, 4), (2, 2, 5), (2, 2, 6),
  (3, 3, 7), (3, 3, 8), (3, 3, 9),
  (4, 4, 10), (4, 4, 11);

INSERT INTO formulario_arbitral (partido_id, observaciones) VALUES
  (1, 'Expulsión por agresión a un rival.'),
  (2, '');

INSERT INTO formulario_arbitral_arbitro (formulario_arbitral_id, orden, nombre) VALUES
  (1, 1, 'Óscar Varela'),
  (1, 2, 'Juan Pintos'),
  (1, 3, 'Sergio Lima'),
  (2, 1, 'Daniel Correa'),
  (2, 2, 'Pablo Viera'),
  (2, 3, 'Héctor Silva');

INSERT INTO evento_partido (formulario_arbitral_id, orden, tipo, jugador_id, equipo_temporada_id, minuto) VALUES
  (1, 1, 'gol', 1, 1, 10),
  (1, 2, 'amarilla', 5, 2, 30),
  (1, 3, 'gol', 2, 1, 55),
  (1, 4, 'gol', 4, 2, 70),
  (1, 5, 'roja', 6, 2, 80),
  (2, 1, 'amarilla', 7, 3, 25),
  (2, 2, 'amarilla', 11, 4, 61);

INSERT INTO sancion (tipo, origen, equipo_temporada_id, partido_id, fecha, motivo, articulo, observaciones) VALUES
  ('suspension', 'roja', 2, 1, '2026-04-12', 'Agresión', '9.10', 'Pena automática hasta el fallo.'),
  ('suspension', 'manual', 3, 2, '2026-04-12', 'Insultos al árbitro', NULL, ''),
  ('multa', 'manual', 2, 1, '2026-04-12', 'Incidentes en la tribuna', NULL, '');

INSERT INTO suspension (sancion_id, equipo_temporada_id, fechas, fallo_el, jugador_id, persona_nombre, persona_rol) VALUES
  (1, 2, 2, '2026-04-15', 6, NULL, NULL),
  (2, 3, 1, NULL, NULL, 'Carlos Ferreira', 'tecnico');

INSERT INTO multa (sancion_id, unidad, monto) VALUES
  (3, 'UM', 2);

INSERT INTO movimiento (tipo, fecha, concepto, rubro, comprobante, monto, cargo_id) VALUES
  ('ingreso', '2026-04-02', 'Inscripción de Santiago Rodríguez', 'Inscripciones', 'R-0001', 450, 1),
  ('ingreso', '2026-04-05', 'Inscripción de Matías Fernández (parcial)', 'Inscripciones', 'R-0002', 200, 2),
  ('ingreso', '2026-04-05', 'Inscripción de Federico Silva', 'Inscripciones', 'R-0003', 450, 4),
  ('ingreso', '2026-05-02', 'Multa Dale Verde (1 UM)', 'Multas', 'R-0004', 1800, 15),
  ('ingreso', '2026-07-10', 'Afiliación Burton FC (1 UR)', 'Otros cobros', 'R-0005', 1890.20, 14),
  ('ingreso', '2026-08-01', 'Pase de Nicolás González', 'Pases', 'R-0006', 900, 13);

INSERT INTO movimiento (tipo, fecha, concepto, rubro, comprobante, observaciones, monto) VALUES
  ('egreso', '2026-04-13', 'Terna de la fecha 1', 'Arbitrajes', 'F-0101', '', 6000),
  ('egreso', '2026-04-20', 'Alquiler de canchas, abril', 'Canchas', 'F-0102', '', 8000),
  ('ingreso', '2026-05-10', 'Rifa del aniversario', 'Otros cobros', 'R-0007', 'Sin cargo asociado.', 3500);

UPDATE movimiento
SET anulacion_motivo = 'Recibo duplicado', anulacion_fecha = '2026-04-06 10:00-03'
WHERE id = 3;
