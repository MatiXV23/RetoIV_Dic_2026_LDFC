/** Repositorio de pases. */

import { cargosDePase, validarPase } from "../domain/pases.js";
import { siguienteNumero } from "../domain/inscripcion.js";
import { actualizar, anular, crear, listar, obtener } from "./almacen.js";
import { crearCargo } from "./contabilidad.js";
import { cuposDeEquipo } from "./inscripciones.js";

/** @typedef {import('../domain/modelos.js').Pase} Pase */
/** @typedef {import('../domain/modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('../domain/modelos.js').Motivo} Motivo */

/** @returns {Promise<Pase[]>} del más nuevo al más viejo */
export async function listarPases() {
  const pases = await listar("pases");
  return pases.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * @param {string} jugadorId
 * @returns {Promise<Pase[]>} del más nuevo al más viejo
 */
export async function pasesDeJugador(jugadorId) {
  return (await listarPases()).filter((p) => p.jugadorId === jugadorId);
}

/**
 * @typedef {Object} DatosPase
 * @property {string} jugadorId
 * @property {string} equipoDestinoId  EquipoTemporada de destino
 * @property {import('../domain/modelos.js').Cupo | null} cupo  en el equipo de destino; null: Libre
 * @property {string} fecha  día del pase
 * @property {string} usuarioId  quién lo hace
 */

/**
 * Hace un pase: da de baja la inscripción de origen (si la hay en la temporada), crea la inscripción en el
 * equipo de destino y lo que se cobra (reglamento, art. 20 y 20 bis).
 *
 * La cédula y la foto ya validadas se mantienen; la firma se vuelve a pedir en el nuevo equipo. TODO(C-07)
 *
 * @param {DatosPase} datos
 * @returns {Promise<{ ok: true, pase: Pase, inscripcion: Inscripcion } | { ok: false, errores: Motivo[] }>}
 */
export async function hacerPase(datos) {
  const [participaciones, temporadas, inscripciones] = await Promise.all([
    listar("equiposTemporada"),
    listar("temporadas"),
    listar("inscripciones"),
  ]);
  const destino = participaciones.find((p) => p.id === datos.equipoDestinoId);
  const temporada = temporadas.find((t) => t.id === destino?.temporadaId);
  const jugador = await obtener("jugadores", datos.jugadorId);
  if (!jugador) return { ok: false, errores: [{ codigo: "sin-jugador", texto: "No encontramos ese jugador." }] };
  if (datos.cupo !== null && !["primera", "oriundo", "juvenil"].includes(datos.cupo)) return { ok: false, errores: [{ codigo: "cupo", texto: "Elegí un cupo válido." }] };
  if (!destino || !temporada) return { ok: false, errores: [{ codigo: "sin-equipo", texto: "No encontramos el equipo en la temporada." }] };
  if (destino.baja) return { ok: false, errores: [{ codigo: "equipo-de-baja", texto: "El equipo está de baja en la temporada: no puede recibir pases." }] };

  const idsDeLaTemporada = new Set(participaciones.filter((p) => p.temporadaId === temporada.id).map((p) => p.id));
  const inscripcionesTemporada = inscripciones.filter((i) => idsDeLaTemporada.has(i.equipoTemporadaId));
  const idsDestino = new Set(inscripciones.filter((i) => i.equipoTemporadaId === destino.id).map((i) => i.id));
  const pasesEspeciales = (await listar("pases")).filter((p) => !p.anulacion && p.tipo === "dia-de-pases" && idsDestino.has(p.inscripcionDestinoId)).length;
  const errores = validarPase({
    temporada,
    fecha: datos.fecha,
    jugadorId: datos.jugadorId,
    equipoDestinoId: destino.id,
    inscripcionesTemporada,
    cupo: datos.cupo,
    cupos: await cuposDeEquipo(destino.id),
    fechaNacimiento: jugador.fechaNacimiento,
    pasesEspeciales,
  });
  if (errores.length) return { ok: false, errores };

  // La inscripción de origen: la activa de esta temporada o, entre temporadas, la última que tuvo.
  const origen =
    inscripcionesTemporada.find(
      (i) => i.jugadorId === datos.jugadorId && !i.anulacion && i.fecha <= datos.fecha && !(i.baja && i.baja.fecha <= datos.fecha),
    ) ??
    inscripciones
      .filter((i) => i.jugadorId === datos.jugadorId && !i.anulacion && i.fecha <= datos.fecha)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ??
    null;
  const esDeEstaTemporada = !!origen && idsDeLaTemporada.has(origen.equipoTemporadaId);
  const paseId = crypto.randomUUID();
  const tipo = datos.fecha < temporada.inicio ? "entre-temporadas" : "dia-de-pases";

  const inscripcion = await crear("inscripciones", {
    jugadorId: datos.jugadorId,
    equipoTemporadaId: destino.id,
    numero: siguienteNumero(inscripciones.filter((i) => i.equipoTemporadaId === destino.id)),
    cupo: datos.cupo,
    fecha: datos.fecha,
    cedulaValidadaEl: origen?.cedulaValidadaEl && origen.cedulaValidadaEl <= datos.fecha ? origen.cedulaValidadaEl : null,
    fotoValidadaEl: origen?.fotoValidadaEl && origen.fotoValidadaEl <= datos.fecha ? origen.fotoValidadaEl : null,
    firmaValidadaEl: null,
    penaOfi: false,
    descartadoDesde: null,
    baja: null,
    cargadaPor: datos.usuarioId,
    anulacion: null,
  });

  let cargoId = null;
  for (const { concepto, monto, origen: origenCargo } of cargosDePase(tipo, temporada.parametros)) {
    const cargo = await crearCargo({
      temporadaId: temporada.id,
      concepto,
      monto,
      equipoTemporadaId: destino.id,
      inscripcionId: inscripcion.id,
      origen: origenCargo,
      origenId: origenCargo === "pase" ? paseId : inscripcion.id,
      fecha: datos.fecha,
    });
    if (origenCargo === "pase") cargoId = cargo.id;
  }

  if (origen && esDeEstaTemporada) {
    await actualizar("inscripciones", origen.id, { baja: { fecha: datos.fecha, motivo: "pase", paseId } });
  }

  const pase = await crear("pases", {
    id: paseId,
    jugadorId: datos.jugadorId,
    inscripcionOrigenId: origen?.id ?? null,
    inscripcionDestinoId: inscripcion.id,
    fecha: datos.fecha,
    tipo,
    cargoId,
    anulacion: null,
  });

  return { ok: true, pase, inscripcion };
}

/**
 * Anula un pase (nada se borra): anula el pase, la inscripción de destino y sus cargos, y devuelve al
 * jugador a la inscripción de origen.
 * @param {string} paseId
 * @param {{ motivo: string, responsable: string }} anulacion
 * @returns {Promise<Pase>}
 */
export async function anularPase(paseId, anulacion) {
  const pase = /** @type {Pase | null} */ (await obtener("pases", paseId));
  if (!pase) throw new Error(`No existe pases/${paseId}`);
  if (pase.anulacion) return pase;
  const posteriores = (await listarPases()).some((p) => !p.anulacion && p.inscripcionOrigenId === pase.inscripcionDestinoId);
  if (posteriores) throw new Error("Este pase tiene otro pase posterior. Revisá primero el último pase para conservar la cadena del historial.");
  await anular("inscripciones", pase.inscripcionDestinoId, anulacion);
  const cargos = (await listar("cargos")).filter((c) => c.inscripcionId === pase.inscripcionDestinoId && !c.anulacion && ["inscripcion", "pase"].includes(c.origen));
  for (const cargo of cargos) await anular("cargos", cargo.id, anulacion);
  if (pase.inscripcionOrigenId) {
    const origen = await obtener("inscripciones", pase.inscripcionOrigenId);
    if (origen?.baja?.paseId === paseId) await actualizar("inscripciones", origen.id, { baja: null });
  }
  return anular("pases", paseId, anulacion);
}
