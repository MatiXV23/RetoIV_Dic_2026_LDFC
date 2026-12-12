/**
 * Seed: una temporada anterior, para consultar. Tiene otro formato a propósito (10 equipos, una sola rueda y una
 * Liguilla de 4), porque las ruedas y las fechas se deciden cada año (C-01). Resultados ficticios.
 * Solo tiene los resultados: no hay listas de buena fe, planillas ni formularios de ese año.
 */

import { calcularTabla } from "../../domain/tabla-posiciones.js";
import { crearAzar, pad } from "./azar.js";
import { canchas } from "./canchas.js";
import { fechasTodosContraTodos } from "./cruces.js";
import { equipos } from "./equipos.js";
import { temporadas } from "./temporadas.js";

/** @typedef {import('../../domain/modelos.js').Partido} Partido */

const { elegir, entero, mezclar } = crearAzar(2025);

/** @type {import('../../domain/modelos.js').Temporada} */
export const temporada2025 = {
  ...temporadas[0],
  id: "tem-2025",
  anio: 2025,
  nombre: "Temporada 2025",
  inicio: "2025-04-01",
  fin: "2025-12-14",
  dia_pases: "2025-08-02",
  inicio_liguilla: "2025-11-15",
};

const participantes = equipos.slice(0, 10);
const lugares = mezclar(participantes.map((_, i) => i + 1)); // orden ficticio de los cruces de la rueda

/** @type {import('../../domain/modelos.js').EquipoTemporada[]} */
export const equiposTemporada2025 = participantes.map((e, i) => ({
  id: `et-2025-${pad(i + 1, 2)}`,
  equipo_id: e.id,
  temporada_id: temporada2025.id,
  confirmado: true,
  estado: "activo",
}));

/** @type {import('../../domain/modelos.js').Torneo[]} */
export const torneos2025 = [
  { id: "tor-2025-ru", temporada_id: temporada2025.id, tipo: "rueda", nombre: "Rueda única", orden: 1 },
  { id: "tor-2025-lg", temporada_id: temporada2025.id, tipo: "liguilla", nombre: "Liguilla", orden: 2 },
];

/** @type {import('../../domain/modelos.js').Fecha[]} */
export const fechas2025 = [];
/** @type {Partido[]} */
export const partidos2025 = [];

/**
 * Carga una rueda ya jugada, todos contra todos.
 * @param {string} clave  `ru` o `lg`
 * @param {string[]} equiposEnOrden  ids de EquipoTemporada, en el orden de los cruces
 * @param {string} primerDia
 */
function jugarRueda(clave, equiposEnOrden, primerDia) {
  for (const { numero, dia, partidos } of fechasTodosContraTodos(equiposEnOrden, primerDia)) {
    const fechaId = `fec-2025-${clave}-${pad(numero, 2)}`;
    fechas2025.push({ id: fechaId, torneo_id: `tor-2025-${clave}`, numero, dia });
    const canchasDeLaFecha = mezclar(canchas);
    partidos.forEach((cruce, i) =>
      partidos2025.push({
        id: `par-2025-${clave}-${pad(numero, 2)}-${pad(i + 1, 2)}`,
        fecha_id: fechaId,
        ...cruce,
        cancha_id: canchasDeLaFecha[i % canchas.length].id,
        dia,
        hora_inicio: elegir(["14:00", "16:00"]),
        goles_local: entero(0, 4),
        goles_visitante: entero(0, 3),
        estado: "jugado",
      }),
    );
  }
}

jugarRueda("ru", equiposTemporada2025.map((et, i) => ({ id: et.id, lugar: lugares[i] })).sort((a, b) => a.lugar - b.lugar).map((x) => x.id), "2025-05-31");
const tabla = calcularTabla(equiposTemporada2025.map((et) => et.id), partidos2025, temporada2025.parametros);
jugarRueda("lg", tabla.slice(0, 4).map((fila) => fila.equipo_temporada_id), temporada2025.inicio_liguilla);
