// Corré `node ejemplo.js`: crea planilla.pdf y arbitral.pdf en la carpeta actual.

import { writeFileSync } from "node:fs";
import { generarFormularioArbitral, generarPlanillaJugadores } from "./pdfGenerator.js";

const jugadores = [
  { numero_lbf: 1, nombre: "Martín", apellido: "Ejemplo" },
  { numero_lbf: 2, nombre: "Lucía", apellido: "Prueba" },
];

// (num_fecha, nombre_equipo, es_local, jugadores)
writeFileSync("planilla.pdf", generarPlanillaJugadores(3, "Equipo Uno", true, jugadores));

// (num_fecha, rueda, nombre_local, nombre_visitante)
writeFileSync("arbitral.pdf", generarFormularioArbitral(3, "Liguilla", "Equipo Uno", "Equipo Dos"));
