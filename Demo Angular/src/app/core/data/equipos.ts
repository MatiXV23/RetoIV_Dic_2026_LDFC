/** Repositorio de equipos (datos permanentes) y de su participación en cada temporada. */

import { validarEquipo } from '../domain/equipos';
import type { Equipo, EquipoTemporada, EstadoEquipoTemporada, Motivo } from '../domain/modelos';
import { actualizar, crear, listar, obtener } from './almacen';

/** Un equipo en una temporada, con sus datos permanentes. */
export type EquipoEnTemporada = EquipoTemporada & { equipo: Equipo };

/** Por nombre. */
export async function listarEquipos(): Promise<Equipo[]> {
  const equipos = await listar('equipos');
  return equipos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function obtenerEquipo(id: string): Promise<Equipo | null> {
  return obtener('equipos', id);
}

/**
 * Los equipos que participan en una temporada, incluidos los que se dieron de baja (`baja`): hacen falta para
 * mostrar lo que ya jugaron.
 */
export async function equiposDeTemporada(temporadaId: string): Promise<EquipoEnTemporada[]> {
  const [participaciones, equipos] = await Promise.all([listar('equiposTemporada'), listar('equipos')]);
  const porId = new Map(equipos.map((e) => [e.id, e]));
  return participaciones
    .filter((et) => et.temporada_id === temporadaId)
    .map((et) => ({ ...et, equipo: porId.get(et.equipo_id)! }))
    .sort((a, b) => a.equipo.nombre.localeCompare(b.equipo.nombre, 'es'));
}

/** Crea un equipo (si no trae id) o cambia sus datos permanentes. */
export async function guardarEquipo({
  id,
  nombre,
  iniciales,
}: {
  id?: string;
  nombre: string;
  iniciales: string;
}): Promise<{ ok: true; equipo: Equipo } | { ok: false; errores: Motivo[] }> {
  const errores = validarEquipo({ nombre, iniciales }, (await listar('equipos')).filter((e) => e.id !== id));
  if (errores.length) return { ok: false, errores };
  const datos = { nombre: nombre.trim(), iniciales: iniciales.trim().toUpperCase() };
  return {
    ok: true,
    equipo: id ? await actualizar('equipos', id, datos) : await crear('equipos', { ...datos, escudo: null }),
  };
}

/** Suma un equipo a una temporada. */
export async function sumarEquipoATemporada(
  equipoId: string,
  temporadaId: string,
  estado: EstadoEquipoTemporada,
): Promise<EquipoTemporada> {
  const existente = (await listar('equiposTemporada')).find(
    (et) => et.equipo_id === equipoId && et.temporada_id === temporadaId,
  );
  return (
    existente ??
    crear('equiposTemporada', { equipo_id: equipoId, temporada_id: temporadaId, confirmado: false, estado, baja: null })
  );
}

/**
 * Da de baja a un equipo en una temporada. Nada se borra: quedan sus partidos, su lista, sus sanciones y su deuda.
 * TODO(C-28): falta saber qué pasa con los partidos que le quedan; se quitan o se cambian a mano en Temporada.
 */
export function darDeBajaEquipo(
  id: string,
  baja: { motivo: string; responsable: string },
): Promise<EquipoTemporada> {
  return actualizar('equiposTemporada', id, { baja: { ...baja, fecha: new Date().toISOString() } });
}

/** Vuelve a sumar a un equipo que estaba de baja. La baja queda en su historial. */
export async function reincorporarEquipo(id: string): Promise<EquipoTemporada | null> {
  const et = await obtener('equiposTemporada', id);
  if (!et?.baja) return et;
  return actualizar('equiposTemporada', id, {
    baja: null,
    bajas_anteriores: [...(et.bajas_anteriores ?? []), et.baja],
  });
}

/** Cambia la participación de un equipo en una temporada (estado, confirmación). */
export function actualizarEquipoTemporada(
  id: string,
  cambios: Partial<Omit<EquipoTemporada, 'id'>>,
): Promise<EquipoTemporada> {
  return actualizar('equiposTemporada', id, cambios);
}
