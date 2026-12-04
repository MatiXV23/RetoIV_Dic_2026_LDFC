import { test } from "node:test";
import assert from "node:assert/strict";
import { seguimientoSuspension } from "./seguimiento-sanciones.js";

/** @returns {import('./modelos.js').Partido} */
function partido(dia, estado = "jugado") {
  return {
    id: `par-${dia}`,
    fechaId: "f",
    localId: "et-1",
    visitanteId: "et-2",
    canchaId: null,
    dia,
    horaInicio: null,
    horaFin: null,
    golesLocal: null,
    golesVisitante: null,
    estado,
  };
}

/** @returns {import('./modelos.js').Sancion} */
function suspension(datos = {}) {
  return {
    id: "san-1",
    temporadaId: "tem-2026",
    tipo: "suspension",
    origen: "roja",
    jugadorId: "jug-1",
    inscripcionId: "ins-1",
    equipoTemporadaId: "et-1",
    fechas: 3,
    monto: 0,
    partidoId: "par-2026-05-02",
    fecha: "2026-05-02",
    observaciones: "",
    cargoId: null,
    anulacion: null,
    ...datos,
  };
}

const partidos = [
  partido("2026-05-02"), // el que la originó
  partido("2026-05-09"),
  partido("2026-05-16", "suspendido"),
  partido("2026-05-23"),
  partido("2026-05-30", "programado"),
  partido("2026-06-06", "programado"),
];

const ids = (lista) => lista.map((p) => p.id);

test("separa fechas cumplidas, partidos que no cuentan y próximos", () => {
  const s = seguimientoSuspension(suspension(), partidos, "2026-05-28");
  assert.deepEqual(ids(s.cumplidos), ["par-2026-05-09", "par-2026-05-23"]);
  assert.deepEqual(ids(s.noCuentan), ["par-2026-05-16"]);
  assert.equal(s.pendientes, 1);
  assert.deepEqual(ids(s.proximos), ["par-2026-05-30"]);
  assert.equal(s.sinDia, 0);
});

test("cuando no hay partidos con día suficientes, cuenta las fechas sin día", () => {
  const s = seguimientoSuspension(suspension({ fechas: 5 }), partidos, "2026-05-28");
  assert.equal(s.pendientes, 3);
  assert.deepEqual(ids(s.proximos), ["par-2026-05-30", "par-2026-06-06"]);
  assert.equal(s.sinDia, 1);
});

test("una suspensión cumplida no lista suspendidos posteriores al último cumplido", () => {
  const s = seguimientoSuspension(suspension({ fechas: 1 }), partidos, "2026-06-30");
  assert.deepEqual(ids(s.cumplidos), ["par-2026-05-09"]);
  assert.deepEqual(ids(s.noCuentan), []);
  assert.equal(s.pendientes, 0);
  assert.deepEqual(s.proximos, []);
});

test("una anulada no tiene pendientes", () => {
  const anulada = suspension({ anulacion: { motivo: "Error", responsable: "usr-1", fecha: "2026-05-03" } });
  const s = seguimientoSuspension(anulada, partidos, "2026-05-10");
  assert.equal(s.pendientes, 0);
  assert.deepEqual(s.proximos, []);
});

test("una sanción que empieza a correr después de la fecha tiene todas las fechas pendientes", () => {
  const s = seguimientoSuspension(suspension({ fecha: "2026-05-24" }), partidos, "2026-05-20");
  assert.equal(s.pendientes, 3);
  assert.deepEqual(ids(s.cumplidos), []);
});
