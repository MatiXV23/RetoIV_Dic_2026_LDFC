import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularHabilitacion, habilitacionEquipo } from "./habilitacion.js";

/** @returns {import('./modelos.js').Inscripcion} */
function inscripcion(datos = {}) {
  return {
    id: "ins-1",
    jugador_id: "jug-1",
    equipo_temporada_id: "et-1",
    numero_lbf: 10,
    cupo: "primera",
    fecha: "2026-04-01",
    cedula_validada_el: "2026-04-02",
    foto_validada_el: "2026-04-02",
    firma_validada_el: "2026-04-02",
    pena_ofi: false,
    descartado_desde: null,
    baja: null,
    cargada_por: "usr-1",
    anulacion: null,
    ...datos,
  };
}

/** @returns {import('./modelos.js').Cargo} */
function cargo(datos = {}) {
  return {
    id: "car-1",
    temporada_id: "tem-2026",
    concepto: "Inscripción",
    monto: 450,
    equipo_temporada_id: "et-1",
    inscripcion_id: "ins-1",
    origen: "inscripcion",
    origen_id: "ins-1",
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
    observaciones: "",
    comprobante: "",
    monto,
    cargo_id: cargoId,
    anulacion: null,
  };
}

/** @returns {import('./modelos.js').Partido} */
function partido(dia, estado = "jugado") {
  return {
    id: `par-${dia}`,
    fecha_id: "f",
    local_id: "et-1",
    visitante_id: "et-2",
    cancha_id: null,
    dia,
    hora_inicio: null,
    goles_local: 1,
    goles_visitante: 0,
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
  const baja = { fecha: "2026-07-04", motivo: "pase", pase_id: "pas-1" };
  assert.equal(calcularHabilitacion(datos({ inscripcion: inscripcion({ baja }) }), "2026-06-27").habilitado, true);
  const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ baja }) }), "2026-07-11");
  assert.deepEqual(codigos(h), ["baja"]);
});

test("falta de firma, foto o cédula: cada una es un motivo", () => {
  const h = calcularHabilitacion(
    datos({ inscripcion: inscripcion({ firma_validada_el: null, foto_validada_el: null, cedula_validada_el: null }) }),
    "2026-05-02",
  );
  assert.deepEqual(codigos(h), ["falta-cedula", "falta-foto", "falta-firma"]);
  assert.equal(h.motivos[2].texto, "Falta la firma.");
});

test("la documentación validada después del partido no lo habilita para ese partido", () => {
  const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ firma_validada_el: "2026-05-10" }) }), "2026-05-02");
  assert.deepEqual(codigos(h), ["falta-firma"]);
});

test("con una suspensión pendiente no está habilitado y dice cuántas fechas le quedan", () => {
  /** @type {import('./modelos.js').Sancion} */
  const sancion = {
    id: "san-1",
    temporada_id: "tem-2026",
    tipo: "suspension",
    origen: "roja",
    jugador_id: "jug-1",
    inscripcion_id: "ins-1",
    equipo_temporada_id: "et-1",
    fechas: 3,
    monto: 0,
    partido_id: "par-2026-05-02",
    fecha: "2026-05-02",
    observaciones: "",
    cargo_id: null,
    anulacion: null,
  };
  const partidosEquipo = [partido("2026-05-02"), partido("2026-05-09"), partido("2026-05-16", "programado")];
  const h = calcularHabilitacion(datos({ sanciones: [sancion], partidosEquipo }), "2026-05-16");
  assert.equal(h.habilitado, false);
  assert.equal(h.motivos[0].texto, "Sanción: le quedan 2 fechas de 3.");
});

test("descartado por jugar en la liga oficial desde una fecha", () => {
  const ins = inscripcion({ descartado_desde: "2026-09-12" });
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
  const multa = cargo({ id: "car-m", concepto: "Multa por rojas", monto: 3600, inscripcion_id: null, origen: "multa", fecha: "2026-06-06" });
  const h = calcularHabilitacion(datos({ cargosEquipo: [multa] }), "2026-06-13");
  assert.equal(h.habilitado, false);
  assert.deepEqual(codigos(h), ["deuda-equipo"]);
  assert.match(h.motivos[0].texto, /Multa por rojas/);

  const equipo = habilitacionEquipo({ cargosEquipo: [multa], movimientos: [pago("car-m", "2026-06-10", 3600)] }, "2026-06-13");
  assert.equal(equipo.habilitado, true);
});

test("acumula todos los motivos a la vez", () => {
  const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ firma_validada_el: null }), movimientos: [] }), "2026-05-02");
  assert.deepEqual(codigos(h), ["falta-firma", "deuda-jugador"]);
});

test("calcula avisos si se le pasan los eventos", () => {
  const evento = { tipo: "amarilla", jugador_id: "jug-1", inscripcion_id: "ins-1", equipo_temporada_id: "et-1", minuto: null };
  const h = calcularHabilitacion(
    datos({ paraAvisos: { eventosTemporada: [evento, evento, evento, evento], parametros: { amarillas_por_fecha: 5 } } }),
    "2026-05-02",
  );
  assert.equal(h.habilitado, true);
  assert.deepEqual(h.avisos.map((a) => a.codigo), ["amarilla-mas"]);
});
