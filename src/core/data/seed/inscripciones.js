/**
 * Seed: lista de buena fe 2026 (inscripciones) y los pases del día de pases.
 * Incluye casos para la demo: jugadores sin firma o sin foto, inscripciones tardías,
 * un descartado por jugar en la liga oficial y 6 pases.
 */

import { crearAzar, pad, sumarDias } from "./azar.js";
import { equiposTemporada } from "./equipos-temporada.js";
import { jugadores } from "./jugadores.js";
import { temporadas } from "./temporadas.js";

const temporada = temporadas[0];
const { entero, probabilidad, mezclar } = crearAzar(7);

/** Cantidad de jugadores por equipo: sin tope; uno llega a 65 como el año pasado. */
const TAMANOS = equiposTemporada.map((_, i) => (i === 6 ? 65 : entero(46, 60)));

/** @param {string} fechaNacimiento @returns {import('../../domain/modelos.js').Cupo | null} */
function cupoSegunEdad(fechaNacimiento) {
  // Como en la planilla de control 2026: la mayoría es Libre (87 %), algunos Primera u Oriundo.
  const edadAlInicio = Number(temporada.inicio.slice(0, 4)) - Number(fechaNacimiento.slice(0, 4));
  if (edadAlInicio < 18) return "juvenil";
  if (!probabilidad(0.14)) return null;
  return Number(fechaNacimiento.slice(-2)) % 3 === 0 ? "oriundo" : "primera";
}

/** @type {import('../../domain/modelos.js').Inscripcion[]} */
const lista = [];
let siguienteJugador = 0;

equiposTemporada.forEach((et, e) => {
  const delEquipo = [];
  for (let k = 0; k < TAMANOS[e]; k++) {
    const jugador = jugadores[siguienteJugador++];
    // La mayoría se inscribe antes de que empiece la temporada; algunos durante la temporada.
    const tardia = probabilidad(0.08);
    const fecha = tardia ? sumarDias("2026-04-20", entero(0, 200)) : sumarDias("2026-03-10", entero(0, 25));
    const validado = sumarDias(fecha, entero(0, 4));
    delEquipo.push({
      id: "",
      jugador_id: jugador.id,
      equipo_temporada_id: et.id,
      numero_lbf: 0,
      cupo: cupoSegunEdad(jugador.fecha_nacimiento),
      fecha,
      cedula_validada_el: probabilidad(0.01) ? null : validado,
      foto_validada_el: probabilidad(0.015) ? null : validado,
      firma_validada_el: probabilidad(0.03) ? null : validado,
      pena_ofi: false,
      descartado_desde: null,
      baja: null,
      cargada_por: `usr-del-${pad(e + 1, 2)}`,
      anulacion: null,
    });
  }
  // El número de la lista sigue el orden de inscripción. TODO(C-05)
  delEquipo.sort((a, b) => a.fecha.localeCompare(b.fecha));
  delEquipo.forEach((ins, i) => (ins.numero_lbf = i + 1));
  // Cada cupo tiene 3 lugares por equipo (reglamento, art. 15 a 23); el resto queda como Libre.
  const usados = { primera: 0, oriundo: 0, juvenil: 0 };
  for (const ins of delEquipo) if (ins.cupo && ++usados[ins.cupo] > 3) ins.cupo = null;
  lista.push(...delEquipo);
});

lista.forEach((ins, i) => (ins.id = `ins-${pad(i + 1, 4)}`));

// Un descartado por jugar en la liga oficial (Pistoleros FC). TODO(C-08): es una marca manual.
const descartado = lista.find((i) => i.equipo_temporada_id === "et-2026-07" && i.numero_lbf === 5);
if (descartado) descartado.descartado_desde = "2026-09-12";

// Documentación presentada por el delegado y todavía sin validar, para que «Validar lista» tenga qué revisar.
// En los equipos pares, lo que falta ya se presentó; en los impares, todavía no (falta presentarlo).
for (const ins of lista) {
  if (Number(ins.equipo_temporada_id.slice(-2)) % 2 !== 0) continue;
  for (const doc of /** @type {const} */ (["cedula", "foto", "firma"])) {
    if (ins[`${doc}_validada_el`]) continue;
    ins.documentos_presentados = { ...ins.documentos_presentados, [doc]: { fecha: ins.fecha, responsable: ins.cargada_por } };
  }
}

/** @type {import('../../domain/modelos.js').Pase[]} */
export const pases = [];

// Pases del día de pases: 6 jugadores libres cambian de equipo, como mucho 3 por destino (reglamento, art. 20 bis).
const candidatos = mezclar(lista.filter((i) => i.numero_lbf > 25 && i.fecha < temporada.dia_pases && i.firma_validada_el)).filter((i) => !i.cupo);
const nuevas = [];
for (let k = 0; k < 6; k++) {
  const origen = candidatos[k];
  const destinos = equiposTemporada.filter((et) => et.id !== origen.equipo_temporada_id);
  const destino = destinos[(k * 5) % destinos.length];
  const paseId = `pas-${pad(k + 1, 3)}`;
  const numero = Math.max(...lista.concat(nuevas).filter((i) => i.equipo_temporada_id === destino.id).map((i) => i.numero_lbf)) + 1;
  const nueva = {
    ...origen,
    id: `ins-p${pad(k + 1, 3)}`,
    equipo_temporada_id: destino.id,
    numero_lbf: numero,
    fecha: temporada.dia_pases,
    cedula_validada_el: temporada.dia_pases,
    foto_validada_el: temporada.dia_pases,
    firma_validada_el: temporada.dia_pases,
    cargada_por: `usr-del-${destino.id.slice(-2)}`,
  };
  origen.baja = { fecha: temporada.dia_pases, motivo: "pase", pase_id: paseId };
  nuevas.push(nueva);
  pases.push({
    id: paseId,
    jugador_id: origen.jugador_id,
    inscripcion_origen_id: origen.id,
    inscripcion_destino_id: nueva.id,
    fecha: temporada.dia_pases,
    tipo: "dia-de-pases",
    cargo_id: `car-pas-${pad(k + 1, 3)}`,
    anulacion: null,
  });
}

/** @type {import('../../domain/modelos.js').Inscripcion[]} */
export const inscripciones = [...lista, ...nuevas];
