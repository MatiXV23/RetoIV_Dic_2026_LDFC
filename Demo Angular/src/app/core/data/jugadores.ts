/**
 * Buscador de jugador: por nombre, cédula o número. Devuelve el estado de habilitación en el mismo
 * resultado, calculado para el próximo partido del equipo (o para hoy si no tiene).
 */

import { puede } from '../auth/permisos';
import { normalizarCedula } from '../domain/cedula';
import type {
  Cargo,
  Equipo,
  EquipoTemporada,
  EventoPartido,
  Fecha,
  FormularioArbitral,
  Habilitacion,
  Inscripcion,
  Jugador,
  Movimiento,
  Partido,
  Pase,
  PlanillaPartido,
  Sancion,
  Temporada,
  Torneo,
  Usuario,
} from '../domain/modelos';
import { listar, obtener, versionDatos } from './almacen';
import { contextoTemporada, habilitacionEnContexto, habilitacionVisible, proximoPartido } from './habilitaciones';

export interface ResultadoBusqueda {
  jugador: Jugador;
  inscripcion: Inscripcion;
  equipo: Equipo;
  habilitacion: Habilitacion;
  /** Para qué fecha se calculó la habilitación. */
  fecha: string;
  /** Si la fecha es la del próximo partido del equipo. */
  esProximoPartido: boolean;
  /** Si el usuario puede ver su cédula (C-18). */
  verDatosPersonales: boolean;
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export async function buscarJugadores(
  texto: string,
  {
    usuario,
    temporada_id: temporadaId,
    hoy,
    limite = 8,
  }: { usuario: Usuario; temporada_id: string; hoy: string; limite?: number },
): Promise<{ resultados: ResultadoBusqueda[]; total: number }> {
  const consulta = normalizar(texto);
  if (consulta.length < 2 && !/^\d+$/.test(consulta)) return { resultados: [], total: 0 };

  const ctx = await contextoTemporada(temporadaId);
  const digitos = normalizarCedula(consulta);
  const esNumero = /^\d{1,3}$/.test(consulta);
  const esCedula = /^[\d.\-\s]+$/.test(consulta) && digitos.length >= 4;
  const palabras = consulta.split(/\s+/);

  const coincidencias: {
    jugador: Jugador;
    inscripcion: Inscripcion;
    equipo: Equipo;
    verDatosPersonales: boolean;
  }[] = [];
  for (const inscripcion of ctx.inscripciones) {
    if (inscripcion.fecha > hoy || inscripcion.anulacion || (inscripcion.baja && inscripcion.baja.fecha <= hoy)) {
      continue;
    }
    const jugador = ctx.jugadores.get(inscripcion.jugador_id);
    const et = ctx.equiposTemporada.get(inscripcion.equipo_temporada_id);
    const equipo = et && ctx.equipos.get(et.equipo_id);
    if (!jugador || !equipo) continue;

    // TODO(C-18): de otros equipos, el delegado no ve ni busca por cédula.
    const verDatosPersonales = puede(usuario, 'ver:datos-personales', { equipo_id: equipo.id });
    let coincide: boolean;
    if (esNumero) coincide = String(inscripcion.numero_lbf) === consulta;
    else if (esCedula) coincide = verDatosPersonales && jugador.cedula.includes(digitos);
    else {
      const nombre = normalizar(`${jugador.nombre} ${jugador.apellido}`);
      coincide = palabras.every((p) => nombre.includes(p));
    }
    if (coincide) coincidencias.push({ jugador, inscripcion, equipo, verDatosPersonales });
  }

  coincidencias.sort(
    (a, b) =>
      a.jugador.apellido.localeCompare(b.jugador.apellido, 'es') ||
      a.jugador.nombre.localeCompare(b.jugador.nombre, 'es'),
  );

  const resultados: ResultadoBusqueda[] = coincidencias.slice(0, limite).map((c) => {
    const proximo = proximoPartido(ctx, c.inscripcion.equipo_temporada_id, hoy);
    const fecha = proximo?.dia ?? hoy;
    return {
      ...c,
      habilitacion: habilitacionVisible(habilitacionEnContexto(ctx, c.inscripcion, fecha), usuario, c.equipo.id),
      fecha,
      esProximoPartido: !!proximo,
    };
  });

  return { resultados, total: coincidencias.length };
}

// ---------- Historial del jugador (detalle) ----------

function agregarA<T>(mapa: Map<string, T[]>, clave: string, valor: T): void {
  const lista = mapa.get(clave);
  if (lista) lista.push(valor);
  else mapa.set(clave, [valor]);
}

interface IndiceHistorial {
  version: number;
  inscripcionesPorJugador: Map<string, Inscripcion[]>;
  planillasPorInscripcion: Map<string, PlanillaPartido[]>;
  partidosPorEquipo: Map<string, Partido[]>;
  sancionesPorJugador: Map<string, Sancion[]>;
  pasesPorJugador: Map<string, Pase[]>;
  cargosPorInscripcion: Map<string, Cargo[]>;
  movimientosPorCargo: Map<string, Movimiento[]>;
  partidos: Map<string, Partido>;
  formularios: Map<string, FormularioArbitral>;
  fechas: Map<string, Fecha>;
  torneos: Map<string, Torneo>;
  temporadas: Map<string, Temporada>;
  equiposTemporada: Map<string, EquipoTemporada>;
  equipos: Map<string, Equipo>;
}

let indiceHistorial: IndiceHistorial | null = null;

/**
 * Índices de todas las temporadas para armar el historial de un jugador sin recorrer todo por jugador.
 * Se arman una vez y se rehacen cuando cambian los datos.
 */
async function armarIndiceHistorial(): Promise<IndiceHistorial> {
  const [
    temporadas,
    torneos,
    fechas,
    partidos,
    planillas,
    formularios,
    inscripciones,
    sanciones,
    pases,
    cargos,
    movimientos,
    equiposTemporada,
    equipos,
  ] = await Promise.all([
    listar('temporadas'),
    listar('torneos'),
    listar('fechas'),
    listar('partidos'),
    listar('planillas'),
    listar('formularios'),
    listar('inscripciones'),
    listar('sanciones'),
    listar('pases'),
    listar('cargos'),
    listar('movimientos'),
    listar('equiposTemporada'),
    listar('equipos'),
  ]);

  const inscripcionesPorJugador = new Map<string, Inscripcion[]>();
  for (const i of inscripciones) agregarA(inscripcionesPorJugador, i.jugador_id, i);
  /** Partidos donde firmó cada inscripción (quien firma, jugó). */
  const planillasPorInscripcion = new Map<string, PlanillaPartido[]>();
  for (const p of planillas) for (const insId of p.firmaron) agregarA(planillasPorInscripcion, insId, p);
  const partidosPorEquipo = new Map<string, Partido[]>();
  for (const p of partidos) {
    if (p.anulacion) continue;
    agregarA(partidosPorEquipo, p.local_id, p);
    agregarA(partidosPorEquipo, p.visitante_id, p);
  }
  const sancionesPorJugador = new Map<string, Sancion[]>();
  for (const s of sanciones) if (s.jugador_id) agregarA(sancionesPorJugador, s.jugador_id, s);
  const pasesPorJugador = new Map<string, Pase[]>();
  for (const p of pases) agregarA(pasesPorJugador, p.jugador_id, p);
  const cargosPorInscripcion = new Map<string, Cargo[]>();
  for (const c of cargos) if (c.inscripcion_id) agregarA(cargosPorInscripcion, c.inscripcion_id, c);
  const movimientosPorCargo = new Map<string, Movimiento[]>();
  for (const m of movimientos) if (m.cargo_id) agregarA(movimientosPorCargo, m.cargo_id, m);

  return {
    version: versionDatos(),
    inscripcionesPorJugador,
    planillasPorInscripcion,
    partidosPorEquipo,
    sancionesPorJugador,
    pasesPorJugador,
    cargosPorInscripcion,
    movimientosPorCargo,
    partidos: new Map(partidos.map((p) => [p.id, p])),
    formularios: new Map(formularios.map((f) => [f.partido_id, f])),
    fechas: new Map(fechas.map((f) => [f.id, f])),
    torneos: new Map(torneos.map((t) => [t.id, t])),
    temporadas: new Map(temporadas.map((t) => [t.id, t])),
    equiposTemporada: new Map(equiposTemporada.map((et) => [et.id, et])),
    equipos: new Map(equipos.map((e) => [e.id, e])),
  };
}

/** Un partido en el que el jugador firmó la planilla, con lo que hizo según el formulario arbitral. */
export interface PartidoJugado {
  partido: Partido;
  /** Con la que firmó. */
  inscripcion: Inscripcion;
  /** Su equipo en ese partido. */
  equipo_temporada_id: string;
  /** EquipoTemporada rival. */
  rivalId: string;
  fecha: Fecha | null;
  torneo: Torneo | null;
  /** Sus goles y tarjetas. */
  eventos: EventoPartido[];
  conFormulario: boolean;
}

export interface HistorialJugador {
  jugador: Jugador | null;
  inscripciones: Inscripcion[];
  partidosJugados: PartidoJugado[];
  sanciones: Sancion[];
  pases: Pase[];
  cargos: Cargo[];
  movimientosDe: (cargoId: string) => Movimiento[];
  partidosDeEquipo: (equipoTemporadaId: string) => Partido[];
  equiposTemporada: Map<string, EquipoTemporada>;
  equipos: Map<string, Equipo>;
  temporadas: Map<string, Temporada>;
}

/**
 * Todo el historial de un jugador, en todas las temporadas: inscripciones, partidos jugados (planillas
 * que firmó), sanciones, pases y cargos de sus inscripciones. "Nada se borra": incluye bajas y anulados.
 */
export async function historialJugador(jugadorId: string): Promise<HistorialJugador> {
  if (!indiceHistorial || indiceHistorial.version !== versionDatos()) indiceHistorial = await armarIndiceHistorial();
  const ix = indiceHistorial;
  const jugador = await obtener('jugadores', jugadorId);

  const inscripciones: Inscripcion[] = [...(ix.inscripcionesPorJugador.get(jugadorId) ?? [])].sort(
    (a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id),
  );

  const partidosJugados: PartidoJugado[] = [];
  for (const inscripcion of inscripciones) {
    for (const planilla of ix.planillasPorInscripcion.get(inscripcion.id) ?? []) {
      const partido = ix.partidos.get(planilla.partido_id);
      if (!partido) continue;
      const fecha = ix.fechas.get(partido.fecha_id) ?? null;
      const formulario = ix.formularios.get(partido.id);
      partidosJugados.push({
        partido,
        inscripcion,
        equipo_temporada_id: planilla.equipo_temporada_id,
        rivalId: partido.local_id === planilla.equipo_temporada_id ? partido.visitante_id : partido.local_id,
        fecha,
        torneo: fecha ? (ix.torneos.get(fecha.torneo_id) ?? null) : null,
        eventos: formulario ? formulario.eventos.filter((e) => e.jugador_id === jugadorId) : [],
        conFormulario: !!formulario,
      });
    }
  }
  partidosJugados.sort((a, b) => (b.partido.dia ?? '').localeCompare(a.partido.dia ?? ''));

  const cargos = inscripciones.flatMap((i) => ix.cargosPorInscripcion.get(i.id) ?? []);

  return {
    jugador,
    inscripciones,
    partidosJugados,
    sanciones: [...(ix.sancionesPorJugador.get(jugadorId) ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha)),
    pases: [...(ix.pasesPorJugador.get(jugadorId) ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha)),
    cargos: cargos.sort((a, b) => b.fecha.localeCompare(a.fecha)),
    movimientosDe: (cargoId: string) => ix.movimientosPorCargo.get(cargoId) ?? [],
    partidosDeEquipo: (equipoTemporadaId: string) => ix.partidosPorEquipo.get(equipoTemporadaId) ?? [],
    equiposTemporada: ix.equiposTemporada,
    equipos: ix.equipos,
    temporadas: ix.temporadas,
  };
}
