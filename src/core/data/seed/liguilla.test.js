import { test } from "node:test";
import assert from "node:assert/strict";
import { generarSeed } from "./index.js";

const { fechas, partidos } = generarSeed();
const fechasLiguilla = fechas.filter((f) => f.torneo_id === "tor-2026-lg");
const deLaFecha = (id) => partidos.filter((p) => p.fecha_id === id);

test("la Liguilla de ejemplo tiene 5 fechas de 3 partidos, y cada equipo juega una vez por fecha", () => {
  assert.equal(fechasLiguilla.length, 5);
  for (const f of fechasLiguilla) {
    const equipos = deLaFecha(f.id).flatMap((p) => [p.local_id, p.visitante_id]);
    assert.equal(equipos.length, 6);
    assert.equal(new Set(equipos).size, 6);
  }
});

test("los 6 equipos de la Liguilla juegan todos contra todos una sola vez", () => {
  const cruces = fechasLiguilla.flatMap((f) => deLaFecha(f.id)).map((p) => [p.local_id, p.visitante_id].sort().join("|"));
  assert.equal(new Set(cruces).size, 15);
  assert.equal(new Set(cruces.flatMap((c) => c.split("|"))).size, 6);
});
