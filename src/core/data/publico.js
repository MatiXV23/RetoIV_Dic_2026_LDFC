/** Repositorio del sitio público: lo único que se consulta sin sesión. Nada de listas, habilitaciones ni deudas. */

import { armarFixturePublico } from "../domain/fixture-publico.js";
import { calcularGoleadores, calcularTabla } from "../domain/tabla-posiciones.js";
import { listar } from "./almacen.js";
import { listarCanchas } from "./canchas.js";
import { equiposDeTemporada } from "./equipos.js";
import { listarFechas, partidosDeFechas } from "./partidos.js";
import { listarTorneos } from "./temporadas.js";

/**
 * @param {string} temporadaId
 * @returns {Promise<import('../domain/fixture-publico.js').FixturePublico>}
 */
export async function fixturePublico(temporadaId) {
  const torneos = await listarTorneos(temporadaId);
  const fechas = await listarFechas(torneos.map((t) => t.id));
  const [partidos, equipos, canchas] = await Promise.all([partidosDeFechas(fechas.map((f) => f.id)), equiposDeTemporada(temporadaId), listarCanchas()]);
  return armarFixturePublico({ torneos, fechas, partidos, equipos, canchas });
}

/**
 * Tabla de posiciones y goleadores de la temporada para el sitio público (PUB-02). Solo lo que ya es público:
 * equipo, puntos y, de cada goleador, su nombre y sus goles.
 * @param {string} temporadaId
 * @param {number} [cuantosGoleadores]
 */
export async function tablaPublica(temporadaId, cuantosGoleadores = 10) {
  const torneos = await listarTorneos(temporadaId);
  const ruedas = new Set(torneos.filter((t) => t.tipo === "rueda").map((t) => t.id));
  const fechas = (await listarFechas(torneos.map((t) => t.id))).filter((f) => ruedas.has(f.torneo_id));
  const [partidos, equipos, temporadas, formularios, jugadores] = await Promise.all([
    partidosDeFechas(fechas.map((f) => f.id)),
    equiposDeTemporada(temporadaId),
    listar("temporadas"),
    listar("formularios"),
    listar("jugadores"),
  ]);
  const temporada = temporadas.find((t) => t.id === temporadaId);
  if (!temporada) return { posiciones: [], goleadores: [], jugados: 0 };
  const equipoPorEt = new Map(equipos.map((et) => [et.id, et.equipo]));
  const posiciones = calcularTabla(
    equipos.filter((et) => !et.baja).map((et) => et.id),
    partidos,
    temporada.parametros,
  ).map((f) => ({ ...f, equipo: equipoPorEt.get(f.equipo_temporada_id) ?? null }));

  const jugados = new Set(partidos.filter((p) => p.estado === "jugado").map((p) => p.id));
  const eventos = formularios.filter((f) => jugados.has(f.partido_id)).flatMap((f) => f.eventos);
  const jugadorPorId = new Map(jugadores.map((j) => [j.id, j]));
  const goleadores = calcularGoleadores(eventos)
    .slice(0, cuantosGoleadores)
    .map((g) => {
      const j = jugadorPorId.get(g.jugador_id);
      return { nombre: j ? `${j.nombre} ${j.apellido}` : "—", equipo: equipoPorEt.get(g.equipo_temporada_id) ?? null, goles: g.goles };
    });
  return { posiciones, goleadores, jugados: jugados.size };
}
