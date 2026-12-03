/** Repositorio de la lista de buena fe: jugadores (la persona) e inscripciones (cada renglón). */

import { normalizarCedula } from "../domain/cedula.js";
import { siguienteNumero, validarInscripcion } from "../domain/inscripcion.js";
import { actualizar, crear, listar, obtener } from "./almacen.js";
import { crearCargo } from "./contabilidad.js";

/** @typedef {import('../domain/modelos.js').Jugador} Jugador */
/** @typedef {import('../domain/modelos.js').Inscripcion} Inscripcion */

/**
 * @param {string} id
 * @returns {Promise<Jugador | null>}
 */
export function obtenerJugador(id) {
  return obtener("jugadores", id);
}

/**
 * @param {string} id
 * @returns {Promise<Inscripcion | null>}
 */
export function obtenerInscripcion(id) {
  return obtener("inscripciones", id);
}

/**
 * Lista de buena fe de un equipo en una temporada (incluye bajas y anuladas: se filtran en la vista).
 * @param {string} equipoTemporadaId
 * @returns {Promise<Inscripcion[]>} por número
 */
export async function inscripcionesDeEquipo(equipoTemporadaId) {
  const inscripciones = await listar("inscripciones");
  return inscripciones.filter((i) => i.equipoTemporadaId === equipoTemporadaId).sort((a, b) => a.numero - b.numero);
}

/**
 * Todas las inscripciones de un jugador, en cualquier temporada: su historial.
 * @param {string} jugadorId
 * @returns {Promise<Inscripcion[]>} de la más nueva a la más vieja
 */
export async function inscripcionesDeJugador(jugadorId) {
  const inscripciones = await listar("inscripciones");
  return inscripciones.filter((i) => i.jugadorId === jugadorId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * Busca un jugador por cédula, en cualquier temporada (para reutilizarlo al inscribir).
 * @param {string} cedula  en cualquier formato
 * @returns {Promise<Jugador | null>}
 */
export async function buscarJugadorPorCedula(cedula) {
  const digitos = normalizarCedula(cedula);
  if (!digitos) return null;
  const jugadores = await listar("jugadores");
  return jugadores.find((j) => j.cedula === digitos) ?? null;
}

/**
 * @typedef {Object} DatosInscripcion
 * @property {string} equipoTemporadaId
 * @property {string} cedula
 * @property {string} nombre  si el jugador es nuevo
 * @property {string} apellido  si el jugador es nuevo
 * @property {string} fechaNacimiento  si el jugador es nuevo
 * @property {import('../domain/modelos.js').Cupo} cupo
 * @property {number} penaOfiPartidos  0 si no tiene
 * @property {string} fecha  día de la inscripción
 * @property {string} usuarioId  quién la carga
 */

/**
 * Inscribe a un jugador en la lista de buena fe. Reutiliza al jugador si la cédula ya existe.
 * Genera solo el cargo de inscripción. La documentación (cédula, foto, firma) la valida después el
 * cuerpo neutral, así que el jugador arranca "no habilitado".
 * @param {DatosInscripcion} datos
 * @returns {Promise<{ ok: true, inscripcion: Inscripcion, jugador: Jugador } | { ok: false, errores: import('../domain/modelos.js').Motivo[] }>}
 */
export async function inscribirJugador(datos) {
  const [participaciones, temporadas, inscripciones] = await Promise.all([
    listar("equiposTemporada"),
    listar("temporadas"),
    listar("inscripciones"),
  ]);
  const et = participaciones.find((p) => p.id === datos.equipoTemporadaId);
  const temporada = temporadas.find((t) => t.id === et?.temporadaId);
  if (!et || !temporada) return { ok: false, errores: [{ codigo: "sin-equipo", texto: "No encontramos el equipo en la temporada." }] };

  const idsDeLaTemporada = new Set(participaciones.filter((p) => p.temporadaId === temporada.id).map((p) => p.id));
  const inscripcionesTemporada = inscripciones.filter((i) => idsDeLaTemporada.has(i.equipoTemporadaId));
  const existente = await buscarJugadorPorCedula(datos.cedula);

  const errores = validarInscripcion({
    temporada,
    fecha: datos.fecha,
    cedula: datos.cedula,
    jugadorId: existente?.id ?? null,
    penaOfiPartidos: datos.penaOfiPartidos,
    inscripcionesTemporada,
  });
  if (errores.length) return { ok: false, errores };

  const jugador =
    existente ??
    (await crear("jugadores", {
      cedula: normalizarCedula(datos.cedula),
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      fechaNacimiento: datos.fechaNacimiento,
    }));

  const inscripcion = await crear("inscripciones", {
    jugadorId: jugador.id,
    equipoTemporadaId: et.id,
    numero: siguienteNumero(inscripciones.filter((i) => i.equipoTemporadaId === et.id)),
    cupo: datos.cupo,
    fecha: datos.fecha,
    cedulaValidadaEl: null,
    fotoValidadaEl: null,
    firmaValidadaEl: null,
    penaOfi: false,
    descartadoDesde: null,
    baja: null,
    cargadaPor: datos.usuarioId,
    anulacion: null,
  });

  await crearCargo({
    temporadaId: temporada.id,
    concepto: "Inscripción",
    monto: temporada.parametros.montoInscripcion,
    equipoTemporadaId: et.id,
    inscripcionId: inscripcion.id,
    origen: "inscripcion",
    origenId: inscripcion.id,
    fecha: datos.fecha,
  });

  return { ok: true, inscripcion, jugador };
}

/**
 * El cuerpo neutral valida (o desmarca) la cédula vigente, la foto o la firma. TODO(C-07)
 * @param {string} inscripcionId
 * @param {'cedula' | 'foto' | 'firma'} documento
 * @param {boolean} validado
 * @param {string} fecha  día de la validación
 * @returns {Promise<Inscripcion>}
 */
export function validarDocumento(inscripcionId, documento, validado, fecha) {
  return actualizar("inscripciones", inscripcionId, { [`${documento}ValidadaEl`]: validado ? fecha : null });
}

/**
 * Marca (o desmarca) a un jugador como descartado por jugar en la liga oficial. TODO(C-08)
 * @param {string} inscripcionId
 * @param {string | null} desde  día desde el que queda descartado, o null para quitar la marca
 * @returns {Promise<Inscripcion>}
 */
export function marcarDescartado(inscripcionId, desde) {
  return actualizar("inscripciones", inscripcionId, { descartadoDesde: desde });
}
