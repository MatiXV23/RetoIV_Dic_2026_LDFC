/**
 * Topes de cupos especiales por equipo (reglamento, art. 13 a 19 y 23). Quien no tiene cupo es Libre y no tiene tope.
 *
 * - Primera: hasta 3; un equipo que recién se afilia suma uno.
 *   TODO(C-04): falta el recambio (art. 15 y 16: hasta 3 por temporada, 1 UM cada uno); la demo no da de baja jugadores.
 * - Oriundo: hasta 3, sin recambio: quien se fue sigue ocupando el lugar.
 * - Juvenil: sin tope si cumple 18 años en la temporada; si no, hasta 3 y sin recambio.
 *   TODO(C-04): la app no sabe si jugó en el Consejo Único Juvenil ese año; lo supone para quien no cumple 18.
 */

/** @typedef {import('./modelos.js').Cupo} Cupo */
/** @typedef {import('./modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('./modelos.js').Motivo} Motivo */
/** @typedef {Record<Cupo, { usados: number, tope: number }>} CuposEquipo */

const NOMBRES = /** @type {const} */ ({ primera: "Primera", oriundo: "Oriundo", juvenil: "Juvenil" });

/**
 * @param {string | null | undefined} fechaNacimiento
 * @param {number} anio  de la temporada
 * @returns {boolean} cumple 18 años ese año: entra como Juvenil sin ocupar lugar
 */
export function cumple18(fechaNacimiento, anio) {
  return !!fechaNacimiento && anio - Number(fechaNacimiento.slice(0, 4)) === 18;
}

/**
 * Lugares usados y tope de cada cupo en un equipo.
 * @param {Object} datos
 * @param {Pick<import('./modelos.js').Temporada, 'anio' | 'parametros'>} datos.temporada
 * @param {Pick<Inscripcion, 'jugador_id' | 'cupo' | 'baja' | 'anulacion'>[]} datos.inscripcionesEquipo
 * @param {(jugadorId: string) => string | null | undefined} datos.nacimientoDe
 * @param {boolean} datos.equipoNuevo  se afilió esta temporada (art. 17)
 * @returns {CuposEquipo}
 */
export function calcularCupos({ temporada, inscripcionesEquipo, nacimientoDe, equipoNuevo }) {
  const { anio, parametros: p } = temporada;
  const vigentes = inscripcionesEquipo.filter((i) => !i.anulacion);
  return {
    primera: {
      usados: vigentes.filter((i) => i.cupo === "primera" && !i.baja).length,
      tope: p.cupos_primera + (equipoNuevo ? p.cupos_primera_equipo_nuevo : 0),
    },
    oriundo: { usados: vigentes.filter((i) => i.cupo === "oriundo").length, tope: p.cupos_oriundo },
    juvenil: {
      usados: vigentes.filter((i) => i.cupo === "juvenil" && !cumple18(nacimientoDe(i.jugador_id), anio)).length,
      tope: p.cupos_juvenil,
    },
  };
}

/**
 * Valida que quede lugar en el cupo. Devuelve los errores (vacío si hay lugar o si es Libre).
 * @param {{ cupo: Cupo | null, cupos: CuposEquipo, fecha_nacimiento?: string | null, anio: number }} datos
 * @returns {Motivo[]}
 */
export function validarCupo({ cupo, cupos, fecha_nacimiento: fechaNacimiento, anio }) {
  if (!cupo || (cupo === "juvenil" && cumple18(fechaNacimiento, anio))) return [];
  const { usados, tope } = cupos[cupo];
  if (usados < tope) return [];
  const excepcion = cupo === "juvenil" ? " Solo se pueden sumar juveniles que cumplan 18 años en la temporada." : "";
  return [{ codigo: "cupo-completo", texto: `El equipo ya usó sus ${tope} lugares de ${NOMBRES[cupo]}.${excepcion}` }];
}
