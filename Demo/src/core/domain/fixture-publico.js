/**
 * Lo que cualquiera puede ver del fixture sin entrar a la app: equipos, día, hora, cancha y resultado.
 * Copia campo por campo, así un dato nuevo del partido o del equipo no se publica sin querer.
 */

/** @typedef {Pick<import('./modelos.js').Equipo, 'nombre' | 'iniciales' | 'escudo'>} EquipoPublico */
/**
 * @typedef {Object} PartidoPublico
 * @property {EquipoPublico} local
 * @property {EquipoPublico} visitante
 * @property {import('./modelos.js').EstadoPartido} estado
 * @property {string | null} dia
 * @property {string | null} hora
 * @property {string | null} cancha
 * @property {{ local: number, visitante: number } | null} resultado  solo si se jugó
 */
/** @typedef {{ id: string, rueda: string, numero: number, dia: string | null, partidos: PartidoPublico[] }} FechaPublica */
/**
 * @typedef {Object} FixturePublico
 * @property {{ id: string, nombre: string, fechas: FechaPublica[] }[]} ruedas  solo las que tienen partidos, en orden
 * @property {FechaPublica | null} proxima  la primera con partidos por jugar
 * @property {FechaPublica | null} ultima  la última con resultados
 */

/**
 * @param {Object} datos
 * @param {import('./modelos.js').Torneo[]} datos.torneos
 * @param {import('./modelos.js').Fecha[]} datos.fechas
 * @param {import('./modelos.js').Partido[]} datos.partidos
 * @param {{ id: string, equipo: import('./modelos.js').Equipo }[]} datos.equipos  los de la temporada
 * @param {import('./modelos.js').Cancha[]} datos.canchas
 * @returns {FixturePublico}
 */
export function armarFixturePublico({ torneos, fechas, partidos, equipos, canchas }) {
  const equipoDe = new Map(equipos.map(({ id, equipo: { nombre, iniciales, escudo } }) => [id, { nombre, iniciales, escudo }]));
  const nombreCancha = new Map(canchas.map((c) => [c.id, c.nombre]));

  /** @param {import('./modelos.js').Partido} p @returns {PartidoPublico[]} */
  const publicar = (p) => {
    const local = equipoDe.get(p.local_id);
    const visitante = equipoDe.get(p.visitante_id);
    if (!local || !visitante) return [];
    const conDia = p.estado === "jugado" || p.estado === "programado";
    return [
      {
        local,
        visitante,
        estado: p.estado,
        dia: conDia ? p.dia : null,
        hora: conDia ? p.hora_inicio : null,
        cancha: conDia ? (nombreCancha.get(p.cancha_id ?? "") ?? null) : null,
        resultado: p.estado === "jugado" ? { local: p.goles_local ?? 0, visitante: p.goles_visitante ?? 0 } : null,
      },
    ];
  };

  const ruedas = [...torneos]
    .sort((a, b) => a.orden - b.orden)
    .map((t) => ({
      id: t.id,
      nombre: t.nombre,
      fechas: fechas
        .filter((f) => f.torneo_id === t.id)
        .sort((a, b) => a.numero - b.numero)
        .map((f) => ({ id: f.id, rueda: t.nombre, numero: f.numero, dia: f.dia, partidos: partidos.filter((p) => p.fecha_id === f.id).flatMap(publicar) }))
        .filter((f) => f.partidos.length),
    }))
    .filter((r) => r.fechas.length);

  const todas = ruedas.flatMap((r) => r.fechas);
  return {
    ruedas,
    proxima: todas.find((f) => f.partidos.some((p) => p.estado === "programado" || p.estado === "sin-programar")) ?? null,
    ultima: todas.findLast((f) => f.partidos.some((p) => p.resultado)) ?? null,
  };
}
