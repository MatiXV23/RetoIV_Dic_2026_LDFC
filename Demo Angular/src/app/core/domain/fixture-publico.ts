/**
 * Lo que cualquiera puede ver del fixture sin entrar a la app: equipos, día, hora, cancha y resultado.
 * Copia campo por campo, así un dato nuevo del partido o del equipo no se publica sin querer.
 */

import type { Cancha, Equipo, EstadoPartido, Fecha, Partido, Torneo } from './modelos';

export type EquipoPublico = Pick<Equipo, 'nombre' | 'iniciales' | 'escudo'>;

export interface ResultadoPublico {
  local: number;
  visitante: number;
}

export interface PartidoPublico {
  local: EquipoPublico;
  visitante: EquipoPublico;
  estado: EstadoPartido;
  dia: string | null;
  hora: string | null;
  cancha: string | null;
  /** Solo si se jugó. */
  resultado: ResultadoPublico | null;
}

export interface FechaPublica {
  id: string;
  rueda: string;
  numero: number;
  dia: string | null;
  partidos: PartidoPublico[];
}

export interface RuedaPublica {
  id: string;
  nombre: string;
  fechas: FechaPublica[];
}

export interface FixturePublico {
  /** Solo las que tienen partidos, en orden. */
  ruedas: RuedaPublica[];
  /** La primera con partidos por jugar. */
  proxima: FechaPublica | null;
  /** La última con resultados. */
  ultima: FechaPublica | null;
}

export interface DatosFixturePublico {
  torneos: readonly Torneo[];
  fechas: readonly Fecha[];
  partidos: readonly Partido[];
  /** Los de la temporada. */
  equipos: readonly { id: string; equipo: Equipo }[];
  canchas: readonly Cancha[];
}

export function armarFixturePublico({
  torneos,
  fechas,
  partidos,
  equipos,
  canchas,
}: DatosFixturePublico): FixturePublico {
  const equipoDe = new Map<string, EquipoPublico>(
    equipos.map(({ id, equipo: { nombre, iniciales, escudo } }) => [id, { nombre, iniciales, escudo }]),
  );
  const nombreCancha = new Map<string, string>(canchas.map((c) => [c.id, c.nombre]));

  const publicar = (p: Partido): PartidoPublico[] => {
    const local = equipoDe.get(p.local_id);
    const visitante = equipoDe.get(p.visitante_id);
    if (!local || !visitante) return [];
    const conDia = p.estado === 'jugado' || p.estado === 'programado';
    return [
      {
        local,
        visitante,
        estado: p.estado,
        dia: conDia ? p.dia : null,
        hora: conDia ? p.hora_inicio : null,
        cancha: conDia ? (nombreCancha.get(p.cancha_id ?? '') ?? null) : null,
        resultado: p.estado === 'jugado' ? { local: p.goles_local ?? 0, visitante: p.goles_visitante ?? 0 } : null,
      },
    ];
  };

  const ruedas: RuedaPublica[] = [...torneos]
    .sort((a, b) => a.orden - b.orden)
    .map((t) => ({
      id: t.id,
      nombre: t.nombre,
      fechas: fechas
        .filter((f) => f.torneo_id === t.id)
        .sort((a, b) => a.numero - b.numero)
        .map((f) => ({
          id: f.id,
          rueda: t.nombre,
          numero: f.numero,
          dia: f.dia,
          partidos: partidos.filter((p) => p.fecha_id === f.id).flatMap(publicar),
        }))
        .filter((f) => f.partidos.length),
    }))
    .filter((r) => r.fechas.length);

  const todas = ruedas.flatMap((r) => r.fechas);
  return {
    ruedas,
    proxima: todas.find((f) => f.partidos.some((p) => p.estado === 'programado' || p.estado === 'sin-programar')) ?? null,
    ultima: [...todas].reverse().find((f) => f.partidos.some((p) => p.resultado)) ?? null,
  };
}
