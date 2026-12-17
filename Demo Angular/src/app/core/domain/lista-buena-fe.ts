/** Documentación presentada por el delegado y validación por el cuerpo neutral. */

import type { Inscripcion, TipoDocumentoInscripcion } from './modelos';

export const DOCUMENTOS_LISTA: readonly TipoDocumentoInscripcion[] = ['cedula', 'foto', 'firma'];

export interface DocumentoPendienteValidacion {
  inscripcion_id: string;
  documento: TipoDocumentoInscripcion;
}

/**
 * Una validación previa también acredita la entrega (compatibilidad con el historial).
 */
export function fechaDocumentoPresentado(inscripcion: Inscripcion, documento: TipoDocumentoInscripcion): string | null {
  return inscripcion.documentos_presentados?.[documento]?.fecha ?? inscripcion[`${documento}_validada_el`] ?? null;
}

/**
 * Documentos entregados y aún sin validar de las inscripciones activas en esa fecha.
 * No aprueba documentos faltantes ni cambia deudas, sanciones o la regla de habilitación.
 * @param inscripciones de un solo equipo y temporada
 * @param fecha día de revisión
 */
export function documentosParaValidar(
  inscripciones: readonly Inscripcion[],
  fecha: string,
): DocumentoPendienteValidacion[] {
  return inscripciones
    .filter((i) => !i.anulacion && i.fecha <= fecha && !(i.baja && i.baja.fecha <= fecha))
    .flatMap((i) =>
      DOCUMENTOS_LISTA.filter((documento) => {
        const presentadaEl = fechaDocumentoPresentado(i, documento);
        return Boolean(presentadaEl && presentadaEl <= fecha && !i[`${documento}_validada_el`]);
      }).map((documento) => ({ inscripcion_id: i.id, documento })),
    );
}
