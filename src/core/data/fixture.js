/**
 * Escrituras del fixture: alta, edición y baja de ruedas, fechas y partidos; programación y suspensiones.
 * Nada se borra: lo que se quita queda anulado, con responsable y fecha, y deja de aparecer en las lecturas.
 */

import { fechasDePlantilla, impedimentoParaQuitar, validarFecha, validarPartido, validarRueda } from "../domain/armado-fixture.js";
import { validarProgramacion } from "../domain/programacion.js";
import { actualizar, anular, crear, crearVarios, listar } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Partido} Partido */
/** @typedef {import('../domain/modelos.js').Motivo} Motivo */
/** @typedef {import('../domain/modelos.js').Torneo} Torneo */
/** @typedef {import('../domain/modelos.js').Fecha} Fecha */

/** @typedef {{ ok: false, errores: Motivo[] }} ConErrores */

const vigentes = async (/** @type {'torneos' | 'fechas' | 'partidos'} */ coleccion) => (await listar(coleccion)).filter((x) => !x.anulacion);
const noExiste = (/** @type {string} */ que) => /** @type {ConErrores} */ ({ ok: false, errores: [{ codigo: "no-existe", texto: `No encontramos ${que}.` }] });

/**
 * Programa (o reprograma) un partido: cancha, día y horario. TODO(C-02): se carga a mano cada semana.
 * @param {string} partidoId
 * @param {{ canchaId: string, dia: string, horaInicio: string, horaFin: string }} datos
 * @returns {Promise<{ ok: true, partido: Partido } | { ok: false, errores: Motivo[] }>}
 */
export async function programarPartido(partidoId, datos) {
  const [partidos, canchas] = await Promise.all([vigentes("partidos"), listar("canchas")]);
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, errores: [{ codigo: "sin-partido", texto: "No encontramos el partido." }] };
  if (partido.estado === "jugado") {
    return { ok: false, errores: [{ codigo: "jugado", texto: "El partido ya se jugó: no se puede reprogramar." }] };
  }
  const nombre = (/** @type {string} */ id) => canchas.find((c) => c.id === id)?.nombre ?? "La cancha";
  const errores = validarProgramacion({ partidoId, ...datos }, partidos, nombre);
  if (errores.length) return { ok: false, errores };

  const actualizado = await actualizar("partidos", partidoId, { ...datos, estado: "programado" });
  return { ok: true, partido: actualizado };
}

/**
 * Suspende un partido (por ejemplo, por lluvia). Queda en el historial y no cuenta como fecha cumplida.
 * @param {string} partidoId
 * @returns {Promise<{ ok: true, partido: Partido } | { ok: false, error: string }>}
 */
export async function suspenderPartido(partidoId) {
  const partidos = await vigentes("partidos");
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, error: "No encontramos el partido." };
  if (partido.estado === "jugado") return { ok: false, error: "El partido ya se jugó: no se puede suspender." };
  return { ok: true, partido: await actualizar("partidos", partidoId, { estado: "suspendido" }) };
}

// ---------- Ruedas ----------

/**
 * Agrega una rueda a la temporada (si no trae id) o cambia una que ya existe.
 * @param {Object} datos
 * @param {string} [datos.id]
 * @param {string} datos.temporadaId
 * @param {string} datos.nombre
 * @param {import('../domain/modelos.js').TipoTorneo} datos.tipo
 * @param {number} datos.orden  lugar entre las ruedas de la temporada, desde 1; las demás se corren
 * @returns {Promise<{ ok: true, torneo: Torneo } | ConErrores>}
 */
export async function guardarRueda({ id, temporadaId, nombre, tipo, orden }) {
  const torneos = (await vigentes("torneos")).filter((t) => t.temporadaId === temporadaId);
  const actual = torneos.find((t) => t.id === id);
  if (id && !actual) return noExiste("la rueda");
  const otras = torneos.filter((t) => t.id !== id).sort((a, b) => a.orden - b.orden);
  const errores = validarRueda({ nombre }, otras);
  if (actual && actual.tipo !== tipo && (await partidosConDatos(await partidosDeRueda(actual.id))).length) {
    errores.push({ codigo: "tipo", texto: "La rueda ya tiene partidos jugados: no se puede cambiar cómo suma, porque cambiaría las sanciones." });
  }
  if (errores.length) return { ok: false, errores };

  const torneo = actual
    ? await actualizar("torneos", actual.id, { nombre: nombre.trim(), tipo })
    : await crear("torneos", { temporadaId, nombre: nombre.trim(), tipo, orden: 0, anulacion: null });
  const ordenadas = [...otras];
  ordenadas.splice(Math.max(0, orden - 1), 0, torneo);
  for (const [i, t] of ordenadas.entries()) if (t.orden !== i + 1) await actualizar("torneos", t.id, { orden: i + 1 });
  return { ok: true, torneo };
}

/** @param {string} torneoId @returns {Promise<Partido[]>} */
async function partidosDeRueda(torneoId) {
  const fechasIds = new Set((await vigentes("fechas")).filter((f) => f.torneoId === torneoId).map((f) => f.id));
  return (await vigentes("partidos")).filter((p) => fechasIds.has(p.fechaId));
}

/** @returns {Promise<Set<string>>} ids de los partidos con planilla o formulario cargado */
export async function partidosConLegajo() {
  const [planillas, formularios] = await Promise.all([listar("planillas"), listar("formularios")]);
  return new Set([...planillas, ...formularios].map((x) => x.partidoId));
}

/** @param {Partido[]} partidos */
async function partidosConDatos(partidos) {
  const conLegajo = await partidosConLegajo();
  return partidos.filter((p) => impedimentoParaQuitar([p], conLegajo));
}

/**
 * Quita una rueda, una fecha o un partido del fixture, con todo lo que contiene. No se puede si algún partido ya
 * tiene datos cargados.
 * @param {'rueda' | 'fecha' | 'partido'} que
 * @param {string} id
 * @param {string} responsable  id del usuario
 * @returns {Promise<{ ok: true } | ConErrores>}
 */
export async function quitarDelFixture(que, id, responsable) {
  const coleccion = /** @type {const} */ ({ rueda: "torneos", fecha: "fechas", partido: "partidos" })[que];
  if (!(await vigentes(coleccion)).some((x) => x.id === id)) return noExiste("lo que querés quitar");

  const fechas = (await vigentes("fechas")).filter((f) => (que === "rueda" && f.torneoId === id) || (que === "fecha" && f.id === id));
  const fechasIds = new Set(fechas.map((f) => f.id));
  const partidos = (await vigentes("partidos")).filter((p) => fechasIds.has(p.fechaId) || (que === "partido" && p.id === id));
  const impedimento = impedimentoParaQuitar(partidos, await partidosConLegajo());
  if (impedimento) return { ok: false, errores: [impedimento] };

  const anulacion = { motivo: `Se quitó ${que === "partido" ? "el partido" : `la ${que}`} del fixture`, responsable };
  for (const p of partidos) await anular("partidos", p.id, anulacion);
  for (const f of fechas) await anular("fechas", f.id, anulacion);
  if (que === "rueda") await anular("torneos", id, anulacion);
  return { ok: true };
}

/**
 * Carga una rueda entera con la plantilla de todos contra todos. Solo si la rueda todavía no tiene fechas.
 * @param {string} torneoId
 * @param {Parameters<typeof fechasDePlantilla>[0]} datos
 * @returns {Promise<{ ok: true, fechas: number, partidos: number } | ConErrores>}
 */
export async function armarConPlantilla(torneoId, datos) {
  const torneo = (await vigentes("torneos")).find((t) => t.id === torneoId);
  if (!torneo) return noExiste("la rueda");
  if ((await vigentes("fechas")).some((f) => f.torneoId === torneoId)) {
    return { ok: false, errores: [{ codigo: "con-fechas", texto: "La rueda ya tiene fechas. La plantilla se usa en una rueda vacía." }] };
  }
  const plantilla = fechasDePlantilla(datos);
  if (!plantilla.ok) return plantilla;

  // El sorteo del lanzamiento queda en cada equipo: se guarda con la primera rueda que juegan todos.
  const participaciones = (await listar("equiposTemporada")).filter((et) => et.temporadaId === torneo.temporadaId && !et.baja);
  if (participaciones.every((et) => et.posicion === null && datos.posiciones[et.id])) {
    for (const et of participaciones) await actualizar("equiposTemporada", et.id, { posicion: datos.posiciones[et.id] });
  }

  const fechas = await crearVarios("fechas", plantilla.fechas.map(({ numero, dia }) => ({ torneoId, numero, dia, anulacion: null })));
  const partidos = await crearVarios("partidos", plantilla.fechas.flatMap((f, i) => f.partidos.map((cruce) => ({ ...partidoVacio(fechas[i].id), ...cruce }))));
  return { ok: true, fechas: fechas.length, partidos: partidos.length };
}

// ---------- Fechas ----------

/**
 * Agrega una fecha a la rueda (si no trae id) o cambia una que ya existe.
 * @param {{ id?: string, torneoId: string, numero: number, dia: string | null }} datos
 * @returns {Promise<{ ok: true, fecha: Fecha } | ConErrores>}
 */
export async function guardarFecha({ id, torneoId, numero, dia }) {
  const fechas = (await vigentes("fechas")).filter((f) => f.torneoId === torneoId);
  if (id && !fechas.some((f) => f.id === id)) return noExiste("la fecha");
  const errores = validarFecha({ numero }, fechas.filter((f) => f.id !== id));
  if (errores.length) return { ok: false, errores };
  return { ok: true, fecha: id ? await actualizar("fechas", id, { numero, dia }) : await crear("fechas", { torneoId, numero, dia, anulacion: null }) };
}

// ---------- Partidos ----------

/** @param {string} fechaId */
const partidoVacio = (fechaId) => ({
  fechaId,
  canchaId: null,
  dia: null,
  horaInicio: null,
  horaFin: null,
  golesLocal: null,
  golesVisitante: null,
  estado: "sin-programar",
  anulacion: null,
});

/**
 * Agrega un partido a la fecha (si no trae id) o cambia uno que todavía no tiene datos cargados.
 * @param {Object} datos
 * @param {string} [datos.id]
 * @param {string} datos.fechaId
 * @param {string} datos.localId  EquipoTemporada
 * @param {string} datos.visitanteId  EquipoTemporada
 * @param {{ canchaId: string, dia: string, horaInicio: string, horaFin: string } | null} datos.programacion  null: sin programar
 * @returns {Promise<{ ok: true, partido: Partido } | ConErrores>}
 */
export async function guardarPartido({ id, fechaId, localId, visitanteId, programacion }) {
  const [partidos, canchas, participaciones, equipos] = await Promise.all([
    vigentes("partidos"),
    listar("canchas"),
    listar("equiposTemporada"),
    listar("equipos"),
  ]);
  const actual = partidos.find((p) => p.id === id);
  if (id && !actual) return noExiste("el partido");
  if (actual && (await partidosConDatos([actual])).length) {
    return { ok: false, errores: [{ codigo: "con-datos", texto: "El partido ya se jugó o tiene una planilla cargada: no se puede cambiar." }] };
  }
  const nombreEquipo = (/** @type {string} */ etId) =>
    equipos.find((e) => e.id === participaciones.find((et) => et.id === etId)?.equipoId)?.nombre ?? "El equipo";
  const nombreCancha = (/** @type {string} */ canchaId) => canchas.find((c) => c.id === canchaId)?.nombre ?? "La cancha";
  const errores = [
    ...validarPartido({ localId, visitanteId }, partidos.filter((p) => p.fechaId === fechaId && p.id !== id), nombreEquipo),
    ...(programacion ? validarProgramacion({ partidoId: id ?? "", ...programacion }, partidos, nombreCancha) : []),
  ];
  if (errores.length) return { ok: false, errores };

  const { canchaId, dia, horaInicio, horaFin, estado } = partidoVacio(fechaId);
  // Cambiar solo los equipos de un partido suspendido no lo reprograma.
  const mismaProgramacion = !!actual && Object.entries(programacion ?? {}).every(([clave, valor]) => actual[clave] === valor);
  const cambios = {
    localId,
    visitanteId,
    ...(programacion
      ? { ...programacion, estado: mismaProgramacion ? actual.estado : "programado" }
      : { canchaId, dia, horaInicio, horaFin, estado: actual?.estado === "suspendido" && !actual.canchaId ? "suspendido" : estado }),
  };
  return { ok: true, partido: actual ? await actualizar("partidos", actual.id, cambios) : await crear("partidos", { ...partidoVacio(fechaId), ...cambios }) };
}
