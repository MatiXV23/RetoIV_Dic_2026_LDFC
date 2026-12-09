import assert from "node:assert/strict";
import { test } from "node:test";

import { generarFormularioArbitral } from "./formulario-arbitral.js";

const crudo = (...args) => Buffer.from(generarFormularioArbitral(...args)).toString("latin1");
const textos = (pdf) => [...pdf.matchAll(/\((.*)\) Tj/g)].map(([, t]) => t.replace(/\\([\\()])/g, "$1"));
const veces = (lista, texto) => lista.filter((t) => t === texto).length;

test("imprime la fecha, la rueda y los dos equipos en una sola hoja", () => {
  const pdf = crudo(10, "Segunda rueda", "Equipo Uno", "Equipo Dos");
  assert.equal([...pdf.matchAll(/\/Type \/Page /g)].length, 1);
  const impresos = textos(pdf);
  assert.equal(veces(impresos, "10"), 1);
  assert.equal(veces(impresos, "SEGUNDA RUEDA"), 1);
  // Cada equipo va en el resultado y en el encabezado de goles y de amarillas.
  for (const [lado, equipo] of [["LOCATARIO", "EQUIPO UNO"], ["VISITANTE", "EQUIPO DOS"]]) {
    assert.equal(impresos[impresos.indexOf(lado) + 1], equipo);
    assert.equal(veces(impresos, `${lado}: ${equipo}`), 2);
  }
});

test("todo entra en la hoja, con 25 mm libres al pie para firmar", () => {
  const pdf = crudo(1, "Liguilla", "Equipo Uno", "Equipo Dos");
  const cajas = [...pdf.matchAll(/([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) re [SB]/g)].map((c) => c.slice(1).map(Number));
  const mm = (puntos) => (puntos * 25.4) / 72;
  assert.ok(mm(Math.min(...cajas.map(([, y]) => y))) >= 25);
  assert.ok(mm(Math.min(...cajas.map(([x]) => x))) >= 12.9);
  assert.ok(mm(Math.max(...cajas.map(([x, , ancho]) => x + ancho))) <= 216 - 12.9);
});

test("la tabla de posiciones del PDF apunta a cada objeto", () => {
  const pdf = crudo(1, "Liguilla", "Ñandú (B)", "Equipo Dos");
  const inicio = Number(pdf.match(/startxref\n(\d+)/)?.[1]);
  assert.ok(pdf.startsWith("xref", inicio));
  [...pdf.slice(inicio).matchAll(/^(\d{10}) 00000 n/gm)].forEach(([, posicion], i) => {
    assert.ok(pdf.startsWith(`${i + 1} 0 obj`, Number(posicion)));
  });
});

test("rechaza un número de fecha que no es entero", () => {
  assert.throws(() => generarFormularioArbitral(NaN, "Liguilla", "Equipo Uno", "Equipo Dos"), TypeError);
});
