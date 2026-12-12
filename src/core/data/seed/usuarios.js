/** Seed: usuarios de la demo. Nombres ficticios. */

import { pad } from "./azar.js";
import { equipos } from "./equipos.js";

const DELEGADOS = [
  "Andrés Viera", "Bruno Techera", "Diego Larrosa", "Esteban Piriz", "Facundo Olivera", "Gastón Montero",
  "Hernán Duarte", "Ignacio Ramos", "Joaquín Fagúndez", "Leandro Bentancor", "Marcelo Cabrera", "Pablo Machado",
];

/** @type {import('../../domain/modelos.js').Usuario[]} */
export const usuarios = [
  { id: "usr-cn-01", nombre: "Ricardo Méndez", rol: "cuerpo-neutral", cargo: "Presidente", equipo_id: null },
  { id: "usr-cn-02", nombre: "Laura Sosa", rol: "cuerpo-neutral", cargo: "Tesorera", equipo_id: null },
  { id: "usr-cn-03", nombre: "Martín Acosta", rol: "cuerpo-neutral", cargo: "Secretario", equipo_id: null },
  ...equipos.map((e, i) => ({
    id: `usr-del-${pad(i + 1, 2)}`,
    nombre: DELEGADOS[i],
    rol: /** @type {const} */ ("delegado"),
    cargo: null,
    equipo_id: e.id,
  })),
];
