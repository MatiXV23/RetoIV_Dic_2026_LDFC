/**
 * Reglas para armar el fixture a mano: ruedas, fechas y partidos.
 * La cantidad de ruedas y de fechas se decide cada año, así que nada de eso está fijo (C-01).
 * La plantilla de todos contra todos es una ayuda opcional para cargar una rueda entera.
 */

import { generarCruces, invertirLocalia, sumarDias } from "./fixture.js";
import { validarSorteo } from "./programacion.js";

/** @typedef {import('./modelos.js').Torneo} Torneo */
/** @typedef {import('./modelos.js').Fecha} Fecha */
/** @typedef {import('./modelos.js').Partido} Partido */
/** @typedef {import('./modelos.js').Motivo} Motivo */

const DIAS_ENTRE_FECHAS = 7;

/**
 * @param {{ nombre: string }} datos
 * @param {Pick<Torneo, 'nombre'>[]} otras  las demás ruedas de la temporada
 * @returns {Motivo[]}
 */
export function validarRueda({ nombre }, otras) {
  if (!nombre.trim()) return [{ codigo: "sin-nombre", texto: "Escribí el nombre de la rueda, por ejemplo Apertura." }];
  if (otras.some((t) => t.nombre.toLowerCase() === nombre.trim().toLowerCase())) {
    return [{ codigo: "repetida", texto: `Ya hay una rueda que se llama "${nombre.trim()}". Usá otro nombre.` }];
  }
  return [];
}

/**
 * @param {{ numero: number }} datos
 * @param {Pick<Fecha, 'numero'>[]} otras  las demás fechas de la rueda
 * @returns {Motivo[]}
 */
export function validarFecha({ numero }, otras) {
  if (!Number.isInteger(numero) || numero < 1) return [{ codigo: "numero", texto: "Escribí el número de la fecha, por ejemplo 1." }];
  if (otras.some((f) => f.numero === numero)) {
    return [{ codigo: "repetida", texto: `La rueda ya tiene una fecha ${numero}. Usá otro número.` }];
  }
  return [];
}

/**
 * Dos equipos distintos, y cada uno juega una sola vez por fecha.
 * @param {{ localId: string, visitanteId: string }} datos
 * @param {Pick<Partido, 'localId' | 'visitanteId'>[]} otros  los demás partidos de la fecha
 * @param {(equipoTemporadaId: string) => string} nombre  para el texto del error
 * @returns {Motivo[]}
 */
export function validarPartido({ localId, visitanteId }, otros, nombre) {
  if (!localId || !visitanteId) return [{ codigo: "sin-equipos", texto: "Elegí el local y el visitante." }];
  if (localId === visitanteId) return [{ codigo: "mismo-equipo", texto: "El local y el visitante tienen que ser equipos distintos." }];
  return [localId, visitanteId]
    .filter((id) => otros.some((p) => p.localId === id || p.visitanteId === id))
    .map((id) => ({ codigo: "ya-juega", texto: `${nombre(id)} ya tiene un partido en esta fecha.` }));
}

/**
 * ¿Se pueden quitar estos partidos (o la fecha o la rueda que los contiene)? Los que ya tienen datos cargados
 * no: de ellos salen la tabla, las sanciones y el historial de los jugadores.
 * @param {Pick<Partido, 'id' | 'estado'>[]} partidos
 * @param {Set<string>} conLegajo  ids de partidos con planilla o formulario cargado
 * @returns {Motivo | null} null si se pueden quitar
 */
export function impedimentoParaQuitar(partidos, conLegajo) {
  const cantidad = partidos.filter((p) => p.estado === "jugado" || conLegajo.has(p.id)).length;
  if (!cantidad) return null;
  if (partidos.length === 1) return { codigo: "con-datos", texto: "El partido ya se jugó o tiene una planilla cargada." };
  return {
    codigo: "con-datos",
    texto: `Tiene ${cantidad === 1 ? "1 partido jugado o con planilla cargada" : `${cantidad} partidos jugados o con planilla cargada`}.`,
  };
}

/**
 * Arma una rueda de todos contra todos con la plantilla de cruces. TODO(C-02): plantilla estándar.
 * @param {Object} datos
 * @param {Record<string, number>} datos.posiciones  equipoTemporadaId → posición, solo de los equipos que juegan
 * @param {boolean} datos.invertir  invierte la localía (por ejemplo, para una segunda rueda)
 * @param {string | null} datos.primerDia  día de la fecha 1; las demás van cada 7 días. null: sin día
 * @returns {{ ok: true, fechas: { numero: number, dia: string | null, partidos: { localId: string, visitanteId: string }[] }[] } | { ok: false, errores: Motivo[] }}
 */
export function fechasDePlantilla({ posiciones, invertir, primerDia }) {
  const cantidad = Object.keys(posiciones).length;
  if (cantidad < 2) return { ok: false, errores: [{ codigo: "pocos-equipos", texto: "Elegí la posición de 2 equipos o más." }] };
  const errores = validarSorteo(posiciones);
  if (errores.length) return { ok: false, errores };

  const equipo = new Map(Object.entries(posiciones).map(([id, posicion]) => [posicion, id]));
  const cruces = generarCruces(cantidad);
  return {
    ok: true,
    fechas: (invertir ? invertirLocalia(cruces) : cruces).map((partidos, i) => ({
      numero: i + 1,
      dia: primerDia ? sumarDias(primerDia, i * DIAS_ENTRE_FECHAS) : null,
      partidos: partidos.map(([local, visitante]) => ({
        localId: /** @type {string} */ (equipo.get(local)),
        visitanteId: /** @type {string} */ (equipo.get(visitante)),
      })),
    })),
  };
}

/**
 * Lo que se sugiere al agregar una fecha: el número siguiente y, si la última tiene día, una semana después.
 * @param {Pick<Fecha, 'numero' | 'dia'>[]} fechas  las de la rueda
 * @returns {{ numero: number, dia: string | null }}
 */
export function fechaSugerida(fechas) {
  const ultima = [...fechas].sort((a, b) => b.numero - a.numero)[0];
  return { numero: (ultima?.numero ?? 0) + 1, dia: ultima?.dia ? sumarDias(ultima.dia, DIAS_ENTRE_FECHAS) : null };
}
