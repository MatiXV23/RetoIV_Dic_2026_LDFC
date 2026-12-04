/**
 * Escrituras del fixture: programación semanal de partidos, suspensiones y sorteo de posiciones.
 * Nada se borra: un partido suspendido queda como suspendido; al regenerar los cruces se actualizan
 * los partidos existentes en el lugar.
 */

import { generarCruces, invertirLocalia } from "../domain/fixture.js";
import { validarProgramacion, validarSorteo } from "../domain/programacion.js";
import { actualizar, crear, listar } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Partido} Partido */
/** @typedef {import('../domain/modelos.js').Motivo} Motivo */

/**
 * Partidos de una temporada (de todas sus fechas).
 * @param {string} temporadaId
 * @returns {Promise<Partido[]>}
 */
async function partidosDeTemporada(temporadaId) {
  const [torneos, fechas, partidos] = await Promise.all([listar("torneos"), listar("fechas"), listar("partidos")]);
  const torneosIds = new Set(torneos.filter((t) => t.temporadaId === temporadaId).map((t) => t.id));
  const fechasIds = new Set(fechas.filter((f) => torneosIds.has(f.torneoId)).map((f) => f.id));
  return partidos.filter((p) => fechasIds.has(p.fechaId));
}

/**
 * ¿Ya se jugó algún partido de la temporada? Si es así, el sorteo queda cerrado.
 * @param {string} temporadaId
 * @returns {Promise<boolean>}
 */
export async function hayPartidosJugados(temporadaId) {
  return (await partidosDeTemporada(temporadaId)).some((p) => p.estado === "jugado");
}

/**
 * Programa (o reprograma) un partido: cancha, día y horario. TODO(C-02): se carga a mano cada semana.
 * @param {string} partidoId
 * @param {{ canchaId: string, dia: string, horaInicio: string, horaFin: string }} datos
 * @returns {Promise<{ ok: true, partido: Partido } | { ok: false, errores: Motivo[] }>}
 */
export async function programarPartido(partidoId, datos) {
  const [partidos, canchas] = await Promise.all([listar("partidos"), listar("canchas")]);
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, errores: [{ codigo: "sin-partido", texto: "No encontramos el partido." }] };
  if (partido.estado === "jugado") {
    return { ok: false, errores: [{ codigo: "jugado", texto: "El partido ya se jugó: no se puede reprogramar." }] };
  }
  const nombre = (/** @type {string} */ id) => canchas.find((c) => c.id === id)?.nombre ?? "La cancha";
  const errores = validarProgramacion({ partidoId, ...datos }, partidos, nombre);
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
  const partidos = await listar("partidos");
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, error: "No encontramos el partido." };
  if (partido.estado === "jugado") return { ok: false, error: "El partido ya se jugó: no se puede suspender." };
  return { ok: true, partido: await actualizar("partidos", partidoId, { estado: "suspendido" }) };
}

/**
 * Guarda el sorteo de posiciones y regenera los cruces de las dos ruedas con la plantilla. TODO(C-02)
 * Solo se puede si todavía no se jugó ningún partido de la temporada.
 * @param {string} temporadaId
 * @param {Record<string, number>} posiciones  equipoTemporadaId → posición
 * @returns {Promise<{ ok: true } | { ok: false, errores: Motivo[] }>}
 */
export async function guardarSorteo(temporadaId, posiciones) {
  const errores = validarSorteo(posiciones);
  if (errores.length) return { ok: false, errores };
  if (await hayPartidosJugados(temporadaId)) {
    return { ok: false, errores: [{ codigo: "cerrado", texto: "Ya se jugaron partidos: el sorteo no se puede cambiar." }] };
  }

  for (const [equipoTemporadaId, posicion] of Object.entries(posiciones)) {
    await actualizar("equiposTemporada", equipoTemporadaId, { posicion });
  }
  await regenerarCruces(temporadaId, posiciones);
  return { ok: true };
}

/**
 * Arma los cruces de la primera rueda con la plantilla y la segunda con la localía invertida.
 * Actualiza los partidos que ya existen (en orden) y crea los que falten, sin programar.
 * @param {string} temporadaId
 * @param {Record<string, number>} posiciones
 */
async function regenerarCruces(temporadaId, posiciones) {
  const [torneos, fechas, partidos] = await Promise.all([listar("torneos"), listar("fechas"), listar("partidos")]);
  const porPosicion = new Map(Object.entries(posiciones).map(([et, pos]) => [pos, et]));
  const primera = generarCruces(porPosicion.size);
  const plantillas = { rueda1: primera, rueda2: invertirLocalia(primera) };

  for (const torneo of torneos.filter((t) => t.temporadaId === temporadaId && t.tipo in plantillas)) {
    const cruces = plantillas[/** @type {'rueda1' | 'rueda2'} */ (torneo.tipo)];
    const fechasTorneo = fechas.filter((f) => f.torneoId === torneo.id).sort((a, b) => a.numero - b.numero);
    for (const fecha of fechasTorneo) {
      const delaFecha = partidos.filter((p) => p.fechaId === fecha.id).sort((a, b) => a.id.localeCompare(b.id));
      const crucesFecha = cruces[fecha.numero - 1] ?? [];
      for (let i = 0; i < crucesFecha.length; i++) {
        const [local, visitante] = crucesFecha[i];
        const cambios = { localId: porPosicion.get(local), visitanteId: porPosicion.get(visitante) };
        if (delaFecha[i]) {
          await actualizar("partidos", delaFecha[i].id, cambios);
        } else {
          await crear("partidos", {
            fechaId: fecha.id,
            ...cambios,
            canchaId: null,
            dia: null,
            horaInicio: null,
            horaFin: null,
            golesLocal: null,
            golesVisitante: null,
            estado: "sin-programar",
          });
        }
      }
    }
  }
}
