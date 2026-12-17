/**
 * Seed: partidos de las dos ruedas, con cruces de todos contra todos en un orden ficticio de los equipos.
 * En la liga el orden sale de un sorteo que el cuerpo neutral hace fuera del sistema.
 * Los goles los completa la simulación con los formularios arbitrales.
 */

import type { EstadoPartido, Partido } from '../../domain/modelos';
import { crearAzar, pad } from './azar';
import { canchas } from './canchas';
import { type Cruce, generarCruces, invertirLocalia } from './cruces';
import { equiposTemporada } from './equipos-temporada';
import { FECHA_PROGRAMADA, ULTIMA_FECHA_JUGADA, fechas } from './fechas';

const { mezclar, elegir } = crearAzar(11);

// El mismo orden de siempre (semilla 2026), para que el fixture de la demo no cambie.
const lugares = crearAzar(2026).mezclar(equiposTemporada.map((_, i) => i + 1));
const porLugar = new Map<number, string>(equiposTemporada.map((et, i) => [lugares[i], et.id]));
const primeraRueda = generarCruces(equiposTemporada.length);
const cruces: Record<string, Cruce[][]> = {
  'tor-2026-r1': primeraRueda,
  'tor-2026-r2': invertirLocalia(primeraRueda),
};

const ordenFechas = fechas.map((f) => f.id);
const ultimaJugada = ordenFechas.indexOf(ULTIMA_FECHA_JUGADA);
const programada = ordenFechas.indexOf(FECHA_PROGRAMADA);

/** Un partido suspendido por lluvia, para mostrar que no cuenta como fecha cumplida. */
const SUSPENDIDO = 'par-r2-03-02';

const HORARIOS = ['14:00', '16:00'];

export const partidos: Partido[] = fechas
  .filter((f) => f.torneo_id in cruces)
  .flatMap((fecha) => {
    const indice = ordenFechas.indexOf(fecha.id);
    const rueda = fecha.torneo_id === 'tor-2026-r1' ? 1 : 2;
    const canchasDeLaFecha = mezclar(canchas);
    return cruces[fecha.torneo_id][fecha.numero - 1].map(([local, visitante], j): Partido => {
      const id = `par-r${rueda}-${pad(fecha.numero, 2)}-${pad(j + 1, 2)}`;
      const conDia = indice <= programada;
      let estado: EstadoPartido = indice <= ultimaJugada ? 'jugado' : conDia ? 'programado' : 'sin-programar';
      if (id === SUSPENDIDO) estado = 'suspendido';
      const horaInicio = conDia ? elegir(HORARIOS) : null;
      return {
        id,
        fecha_id: fecha.id,
        local_id: porLugar.get(local)!,
        visitante_id: porLugar.get(visitante)!,
        cancha_id: conDia ? canchasDeLaFecha[j].id : null,
        dia: conDia ? fecha.dia : null,
        hora_inicio: horaInicio,
        goles_local: null,
        goles_visitante: null,
        estado,
      };
    });
  });
