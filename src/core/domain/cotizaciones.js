/**
 * Cotizaciones de la UM y la UR: su valor en pesos a lo largo del tiempo.
 * Un monto en UM o UR se pasa a pesos con la cotización vigente en la fecha que importa
 * (la del pago, o la de hoy para mostrar una deuda). TODO(C-14)
 */

/** @typedef {import('./modelos.js').Cotizacion} Cotizacion */
/** @typedef {import('./modelos.js').Unidad} Unidad */

/**
 * Valor en pesos de una unidad en una fecha: la última cotización vigente desde ese día o antes.
 * @param {Cotizacion[]} cotizaciones
 * @param {Unidad} unidad
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {number | null} 1 para UYU; null si no hay cotización para esa fecha
 */
export function valorUnidad(cotizaciones, unidad, fecha) {
  if (unidad === "UYU") return 1;
  let vigente = null;
  for (const c of cotizaciones) {
    if (c.unidad === unidad && c.vigente_desde <= fecha && (!vigente || c.vigente_desde > vigente.vigente_desde)) vigente = c;
  }
  return vigente ? vigente.valor : null;
}

/**
 * Pasa una cantidad de una unidad a pesos, redondeado al centésimo.
 * @param {number} cantidad
 * @param {Unidad} unidad
 * @param {Cotizacion[]} cotizaciones
 * @param {string} fecha
 * @returns {number | null} null si no hay cotización
 */
export function aPesos(cantidad, unidad, cotizaciones, fecha) {
  const valor = valorUnidad(cotizaciones, unidad, fecha);
  return valor === null ? null : redondearPesos(cantidad * valor);
}

/**
 * @param {number} monto
 * @returns {number}
 */
export function redondearPesos(monto) {
  return Math.round(monto * 100) / 100;
}

/**
 * @param {Omit<Cotizacion, 'id'>} cotizacion
 * @returns {import('./modelos.js').Motivo[]}
 */
export function validarCotizacion(cotizacion) {
  const errores = [];
  if (!["UM", "UR"].includes(cotizacion.unidad)) errores.push({ codigo: "unidad", texto: "Elegí UM o UR." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cotizacion.vigente_desde ?? "")) errores.push({ codigo: "fecha", texto: "Escribí desde qué día vale." });
  if (!Number.isFinite(cotizacion.valor) || cotizacion.valor <= 0) errores.push({ codigo: "valor", texto: "Escribí un valor en pesos mayor a cero." });
  return errores;
}
