import assert from "node:assert/strict";
import { test } from "node:test";

import { generarPlanillaJugadores } from "./planilla-jugadores.js";

const lista = (cantidad) =>
  Array.from({ length: cantidad }, (_, i) => ({ numero: i + 1, nombre: "Jugador", apellido: `Ejemplo ${i + 1}` }));

/** Textos impresos en cada hoja, en el orden en que se dibujan. */
function textosPorHoja(pdf) {
  const crudo = Buffer.from(pdf).toString("latin1");
  return [...crudo.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map(([, hoja]) =>
    [...hoja.matchAll(/\((.*)\) Tj/g)].map(([, t]) => t.replace(/\\([\\()])/g, "$1")),
  );
}

const jugadoresDe = (hoja) => hoja.filter((t) => t.startsWith("JUGADOR EJEMPLO"));

test("una lista que entra en una hoja lleva los datos del partido y el resultado juntos", () => {
  const hojas = textosPorHoja(generarPlanillaJugadores(3, "Equipo Local", true, lista(49)));
  assert.equal(hojas.length, 1);
  assert.ok(hojas[0].includes("FECHA 3"));
  assert.ok(hojas[0].includes("RESULTADO DEL PARTIDO"));
  assert.equal(jugadoresDe(hojas[0]).length, 49);
  assert.ok(!hojas[0].some((t) => t.startsWith("Hoja ")));
});

test("con varias hojas, los datos van solo en la primera y el resultado solo en la última", () => {
  for (const cantidad of [50, 51, 65, 105, 106, 180]) {
    const hojas = textosPorHoja(generarPlanillaJugadores(3, "Equipo Local", true, lista(cantidad)));
    assert.ok(hojas.length > 1, `${cantidad} jugadores`);
    hojas.forEach((hoja, i) => {
      const esPrimera = i === 0;
      const esUltima = i === hojas.length - 1;
      for (const dato of ["FECHA 3", "EQUIPO LOCAL", "CANCHA", "FIRMA DEL DELEGADO"]) assert.equal(hoja.includes(dato), esPrimera, dato);
      assert.equal(hoja.includes("RESULTADO DEL PARTIDO"), esUltima);
      assert.ok(hoja.includes("FIRMA DEL JUGADOR"), "cada hoja repite el encabezado de la tabla");
      assert.ok(hoja.includes(`Hoja ${i + 1} de ${hojas.length}`));
      assert.ok(jugadoresDe(hoja).length >= 5, "ninguna hoja queda casi vacía");
    });
    // No se pierde ni se repite nadie.
    assert.deepEqual(hojas.flatMap(jugadoresDe), lista(cantidad).map((j) => `JUGADOR EJEMPLO ${j.numero}`));
  }
});

test("todo entra en la hoja y al final queda lugar para firmar", () => {
  for (let cantidad = 0; cantidad <= 200; cantidad++) {
    const crudo = Buffer.from(generarPlanillaJugadores(1, "Equipo", false, lista(cantidad))).toString("latin1");
    const hojas = crudo.split("endstream").slice(0, -1);
    hojas.forEach((hoja, i) => {
      const bordes = [...hoja.matchAll(/^[\d.-]+ ([\d.-]+) [\d.-]+ [\d.-]+ re S$/gm)].map((b) => Number(b[1]));
      // Debajo del último borde: 10 mm de margen y, en la última hoja, 25 mm más para las firmas.
      const libreMm = (Math.min(...bordes) * 25.4) / 72;
      assert.ok(libreMm >= (i === hojas.length - 1 ? 34.9 : 9.9), `${cantidad} jugadores, hoja ${i + 1}: ${libreMm} mm`);
    });
  }
});

test("el equipo va en su lado y el del rival queda en blanco", () => {
  const xDelEquipo = (esLocal) => {
    const crudo = Buffer.from(generarPlanillaJugadores(1, "Deportivo Ejemplo", esLocal, [])).toString("latin1");
    return Number(crudo.match(/Tf ([\d.]+) [\d.]+ Td \(DEPORTIVO EJEMPLO\)/)?.[1]);
  };
  const mitad = (216 / 25.4) * 36;
  assert.ok(xDelEquipo(true) < mitad);
  assert.ok(xDelEquipo(false) > mitad);
});

test("ordena por número, respeta los saltos y no modifica la lista recibida", () => {
  const jugadores = [
    { numero: 7, nombre: "Ana", apellido: "Núñez" },
    { numero: 2, nombre: "Iván (h)", apellido: "Kovač" },
  ];
  const [hoja] = textosPorHoja(generarPlanillaJugadores(1, "Equipo", true, jugadores));
  const i = hoja.indexOf("FIRMA DEL JUGADOR");
  assert.deepEqual(hoja.slice(i + 1, i + 5), ["2", "IVÁN (H) KOVAC", "7", "ANA NÚÑEZ"]);
  assert.deepEqual(jugadores.map((j) => j.numero), [7, 2]);
});

test("la tabla de posiciones del PDF apunta a cada objeto", () => {
  const crudo = Buffer.from(generarPlanillaJugadores(1, "Ñandú (B)", true, lista(65))).toString("latin1");
  assert.ok(crudo.startsWith("%PDF-1.4"));
  const inicio = Number(crudo.match(/startxref\n(\d+)/)?.[1]);
  assert.ok(crudo.startsWith("xref", inicio));
  [...crudo.slice(inicio).matchAll(/^(\d{10}) 00000 n/gm)].forEach(([, posicion], i) => {
    assert.ok(crudo.startsWith(`${i + 1} 0 obj`, Number(posicion)));
  });
});

test("rechaza un número de fecha que no es entero", () => {
  assert.throws(() => generarPlanillaJugadores(1.5, "Equipo", true, []), TypeError);
  assert.throws(() => generarPlanillaJugadores(/** @type {any} */ ("3"), "Equipo", true, []), TypeError);
});
