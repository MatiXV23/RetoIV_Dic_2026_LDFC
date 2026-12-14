import assert from "node:assert/strict";
import { test } from "node:test";

import { generarFormularioArbitral } from "./formulario-arbitral.js";
import { generarFormulariosPartido } from "./formularios-partido.js";
import { generarPlanillaJugadores } from "./planilla-jugadores.js";

const lista = (cantidad, apellido) => Array.from({ length: cantidad }, (_, i) => ({ numero: i + 1, nombre: "Jugador", apellido }));
const hojas = (pdf) => [...Buffer.from(pdf).toString("latin1").matchAll(/stream\n([\s\S]*?)\nendstream/g)].map(([, hoja]) => hoja);

test("junta el formulario arbitral y las dos planillas, iguales a los sueltos", () => {
  const locales = lista(65, "Uno");
  const visitantes = lista(30, "Dos");
  const juntos = hojas(generarFormulariosPartido(10, "Liguilla", "Equipo Uno", locales, "Equipo Dos", visitantes));
  assert.equal(juntos.length, 1 + 2 + 1);
  assert.deepEqual(juntos, [
    ...hojas(generarFormularioArbitral(10, "Liguilla", "Equipo Uno", "Equipo Dos")),
    ...hojas(generarPlanillaJugadores(10, "Equipo Uno", true, locales)),
    ...hojas(generarPlanillaJugadores(10, "Equipo Dos", false, visitantes)),
  ]);
});
