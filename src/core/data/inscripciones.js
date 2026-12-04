/** Repositorio de la lista de buena fe: jugadores (la persona) e inscripciones (cada renglón). */

import { normalizarCedula } from "../domain/cedula.js";
import { puede } from "../auth/permisos.js";
import { siguienteNumero, validarInscripcion } from "../domain/inscripcion.js";
import { DOCUMENTOS_LISTA, documentosParaValidar, fechaDocumentoPresentado } from "../domain/lista-buena-fe.js";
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
 * @property {string} fechaNacimiento  si el jugador es nuevo; vacío si no se sabe (obligatoria para Juvenil)
 * @property {import('../domain/modelos.js').Cupo | null} cupo  null: sin cupo especial
 * @property {string} [procedencia]  equipo o liga de donde viene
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
    cupo: datos.cupo,
    fechaNacimiento: existente?.fechaNacimiento || datos.fechaNacimiento || null,
  });
  if (errores.length) return { ok: false, errores };

  const jugador =
    existente ??
    (await crear("jugadores", {
      cedula: normalizarCedula(datos.cedula),
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      fechaNacimiento: datos.fechaNacimiento || null,
    }));
  if (existente && !existente.fechaNacimiento && datos.fechaNacimiento) {
    await actualizar("jugadores", existente.id, { fechaNacimiento: datos.fechaNacimiento });
  }

  const inscripcion = await crear("inscripciones", {
    jugadorId: jugador.id,
    equipoTemporadaId: et.id,
    numero: siguienteNumero(inscripciones.filter((i) => i.equipoTemporadaId === et.id)),
    cupo: datos.cupo,
    procedencia: datos.procedencia?.trim() || null,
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
 * @param {import('../domain/modelos.js').Usuario} usuario
 * @returns {Promise<Inscripcion>}
 */
export async function validarDocumento(inscripcionId, documento, validado, fecha, usuario) {
  if (!puede(usuario, "validar:inscripcion")) throw new Error("Solo el cuerpo neutral puede validar documentación.");
  const ins = await obtenerInscripcion(inscripcionId);
  if (!ins) throw new Error("No encontramos la inscripción.");
  return actualizar("inscripciones", inscripcionId, {
    [`${documento}ValidadaEl`]: validado ? (ins[`${documento}ValidadaEl`] ?? fecha) : null,
    documentosValidadosPor: { ...ins.documentosValidadosPor, [documento]: usuario.id },
  });
}

/**
 * Registra entregas del delegado. Conserva fechas anteriores y no concede habilitación.
 * @param {string} inscripcionId
 * @param {('cedula' | 'foto' | 'firma')[]} documentos
 * @param {string} fecha
 * @param {import('../domain/modelos.js').Usuario} usuario
 * @returns {Promise<Inscripcion>}
 */
export async function presentarDocumentacion(inscripcionId, documentos, fecha, usuario) {
  const ins = await obtenerInscripcion(inscripcionId);
  const et = ins && await obtener("equiposTemporada", ins.equipoTemporadaId);
  if (!et || !puede(usuario, "presentar:documentacion", { equipoId: et.equipoId })) {
    throw new Error("Solo el delegado puede presentar documentación de su equipo.");
  }
  if (ins.anulacion || (ins.baja && ins.baja.fecha <= fecha)) throw new Error("La inscripción está de baja.");
  const presentados = { ...ins.documentosPresentados };
  for (const documento of DOCUMENTOS_LISTA) {
    if (documentos.includes(documento) && !fechaDocumentoPresentado(ins, documento)) {
      presentados[documento] = { fecha, responsable: usuario.id };
    }
  }
  return actualizar("inscripciones", ins.id, { documentosPresentados: presentados });
}

/**
 * Valida la documentación presentada de toda la lista; los faltantes siguen pendientes.
 * Conserva fechas de revisiones previas y registra al responsable de las nuevas.
 * @param {string} equipoTemporadaId
 * @param {string} fecha
 * @param {import('../domain/modelos.js').Usuario} usuario
 * @returns {Promise<number>} cantidad de documentos validados
 */
export async function validarListaBuenaFe(equipoTemporadaId, fecha, usuario) {
  if (!puede(usuario, "validar:lista-buena-fe")) throw new Error("Solo el cuerpo neutral puede validar la lista.");
  const inscripciones = await inscripcionesDeEquipo(equipoTemporadaId);
  const pendientes = documentosParaValidar(inscripciones, fecha);
  for (const ins of inscripciones) {
    const documentos = pendientes.filter((p) => p.inscripcionId === ins.id);
    if (!documentos.length) continue;
    const cambios = { documentosValidadosPor: { ...ins.documentosValidadosPor } };
    for (const { documento } of documentos) {
      cambios[`${documento}ValidadaEl`] = fecha;
      cambios.documentosValidadosPor[documento] = usuario.id;
    }
    await actualizar("inscripciones", ins.id, cambios);
  }
  return pendientes.length;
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
