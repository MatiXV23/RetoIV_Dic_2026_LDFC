/**
 * Seed: una temporada anterior, para consultar. Tiene otro formato a propósito (10 equipos, una sola rueda y una
 * Liguilla de 4), porque las ruedas y las fechas se deciden cada año (C-01). Resultados ficticios.
 * Solo tiene los resultados: no hay listas de buena fe, planillas ni formularios de ese año.
 */

import { fechasDePlantilla } from "../../domain/armado-fixture.js";
import { calcularTabla } from "../../domain/tabla-posiciones.js";
import { crearAzar, pad } from "./azar.js";
import { canchas } from "./canchas.js";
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
  cierreListaBuenaFe: "2025-04-05",
  diaPases: "2025-08-02",
  inicioLiguilla: "2025-11-15",
};

const participantes = equipos.slice(0, 10);
const posiciones = mezclar(participantes.map((_, i) => i + 1));

/** @type {import('../../domain/modelos.js').EquipoTemporada[]} */
export const equiposTemporada2025 = participantes.map((e, i) => ({
  id: `et-2025-${pad(i + 1, 2)}`,
  equipoId: e.id,
  temporadaId: temporada2025.id,
  posicion: posiciones[i],
  confirmado: true,
  estado: "activo",
}));

/** @type {import('../../domain/modelos.js').Torneo[]} */
export const torneos2025 = [
  { id: "tor-2025-ru", temporadaId: temporada2025.id, tipo: "rueda", nombre: "Rueda única", orden: 1 },
  { id: "tor-2025-lg", temporadaId: temporada2025.id, tipo: "liguilla", nombre: "Liguilla", orden: 2 },
];

/** @type {import('../../domain/modelos.js').Fecha[]} */
export const fechas2025 = [];
/** @type {Partido[]} */
export const partidos2025 = [];

/**
 * Carga una rueda ya jugada con la plantilla de cruces.
 * @param {string} clave  `ru` o `lg`
 * @param {string[]} equiposEnOrden  ids de EquipoTemporada, de la posición 1 en adelante
 * @param {string} primerDia
 */
function jugarRueda(clave, equiposEnOrden, primerDia) {
  const plantilla = fechasDePlantilla({ posiciones: Object.fromEntries(equiposEnOrden.map((id, i) => [id, i + 1])), invertir: false, primerDia });
  if (!plantilla.ok) throw new Error("La plantilla del seed 2025 no es válida.");
  for (const { numero, dia, partidos } of plantilla.fechas) {
    const fechaId = `fec-2025-${clave}-${pad(numero, 2)}`;
    fechas2025.push({ id: fechaId, torneoId: `tor-2025-${clave}`, numero, dia });
    const canchasDeLaFecha = mezclar(canchas);
    partidos.forEach((cruce, i) =>
      partidos2025.push({
        id: `par-2025-${clave}-${pad(numero, 2)}-${pad(i + 1, 2)}`,
        fechaId,
        ...cruce,
        canchaId: canchasDeLaFecha[i % canchas.length].id,
        dia,
        ...elegir([{ horaInicio: "14:00", horaFin: "15:45" }, { horaInicio: "16:00", horaFin: "17:45" }]),
        golesLocal: entero(0, 4),
        golesVisitante: entero(0, 3),
        estado: "jugado",
      }),
    );
  }
}

jugarRueda("ru", [...equiposTemporada2025].sort((a, b) => (a.posicion ?? 0) - (b.posicion ?? 0)).map((et) => et.id), "2025-05-31");
const tabla = calcularTabla(equiposTemporada2025.map((et) => et.id), partidos2025, temporada2025.parametros);
jugarRueda("lg", tabla.slice(0, 4).map((fila) => fila.equipoTemporadaId), temporada2025.inicioLiguilla);
