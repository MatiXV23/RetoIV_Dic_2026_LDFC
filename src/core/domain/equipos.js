/** Reglas del alta y la edición de equipos. */

/** @typedef {import('./modelos.js').Equipo} Equipo */
/** @typedef {import('./modelos.js').Motivo} Motivo */

/**
 * @param {{ nombre: string, iniciales: string }} datos
 * @param {Pick<Equipo, 'nombre'>[]} otros  los demás equipos de la liga, de cualquier temporada
 * @returns {Motivo[]}
 */
export function validarEquipo({ nombre, iniciales }, otros) {
  /** @type {Motivo[]} */
  const errores = [];
  const comparable = (/** @type {string} */ texto) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
  if (!nombre.trim()) errores.push({ codigo: "sin-nombre", texto: "Escribí el nombre del equipo." });
  else if (otros.some((e) => comparable(e.nombre) === comparable(nombre))) {
    errores.push({ codigo: "repetido", texto: `Ya hay un equipo que se llama "${nombre.trim()}". Usá otro nombre.` });
  }
  if (!iniciales.trim()) errores.push({ codigo: "sin-iniciales", texto: "Escribí las iniciales, hasta 4 letras." });
  return errores;
}
