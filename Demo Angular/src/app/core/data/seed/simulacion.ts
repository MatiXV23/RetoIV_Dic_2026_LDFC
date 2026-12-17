/**
 * Seed: simula la temporada partido a partido con las MISMAS reglas de dominio que usa la app.
 * Genera el legajo de cada partido jugado (planillas y formulario arbitral), las sanciones automáticas,
 * los cargos (inscripciones, pases, multas) y los movimientos (pagos y gastos).
 *
 * En cada partido firman solo jugadores habilitados ese día, así los datos son coherentes.
 *
 * Casos preparados para mostrar en la demo:
 * - La Mecánica llega con 4 rojas: la próxima roja genera la multa de 2 UM.
 * - Delta FC tiene un jugador con una sanción ampliada a 3 fechas (le quedan 2) y otro al que le queda 1.
 * - Villa España ya llegó a 5 rojas y pagó su multa: queda en el historial.
 * - Algunos jugadores deben la inscripción y no están habilitados.
 */

import { rubroDeCobro } from '../../domain/contabilidad';
import { aPesos } from '../../domain/cotizaciones';
import { calcularHabilitacion } from '../../domain/habilitacion';
import type {
  Cargo,
  EventoPartido,
  FormularioArbitral,
  Inscripcion,
  Movimiento,
  Partido,
  PlanillaPartido,
  Sancion,
  TipoEvento,
  Usuario,
} from '../../domain/modelos';
import { sancionesAutomaticas } from '../../domain/sanciones';
import { crearAzar, pad, sumarDias } from './azar';
import { cotizaciones } from './cotizaciones';
import { equiposTemporada } from './equipos-temporada';
import { inscripciones, pases } from './inscripciones';
import { APELLIDOS, NOMBRES } from './nombres';
import { partidos } from './partidos';
import { temporadas } from './temporadas';
import { usuarios } from './usuarios';

const temporada = temporadas[0];
const P = temporada.parametros;
const az = crearAzar(1981);

const TESORERA = 'usr-cn-02';
const SECRETARIO = 'usr-cn-03';
const ET_DELTA = 'et-2026-01';
const ET_MECANICA = 'et-2026-05';
const ET_VILLA_ESPANA = 'et-2026-11';

const ARBITROS: string[] = [
  'Alberto Núñez', 'Claudio Sosa', 'Daniel Pereira', 'Eduardo Silva', 'Fernando Castro',
  'Gabriel Romero', 'Héctor Machado', 'Jorge Viera', 'Raúl Duarte', 'Sergio Correa',
];

const persona = (): string => `${az.elegir(NOMBRES)} ${az.elegir(APELLIDOS)}`;
const cuerpoTecnico = new Map<string, { tecnico: string; ayudante: string }>(
  equiposTemporada.map((et) => [et.id, { tecnico: persona(), ayudante: persona() }]),
);
const delegadoDe = new Map<string, Usuario | undefined>(
  equiposTemporada.map((et) => [et.id, usuarios.find((u) => u.equipo_id === et.equipo_id)]),
);

// ---------- Cargos y pagos de inscripciones y pases ----------

export const cargos: Cargo[] = [];
export const movimientos: Movimiento[] = [];
let recibos = 0;
let egresos = 0;

/** Paga el cargo entero; si está en UM o UR, al valor del día del pago. */
function registrarPago(cargo: Cargo, fecha: string): void {
  const enPesos = cargo.unidad !== 'UYU';
  movimientos.push({
    id: `mov-${pad(movimientos.length + 1, 4)}`,
    tipo: 'ingreso',
    fecha,
    responsable: TESORERA,
    concepto: `Pago: ${cargo.concepto.toLowerCase()}`,
    rubro: rubroDeCobro(cargo),
    observaciones: '',
    comprobante: `R-${pad(++recibos, 4)}`,
    monto: aPesos(cargo.monto, cargo.unidad, cotizaciones, fecha)!,
    cargo_id: cargo.id,
    cotizacion: enPesos ? aPesos(1, cargo.unidad, cotizaciones, fecha)! : null,
    monto_cancelado: cargo.monto,
    anulacion: null,
  });
  cargo.monto_restante = 0;
}

const desdePase = new Set(pases.map((p) => p.inscripcion_destino_id));
for (const ins of inscripciones) {
  // El monto del día de pases no se suma a la inscripción (reglamento, art. 20 bis).
  if (desdePase.has(ins.id)) continue;
  const cargo: Cargo = {
    id: `car-ins-${ins.id.slice(4)}`,
    temporada_id: temporada.id,
    concepto: 'Inscripción',
    unidad: 'UYU',
    monto: P.monto_inscripcion,
    monto_restante: P.monto_inscripcion,
    equipo_temporada_id: ins.equipo_temporada_id,
    inscripcion_id: ins.id,
    origen: 'inscripcion',
    origen_id: ins.id,
    fecha: ins.fecha,
    anulacion: null,
  };
  cargos.push(cargo);
  // Unos pocos quedan sin pagar: aparecen como "no habilitado: debe inscripción".
  const impaga = ins.numero_lbf > 30 && az.probabilidad(0.04);
  if (!impaga) registrarPago(cargo, sumarDias(ins.fecha, az.entero(0, 6)));
}

for (const pase of pases) {
  const destino = inscripciones.find((i) => i.id === pase.inscripcion_destino_id)!;
  const cargo: Cargo = {
    id: pase.cargo_id!,
    temporada_id: temporada.id,
    concepto: 'Pase',
    unidad: 'UYU',
    monto: P.monto_pase_especial,
    monto_restante: P.monto_pase_especial,
    equipo_temporada_id: destino.equipo_temporada_id,
    inscripcion_id: destino.id,
    origen: 'pase',
    origen_id: pase.id,
    fecha: pase.fecha,
    anulacion: null,
  };
  cargos.push(cargo);
  registrarPago(cargo, pase.fecha);
}

// ---------- Índices para calcular habilitaciones rápido ----------

function agregar<T>(mapa: Map<string, T[]>, clave: string, valor: T): void {
  const lista = mapa.get(clave);
  if (lista) lista.push(valor);
  else mapa.set(clave, [valor]);
}

const inscripcionesPorEquipo = new Map<string, Inscripcion[]>();
for (const ins of inscripciones) agregar(inscripcionesPorEquipo, ins.equipo_temporada_id, ins);

const partidosPorEquipo = new Map<string, Partido[]>();
for (const p of partidos) {
  agregar(partidosPorEquipo, p.local_id, p);
  agregar(partidosPorEquipo, p.visitante_id, p);
}

const cargosPorInscripcion = new Map<string, Cargo[]>();
const cargosPorEquipo = new Map<string, Cargo[]>();
const movimientosPorCargo = new Map<string, Movimiento[]>();

function indexarCargo(c: Cargo): void {
  if (c.inscripcion_id) agregar(cargosPorInscripcion, c.inscripcion_id, c);
  else agregar(cargosPorEquipo, c.equipo_temporada_id, c);
}
cargos.forEach(indexarCargo);
movimientos.forEach((m) => {
  if (m.cargo_id) agregar(movimientosPorCargo, m.cargo_id, m);
});

const sancionesPorJugador = new Map<string, Sancion[]>();

function estaHabilitado(ins: Inscripcion, fecha: string): boolean {
  const cargosJugador = cargosPorInscripcion.get(ins.id) ?? [];
  const cargosEquipo = cargosPorEquipo.get(ins.equipo_temporada_id) ?? [];
  return calcularHabilitacion(
    {
      inscripcion: ins,
      sanciones: sancionesPorJugador.get(ins.jugador_id) ?? [],
      partidosEquipo: partidosPorEquipo.get(ins.equipo_temporada_id) ?? [],
      cargosJugador,
      cargosEquipo,
      movimientos: [...cargosJugador, ...cargosEquipo].flatMap((c) => movimientosPorCargo.get(c.id) ?? []),
    },
    fecha,
  ).habilitado;
}

// ---------- Rojas preparadas para la demo ----------

const jugados = partidos
  .filter((p) => p.estado === 'jugado')
  .sort((a, b) => (a.dia ?? '').localeCompare(b.dia ?? '') || a.id.localeCompare(b.id));
const jugadosDe = (et: string): Partido[] => jugados.filter((p) => p.local_id === et || p.visitante_id === et);

/** Rojas fijas por `partidoId|equipoTemporadaId`. */
const rojasFijas = new Map<string, number>();
for (const i of [2, 7, 12, 16]) rojasFijas.set(`${jugadosDe(ET_MECANICA)[i].id}|${ET_MECANICA}`, 1);
for (const i of [1, 4, 6, 9, 11]) rojasFijas.set(`${jugadosDe(ET_VILLA_ESPANA)[i].id}|${ET_VILLA_ESPANA}`, 1);
const deltaJugados = jugadosDe(ET_DELTA);
const ROJA_AMPLIADA = `${deltaJugados.at(-2)?.id}|${ET_DELTA}`;
rojasFijas.set(ROJA_AMPLIADA, 1);
rojasFijas.set(`${deltaJugados.at(-1)?.id}|${ET_DELTA}`, 1);
const SIN_ROJAS_AL_AZAR = new Set([ET_MECANICA, ET_VILLA_ESPANA, ET_DELTA]);

/** Algunos jugadores hacen más goles que otros. */
const pesoGol = new Map<string, number>(inscripciones.map((i) => [i.id, az.probabilidad(0.12) ? 6 : 1]));
/** Y algunos ven más amarillas. */
const pesoTarjeta = new Map<string, number>(inscripciones.map((i) => [i.id, az.probabilidad(0.1) ? 8 : 1]));

function golesAlAzar(): number {
  const r = az.azar();
  return r < 0.25 ? 0 : r < 0.58 ? 1 : r < 0.82 ? 2 : r < 0.94 ? 3 : 4;
}

function elegirConPeso<T>(lista: T[], peso: (x: T) => number): T {
  const total = lista.reduce((t, x) => t + peso(x), 0);
  let r = az.azar() * total;
  for (const x of lista) {
    r -= peso(x);
    if (r < 0) return x;
  }
  return lista[lista.length - 1];
}

// ---------- Simulación ----------

export const planillas: PlanillaPartido[] = [];
export const formularios: FormularioArbitral[] = [];
export const sanciones: Sancion[] = [];
const eventosTemporada: EventoPartido[] = [];
let multas = 0;

for (const partido of jugados) {
  const dia = partido.dia!;
  const eventos: EventoPartido[] = [];
  const goles: Record<'L' | 'V', number> = { L: golesAlAzar(), V: golesAlAzar() };

  const lados: readonly (readonly ['L' | 'V', string])[] = [
    ['L', partido.local_id],
    ['V', partido.visitante_id],
  ];

  for (const [lado, et] of lados) {
    const habilitados = (inscripcionesPorEquipo.get(et) ?? []).filter((ins) => estaHabilitado(ins, dia));
    const firmantes = habilitados
      .map((ins) => ({ ins, orden: az.azar() * (ins.numero_lbf <= 22 ? 3 : 1) }))
      .sort((a, b) => b.orden - a.orden)
      .slice(0, az.entero(14, 18))
      .map((x) => x.ins);

    const staff = cuerpoTecnico.get(et);
    planillas.push({
      id: `pla-${partido.id}-${lado}`,
      partido_id: partido.id,
      equipo_temporada_id: et,
      firmaron: firmantes.map((i) => i.id),
      tecnico: staff?.tecnico ?? '',
      ayudante: staff?.ayudante ?? '',
      delegado: delegadoDe.get(et)?.nombre ?? '',
      cargada_por: delegadoDe.get(et)?.id ?? SECRETARIO,
      cargada_el: `${dia}T20:30:00.000Z`,
    });

    const evento = (tipo: TipoEvento, ins: Inscripcion): number =>
      eventos.push({
        tipo,
        inscripcion_id: ins.id,
        jugador_id: ins.jugador_id,
        equipo_temporada_id: et,
        minuto: az.entero(1, 90),
      });

    for (let g = 0; g < goles[lado]; g++) evento('gol', elegirConPeso(firmantes, (i) => pesoGol.get(i.id) ?? 1));
    const sinAmarilla = [...firmantes];
    for (let a = az.entero(1, 4); a > 0 && sinAmarilla.length; a--) {
      const ins = elegirConPeso(sinAmarilla, (i) => pesoTarjeta.get(i.id) ?? 1);
      sinAmarilla.splice(sinAmarilla.indexOf(ins), 1);
      evento('amarilla', ins);
    }

    const rojas = rojasFijas.get(`${partido.id}|${et}`) ?? (!SIN_ROJAS_AL_AZAR.has(et) && az.probabilidad(0.06) ? 1 : 0);
    for (const ins of az.mezclar(firmantes).slice(0, rojas)) evento('roja', ins);
  }

  eventos.sort((a, b) => (a.minuto ?? 0) - (b.minuto ?? 0));
  partido.goles_local = goles.L;
  partido.goles_visitante = goles.V;

  const tieneRojas = eventos.some((e) => e.tipo === 'roja');
  formularios.push({
    id: `for-${partido.id}`,
    partido_id: partido.id,
    terna: az.mezclar(ARBITROS).slice(0, 3) as [string, string, string],
    observaciones: tieneRojas ? 'Expulsión por juego brusco grave (dato ficticio).' : '',
    eventos,
    cargado_por: SECRETARIO,
    cargado_el: `${sumarDias(dia, 2)}T19:00:00.000Z`,
  });

  // Sanciones automáticas, con la misma regla que usa la app.
  for (const borrador of sancionesAutomaticas({ temporada, partido, eventos, eventosPrevios: eventosTemporada })) {
    const sancion: Sancion = { ...borrador, id: `san-${pad(sanciones.length + 1, 4)}`, cargo_id: null };

    const esLaAmpliada = sancion.origen === 'roja' && `${partido.id}|${sancion.equipo_temporada_id}` === ROJA_AMPLIADA;
    if (esLaAmpliada) {
      sancion.fechas = 3;
      sancion.observaciones = 'Ampliada por el cuerpo neutral: agresión a un rival (dato ficticio).';
    }

    if (sancion.tipo === 'multa') {
      const cargo: Cargo = {
        id: `car-mul-${pad(++multas, 3)}`,
        temporada_id: temporada.id,
        concepto: 'Multa por rojas',
        unidad: sancion.unidad ?? 'UYU',
        monto: sancion.monto,
        monto_restante: sancion.monto,
        equipo_temporada_id: sancion.equipo_temporada_id,
        inscripcion_id: null,
        origen: 'multa',
        origen_id: sancion.id,
        fecha: dia,
        anulacion: null,
      };
      sancion.cargo_id = cargo.id;
      cargos.push(cargo);
      indexarCargo(cargo);
      registrarPago(cargo, sumarDias(dia, 5));
      agregar(movimientosPorCargo, cargo.id, movimientos[movimientos.length - 1]);
    }

    sanciones.push(sancion);
    if (sancion.jugador_id) agregar(sancionesPorJugador, sancion.jugador_id, sancion);
  }
  eventosTemporada.push(...eventos);
}

// ---------- Gastos por fecha jugada (montos ficticios) ----------

const GASTOS_POR_FECHA: readonly (readonly [string, string, number])[] = [
  ['Arbitrajes de la fecha', 'Arbitrajes', 2200],
  ['Alquiler de canchas', 'Canchas', 1200],
];

for (const dia of [...new Set(jugados.map((p) => p.dia))]) {
  const cantidad = jugados.filter((p) => p.dia === dia).length;
  for (const [concepto, rubro, porPartido] of GASTOS_POR_FECHA) {
    movimientos.push({
      id: `mov-${pad(movimientos.length + 1, 4)}`,
      tipo: 'egreso',
      fecha: dia!,
      responsable: TESORERA,
      concepto,
      rubro,
      observaciones: 'Monto ficticio.',
      comprobante: `E-${pad(++egresos, 4)}`,
      monto: cantidad * porPartido,
      cargo_id: null,
      cotizacion: null,
      monto_cancelado: null,
      anulacion: null,
    });
  }
}
