/** Repositorio del sitio público: lo único que se consulta sin sesión. Nada de listas, habilitaciones ni deudas. */

import { armarFixturePublico } from "../domain/fixture-publico.js";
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
