/**
 * Reglas de la programación semanal del fixture (cancha, día y hora).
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
 * Valida la programación de un partido: la hora dentro de la franja y la cancha libre a esa hora.
 * Los partidos no tienen hora de fin: dos chocan si son en la misma cancha, el mismo día y a la misma hora.
 * @param {Object} datos
 * @param {string} datos.partido_id  el que se programa (se ignora al buscar choques)
 * @param {string} datos.cancha_id
 * @param {string} datos.dia  `aaaa-mm-dd`
 * @param {string} datos.hora_inicio  `HH:MM`
 * @param {Partido[]} otrosPartidos  partidos que pueden chocar (por ejemplo, los del mismo día)
 * @param {(canchaId: string) => string} [nombreCancha]  para el texto del error
 * @returns {Motivo[]}
 */
export function validarProgramacion(datos, otrosPartidos, nombreCancha = (id) => id) {
  /** @type {Motivo[]} */
  const errores = [];
  if (!datos.cancha_id) errores.push({ codigo: "sin-cancha", texto: "Elegí una cancha." });
  if (!datos.dia) errores.push({ codigo: "sin-dia", texto: "Elegí el día." });
  if (!datos.hora_inicio) {
    errores.push({ codigo: "sin-hora", texto: "Completá la hora." });
    return errores;
  }
  if (datos.hora_inicio < HORARIO_DESDE || datos.hora_inicio >= HORARIO_HASTA) {
    errores.push({ codigo: "fuera-de-horario", texto: `Los partidos se juegan entre las ${HORARIO_DESDE} y las ${HORARIO_HASTA}.` });
  }

  const choque = otrosPartidos.find(
    (p) =>
      p.id !== datos.partido_id &&
      p.estado !== "suspendido" &&
      p.cancha_id === datos.cancha_id &&
      p.dia === datos.dia &&
      p.hora_inicio === datos.hora_inicio,
  );
  if (choque) {
    errores.push({
      codigo: "cancha-ocupada",
      texto: `${nombreCancha(datos.cancha_id)} ya tiene un partido a las ${choque.hora_inicio} ese día.`,
    });
  }
  return errores;
}
