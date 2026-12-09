import { test } from "node:test";
import assert from "node:assert/strict";
import { armarFixturePublico } from "./fixture-publico.js";

const equipo = (n) => ({ id: `et-${n}`, deuda: 900, equipo: { id: `eq-${n}`, nombre: `Equipo ${n}`, iniciales: `E${n}`, escudo: null, delegado: "Privado" } });
const partido = (id, fechaId, datos = {}) => ({ id, fechaId, localId: "et-1", visitanteId: "et-2", canchaId: "can-1", dia: "2026-05-02", horaInicio: "14:00", horaFin: "15:45", golesLocal: null, golesVisitante: null, estado: "programado", ...datos });
const base = /** @type {any} */ ({
  torneos: [{ id: "t-2", nombre: "Clausura", orden: 2 }, { id: "t-1", nombre: "Apertura", orden: 1 }, { id: "t-3", nombre: "Liguilla", orden: 3 }],
  fechas: [{ id: "f-2", torneoId: "t-1", numero: 2, dia: null }, { id: "f-1", torneoId: "t-1", numero: 1, dia: "2026-05-02" }, { id: "f-3", torneoId: "t-2", numero: 1, dia: null }],
  partidos: [partido("p-1", "f-1", { estado: "jugado", golesLocal: 2, golesVisitante: 1, observacionInterna: "No fijado por deuda" }), partido("p-2", "f-2"), partido("p-3", "f-3", { estado: "sin-programar" })],
  equipos: [equipo(1), equipo(2)],
  canchas: [{ id: "can-1", nombre: "Cancha 1" }],
});

test("publica solo equipos, día, hora, cancha y resultado", () => {
  const [p] = armarFixturePublico(base).ruedas[0].fechas[0].partidos;
  assert.deepEqual(p, {
    local: { nombre: "Equipo 1", iniciales: "E1", escudo: null },
    visitante: { nombre: "Equipo 2", iniciales: "E2", escudo: null },
    estado: "jugado",
    dia: "2026-05-02",
    hora: "14:00",
    cancha: "Cancha 1",
    resultado: { local: 2, visitante: 1 },
  });
});

test("ordena ruedas y fechas, sin las ruedas que no tienen partidos", () => {
  const { ruedas } = armarFixturePublico(base);
  assert.deepEqual(ruedas.map((r) => [r.nombre, r.fechas.map((f) => f.numero)]), [["Apertura", [1, 2]], ["Clausura", [1]]]);
});

test("encuentra la próxima fecha y la última con resultados", () => {
  const { proxima, ultima } = armarFixturePublico(base);
  assert.equal(proxima?.id, "f-2");
  assert.equal(ultima?.id, "f-1");
  const vacio = armarFixturePublico({ ...base, partidos: [] });
  assert.deepEqual(vacio, { ruedas: [], proxima: null, ultima: null });
});

test("un partido suspendido no muestra día ni resultado", () => {
  const { ruedas } = armarFixturePublico({ ...base, partidos: [partido("p-1", "f-1", { estado: "suspendido", golesLocal: 1, golesVisitante: 0 })] });
  const [p] = ruedas[0].fechas[0].partidos;
  assert.deepEqual([p.estado, p.dia, p.hora, p.cancha, p.resultado], ["suspendido", null, null, null, null]);
});
