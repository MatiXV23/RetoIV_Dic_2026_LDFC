/** Repositorio de fechas, partidos y su legajo (planillas de jugadores y formulario arbitral). */

import type { Fecha, FormularioArbitral, Partido, PlanillaPartido } from '../domain/modelos';
import { listar, obtener } from './almacen';

/** Las fechas y los partidos que se quitaron del fixture (anulados) no aparecen. */
export async function listarFechas(torneoIds: string[]): Promise<Fecha[]> {
  const fechas = await listar('fechas');
  return fechas.filter((f) => torneoIds.includes(f.torneo_id) && !f.anulacion);
}

/** Partidos de una o varias fechas. */
export async function partidosDeFechas(fechaIds: string[]): Promise<Partido[]> {
  const partidos = await listar('partidos');
  return partidos.filter((p) => fechaIds.includes(p.fecha_id) && !p.anulacion);
}

export async function obtenerPartido(id: string): Promise<Partido | null> {
  const partido = await obtener('partidos', id);
  return partido?.anulacion ? null : partido;
}

/** Planillas de jugadores de un partido (una por equipo). */
export async function planillasDePartido(partidoId: string): Promise<PlanillaPartido[]> {
  const planillas = await listar('planillas');
  return planillas.filter((p) => p.partido_id === partidoId);
}

export async function formularioDePartido(partidoId: string): Promise<FormularioArbitral | null> {
  const formularios = await listar('formularios');
  return formularios.find((f) => f.partido_id === partidoId) ?? null;
}
