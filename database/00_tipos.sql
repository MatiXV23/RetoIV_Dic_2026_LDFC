CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE rol_usuario AS ENUM ('cuerpo-neutral', 'delegado');
CREATE TYPE tipo_torneo AS ENUM ('rueda', 'liguilla');
CREATE TYPE estado_equipo_temporada AS ENUM ('activo', 'pendiente-asamblea');
CREATE TYPE cupo AS ENUM ('primera', 'oriundo', 'juvenil');
CREATE TYPE motivo_baja AS ENUM ('pase', 'otro');
CREATE TYPE tipo_pase AS ENUM ('entre-temporadas', 'dia-de-pases');
CREATE TYPE estado_partido AS ENUM ('sin-programar', 'programado', 'jugado', 'suspendido');
CREATE TYPE tipo_evento AS ENUM ('gol', 'amarilla', 'roja');
CREATE TYPE tipo_sancion AS ENUM ('suspension', 'multa');
CREATE TYPE origen_sancion AS ENUM ('roja', 'acumulacion', 'multa-rojas', 'manual');
CREATE TYPE rol_persona_sancionada AS ENUM ('tecnico', 'ayudante', 'delegado');
CREATE TYPE unidad AS ENUM ('UYU', 'UM', 'UR');
CREATE TYPE origen_cargo AS ENUM ('inscripcion', 'pase', 'confirmacion', 'multa', 'manual');
CREATE TYPE tipo_movimiento AS ENUM ('ingreso', 'egreso');
