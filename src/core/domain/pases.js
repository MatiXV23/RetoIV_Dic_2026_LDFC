/**
 * Reglas de los pases: cuándo se puede hacer uno y qué lo impide.
 *
 * - Entre temporadas: antes del inicio de la temporada de destino. TODO(C-08): ¿hay un plazo propio?
 * - Durante la temporada: solo el día de pases, entre la primera y la segunda rueda. TODO(C-08)
 * - Quien jugó en la liga oficial queda descartado por el resto de la temporada: no puede pasar a otro equipo.
 */

import { inscripcionActiva } from "./inscripcion.js";

/** @typedef {import('./modelos.js').Temporada} Temporada */
/** @typedef {import('./modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('./modelos.js').TipoPase} TipoPase */
/** @typedef {import('./modelos.js').Motivo} Motivo */

/** @param {string} iso */
function fechaCorta(iso) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/**
 * Qué tipo de pase se puede hacer en una fecha, o null si el período de pases está cerrado.
 * @param {Temporada} temporada  la temporada del equipo de destino
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {TipoPase | null}
 */
export function tipoDePase(temporada, fecha) {
  if (fecha < temporada.inicio) return "entre-temporadas"; // TODO(C-08): ¿desde cuándo?
  if (fecha === temporada.diaPases) return "dia-de-pases";
  return null;
}

/**
 * Estado del período de pases en una fecha, para mostrarlo en pantalla.
 * @param {Temporada} temporada
 * @param {string} fecha
 * @returns {{ abierto: boolean, tipo: TipoPase | null, texto: string }}
 */
export function periodoDePases(temporada, fecha) {
  const tipo = tipoDePase(temporada, fecha);
  if (tipo === "entre-temporadas") {
    return { abierto: true, tipo, texto: `Período entre temporadas: hasta el ${fechaCorta(temporada.inicio)}.` };
  }
  if (tipo === "dia-de-pases") return { abierto: true, tipo, texto: "Hoy es el día de pases." };
  if (fecha < temporada.diaPases) {
    return { abierto: false, tipo, texto: `El día de pases es el ${fechaCorta(temporada.diaPases)}.` };
  }
  return {
    abierto: false,
    tipo,
    texto: `El día de pases fue el ${fechaCorta(temporada.diaPases)}. El próximo período es entre temporadas.`,
  };
}

/**
 * Valida un pase. Devuelve los errores (vacío si se puede hacer).
 *
 * @param {Object} datos
 * @param {Temporada} datos.temporada  la del equipo de destino
 * @param {string} datos.fecha  día del pase
 * @param {string} datos.jugadorId
 * @param {string} datos.equipoDestinoId  EquipoTemporada de destino
 * @param {Inscripcion[]} datos.inscripcionesTemporada  todas las de la temporada de destino
 * @returns {Motivo[]}
 */
export function validarPase({ temporada, fecha, jugadorId, equipoDestinoId, inscripcionesTemporada }) {
  /** @type {Motivo[]} */
  const errores = [];
  const periodo = periodoDePases(temporada, fecha);
  if (!periodo.abierto) errores.push({ codigo: "fuera-de-periodo", texto: `No es período de pases. ${periodo.texto}` });

  const actual = inscripcionActiva(inscripcionesTemporada, jugadorId, fecha);
  if (actual && actual.equipoTemporadaId === equipoDestinoId) {
    errores.push({ codigo: "mismo-equipo", texto: "El jugador ya está en la lista de buena fe de ese equipo." });
  }
  if (periodo.tipo === "dia-de-pases" && !actual) {
    errores.push({
      codigo: "sin-inscripcion",
      texto: "No está en ninguna lista de buena fe esta temporada. Inscribilo desde la lista de buena fe.",
    });
  }
  if (actual?.descartadoDesde && actual.descartadoDesde <= fecha) {
    errores.push({
      codigo: "descartado",
      texto: "Está descartado por jugar en la liga oficial: no puede cambiar de equipo esta temporada.",
    });
  }
  return errores;
}
