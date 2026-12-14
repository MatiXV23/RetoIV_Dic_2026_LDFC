/**
 * Escrituras del fixture: alta, edición y baja de ruedas, fechas y partidos; programación y suspensiones.
 * Nada se borra: lo que se quita queda anulado, con responsable y fecha, y deja de aparecer en las lecturas.
 */

import { impedimentoParaQuitar, validarFecha, validarPartido, validarRueda } from "../domain/armado-fixture.js";
import { validarProgramacion } from "../domain/programacion.js";
import { actualizar, anular, crear, listar } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Partido} Partido */
/** @typedef {import('../domain/modelos.js').Motivo} Motivo */
/** @typedef {import('../domain/modelos.js').Torneo} Torneo */
/** @typedef {import('../domain/modelos.js').Fecha} Fecha */

/** @typedef {{ ok: false, errores: Motivo[] }} ConErrores */

const vigentes = async (/** @type {'torneos' | 'fechas' | 'partidos'} */ coleccion) => (await listar(coleccion)).filter((x) => !x.anulacion);
const noExiste = (/** @type {string} */ que) => /** @type {ConErrores} */ ({ ok: false, errores: [{ codigo: "no-existe", texto: `No encontramos ${que}.` }] });

/**
 * Programa (o reprograma) un partido: cancha, día y hora. TODO(C-02): se carga a mano cada semana.
 * @param {string} partidoId
 * @param {{ cancha_id: string, dia: string, hora_inicio: string }} datos
 * @returns {Promise<{ ok: true, partido: Partido } | { ok: false, errores: Motivo[] }>}
 */
export async function programarPartido(partidoId, datos) {
  const [partidos, canchas] = await Promise.all([vigentes("partidos"), listar("canchas")]);
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, errores: [{ codigo: "sin-partido", texto: "No encontramos el partido." }] };
  if (partido.estado === "jugado") {
    return { ok: false, errores: [{ codigo: "jugado", texto: "El partido ya se jugó: no se puede reprogramar." }] };
  }
  const nombre = (/** @type {string} */ id) => canchas.find((c) => c.id === id)?.nombre ?? "La cancha";
  const errores = validarProgramacion({ partido_id: partidoId, ...datos }, partidos, nombre);
  if (errores.length) return { ok: false, errores };

  const actualizado = await actualizar("partidos", partidoId, { ...datos, estado: "programado" });
  return { ok: true, partido: actualizado };
}

/**
 * Suspende un partido (por ejemplo, por lluvia). Queda en el historial y no cuenta como fecha cumplida.
 * @param {string} partidoId
 * @returns {Promise<{ ok: true, partido: Partido } | { ok: false, error: string }>}
 */
export async function suspenderPartido(partidoId) {
  const partidos = await vigentes("partidos");
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, error: "No encontramos el partido." };
  if (partido.estado === "jugado") return { ok: false, error: "El partido ya se jugó: no se puede suspender." };
  return { ok: true, partido: await actualizar("partidos", partidoId, { estado: "suspendido" }) };
}

// ---------- Ruedas ----------

/**
 * Agrega una rueda a la temporada (si no trae id) o cambia una que ya existe.
 * @param {Object} datos
 * @param {string} [datos.id]
 * @param {string} datos.temporada_id
 * @param {string} datos.nombre
 * @param {import('../domain/modelos.js').TipoTorneo} datos.tipo
 * @param {number} datos.orden  lugar entre las ruedas de la temporada, desde 1; las demás se corren
 * @returns {Promise<{ ok: true, torneo: Torneo } | ConErrores>}
 */
export async function guardarRueda({ id, temporada_id: temporadaId, nombre, tipo, orden }) {
  const torneos = (await vigentes("torneos")).filter((t) => t.temporada_id === temporadaId);
  const actual = torneos.find((t) => t.id === id);
  if (id && !actual) return noExiste("la rueda");
  const otras = torneos.filter((t) => t.id !== id).sort((a, b) => a.orden - b.orden);
  const errores = validarRueda({ nombre }, otras);
  if (actual && actual.tipo !== tipo && (await partidosConDatos(await partidosDeRueda(actual.id))).length) {
    errores.push({ codigo: "tipo", texto: "La rueda ya tiene partidos jugados: no se puede cambiar cómo suma, porque cambiaría las sanciones." });
  }
  if (errores.length) return { ok: false, errores };

  const torneo = actual
    ? await actualizar("torneos", actual.id, { nombre: nombre.trim(), tipo })
    : await crear("torneos", { temporada_id: temporadaId, nombre: nombre.trim(), tipo, orden: 0, anulacion: null });
  const ordenadas = [...otras];
  ordenadas.splice(Math.max(0, orden - 1), 0, torneo);
  for (const [i, t] of ordenadas.entries()) if (t.orden !== i + 1) await actualizar("torneos", t.id, { orden: i + 1 });
  return { ok: true, torneo };
}

/** @param {string} torneoId @returns {Promise<Partido[]>} */
async function partidosDeRueda(torneoId) {
  const fechasIds = new Set((await vigentes("fechas")).filter((f) => f.torneo_id === torneoId).map((f) => f.id));
  return (await vigentes("partidos")).filter((p) => fechasIds.has(p.fecha_id));
}

/** @returns {Promise<Set<string>>} ids de los partidos con planilla o formulario cargado */
export async function partidosConLegajo() {
  const [planillas, formularios] = await Promise.all([listar("planillas"), listar("formularios")]);
  return new Set([...planillas, ...formularios].map((x) => x.partido_id));
}

/** @param {Partido[]} partidos */
async function partidosConDatos(partidos) {
  const conLegajo = await partidosConLegajo();
  return partidos.filter((p) => impedimentoParaQuitar([p], conLegajo));
}

/**
 * Quita una rueda, una fecha o un partido del fixture, con todo lo que contiene. No se puede si algún partido ya
 * tiene datos cargados.
 * @param {'rueda' | 'fecha' | 'partido'} que
 * @param {string} id
 * @param {string} responsable  id del usuario
 * @returns {Promise<{ ok: true } | ConErrores>}
 */
export async function quitarDelFixture(que, id, responsable) {
  const coleccion = /** @type {const} */ ({ rueda: "torneos", fecha: "fechas", partido: "partidos" })[que];
  if (!(await vigentes(coleccion)).some((x) => x.id === id)) return noExiste("lo que querés quitar");

  const fechas = (await vigentes("fechas")).filter((f) => (que === "rueda" && f.torneo_id === id) || (que === "fecha" && f.id === id));
  const fechasIds = new Set(fechas.map((f) => f.id));
  const partidos = (await vigentes("partidos")).filter((p) => fechasIds.has(p.fecha_id) || (que === "partido" && p.id === id));
  const impedimento = impedimentoParaQuitar(partidos, await partidosConLegajo());
  if (impedimento) return { ok: false, errores: [impedimento] };

  const anulacion = { motivo: `Se quitó ${que === "partido" ? "el partido" : `la ${que}`} del fixture`, responsable };
  for (const p of partidos) await anular("partidos", p.id, anulacion);
  for (const f of fechas) await anular("fechas", f.id, anulacion);
  if (que === "rueda") await anular("torneos", id, anulacion);
  return { ok: true };
}

// ---------- Fechas ----------

/**
 * Agrega una fecha a la rueda (si no trae id) o cambia una que ya existe.
 * @param {{ id?: string, torneo_id: string, numero: number, dia: string | null }} datos
 * @returns {Promise<{ ok: true, fecha: Fecha } | ConErrores>}
 */
export async function guardarFecha({ id, torneo_id: torneoId, numero, dia }) {
  const fechas = (await vigentes("fechas")).filter((f) => f.torneo_id === torneoId);
  if (id && !fechas.some((f) => f.id === id)) return noExiste("la fecha");
  const errores = validarFecha({ numero }, fechas.filter((f) => f.id !== id));
  if (errores.length) return { ok: false, errores };
  return { ok: true, fecha: id ? await actualizar("fechas", id, { numero, dia }) : await crear("fechas", { torneo_id: torneoId, numero, dia, anulacion: null }) };
}

// ---------- Partidos ----------

/** @param {string} fechaId */
const partidoVacio = (fechaId) => ({
  fecha_id: fechaId,
  cancha_id: null,
  dia: null,
  hora_inicio: null,
  goles_local: null,
  goles_visitante: null,
  estado: "sin-programar",
  anulacion: null,
});

/**
 * Agrega un partido a la fecha (si no trae id) o cambia uno que todavía no tiene datos cargados.
 * @param {Object} datos
 * @param {string} [datos.id]
 * @param {string} datos.fecha_id
 * @param {string} datos.local_id  EquipoTemporada
 * @param {string} datos.visitante_id  EquipoTemporada
 * @param {{ cancha_id: string, dia: string, hora_inicio: string } | null} datos.programacion  null: sin programar
 * @returns {Promise<{ ok: true, partido: Partido } | ConErrores>}
 */
export async function guardarPartido({ id, fecha_id: fechaId, local_id: localId, visitante_id: visitanteId, programacion }) {
  const [partidos, canchas, participaciones, equipos] = await Promise.all([
    vigentes("partidos"),
    listar("canchas"),
    listar("equiposTemporada"),
    listar("equipos"),
  ]);
  const actual = partidos.find((p) => p.id === id);
  if (id && !actual) return noExiste("el partido");
  if (actual && (await partidosConDatos([actual])).length) {
    return { ok: false, errores: [{ codigo: "con-datos", texto: "El partido ya se jugó o tiene una planilla cargada: no se puede cambiar." }] };
  }
  const nombreEquipo = (/** @type {string} */ etId) =>
    equipos.find((e) => e.id === participaciones.find((et) => et.id === etId)?.equipo_id)?.nombre ?? "El equipo";
  const nombreCancha = (/** @type {string} */ canchaId) => canchas.find((c) => c.id === canchaId)?.nombre ?? "La cancha";
  const errores = [
    ...validarPartido({ local_id: localId, visitante_id: visitanteId }, partidos.filter((p) => p.fecha_id === fechaId && p.id !== id), nombreEquipo),
    ...(programacion ? validarProgramacion({ partido_id: id ?? "", ...programacion }, partidos, nombreCancha) : []),
  ];
  if (errores.length) return { ok: false, errores };

  const { cancha_id: canchaId, dia, hora_inicio: horaInicio, estado } = partidoVacio(fechaId);
  // Cambiar solo los equipos de un partido suspendido no lo reprograma.
  const mismaProgramacion = !!actual && Object.entries(programacion ?? {}).every(([clave, valor]) => actual[clave] === valor);
  const cambios = {
    local_id: localId,
    visitante_id: visitanteId,
    ...(programacion
      ? { ...programacion, estado: mismaProgramacion ? actual.estado : "programado" }
      : { cancha_id: canchaId, dia, hora_inicio: horaInicio, estado: actual?.estado === "suspendido" && !actual.cancha_id ? "suspendido" : estado }),
  };
  return { ok: true, partido: actual ? await actualizar("partidos", actual.id, cambios) : await crear("partidos", { ...partidoVacio(fechaId), ...cambios }) };
}
