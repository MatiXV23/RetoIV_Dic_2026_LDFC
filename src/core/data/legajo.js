/**
 * Escrituras del legajo del partido: planillas de jugadores y formulario arbitral.
 * Al cargar el formulario se actualiza el resultado y se generan las sanciones automáticas
 * con la regla de dominio (incluida la multa al equipo por rojas acumuladas).
 */

import { sancionesAutomaticas } from "../domain/sanciones.js";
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
 * @param {string} datos.partidoId
 * @param {string} datos.equipoTemporadaId
 * @param {string[]} datos.firmaron  ids de Inscripcion
 * @param {string} datos.tecnico
 * @param {string} datos.ayudante
 * @param {string} datos.delegado
 * @param {string} usuarioId
 * @returns {Promise<PlanillaPartido>}
 */
export async function guardarPlanilla(datos, usuarioId) {
  const planillas = await listar("planillas");
  const existente = planillas.find((p) => p.partidoId === datos.partidoId && p.equipoTemporadaId === datos.equipoTemporadaId);
  const ahora = new Date().toISOString();
  if (!existente) {
    return crear("planillas", { ...datos, cargadaPor: usuarioId, cargadaEl: ahora });
  }
  const { versiones = [], id, ...anterior } = existente;
  return actualizar("planillas", id, {
    ...datos,
    cargadaPor: usuarioId,
    cargadaEl: ahora,
    versiones: [...versiones, anterior],
  });
}

/**
 * Carga el formulario arbitral de un partido (una sola vez).
 * - Calcula el resultado con los goles y deja el partido como jugado.
 * - Genera las sanciones automáticas (rojas, acumulación de amarillas y multa por rojas).
 * @param {Object} datos
 * @param {string} datos.partidoId
 * @param {[string, string, string]} datos.terna
 * @param {string} datos.observaciones
 * @param {EventoPartido[]} datos.eventos
 * @param {string} usuarioId
 * @returns {Promise<{ ok: true, formulario: FormularioArbitral, sanciones: Sancion[] } | { ok: false, error: string }>}
 */
export async function guardarFormulario(datos, usuarioId) {
  const [partidos, fechas, torneos, temporadas, formularios] = await Promise.all([
    listar("partidos"),
    listar("fechas"),
    listar("torneos"),
    listar("temporadas"),
    listar("formularios"),
  ]);
  const partido = partidos.find((p) => p.id === datos.partidoId);
  if (!partido || partido.anulacion) return { ok: false, error: "No encontramos el partido." };
  if (!partido.dia) return { ok: false, error: "El partido todavía no tiene día. Programalo antes de cargar el formulario." };
  if (formularios.some((f) => f.partidoId === partido.id)) {
    return { ok: false, error: "Este partido ya tiene el formulario arbitral cargado." };
  }

  const fecha = fechas.find((f) => f.id === partido.fechaId);
  const torneo = torneos.find((t) => t.id === fecha?.torneoId);
  const temporada = temporadas.find((t) => t.id === torneo?.temporadaId);
  if (!temporada) return { ok: false, error: "No encontramos la temporada del partido." };

  // Eventos previos de la misma competencia (la Liguilla cuenta aparte), en orden cronológico:
  // los de los formularios de partidos anteriores o del mismo día.
  const esLiguilla = torneo?.tipo === "liguilla";
  const torneosCompetencia = new Set(
    torneos.filter((t) => t.temporadaId === temporada.id && (t.tipo === "liguilla") === esLiguilla).map((t) => t.id),
  );
  const fechasCompetencia = new Set(fechas.filter((f) => torneosCompetencia.has(f.torneoId)).map((f) => f.id));
  const diaPorPartido = new Map(partidos.filter((p) => fechasCompetencia.has(p.fechaId)).map((p) => [p.id, p.dia]));
  const eventosPrevios = formularios
    .filter((f) => diaPorPartido.has(f.partidoId) && (diaPorPartido.get(f.partidoId) ?? "") <= partido.dia)
    .sort((a, b) => (diaPorPartido.get(a.partidoId) ?? "").localeCompare(diaPorPartido.get(b.partidoId) ?? "") || a.cargadoEl.localeCompare(b.cargadoEl))
    .flatMap((f) => f.eventos);

  const formulario = await crear("formularios", {
    partidoId: partido.id,
    terna: datos.terna,
    observaciones: datos.observaciones,
    eventos: datos.eventos,
    cargadoPor: usuarioId,
    cargadoEl: new Date().toISOString(),
  });

  const goles = (/** @type {string} */ et) => datos.eventos.filter((e) => e.tipo === "gol" && e.equipoTemporadaId === et).length;
  await actualizar("partidos", partido.id, {
    golesLocal: goles(partido.localId),
    golesVisitante: goles(partido.visitanteId),
    estado: "jugado",
  });

  const sanciones = [];
  for (const borrador of sancionesAutomaticas({ temporada, partido, eventos: datos.eventos, eventosPrevios, esLiguilla })) {
    sanciones.push(await crearSancion(borrador));
  }
  return { ok: true, formulario, sanciones };
}
