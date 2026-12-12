/**
 * Escrituras del legajo del partido: planillas de jugadores y formulario arbitral.
 * Al cargar el formulario se actualiza el resultado y se guardan las sanciones: las sugiere la regla de dominio
 * (incluida la multa al equipo por expulsados) y el cuerpo neutral las revisa antes de guardar.
 */

import { sancionesAutomaticas, validarSancionesRevisadas } from "../domain/sanciones.js";
import { actualizar, crear, listar } from "./almacen.js";
import { crearSancion } from "./sanciones.js";

/** @typedef {import('../domain/modelos.js').PlanillaPartido} PlanillaPartido */
/** @typedef {import('../domain/modelos.js').FormularioArbitral} FormularioArbitral */
/** @typedef {import('../domain/modelos.js').EventoPartido} EventoPartido */
/** @typedef {import('../domain/modelos.js').Sancion} Sancion */

/**
 * Guarda la planilla de jugadores de un equipo en un partido. Si ya existía, la corrige y guarda la
 * versión anterior en `versiones` (nada se borra). TODO(C-13)
 * @param {Object} datos
 * @param {string} datos.partido_id
 * @param {string} datos.equipo_temporada_id
 * @param {string[]} datos.firmaron  ids de Inscripcion
 * @param {string} datos.tecnico
 * @param {string} datos.ayudante
 * @param {string} datos.delegado
 * @param {string} usuarioId
 * @returns {Promise<PlanillaPartido>}
 */
export async function guardarPlanilla(datos, usuarioId) {
  const planillas = await listar("planillas");
  const existente = planillas.find((p) => p.partido_id === datos.partido_id && p.equipo_temporada_id === datos.equipo_temporada_id);
  const ahora = new Date().toISOString();
  if (!existente) {
    return crear("planillas", { ...datos, cargada_por: usuarioId, cargada_el: ahora });
  }
  const { versiones = [], id, ...anterior } = existente;
  return actualizar("planillas", id, {
    ...datos,
    cargada_por: usuarioId,
    cargada_el: ahora,
    versiones: [...versiones, anterior],
  });
}

/**
 * Lo que hace falta para calcular las sanciones de un formulario: el partido, su temporada y los eventos previos de
 * la misma competencia (la Liguilla cuenta aparte), en orden cronológico.
 * @param {string} partidoId
 */
async function contextoDelFormulario(partidoId) {
  const [partidos, fechas, torneos, temporadas, formularios] = await Promise.all([
    listar("partidos"),
    listar("fechas"),
    listar("torneos"),
    listar("temporadas"),
    listar("formularios"),
  ]);
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido || partido.anulacion) return { error: "No encontramos el partido." };
  if (!partido.dia) return { error: "El partido todavía no tiene día. Programalo antes de cargar el formulario." };
  if (formularios.some((f) => f.partido_id === partido.id)) return { error: "Este partido ya tiene el formulario arbitral cargado." };

  const fecha = fechas.find((f) => f.id === partido.fecha_id);
  const torneo = torneos.find((t) => t.id === fecha?.torneo_id);
  const temporada = temporadas.find((t) => t.id === torneo?.temporada_id);
  if (!temporada) return { error: "No encontramos la temporada del partido." };

  // Los eventos de los formularios de partidos anteriores o del mismo día.
  const esLiguilla = torneo?.tipo === "liguilla";
  const torneosCompetencia = new Set(
    torneos.filter((t) => t.temporada_id === temporada.id && (t.tipo === "liguilla") === esLiguilla).map((t) => t.id),
  );
  const fechasCompetencia = new Set(fechas.filter((f) => torneosCompetencia.has(f.torneo_id)).map((f) => f.id));
  const diaPorPartido = new Map(partidos.filter((p) => fechasCompetencia.has(p.fecha_id)).map((p) => [p.id, p.dia]));
  const eventosPrevios = formularios
    .filter((f) => diaPorPartido.has(f.partido_id) && (diaPorPartido.get(f.partido_id) ?? "") <= partido.dia)
    .sort((a, b) => (diaPorPartido.get(a.partido_id) ?? "").localeCompare(diaPorPartido.get(b.partido_id) ?? "") || a.cargado_el.localeCompare(b.cargado_el))
    .flatMap((f) => f.eventos);
  return { partido, temporada, esLiguilla, eventosPrevios };
}

/**
 * Las sanciones que sugiere el estatuto para un formulario, antes de guardarlo, para que el cuerpo neutral las revise:
 * suspensiones por roja y por acumulación de amarillas, y multa al equipo por expulsados.
 * @param {string} partidoId
 * @param {EventoPartido[]} eventos
 * @returns {Promise<{ ok: true, sanciones: Omit<Sancion, 'id' | 'cargo_id'>[] } | { ok: false, error: string }>}
 */
export async function sancionesSugeridas(partidoId, eventos) {
  const ctx = await contextoDelFormulario(partidoId);
  if ("error" in ctx) return { ok: false, error: /** @type {string} */ (ctx.error) };
  return { ok: true, sanciones: sancionesAutomaticas({ ...ctx, eventos }) };
}

/**
 * Carga el formulario arbitral de un partido (una sola vez).
 * - Calcula el resultado con los goles y deja el partido como jugado.
 * - Guarda las sanciones que revisó el cuerpo neutral o, si no vienen, las que sugiere el estatuto (rojas,
 * acumulación de amarillas y multa por expulsados).
 * @param {Object} datos
 * @param {string} datos.partido_id
 * @param {[string, string, string]} datos.terna
 * @param {string} datos.observaciones
 * @param {EventoPartido[]} datos.eventos
 * @param {Omit<Sancion, 'id' | 'cargo_id'>[]} [datos.sanciones]  las sugeridas, ya revisadas por el cuerpo neutral
 * @param {string} usuarioId
 * @returns {Promise<{ ok: true, formulario: FormularioArbitral, sanciones: Sancion[] } | { ok: false, error: string }>}
 */
export async function guardarFormulario(datos, usuarioId) {
  const ctx = await contextoDelFormulario(datos.partido_id);
  if ("error" in ctx) return { ok: false, error: /** @type {string} */ (ctx.error) };
  const { partido } = ctx;
  // Las que revisó el cuerpo neutral; si no vienen, las que sugiere el estatuto.
  const borradores = datos.sanciones ?? sancionesAutomaticas({ ...ctx, eventos: datos.eventos });
  const errores = validarSancionesRevisadas(borradores);
  if (errores.length) return { ok: false, error: errores.map((e) => e.texto).join(" ") };

  const formulario = await crear("formularios", {
    partido_id: partido.id,
    terna: datos.terna,
    observaciones: datos.observaciones,
    eventos: datos.eventos,
    cargado_por: usuarioId,
    cargado_el: new Date().toISOString(),
  });

  const goles = (/** @type {string} */ et) => datos.eventos.filter((e) => e.tipo === "gol" && e.equipo_temporada_id === et).length;
  await actualizar("partidos", partido.id, {
    goles_local: goles(partido.local_id),
    goles_visitante: goles(partido.visitante_id),
    estado: "jugado",
  });

  const sanciones = [];
  for (const borrador of borradores) {
    sanciones.push(await crearSancion(borrador));
  }
  return { ok: true, formulario, sanciones };
}
