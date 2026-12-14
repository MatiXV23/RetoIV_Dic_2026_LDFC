/**
 * Regla de habilitación: el corazón de la app. Ver docs/03-reglas-de-negocio.md (Habilitación).
 *
 * Se calcula SIEMPRE para una fecha (la del partido), nunca asume "hoy": ante una protesta hay que
 * poder responder si el jugador estaba habilitado ese día. Nadie la reimplementa en otro lado.
 *
 * TODO(C-06): todas las condiciones son la suposición documentada; falta que el cliente la confirme.
 */

import { cargosPendientes } from "./deuda.js";
import { avisosDeSancion, fechasPendientes } from "./sanciones.js";

/** @typedef {import('./modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('./modelos.js').Sancion} Sancion */
/** @typedef {import('./modelos.js').Partido} Partido */
/** @typedef {import('./modelos.js').Cargo} Cargo */
/** @typedef {import('./modelos.js').Movimiento} Movimiento */
/** @typedef {import('./modelos.js').EventoPartido} EventoPartido */
/** @typedef {import('./modelos.js').ParametrosTemporada} ParametrosTemporada */
/** @typedef {import('./modelos.js').Motivo} Motivo */
/** @typedef {import('./modelos.js').Habilitacion} Habilitacion */

const montoUyu = new Intl.NumberFormat("es-UY", {
  style: "currency",
  currency: "UYU",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * Un saldo en su unidad: `$ 900` o `2 UM`.
 * @param {number} cantidad
 * @param {import('./modelos.js').Unidad} [unidad]
 */
function importe(cantidad, unidad = "UYU") {
  return unidad === "UYU" ? montoUyu.format(cantidad) : `${new Intl.NumberFormat("es-UY", { maximumFractionDigits: 2 }).format(cantidad)} ${unidad}`;
}

/** @param {string} iso */
function fechaCorta(iso) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/**
 * Habilitación del EQUIPO en una fecha: un equipo con deuda (incluidas multas impagas) no juega.
 * TODO(C-15): deuda del equipo = cargos sin inscripción (multas, confirmación, manuales).
 * @param {{ cargosEquipo: Cargo[], movimientos: Movimiento[] }} datos
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {{ habilitado: boolean, motivos: Motivo[] }}
 */
export function habilitacionEquipo({ cargosEquipo, movimientos }, fecha) {
  const pendientes = cargosPendientes(cargosEquipo, movimientos, fecha);
  if (pendientes.length === 0) return { habilitado: true, motivos: [] };

  // Los saldos se suman por unidad: los de UM o UR se pasan a pesos recién al pagar. TODO(C-14)
  /** @type {Map<string, number>} */
  const porUnidad = new Map();
  for (const { cargo, saldo } of pendientes) porUnidad.set(cargo.unidad ?? "UYU", (porUnidad.get(cargo.unidad ?? "UYU") ?? 0) + saldo);
  const total = [...porUnidad].map(([unidad, saldo]) => importe(saldo, /** @type {any} */ (unidad))).join(" y ");
  const texto =
    pendientes.length === 1
      ? `El equipo tiene deuda: ${pendientes[0].cargo.concepto} (${total}).`
      : `El equipo tiene ${pendientes.length} cargos impagos por ${total}.`;
  return { habilitado: false, motivos: [{ codigo: "deuda-equipo", texto }] };
}

/**
 * Calcula si un jugador está habilitado para jugar en una fecha con un equipo.
 *
 * Está habilitado si se cumplen todas estas condiciones:
 * 1. Tiene una inscripción activa en ese equipo, hecha antes (o el mismo día) de la fecha.
 * 2. Tiene cédula vigente, foto y firma validadas antes de la fecha. TODO(C-07)
 * 3. No tiene una suspensión con fechas pendientes. TODO(C-11, C-12)
 * 4. No está descartado por haber jugado en la liga oficial. TODO(C-08)
 * 5. No tiene deuda propia (inscripción o pase). TODO(C-15)
 * 6. Su equipo no tiene deuda, incluidas multas impagas. TODO(C-15, C-19)
 *
 * @param {Object} datos
 * @param {Inscripcion | null} datos.inscripcion  la del jugador en el equipo para el que se calcula
 * @param {Sancion[]} datos.sanciones  sanciones del jugador (de cualquier tipo; se usan las suspensiones)
 * @param {Partido[]} datos.partidosEquipo  partidos del equipo de la inscripción
 * @param {Cargo[]} datos.cargosJugador  cargos de la inscripción
 * @param {Cargo[]} datos.cargosEquipo  cargos del equipo sin inscripción
 * @param {Movimiento[]} datos.movimientos  movimientos que pueden cancelar esos cargos
 * @param {{ eventosTemporada: EventoPartido[], parametros: ParametrosTemporada }} [datos.paraAvisos]
 *   opcional: eventos de los partidos ANTERIORES a la fecha, para calcular los avisos
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {Habilitacion}
 */
export function calcularHabilitacion(datos, fecha) {
  const { inscripcion, sanciones, partidosEquipo, cargosJugador, cargosEquipo, movimientos, paraAvisos } = datos;
  /** @type {Motivo[]} */
  const motivos = [];

  // 1. Inscripción activa en la lista de buena fe
  if (!inscripcion || inscripcion.anulacion) {
    return {
      habilitado: false,
      motivos: [{ codigo: "sin-inscripcion", texto: "No está en la lista de buena fe del equipo." }],
      avisos: [],
    };
  }
  if (inscripcion.fecha > fecha) {
    motivos.push({
      codigo: "inscripcion-posterior",
      texto: `Se inscribió el ${fechaCorta(inscripcion.fecha)}, después de esta fecha.`,
    });
  }
  if (inscripcion.baja && inscripcion.baja.fecha <= fecha) {
    const porPase = inscripcion.baja.motivo === "pase" ? " por pase" : "";
    motivos.push({
      codigo: "baja",
      texto: `Se dio de baja de este equipo${porPase} el ${fechaCorta(inscripcion.baja.fecha)}.`,
    });
  }
  if (inscripcion.pena_ofi) {
    motivos.push({ codigo: "pena-ofi", texto: "Tiene una pena de OFI que impide inscribirlo." });
  }

  // 2. Documentación
  const validado = (/** @type {string | null} */ dia) => dia !== null && dia <= fecha;
  if (!validado(inscripcion.cedula_validada_el)) {
    motivos.push({ codigo: "falta-cedula", texto: "Falta validar la cédula vigente." });
  }
  if (!validado(inscripcion.foto_validada_el)) {
    motivos.push({ codigo: "falta-foto", texto: "Falta la foto." });
  }
  if (!validado(inscripcion.firma_validada_el)) {
    motivos.push({ codigo: "falta-firma", texto: "Falta la firma." });
  }

  // 3. Suspensiones con fechas pendientes
  for (const s of sanciones) {
    const pendientes = fechasPendientes(s, partidosEquipo, fecha);
    if (pendientes > 0) {
      motivos.push({
        codigo: "sancion",
        texto: `Sanción: le ${pendientes === 1 ? "queda 1 fecha" : `quedan ${pendientes} fechas`} de ${s.fechas}.`,
      });
    }
  }

  // 4. Descartado por jugar en la liga oficial
  if (inscripcion.descartado_desde && inscripcion.descartado_desde <= fecha) {
    motivos.push({ codigo: "descartado", texto: "Descartado: jugó en la liga oficial esta temporada." });
  }

  // 5. Deuda propia
  for (const { cargo, saldo } of cargosPendientes(cargosJugador, movimientos, fecha)) {
    motivos.push({ codigo: "deuda-jugador", texto: `Debe ${cargo.concepto.toLowerCase()} (${importe(saldo, cargo.unidad)}).` });
  }

  // 6. Deuda del equipo
  motivos.push(...habilitacionEquipo({ cargosEquipo, movimientos }, fecha).motivos);

  const avisos = paraAvisos
    ? avisosDeSancion(
        {
          jugador_id: inscripcion.jugador_id,
          sanciones,
          partidosEquipo,
          eventosTemporada: paraAvisos.eventosTemporada,
          parametros: paraAvisos.parametros,
        },
        fecha,
      )
    : [];

  return { habilitado: motivos.length === 0, motivos, avisos };
}
