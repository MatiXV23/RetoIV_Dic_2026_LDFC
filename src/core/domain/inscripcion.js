/**
 * Reglas para inscribir a un jugador en la lista de buena fe.
 */

import { esCedulaValida } from "./cedula.js";

/** @typedef {import('./modelos.js').Temporada} Temporada */
/** @typedef {import('./modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('./modelos.js').Motivo} Motivo */

/** @param {string} iso */
function fechaCorta(iso) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/**
 * Inscripción activa de un jugador en una fecha (no anulada ni dada de baja).
 * @param {Inscripcion[]} inscripciones  de la temporada
 * @param {string} jugadorId
 * @param {string} fecha
 * @returns {Inscripcion | null}
 */
export function inscripcionActiva(inscripciones, jugadorId, fecha) {
  return (
    inscripciones.find(
      (i) => i.jugadorId === jugadorId && !i.anulacion && i.fecha <= fecha && !(i.baja && i.baja.fecha <= fecha),
    ) ?? null
  );
}

/**
 * Valida si se puede inscribir a un jugador. Devuelve los errores (vacío si se puede).
 *
 * - La cédula tiene que ser válida.
 * - Se puede inscribir hasta el inicio de la Liguilla. TODO(C-09)
 * - Si tiene una pena de OFI mayor al máximo de la temporada, no se puede inscribir. TODO(C-10)
 * - Si ya tiene una inscripción activa en la temporada, no se puede: para cambiar de equipo es un pase. TODO(C-08)
 * - El cupo Juvenil necesita la fecha de nacimiento. La mayoría de los jugadores no tiene cupo especial. TODO(C-03, C-04)
 *
 * @param {Object} datos
 * @param {Temporada} datos.temporada
 * @param {string} datos.fecha  día de la inscripción
 * @param {string} datos.cedula
 * @param {string | null} datos.jugadorId  si el jugador ya existe (de otra temporada)
 * @param {number} datos.penaOfiPartidos  partidos de pena de OFI (0 si no tiene)
 * @param {Inscripcion[]} datos.inscripcionesTemporada
 * @param {import('./modelos.js').Cupo | null} [datos.cupo]  null: sin cupo especial
 * @param {string | null} [datos.fechaNacimiento]  la cargada o la que ya tenía el jugador
 * @returns {Motivo[]}
 */
export function validarInscripcion({ temporada, fecha, cedula, jugadorId, penaOfiPartidos, inscripcionesTemporada, cupo = null, fechaNacimiento = null }) {
  /** @type {Motivo[]} */
  const errores = [];
  if (!esCedulaValida(cedula)) {
    errores.push({ codigo: "cedula-invalida", texto: "La cédula no es válida. Revisá el dígito verificador." });
  }
  if (fecha > temporada.inicioLiguilla) {
    errores.push({
      codigo: "fuera-de-plazo",
      texto: `Las inscripciones cerraron el ${fechaCorta(temporada.inicioLiguilla)}, al empezar la Liguilla.`,
    });
  }
  if (penaOfiPartidos > temporada.parametros.penaOfiMaxima) {
    errores.push({
      codigo: "pena-ofi",
      texto: `Tiene una pena de OFI de ${penaOfiPartidos} partidos: con más de ${temporada.parametros.penaOfiMaxima} no se puede inscribir.`,
    });
  }
  if (cupo === "juvenil" && !fechaNacimiento) {
    errores.push({ codigo: "nacimiento-juvenil", texto: "Para el cupo Juvenil cargá la fecha de nacimiento." });
  }
  if (jugadorId && inscripcionActiva(inscripcionesTemporada, jugadorId, fecha)) {
    errores.push({
      codigo: "ya-inscripto",
      texto: "Ya está en la lista de buena fe de un equipo esta temporada. Para cambiar de equipo, hacé un pase.",
    });
  }
  return errores;
}

/**
 * Próximo número libre en la lista de buena fe de un equipo. TODO(C-05): ¿es el N° LSF?
 * @param {Inscripcion[]} inscripcionesEquipo
 * @returns {number}
 */
export function siguienteNumero(inscripcionesEquipo) {
  return inscripcionesEquipo.reduce((max, i) => Math.max(max, i.numero), 0) + 1;
}
