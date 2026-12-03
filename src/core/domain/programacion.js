/**
 * Reglas de la programación semanal del fixture (cancha, día y horario) y del sorteo de posiciones.
 */

/** @typedef {import('./modelos.js').Partido} Partido */
/** @typedef {import('./modelos.js').Motivo} Motivo */

/**
 * Franja horaria en la que se juega. TODO(C-02): dicho en la entrevista (de 14:00 a 18:00);
 * si cambia por temporada, pasa a los parámetros de la Temporada.
 */
export const HORARIO_DESDE = "14:00";
export const HORARIO_HASTA = "18:00";

/**
 * Valida la programación de un partido: horario dentro de la franja, fin después del inicio
 * y la cancha libre en ese horario.
 * @param {Object} datos
 * @param {string} datos.partidoId  el que se programa (se ignora al buscar choques)
 * @param {string} datos.canchaId
 * @param {string} datos.dia  `aaaa-mm-dd`
 * @param {string} datos.horaInicio  `HH:MM`
 * @param {string} datos.horaFin  `HH:MM`
 * @param {Partido[]} otrosPartidos  partidos que pueden chocar (por ejemplo, los del mismo día)
 * @param {(canchaId: string) => string} [nombreCancha]  para el texto del error
 * @returns {Motivo[]}
 */
export function validarProgramacion(datos, otrosPartidos, nombreCancha = (id) => id) {
  /** @type {Motivo[]} */
  const errores = [];
  if (!datos.canchaId) errores.push({ codigo: "sin-cancha", texto: "Elegí una cancha." });
  if (!datos.dia) errores.push({ codigo: "sin-dia", texto: "Elegí el día." });
  if (!datos.horaInicio || !datos.horaFin) {
    errores.push({ codigo: "sin-hora", texto: "Completá la hora de inicio y la de fin." });
    return errores;
  }
  if (datos.horaInicio < HORARIO_DESDE || datos.horaFin > HORARIO_HASTA) {
    errores.push({ codigo: "fuera-de-horario", texto: `Los partidos se juegan entre las ${HORARIO_DESDE} y las ${HORARIO_HASTA}.` });
  }
  if (datos.horaFin <= datos.horaInicio) {
    errores.push({ codigo: "fin-antes-de-inicio", texto: "La hora de fin tiene que ser después de la de inicio." });
  }

  const choque = otrosPartidos.find(
    (p) =>
      p.id !== datos.partidoId &&
      p.estado !== "suspendido" &&
      p.canchaId === datos.canchaId &&
      p.dia === datos.dia &&
      p.horaInicio !== null &&
      p.horaFin !== null &&
      p.horaInicio < datos.horaFin &&
      datos.horaInicio < p.horaFin,
  );
  if (choque) {
    errores.push({
      codigo: "cancha-ocupada",
      texto: `${nombreCancha(datos.canchaId)} ya tiene un partido de ${choque.horaInicio} a ${choque.horaFin} ese día.`,
    });
  }
  return errores;
}

/**
 * Valida un sorteo de posiciones: cada equipo con una posición distinta, de 1 a la cantidad de equipos.
 * @param {Record<string, number>} posiciones  equipoTemporadaId → posición
 * @returns {Motivo[]}
 */
export function validarSorteo(posiciones) {
  const valores = Object.values(posiciones);
  const n = valores.length;
  /** @type {Motivo[]} */
  const errores = [];
  if (valores.some((v) => !Number.isInteger(v) || v < 1 || v > n)) {
    errores.push({ codigo: "fuera-de-rango", texto: `Cada equipo tiene que tener una posición del 1 al ${n}.` });
  }
  const repetidas = [...new Set(valores.filter((v, i) => valores.indexOf(v) !== i))].sort((a, b) => a - b);
  if (repetidas.length) {
    errores.push({
      codigo: "repetidas",
      texto: `Hay posiciones repetidas: ${repetidas.join(", ")}. Cada posición va a un solo equipo.`,
    });
  }
  return errores;
}
