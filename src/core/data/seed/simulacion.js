/**
 * Seed: simula la temporada partido a partido con las MISMAS reglas de dominio que usa la app.
 * Genera el legajo de cada partido jugado (planillas y formulario arbitral), las sanciones automáticas,
 * los cargos (inscripciones, pases, multas) y los movimientos (pagos y gastos).
 *
 * En cada partido firman solo jugadores habilitados ese día, así los datos son coherentes.
 *
 * Casos preparados para el guion de la demo (PLAN.md → Guion sugerido):
 * - La Mecánica llega con 4 rojas: la próxima roja genera la multa de 2 UM.
 * - Delta FC tiene un jugador con una sanción ampliada a 3 fechas (le quedan 2) y otro al que le queda 1.
 * - Villa España ya llegó a 5 rojas y pagó su multa: queda en el historial.
 * - Algunos jugadores deben la inscripción y no están habilitados.
 */

import { calcularHabilitacion } from "../../domain/habilitacion.js";
import { sancionesAutomaticas } from "../../domain/sanciones.js";
import { crearAzar, pad, sumarDias } from "./azar.js";
import { equiposTemporada } from "./equipos-temporada.js";
import { inscripciones, pases } from "./inscripciones.js";
import { APELLIDOS, NOMBRES } from "./nombres.js";
import { partidos } from "./partidos.js";
import { temporadas } from "./temporadas.js";
import { usuarios } from "./usuarios.js";

/** @typedef {import('../../domain/modelos.js').Cargo} Cargo */
/** @typedef {import('../../domain/modelos.js').Movimiento} Movimiento */
/** @typedef {import('../../domain/modelos.js').Sancion} Sancion */
/** @typedef {import('../../domain/modelos.js').EventoPartido} EventoPartido */

const temporada = temporadas[0];
const P = temporada.parametros;
const az = crearAzar(1981);

const TESORERA = "usr-cn-02";
const SECRETARIO = "usr-cn-03";
const ET_DELTA = "et-2026-01";
const ET_MECANICA = "et-2026-05";
const ET_VILLA_ESPANA = "et-2026-11";

const ARBITROS = [
  "Alberto Núñez", "Claudio Sosa", "Daniel Pereira", "Eduardo Silva", "Fernando Castro",
  "Gabriel Romero", "Héctor Machado", "Jorge Viera", "Raúl Duarte", "Sergio Correa",
];

const persona = () => `${az.elegir(NOMBRES)} ${az.elegir(APELLIDOS)}`;
const cuerpoTecnico = new Map(equiposTemporada.map((et) => [et.id, { tecnico: persona(), ayudante: persona() }]));
const delegadoDe = new Map(
  equiposTemporada.map((et) => [et.id, usuarios.find((u) => u.equipoId === et.equipoId)]),
);

// ---------- Cargos y pagos de inscripciones y pases ----------

/** @type {Cargo[]} */
export const cargos = [];
/** @type {Movimiento[]} */
export const movimientos = [];
let recibos = 0;
let egresos = 0;

/** @param {Cargo} cargo @param {string} fecha @param {string} subrubro */
function registrarPago(cargo, fecha, subrubro) {
  movimientos.push({
    id: `mov-${pad(movimientos.length + 1, 4)}`,
    tipo: "ingreso",
    fecha,
    responsable: TESORERA,
    concepto: `Pago: ${cargo.concepto.toLowerCase()}`,
    rubro: "Ingresos",
    subrubro,
    observaciones: "",
    comprobante: `R-${pad(++recibos, 4)}`,
    monto: cargo.monto,
    cargoId: cargo.id,
    anulacion: null,
  });
}

const desdePase = new Set(pases.map((p) => p.inscripcionDestinoId));
for (const ins of inscripciones) {
  // TODO(C-14): suponemos que el pase reemplaza al cargo de inscripción en el equipo de destino.
  if (desdePase.has(ins.id)) continue;
  /** @type {Cargo} */
  const cargo = {
    id: `car-ins-${ins.id.slice(4)}`,
    temporadaId: temporada.id,
    concepto: "Inscripción",
    monto: P.montoInscripcion,
    equipoTemporadaId: ins.equipoTemporadaId,
    inscripcionId: ins.id,
    origen: "inscripcion",
    origenId: ins.id,
    fecha: ins.fecha,
    anulacion: null,
  };
  cargos.push(cargo);
  // Unos pocos quedan sin pagar: aparecen como "no habilitado: debe inscripción".
  const impaga = ins.numero > 30 && az.probabilidad(0.04);
  if (!impaga) registrarPago(cargo, sumarDias(ins.fecha, az.entero(0, 6)), "Inscripciones");
}

for (const pase of pases) {
  const destino = /** @type {import('../../domain/modelos.js').Inscripcion} */ (
    inscripciones.find((i) => i.id === pase.inscripcionDestinoId)
  );
  /** @type {Cargo} */
  const cargo = {
    id: /** @type {string} */ (pase.cargoId),
    temporadaId: temporada.id,
    concepto: "Pase",
    monto: P.montoPase,
    equipoTemporadaId: destino.equipoTemporadaId,
    inscripcionId: destino.id,
    origen: "pase",
    origenId: pase.id,
    fecha: pase.fecha,
    anulacion: null,
  };
  cargos.push(cargo);
  registrarPago(cargo, pase.fecha, "Pases");
}

// ---------- Índices para calcular habilitaciones rápido ----------

/** @template T @param {Map<string, T[]>} mapa @param {string} clave @param {T} valor */
function agregar(mapa, clave, valor) {
  const lista = mapa.get(clave);
  if (lista) lista.push(valor);
  else mapa.set(clave, [valor]);
}

const inscripcionesPorEquipo = new Map();
for (const ins of inscripciones) agregar(inscripcionesPorEquipo, ins.equipoTemporadaId, ins);

const partidosPorEquipo = new Map();
for (const p of partidos) {
  agregar(partidosPorEquipo, p.localId, p);
  agregar(partidosPorEquipo, p.visitanteId, p);
}

/** @type {Map<string, Cargo[]>} */
const cargosPorInscripcion = new Map();
/** @type {Map<string, Cargo[]>} */
const cargosPorEquipo = new Map();
/** @type {Map<string, Movimiento[]>} */
const movimientosPorCargo = new Map();
/** @param {Cargo} c */
function indexarCargo(c) {
  if (c.inscripcionId) agregar(cargosPorInscripcion, c.inscripcionId, c);
  else agregar(cargosPorEquipo, c.equipoTemporadaId, c);
}
cargos.forEach(indexarCargo);
movimientos.forEach((m) => m.cargoId && agregar(movimientosPorCargo, m.cargoId, m));

/** @type {Map<string, Sancion[]>} */
const sancionesPorJugador = new Map();

/** @param {import('../../domain/modelos.js').Inscripcion} ins @param {string} fecha */
function estaHabilitado(ins, fecha) {
  const cargosJugador = cargosPorInscripcion.get(ins.id) ?? [];
  const cargosEquipo = cargosPorEquipo.get(ins.equipoTemporadaId) ?? [];
  return calcularHabilitacion(
    {
      inscripcion: ins,
      sanciones: sancionesPorJugador.get(ins.jugadorId) ?? [],
      partidosEquipo: partidosPorEquipo.get(ins.equipoTemporadaId) ?? [],
      cargosJugador,
      cargosEquipo,
      movimientos: [...cargosJugador, ...cargosEquipo].flatMap((c) => movimientosPorCargo.get(c.id) ?? []),
    },
    fecha,
  ).habilitado;
}

// ---------- Rojas preparadas para el guion ----------

const jugados = partidos
  .filter((p) => p.estado === "jugado")
  .sort((a, b) => (a.dia ?? "").localeCompare(b.dia ?? "") || a.id.localeCompare(b.id));
const jugadosDe = (/** @type {string} */ et) => jugados.filter((p) => p.localId === et || p.visitanteId === et);

/** Rojas fijas por `partidoId|equipoTemporadaId`. */
const rojasFijas = new Map();
for (const i of [2, 7, 12, 16]) rojasFijas.set(`${jugadosDe(ET_MECANICA)[i].id}|${ET_MECANICA}`, 1);
for (const i of [1, 4, 6, 9, 11]) rojasFijas.set(`${jugadosDe(ET_VILLA_ESPANA)[i].id}|${ET_VILLA_ESPANA}`, 1);
const deltaJugados = jugadosDe(ET_DELTA);
const ROJA_AMPLIADA = `${deltaJugados.at(-2)?.id}|${ET_DELTA}`;
rojasFijas.set(ROJA_AMPLIADA, 1);
rojasFijas.set(`${deltaJugados.at(-1)?.id}|${ET_DELTA}`, 1);
const SIN_ROJAS_AL_AZAR = new Set([ET_MECANICA, ET_VILLA_ESPANA, ET_DELTA]);

/** Algunos jugadores hacen más goles que otros. */
const pesoGol = new Map(inscripciones.map((i) => [i.id, az.probabilidad(0.12) ? 6 : 1]));
/** Y algunos ven más amarillas. */
const pesoTarjeta = new Map(inscripciones.map((i) => [i.id, az.probabilidad(0.1) ? 8 : 1]));

function golesAlAzar() {
  const r = az.azar();
  return r < 0.25 ? 0 : r < 0.58 ? 1 : r < 0.82 ? 2 : r < 0.94 ? 3 : 4;
}

/** @template T @param {T[]} lista @param {(x: T) => number} peso @returns {T} */
function elegirConPeso(lista, peso) {
  const total = lista.reduce((t, x) => t + peso(x), 0);
  let r = az.azar() * total;
  for (const x of lista) {
    r -= peso(x);
    if (r < 0) return x;
  }
  return lista[lista.length - 1];
}

// ---------- Simulación ----------

/** @type {import('../../domain/modelos.js').PlanillaPartido[]} */
export const planillas = [];
/** @type {import('../../domain/modelos.js').FormularioArbitral[]} */
export const formularios = [];
/** @type {Sancion[]} */
export const sanciones = [];
/** @type {EventoPartido[]} */
const eventosTemporada = [];
let multas = 0;

for (const partido of jugados) {
  const dia = /** @type {string} */ (partido.dia);
  /** @type {EventoPartido[]} */
  const eventos = [];
  const goles = { L: golesAlAzar(), V: golesAlAzar() };

  for (const [lado, et] of /** @type {const} */ ([["L", partido.localId], ["V", partido.visitanteId]])) {
    const habilitados = (inscripcionesPorEquipo.get(et) ?? []).filter((ins) => estaHabilitado(ins, dia));
    const firmantes = habilitados
      .map((ins) => ({ ins, orden: az.azar() * (ins.numero <= 22 ? 3 : 1) }))
      .sort((a, b) => b.orden - a.orden)
      .slice(0, az.entero(14, 18))
      .map((x) => x.ins);

    const staff = cuerpoTecnico.get(et);
    planillas.push({
      id: `pla-${partido.id}-${lado}`,
      partidoId: partido.id,
      equipoTemporadaId: et,
      firmaron: firmantes.map((i) => i.id),
      tecnico: staff?.tecnico ?? "",
      ayudante: staff?.ayudante ?? "",
      delegado: delegadoDe.get(et)?.nombre ?? "",
      cargadaPor: delegadoDe.get(et)?.id ?? SECRETARIO,
      cargadaEl: `${dia}T20:30:00.000Z`,
    });

    /** @param {'gol' | 'amarilla' | 'roja'} tipo @param {import('../../domain/modelos.js').Inscripcion} ins */
    const evento = (tipo, ins) =>
      eventos.push({ tipo, inscripcionId: ins.id, jugadorId: ins.jugadorId, equipoTemporadaId: et, minuto: az.entero(1, 90) });

    for (let g = 0; g < goles[lado]; g++) evento("gol", elegirConPeso(firmantes, (i) => pesoGol.get(i.id) ?? 1));
    const sinAmarilla = [...firmantes];
    for (let a = az.entero(1, 4); a > 0 && sinAmarilla.length; a--) {
      const ins = elegirConPeso(sinAmarilla, (i) => pesoTarjeta.get(i.id) ?? 1);
      sinAmarilla.splice(sinAmarilla.indexOf(ins), 1);
      evento("amarilla", ins);
    }

    const rojas = rojasFijas.get(`${partido.id}|${et}`) ?? (!SIN_ROJAS_AL_AZAR.has(et) && az.probabilidad(0.06) ? 1 : 0);
    for (const ins of az.mezclar(firmantes).slice(0, rojas)) evento("roja", ins);
  }

  eventos.sort((a, b) => (a.minuto ?? 0) - (b.minuto ?? 0));
  partido.golesLocal = goles.L;
  partido.golesVisitante = goles.V;

  const tieneRojas = eventos.some((e) => e.tipo === "roja");
  formularios.push({
    id: `for-${partido.id}`,
    partidoId: partido.id,
    terna: /** @type {[string, string, string]} */ (az.mezclar(ARBITROS).slice(0, 3)),
    observaciones: tieneRojas ? "Expulsión por juego brusco grave (dato ficticio)." : "",
    eventos,
    cargadoPor: SECRETARIO,
    cargadoEl: `${sumarDias(dia, 2)}T19:00:00.000Z`,
  });

  // Sanciones automáticas, con la misma regla que usa la app.
  for (const borrador of sancionesAutomaticas({ temporada, partido, eventos, eventosPrevios: eventosTemporada })) {
    /** @type {Sancion} */
    const sancion = { ...borrador, id: `san-${pad(sanciones.length + 1, 4)}`, cargoId: null };

    const esLaAmpliada = sancion.origen === "roja" && `${partido.id}|${sancion.equipoTemporadaId}` === ROJA_AMPLIADA;
    if (esLaAmpliada) {
      sancion.fechas = 3;
      sancion.observaciones = "Ampliada por el cuerpo neutral: agresión a un rival (dato ficticio).";
    }

    if (sancion.tipo === "multa") {
      /** @type {Cargo} */
      const cargo = {
        id: `car-mul-${pad(++multas, 3)}`,
        temporadaId: temporada.id,
        concepto: "Multa por rojas",
        monto: sancion.monto,
        equipoTemporadaId: sancion.equipoTemporadaId,
        inscripcionId: null,
        origen: "multa",
        origenId: sancion.id,
        fecha: dia,
        anulacion: null,
      };
      sancion.cargoId = cargo.id;
      cargos.push(cargo);
      indexarCargo(cargo);
      registrarPago(cargo, sumarDias(dia, 5), "Multas");
      agregar(movimientosPorCargo, cargo.id, movimientos[movimientos.length - 1]);
    }

    sanciones.push(sancion);
    if (sancion.jugadorId) agregar(sancionesPorJugador, sancion.jugadorId, sancion);
  }
  eventosTemporada.push(...eventos);
}

// ---------- Gastos por fecha jugada (montos ficticios) ----------

for (const dia of [...new Set(jugados.map((p) => p.dia))]) {
  const cantidad = jugados.filter((p) => p.dia === dia).length;
  for (const [concepto, subrubro, porPartido] of [
    ["Arbitrajes de la fecha", "Arbitraje", 2200],
    ["Alquiler de canchas", "Canchas", 1200],
  ]) {
    movimientos.push({
      id: `mov-${pad(movimientos.length + 1, 4)}`,
      tipo: "egreso",
      fecha: /** @type {string} */ (dia),
      responsable: TESORERA,
      concepto: /** @type {string} */ (concepto),
      rubro: "Egresos",
      subrubro: /** @type {string} */ (subrubro),
      observaciones: "Monto ficticio.",
      comprobante: `E-${pad(++egresos, 4)}`,
      monto: cantidad * /** @type {number} */ (porPartido),
      cargoId: null,
      anulacion: null,
    });
  }
}
