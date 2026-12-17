/**
 * Repositorio de temporadas y sus ruedas (Apertura, Clausura, Liguilla o las que se definan cada año).
 * También guarda qué temporada se está viendo: por defecto, la actual.
 */

import { signal } from '@angular/core';
import type { Motivo, Temporada, Torneo } from '../domain/modelos';
import { validarTemporadaNueva } from '../domain/parametros-temporada';
import { actualizar, crear, listar, obtener } from './almacen';

/** De la más nueva a la más vieja. */
export async function listarTemporadas(): Promise<Temporada[]> {
  const temporadas = await listar('temporadas');
  return temporadas.sort((a, b) => b.anio - a.anio);
}

/** La temporada en curso: la que contiene la fecha dada o, si ninguna, la más nueva. */
export async function temporadaActual(hoy: string): Promise<Temporada> {
  const temporadas = await listarTemporadas();
  return temporadas.find((t) => t.inicio <= hoy && hoy <= t.fin) ?? temporadas[0];
}

/** La temporada elegida para ver. Vive en memoria: al recargar la página vuelve a la actual. */
export const temporadaVistaSignal = signal<string | null>(null);

/** Cambia la temporada que se está viendo; `null` para volver a la actual. */
export function verTemporada(id: string | null): void {
  temporadaVistaSignal.set(id);
}

/**
 * La temporada que se está viendo en Fixture, Listas, Tabla, Equipos y Temporada.
 * Las anteriores a la actual son solo para consultar.
 */
export async function temporadaEnVista(
  hoy: string,
): Promise<{ temporada: Temporada; esActual: boolean; soloConsulta: boolean }> {
  const actual = await temporadaActual(hoy);
  const enVistaId = temporadaVistaSignal();
  const temporada = (await listarTemporadas()).find((t) => t.id === enVistaId) ?? actual;
  return { temporada, esActual: temporada.id === actual.id, soloConsulta: temporada.anio < actual.anio };
}

export function obtenerTemporada(id: string): Promise<Temporada | null> {
  return obtener('temporadas', id);
}

/** En orden. */
export async function listarTorneos(temporadaId: string): Promise<Torneo[]> {
  const torneos = await listar('torneos');
  return torneos.filter((t) => t.temporada_id === temporadaId && !t.anulacion).sort((a, b) => a.orden - b.orden);
}

/** Cambia fechas clave o parámetros de una temporada (los gestiona el cuerpo neutral). */
export function actualizarTemporada(id: string, cambios: Partial<Omit<Temporada, 'id'>>): Promise<Temporada> {
  return actualizar('temporadas', id, cambios);
}

/** Crea una temporada sin ruedas, con los parámetros de otra. Los equipos empiezan sin confirmar. */
export async function crearTemporada(
  datos: Omit<Temporada, 'id' | 'nombre' | 'parametros'>,
  base: Temporada,
  { conEquipos }: { conEquipos: boolean },
): Promise<{ ok: true; temporada: Temporada } | { ok: false; errores: Motivo[] }> {
  const errores = validarTemporadaNueva(datos, await listarTemporadas());
  if (errores.length) return { ok: false, errores };
  const temporada = await crear('temporadas', {
    ...datos,
    nombre: `Temporada ${datos.anio}`,
    parametros: base.parametros,
  });
  if (conEquipos) {
    const equipos = (await listar('equiposTemporada')).filter((et) => et.temporada_id === base.id && !et.baja);
    for (const { equipo_id: equipoId, estado } of equipos) {
      await crear('equiposTemporada', {
        equipo_id: equipoId,
        temporada_id: temporada.id,
        confirmado: false,
        estado,
        baja: null,
      });
    }
  }
  return { ok: true, temporada };
}
