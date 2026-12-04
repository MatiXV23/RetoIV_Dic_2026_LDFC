import { test } from "node:test";
import assert from "node:assert/strict";
import { generarCruces, invertirLocalia } from "./fixture.js";

test("con 12 equipos hay 11 fechas de 6 partidos", () => {
  const cruces = generarCruces(12);
  assert.equal(cruces.length, 11);
  assert.ok(cruces.every((fecha) => fecha.length === 6));
});

test("todos juegan contra todos una sola vez", () => {
  const vistos = new Set();
  for (const fecha of generarCruces(12)) {
    const enLaFecha = new Set();
    for (const [a, b] of fecha) {
      const clave = [Math.min(a, b), Math.max(a, b)].join("-");
      assert.ok(!vistos.has(clave), `se repite ${clave}`);
      vistos.add(clave);
      assert.ok(!enLaFecha.has(a) && !enLaFecha.has(b), "un equipo juega dos veces en la misma fecha");
      enLaFecha.add(a);
      enLaFecha.add(b);
    }
  }
  assert.equal(vistos.size, (12 * 11) / 2);
});

test("con un número impar, uno queda libre en cada fecha", () => {
  const cruces = generarCruces(5);
  assert.equal(cruces.length, 5);
  assert.ok(cruces.every((fecha) => fecha.length === 2));
});

test("la segunda rueda invierte la localía", () => {
  const primera = generarCruces(4);
  const segunda = invertirLocalia(primera);
  assert.deepEqual(segunda[0][0], [primera[0][0][1], primera[0][0][0]]);
});
