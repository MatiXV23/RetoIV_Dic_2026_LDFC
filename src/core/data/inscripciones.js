/** Repositorio de la lista de buena fe: jugadores (la persona) e inscripciones (cada renglón). */

import { normalizarCedula } from "../domain/cedula.js";
import { puede } from "../auth/permisos.js";
import { calcularCupos } from "../domain/cupos.js";
import { enCondicionDePase, validarMontosCobro } from "../domain/pases.js";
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
  return inscripciones.filter((i) => i.equipo_temporada_id === equipoTemporadaId).sort((a, b) => a.numero_lbf - b.numero_lbf);
}

/**
 * Todas las inscripciones de un jugador, en cualquier temporada: su historial.
 * @param {string} jugadorId
 * @returns {Promise<Inscripcion[]>} de la más nueva a la más vieja
 */
export async function inscripcionesDeJugador(jugadorId) {
  const inscripciones = await listar("inscripciones");
  return inscripciones.filter((i) => i.jugador_id === jugadorId).sort((a, b) => b.fecha.localeCompare(a.fecha));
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
 * Lugares usados y topes de los cupos de un equipo en su temporada.
 * Un equipo es nuevo si no participó en ninguna temporada anterior de las cargadas.
 * @param {string} equipoTemporadaId
 * @returns {Promise<import('../domain/cupos.js').CuposEquipo>}
 */
export async function cuposDeEquipo(equipoTemporadaId) {
  const [participaciones, temporadas, inscripciones, jugadores] = await Promise.all([
    listar("equiposTemporada"),
    listar("temporadas"),
    listar("inscripciones"),
    listar("jugadores"),
  ]);
  const et = participaciones.find((p) => p.id === equipoTemporadaId);
  const temporada = temporadas.find((t) => t.id === et?.temporada_id);
  if (!et || !temporada) throw new Error(`No existe equiposTemporada/${equipoTemporadaId}`);
  const anteriores = new Set(temporadas.filter((t) => t.anio < temporada.anio).map((t) => t.id));
  const nacimientos = new Map(jugadores.map((j) => [j.id, j.fecha_nacimiento]));
  return calcularCupos({
    temporada,
    inscripcionesEquipo: inscripciones.filter((i) => i.equipo_temporada_id === et.id),
    nacimientoDe: (id) => nacimientos.get(id),
    equipoNuevo: anteriores.size > 0 && !participaciones.some((p) => p.equipo_id === et.equipo_id && anteriores.has(p.temporada_id)),
  });
}

/**
 * @typedef {Object} DatosInscripcion
 * @property {string} equipo_temporada_id
 * @property {string} cedula
 * @property {string} nombre  si el jugador es nuevo
 * @property {string} apellido  si el jugador es nuevo
 * @property {string} fecha_nacimiento  si el jugador es nuevo; vacío si no se sabe (obligatoria para Juvenil)
 * @property {import('../domain/modelos.js').Cupo | null} cupo  null: Libre
 * @property {string} [procedencia]  equipo o liga de donde viene
 * @property {number} penaOfiPartidos  0 si no tiene
 * @property {string} fecha  día de la inscripción
 * @property {string} usuarioId  quién la carga
 * @property {import('../domain/pases.js').MontosCobro} [montos]  los que fija el cuerpo neutral; si faltan, los de la temporada
 */

/**
 * Inscribe a un jugador en la lista de buena fe. Reutiliza al jugador si la cédula ya existe.
 * Genera el cargo de inscripción y, si la temporada anterior estuvo en otro equipo, también el del pase (art. 20). La documentación (cédula, foto, firma) la valida después el
 * cuerpo neutral, así que el jugador arranca "no habilitado".
 * @param {DatosInscripcion} datos
 * @returns {Promise<{ ok: true, inscripcion: Inscripcion, jugador: Jugador, conPase: boolean, cobrado: number } | { ok: false, errores: import('../domain/modelos.js').Motivo[] }>}
 */
export async function inscribirJugador(datos) {
  const [participaciones, temporadas, inscripciones] = await Promise.all([
    listar("equiposTemporada"),
    listar("temporadas"),
    listar("inscripciones"),
  ]);
  const et = participaciones.find((p) => p.id === datos.equipo_temporada_id);
  const temporada = temporadas.find((t) => t.id === et?.temporada_id);
  if (!et || !temporada) return { ok: false, errores: [{ codigo: "sin-equipo", texto: "No encontramos el equipo en la temporada." }] };
  if (et.baja) return { ok: false, errores: [{ codigo: "equipo-de-baja", texto: "El equipo está de baja en la temporada: no puede inscribir jugadores." }] };

  const idsDeLaTemporada = new Set(participaciones.filter((p) => p.temporada_id === temporada.id).map((p) => p.id));
  const inscripcionesTemporada = inscripciones.filter((i) => idsDeLaTemporada.has(i.equipo_temporada_id));
  const existente = await buscarJugadorPorCedula(datos.cedula);

  const errores = validarInscripcion({
    temporada,
    fecha: datos.fecha,
    cedula: datos.cedula,
    jugador_id: existente?.id ?? null,
    penaOfiPartidos: datos.penaOfiPartidos,
    inscripcionesTemporada,
    cupos: await cuposDeEquipo(et.id),
    cupo: datos.cupo,
    fecha_nacimiento: existente?.fecha_nacimiento || datos.fecha_nacimiento || null,
  });
  errores.push(...validarMontosCobro(datos.montos ?? {}));
  if (errores.length) return { ok: false, errores };

  const jugador =
    existente ??
    (await crear("jugadores", {
      cedula: normalizarCedula(datos.cedula),
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      fecha_nacimiento: datos.fecha_nacimiento || null,
    }));
  if (existente && !existente.fecha_nacimiento && datos.fecha_nacimiento) {
    await actualizar("jugadores", existente.id, { fecha_nacimiento: datos.fecha_nacimiento });
  }

  const inscripcion = await crear("inscripciones", {
    jugador_id: jugador.id,
    equipo_temporada_id: et.id,
    numero_lbf: siguienteNumero(inscripciones.filter((i) => i.equipo_temporada_id === et.id)),
    cupo: datos.cupo,
    procedencia: datos.procedencia?.trim() || null,
    fecha: datos.fecha,
    cedula_validada_el: null,
    foto_validada_el: null,
    firma_validada_el: null,
    pena_ofi: false,
    descartado_desde: null,
    baja: null,
    cargada_por: datos.usuarioId,
    anulacion: null,
  });

  // Los montos los fija el cuerpo neutral al inscribir; si no vienen (el delegado), valen los de la temporada.
  // Un monto de 0 no genera cargo.
  const montoInscripcion = datos.montos?.inscripcion ?? temporada.parametros.monto_inscripcion;
  if (montoInscripcion > 0) {
    await crearCargo({
      temporada_id: temporada.id,
      concepto: "Inscripción",
      monto: montoInscripcion,
      equipo_temporada_id: et.id,
      inscripcion_id: inscripcion.id,
      origen: "inscripcion",
      origen_id: inscripcion.id,
      fecha: datos.fecha,
    });
  }

  const conPase = vieneDeOtroEquipo(jugador.id, et, temporada, { participaciones, temporadas, inscripciones });
  const montoPase = conPase ? (datos.montos?.pase ?? temporada.parametros.monto_pase) : 0;
  if (montoPase > 0) {
    await crearCargo({
      temporada_id: temporada.id,
      concepto: "Pase",
      monto: montoPase,
      equipo_temporada_id: et.id,
      inscripcion_id: inscripcion.id,
      origen: "pase",
      origen_id: inscripcion.id,
      fecha: datos.fecha,
    });
  }

  return { ok: true, inscripcion, jugador, conPase, cobrado: Math.max(montoInscripcion, 0) + montoPase };
}

/**
 * Si el jugador terminó la temporada anterior en la lista de otro equipo: se inscribe en condición de pase (art. 20).
 * @param {string} jugadorId
 * @param {import('../domain/modelos.js').EquipoTemporada} et  donde se inscribe
 * @param {import('../domain/modelos.js').Temporada} temporada
 * @param {{ participaciones: import('../domain/modelos.js').EquipoTemporada[], temporadas: import('../domain/modelos.js').Temporada[], inscripciones: Inscripcion[] }} datos
 */
function vieneDeOtroEquipo(jugadorId, et, temporada, { participaciones, temporadas, inscripciones }) {
  const anterior = temporadas.find((t) => t.anio === temporada.anio - 1);
  const listasAnteriores = inscripciones.flatMap((i) => {
    const donde = participaciones.find((p) => p.id === i.equipo_temporada_id);
    return i.jugador_id === jugadorId && !i.anulacion && donde && donde.temporada_id === anterior?.id ? [{ fecha: i.fecha, equipo_id: donde.equipo_id }] : [];
  });
  return enCondicionDePase(listasAnteriores, et.equipo_id);
}

/**
 * Para el formulario de inscripción: si el jugador de esa cédula se inscribiría con pase en ese equipo.
 * @param {string} cedula
 * @param {string} equipoTemporadaId
 * @returns {Promise<boolean>}
 */
export async function correspondePase(cedula, equipoTemporadaId) {
  const jugador = await buscarJugadorPorCedula(cedula);
  if (!jugador) return false;
  const [participaciones, temporadas, inscripciones] = await Promise.all([listar("equiposTemporada"), listar("temporadas"), listar("inscripciones")]);
  const et = participaciones.find((p) => p.id === equipoTemporadaId);
  const temporada = temporadas.find((t) => t.id === et?.temporada_id);
  return !!et && !!temporada && vieneDeOtroEquipo(jugador.id, et, temporada, { participaciones, temporadas, inscripciones });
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
    [`${documento}_validada_el`]: validado ? (ins[`${documento}_validada_el`] ?? fecha) : null,
    documentos_validados_por: { ...ins.documentos_validados_por, [documento]: usuario.id },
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
  const et = ins && await obtener("equiposTemporada", ins.equipo_temporada_id);
  if (!et || !puede(usuario, "presentar:documentacion", { equipo_id: et.equipo_id })) {
    throw new Error("Solo el delegado puede presentar documentación de su equipo.");
  }
  if (ins.anulacion || (ins.baja && ins.baja.fecha <= fecha)) throw new Error("La inscripción está de baja.");
  const presentados = { ...ins.documentos_presentados };
  for (const documento of DOCUMENTOS_LISTA) {
    if (documentos.includes(documento) && !fechaDocumentoPresentado(ins, documento)) {
      presentados[documento] = { fecha, responsable: usuario.id };
    }
  }
  return actualizar("inscripciones", ins.id, { documentos_presentados: presentados });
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
    const documentos = pendientes.filter((p) => p.inscripcion_id === ins.id);
    if (!documentos.length) continue;
    const cambios = { documentos_validados_por: { ...ins.documentos_validados_por } };
    for (const { documento } of documentos) {
      cambios[`${documento}_validada_el`] = fecha;
      cambios.documentos_validados_por[documento] = usuario.id;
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
  return actualizar("inscripciones", inscripcionId, { descartado_desde: desde });
}
