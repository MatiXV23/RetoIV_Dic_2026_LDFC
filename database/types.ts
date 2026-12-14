export type Id = number;
export type Dia = string;
export type Momento = string;
export type Hora = string;

export type Unidad = 'UYU' | 'UM' | 'UR';

export interface Anulacion {
  motivo: string;
  fecha: Momento;
}

export type Rol = 'cuerpo-neutral' | 'delegado';

export interface Usuario {
  id: Id;
  username: string;
  nombre: string;
  rol: Rol;
  cargo: string | null;
  equipo_id: Id | null;
}

export interface UsuarioDetalle extends Usuario {
  equipo: Equipo | null;
}

export interface Credenciales {
  username: string;
  contrasena: string;
}

export interface ParametrosTemporada {
  monto_inscripcion: number;
  monto_pase: number;
  monto_pase_especial: number;
  monto_confirmacion: number | null;
  monto_derecho_protesta: number | null;
  ur_equipo_nuevo: number;
  amarillas_por_fecha: number;
  amarillas_por_fecha_liguilla: number;
  roja_reinicia_amarillas: boolean;
  fechas_por_roja: number;
  rojas_por_multa: number;
  rojas_por_multa_liguilla: number;
  um_multa_rojas: number;
  expulsados_para_observacion: number;
  puntos_victoria: number;
  puntos_empate: number;
}

export interface TemporadaResumen {
  id: Id;
  anio: number;
  nombre: string;
  inicio: Dia;
  fin: Dia;
  dia_pases: Dia;
  inicio_liguilla: Dia;
}

export interface Temporada extends TemporadaResumen {
  parametros: ParametrosTemporada;
}

export type TipoTorneo = 'rueda' | 'liguilla';

export interface Torneo {
  id: Id;
  temporada_id: Id;
  nombre: string;
  tipo: TipoTorneo;
  orden: number;
}

export interface Fecha {
  id: Id;
  torneo_id: Id;
  numero: number;
  dia: Dia | null;
}

export interface Equipo {
  id: Id;
  nombre: string;
  iniciales: string;
  escudo: string | null;
}

export interface Cancha {
  id: Id;
  nombre: string;
}

export type EstadoEquipoTemporada = 'activo' | 'pendiente-asamblea';

export interface BajaEquipo {
  id: Id;
  motivo: string;
  fecha: Dia;
}

export interface EquipoTemporada {
  id: Id;
  equipo_id: Id;
  temporada_id: Id;
  confirmado: boolean;
  estado: EstadoEquipoTemporada;
  baja: BajaEquipo | null;
  bajas_anteriores: BajaEquipo[];
}

export interface EquipoTemporadaDetalle extends EquipoTemporada {
  equipo: Equipo;
  inscriptos: number;
}

export interface Jugador {
  id: Id;
  cedula: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: Dia | null;
}

export interface JugadorBusqueda extends Jugador {
  equipo_temporada_id: Id | null;
  equipo: Equipo | null;
  numero_lbf: number | null;
}

export interface ParticipacionJugador {
  temporada_id: Id;
  anio: number;
  equipo_temporada_id: Id;
  equipo: Equipo;
  numero_lbf: number;
  cupo: Cupo | null;
  fecha: Dia;
  descartado_desde: Dia | null;
  baja: BajaInscripcion | null;
}

export type Cupo = 'primera' | 'oriundo' | 'juvenil';
export type MotivoBaja = 'pase' | 'otro';

export interface BajaInscripcion {
  fecha: Dia;
  motivo: MotivoBaja;
}

export interface InscripcionClave {
  jugador_id: Id;
  equipo_temporada_id: Id;
}

export interface Inscripcion extends InscripcionClave {
  numero_lbf: number;
  cupo: Cupo | null;
  procedencia: string | null;
  fecha: Dia;
  pena_ofi: boolean;
  firma_registrada: boolean;
  descartado_desde: Dia | null;
  baja: BajaInscripcion | null;
}

export interface InscripcionDetalle extends Inscripcion {
  temporada_id: Id;
  jugador: Jugador;
  cargos_pendientes: number;
}

export interface CuposUsados {
  primera: number;
  oriundo: number;
  juvenil: number;
}

export type TipoPase = 'entre-temporadas' | 'dia-de-pases';

export interface Pase {
  id: Id;
  jugador_id: Id;
  equipo_temporada_origen_id: Id | null;
  equipo_temporada_destino_id: Id;
  fecha: Dia;
  tipo: TipoPase;
  cargo_id: Id | null;
}

export interface PaseDetalle extends Pase {
  temporada_id: Id;
  jugador: Jugador;
  equipo_origen: Equipo | null;
  equipo_destino: Equipo;
}

export type EstadoPartido = 'sin-programar' | 'programado' | 'jugado' | 'suspendido';

export interface Partido {
  id: Id;
  fecha_id: Id;
  local_id: Id;
  visitante_id: Id;
  cancha_id: Id | null;
  dia: Dia | null;
  hora_inicio: Hora | null;
  goles_local: number | null;
  goles_visitante: number | null;
  estado: EstadoPartido;
}

export interface PartidoDetalle extends Partido {
  local: Equipo;
  visitante: Equipo;
  cancha: Cancha | null;
  fecha_numero: number;
  torneo_id: Id;
  torneo_nombre: string;
  torneo_tipo: TipoTorneo;
  temporada_id: Id;
}

export interface PlanillaPartido {
  id: Id;
  partido_id: Id;
  equipo_temporada_id: Id;
  firmaron: Id[];
  tecnico: string;
  ayudante: string;
  delegado: string;
}

export type TipoEvento = 'gol' | 'amarilla' | 'roja';

export interface EventoPartido {
  orden: number;
  tipo: TipoEvento;
  jugador_id: Id;
  equipo_temporada_id: Id;
  minuto: number | null;
}

export interface FormularioArbitral {
  id: Id;
  partido_id: Id;
  terna: [string, string, string];
  observaciones: string;
  eventos: EventoPartido[];
}

export interface TarjetaJugador {
  temporada_id: Id;
  torneo_id: Id;
  jugador_id: Id;
  equipo_temporada_id: Id;
  tipo: 'amarilla' | 'roja';
  partido_id: Id;
  dia: Dia | null;
  torneo_tipo: TipoTorneo;
}

export type TipoSancion = 'suspension' | 'multa';
export type OrigenSancion = 'roja' | 'acumulacion' | 'multa-rojas' | 'manual';
export type RolPersonaSancionada = 'tecnico' | 'ayudante' | 'delegado';

export interface PersonaSancionada {
  nombre: string;
  rol: RolPersonaSancionada;
}

export interface SancionBase {
  id: Id;
  origen: OrigenSancion;
  equipo_temporada_id: Id;
  partido_id: Id | null;
  fecha: Dia;
  motivo: string | null;
  articulo: string | null;
  observaciones: string;
}

export interface Suspension extends SancionBase {
  tipo: 'suspension';
  fechas: number;
  fallo_el: Dia | null;
  jugador_id: Id | null;
  persona: PersonaSancionada | null;
}

export interface Multa extends SancionBase {
  tipo: 'multa';
  unidad: Unidad;
  monto: number;
  cargo_id: Id | null;
}

export type Sancion = Suspension | Multa;

export type SancionDetalle = Sancion & {
  temporada_id: Id;
  equipo: Equipo;
  jugador: Jugador | null;
};

export interface Cotizacion {
  id: Id;
  unidad: Exclude<Unidad, 'UYU'>;
  vigente_desde: Dia;
  valor: number;
}

export type OrigenCargo = 'inscripcion' | 'pase' | 'confirmacion' | 'multa' | 'manual';

export interface Cargo {
  id: Id;
  equipo_temporada_id: Id;
  jugador_id: Id | null;
  multa_id: Id | null;
  pase_id: Id | null;
  concepto: string;
  unidad: Unidad;
  monto: number;
  monto_restante: number;
  origen: OrigenCargo;
  fecha: Dia;
  anulacion: Anulacion | null;
}

export interface CargoDetalle extends Cargo {
  temporada_id: Id;
  equipo: Equipo;
  jugador: Jugador | null;
  saldo_uyu: number | null;
}

export type TipoMovimiento = 'ingreso' | 'egreso';

export interface Movimiento {
  id: Id;
  tipo: TipoMovimiento;
  fecha: Dia;
  concepto: string;
  rubro: string;
  comprobante: string;
  observaciones: string;
  monto: number;
  cargo_id: Id | null;
  cotizacion: number | null;
  monto_cancelado: number | null;
  anulacion: Anulacion | null;
}

export interface TotalRubro {
  tipo: TipoMovimiento;
  rubro: string;
  total: number;
}

export interface DeudaEquipo {
  equipo_temporada_id: Id;
  equipo: Equipo;
  cargos_pendientes: number;
  deuda_uyu: number;
}

export interface FilaTabla {
  posicion: number;
  equipo_temporada_id: Id;
  equipo: Equipo;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dif: number;
  pts: number;
}

export interface Goleador {
  jugador_id: Id;
  nombre: string;
  apellido: string;
  equipo: Equipo;
  goles: number;
}

export interface FairPlay {
  equipo_temporada_id: Id;
  equipo: Equipo;
  amarillas: number;
  rojas: number;
}
