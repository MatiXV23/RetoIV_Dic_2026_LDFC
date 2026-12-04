import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularHabilitacion, habilitacionEquipo } from "./habilitacion.js";

/** @returns {import('./modelos.js').Inscripcion} */
function inscripcion(datos = {}) {
  return {
    id: "ins-1",
    jugadorId: "jug-1",
    equipoTemporadaId: "et-1",
    numero: 10,
    cupo: "primera",
    fecha: "2026-04-01",
    cedulaValidadaEl: "2026-04-02",
    fotoValidadaEl: "2026-04-02",
    firmaValidadaEl: "2026-04-02",
    penaOfi: false,
    descartadoDesde: null,
    baja: null,
    cargadaPor: "usr-1",
    anulacion: null,
    ...datos,
  };
}

/** @returns {import('./modelos.js').Cargo} */
function cargo(datos = {}) {
  return {
    id: "car-1",
    temporadaId: "tem-2026",
    concepto: "Inscripción",
    monto: 450,
    equipoTemporadaId: "et-1",
    inscripcionId: "ins-1",
    origen: "inscripcion",
    origenId: "ins-1",
    fecha: "2026-04-01",
    anulacion: null,
    ...datos,
  };
}

/** @returns {import('./modelos.js').Movimiento} */
function pago(cargoId, fecha, monto) {
  return {
    id: `mov-${cargoId}`,
    tipo: "ingreso",
    fecha,
    responsable: "usr-1",
    concepto: "Pago",
    rubro: "Ingresos",
    subrubro: "",
    observaciones: "",
    comprobante: "",
    monto,
    cargoId,
    anulacion: null,
  };
}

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
    golesLocal: 1,
    golesVisitante: 0,
    estado,
  };
}

/** Datos de un jugador en regla; cada test cambia lo que necesita. */
function datos(cambios = {}) {
  return {
    inscripcion: inscripcion(),
    sanciones: [],
    partidosEquipo: [],
    cargosJugador: [cargo()],
    cargosEquipo: [],
    movimientos: [pago("car-1", "2026-04-03", 450)],
    ...cambios,
  };
}

const codigos = (h) => h.motivos.map((m) => m.codigo);

test("un jugador en regla está habilitado", () => {
  const h = calcularHabilitacion(datos(), "2026-05-02");
  assert.equal(h.habilitado, true);
  assert.deepEqual(h.motivos, []);
});

test("sin inscripción no está habilitado", () => {
  const h = calcularHabilitacion(datos({ inscripcion: null }), "2026-05-02");
  assert.equal(h.habilitado, false);
  assert.deepEqual(codigos(h), ["sin-inscripcion"]);
});

test("una inscripción posterior al partido no habilita ese partido", () => {
  const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ fecha: "2026-05-10" }) }), "2026-05-02");
  assert.ok(codigos(h).includes("inscripcion-posterior"));
});

test("dado de baja por pase no juega con el equipo de origen", () => {
  const baja = { fecha: "2026-07-04", motivo: "pase", paseId: "pas-1" };
  assert.equal(calcularHabilitacion(datos({ inscripcion: inscripcion({ baja }) }), "2026-06-27").habilitado, true);
  const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ baja }) }), "2026-07-11");
  assert.deepEqual(codigos(h), ["baja"]);
});

test("falta de firma, foto o cédula: cada una es un motivo", () => {
  const h = calcularHabilitacion(
    datos({ inscripcion: inscripcion({ firmaValidadaEl: null, fotoValidadaEl: null, cedulaValidadaEl: null }) }),
    "2026-05-02",
  );
  assert.deepEqual(codigos(h), ["falta-cedula", "falta-foto", "falta-firma"]);
  assert.equal(h.motivos[2].texto, "Falta la firma.");
});

test("la documentación validada después del partido no lo habilita para ese partido", () => {
  const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ firmaValidadaEl: "2026-05-10" }) }), "2026-05-02");
  assert.deepEqual(codigos(h), ["falta-firma"]);
});

test("con una suspensión pendiente no está habilitado y dice cuántas fechas le quedan", () => {
  /** @type {import('./modelos.js').Sancion} */
  const sancion = {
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
  };
  const partidosEquipo = [partido("2026-05-02"), partido("2026-05-09"), partido("2026-05-16", "programado")];
  const h = calcularHabilitacion(datos({ sanciones: [sancion], partidosEquipo }), "2026-05-16");
  assert.equal(h.habilitado, false);
  assert.equal(h.motivos[0].texto, "Sanción: le quedan 2 fechas de 3.");
});

test("descartado por jugar en la liga oficial desde una fecha", () => {
  const ins = inscripcion({ descartadoDesde: "2026-09-12" });
  assert.equal(calcularHabilitacion(datos({ inscripcion: ins }), "2026-09-05").habilitado, true);
  assert.deepEqual(codigos(calcularHabilitacion(datos({ inscripcion: ins }), "2026-09-19")), ["descartado"]);
});

test("con la inscripción impaga no está habilitado", () => {
  const h = calcularHabilitacion(datos({ movimientos: [] }), "2026-05-02");
  assert.deepEqual(codigos(h), ["deuda-jugador"]);
  assert.match(h.motivos[0].texto, /^Debe inscripción \(\$\s?450\)\.$/);
});

test("el pago habilita desde el día en que se registró", () => {
  const movimientos = [pago("car-1", "2026-05-02", 450)];
  assert.equal(calcularHabilitacion(datos({ movimientos }), "2026-04-25").habilitado, false);
  assert.equal(calcularHabilitacion(datos({ movimientos }), "2026-05-02").habilitado, true);
});

test("una multa impaga del equipo inhabilita a todos sus jugadores", () => {
  const multa = cargo({ id: "car-m", concepto: "Multa por rojas", monto: 3600, inscripcionId: null, origen: "multa", fecha: "2026-06-06" });
  const h = calcularHabilitacion(datos({ cargosEquipo: [multa] }), "2026-06-13");
  assert.equal(h.habilitado, false);
  assert.deepEqual(codigos(h), ["deuda-equipo"]);
  assert.match(h.motivos[0].texto, /Multa por rojas/);

  const equipo = habilitacionEquipo({ cargosEquipo: [multa], movimientos: [pago("car-m", "2026-06-10", 3600)] }, "2026-06-13");
  assert.equal(equipo.habilitado, true);
});

test("acumula todos los motivos a la vez", () => {
  const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ firmaValidadaEl: null }), movimientos: [] }), "2026-05-02");
  assert.deepEqual(codigos(h), ["falta-firma", "deuda-jugador"]);
});

test("calcula avisos si se le pasan los eventos", () => {
  const evento = { tipo: "amarilla", jugadorId: "jug-1", inscripcionId: "ins-1", equipoTemporadaId: "et-1", minuto: null };
  const h = calcularHabilitacion(
    datos({ paraAvisos: { eventosTemporada: [evento, evento, evento, evento], parametros: { amarillasPorFecha: 5 } } }),
    "2026-05-02",
  );
  assert.equal(h.habilitado, true);
  assert.deepEqual(h.avisos.map((a) => a.codigo), ["amarilla-mas"]);
});
