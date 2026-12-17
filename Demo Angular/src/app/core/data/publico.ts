/** Repositorio del sitio público: lo único que se consulta sin sesión. Nada de listas, habilitaciones ni deudas. */

import { armarFixturePublico, type FixturePublico } from '../domain/fixture-publico';
import type { Equipo } from '../domain/modelos';
import { calcularGoleadores, calcularTabla, type FilaTabla } from '../domain/tabla-posiciones';
import { listar } from './almacen';
import { listarCanchas } from './canchas';
import { equiposDeTemporada } from './equipos';
import { listarFechas, partidosDeFechas } from './partidos';
import { listarTorneos } from './temporadas';

export type FilaTablaPublica = FilaTabla & { equipo: Equipo | null };

export interface GoleadorPublico {
  nombre: string;
  equipo: Equipo | null;
  goles: number;
}

export interface TablaPublica {
  posiciones: FilaTablaPublica[];
  goleadores: GoleadorPublico[];
  jugados: number;
}

export async function fixturePublico(temporadaId: string): Promise<FixturePublico> {
  const torneos = await listarTorneos(temporadaId);
  const fechas = await listarFechas(torneos.map((t) => t.id));
  const [partidos, equipos, canchas] = await Promise.all([
    partidosDeFechas(fechas.map((f) => f.id)),
    equiposDeTemporada(temporadaId),
    listarCanchas(),
  ]);
  return armarFixturePublico({ torneos, fechas, partidos, equipos, canchas });
}

/**
 * Tabla de posiciones y goleadores de la temporada para el sitio público (PUB-02). Solo lo que ya es público:
 * equipo, puntos y, de cada goleador, su nombre y sus goles.
 */
export async function tablaPublica(temporadaId: string, cuantosGoleadores = 10): Promise<TablaPublica> {
  const torneos = await listarTorneos(temporadaId);
  const ruedas = new Set(torneos.filter((t) => t.tipo === 'rueda').map((t) => t.id));
  const fechas = (await listarFechas(torneos.map((t) => t.id))).filter((f) => ruedas.has(f.torneo_id));
  const [partidos, equipos, temporadas, formularios, jugadores] = await Promise.all([
    partidosDeFechas(fechas.map((f) => f.id)),
    equiposDeTemporada(temporadaId),
    listar('temporadas'),
    listar('formularios'),
    listar('jugadores'),
  ]);
  const temporada = temporadas.find((t) => t.id === temporadaId);
  if (!temporada) return { posiciones: [], goleadores: [], jugados: 0 };
  const equipoPorEt = new Map(equipos.map((et) => [et.id, et.equipo]));
  const posiciones: FilaTablaPublica[] = calcularTabla(
    equipos.filter((et) => !et.baja).map((et) => et.id),
    partidos,
    temporada.parametros,
  ).map((f) => ({ ...f, equipo: equipoPorEt.get(f.equipo_temporada_id) ?? null }));

  const jugados = new Set(partidos.filter((p) => p.estado === 'jugado').map((p) => p.id));
  const eventos = formularios.filter((f) => jugados.has(f.partido_id)).flatMap((f) => f.eventos);
  const jugadorPorId = new Map(jugadores.map((j) => [j.id, j]));
  const goleadores: GoleadorPublico[] = calcularGoleadores(eventos)
    .slice(0, cuantosGoleadores)
    .map((g) => {
      const j = jugadorPorId.get(g.jugador_id);
      return {
        nombre: j ? `${j.nombre} ${j.apellido}` : '—',
        equipo: equipoPorEt.get(g.equipo_temporada_id) ?? null,
        goles: g.goles,
      };
    });
  return { posiciones, goleadores, jugados: jugados.size };
}
