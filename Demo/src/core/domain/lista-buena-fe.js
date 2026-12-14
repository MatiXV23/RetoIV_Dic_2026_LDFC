/** Documentación presentada por el delegado y validación por el cuerpo neutral. */

/** @type {readonly ('cedula' | 'foto' | 'firma')[]} */
export const DOCUMENTOS_LISTA = ["cedula", "foto", "firma"];

/**
 * Una validación previa también acredita la entrega (compatibilidad con el historial).
 * @param {import('./modelos.js').Inscripcion} inscripcion
 * @param {'cedula' | 'foto' | 'firma'} documento
 * @returns {string | null}
 */
export function fechaDocumentoPresentado(inscripcion, documento) {
  return inscripcion.documentos_presentados?.[documento]?.fecha ?? inscripcion[`${documento}_validada_el`] ?? null;
}

/**
 * Documentos entregados y aún sin validar de las inscripciones activas en esa fecha.
 * No aprueba documentos faltantes ni cambia deudas, sanciones o la regla de habilitación.
 * @param {import('./modelos.js').Inscripcion[]} inscripciones  de un solo equipo y temporada
 * @param {string} fecha  día de revisión
 * @returns {{ inscripcion_id: string, documento: 'cedula' | 'foto' | 'firma' }[]}
 */
export function documentosParaValidar(inscripciones, fecha) {
  return inscripciones
    .filter((i) => !i.anulacion && i.fecha <= fecha && !(i.baja && i.baja.fecha <= fecha))
    .flatMap((i) => DOCUMENTOS_LISTA
      .filter((documento) => {
        const presentadaEl = fechaDocumentoPresentado(i, documento);
        return presentadaEl && presentadaEl <= fecha && !i[`${documento}_validada_el`];
      })
      .map((documento) => ({ inscripcion_id: i.id, documento })));
}
