/**
 * Seed: partidos de las dos ruedas, a partir de las posiciones sorteadas y la plantilla de cruces.
 * Los goles los completa la simulación con los formularios arbitrales.
 */

import { generarCruces, invertirLocalia } from "../../domain/fixture.js";
import { crearAzar, pad } from "./azar.js";
import { canchas } from "./canchas.js";
import { equiposTemporada } from "./equipos-temporada.js";
import { FECHA_PROGRAMADA, ULTIMA_FECHA_JUGADA, fechas } from "./fechas.js";

const { mezclar, elegir } = crearAzar(11);

const porPosicion = new Map(equiposTemporada.map((et) => [et.posicion, et.id]));
const primeraRueda = generarCruces(equiposTemporada.length); // TODO(C-02): plantilla estándar
const cruces = { "tor-2026-r1": primeraRueda, "tor-2026-r2": invertirLocalia(primeraRueda) };

const ordenFechas = fechas.map((f) => f.id);
const ultimaJugada = ordenFechas.indexOf(ULTIMA_FECHA_JUGADA);
const programada = ordenFechas.indexOf(FECHA_PROGRAMADA);

/** Un partido suspendido por lluvia, para mostrar que no cuenta como fecha cumplida. */
const SUSPENDIDO = "par-r2-03-02";

const HORARIOS = [
  ["14:00", "15:45"],
  ["16:00", "17:45"],
];

/** @type {import('../../domain/modelos.js').Partido[]} */
export const partidos = fechas
  .filter((f) => f.torneoId in cruces)
  .flatMap((fecha) => {
    const indice = ordenFechas.indexOf(fecha.id);
    const rueda = fecha.torneoId === "tor-2026-r1" ? 1 : 2;
    const canchasDeLaFecha = mezclar(canchas);
    return cruces[fecha.torneoId][fecha.numero - 1].map(([local, visitante], j) => {
      const id = `par-r${rueda}-${pad(fecha.numero, 2)}-${pad(j + 1, 2)}`;
      const conDia = indice <= programada;
      /** @type {import('../../domain/modelos.js').EstadoPartido} */
      let estado = indice <= ultimaJugada ? "jugado" : conDia ? "programado" : "sin-programar";
      if (id === SUSPENDIDO) estado = "suspendido";
      const [horaInicio, horaFin] = conDia ? elegir(HORARIOS) : [null, null];
      return {
        id,
        fechaId: fecha.id,
        localId: /** @type {string} */ (porPosicion.get(local)),
        visitanteId: /** @type {string} */ (porPosicion.get(visitante)),
        canchaId: conDia ? canchasDeLaFecha[j].id : null,
        dia: conDia ? fecha.dia : null,
        horaInicio,
        horaFin,
        golesLocal: null,
        golesVisitante: null,
        estado,
      };
    });
  });
