/**
 * Entidades del dominio en TypeScript estricto.
 * Mismas convenciones que la demo y la base de datos:
 * - Atributos en snake_case.
 * - IDs: string (legibles en el seed, crypto.randomUUID() en runtime).
 * - Fechas: `aaaa-mm-dd` (día) o ISO completo (momento, por ejemplo `cargado_el`).
 * - Montos: number en UYU (o en la `unidad` indicada).
 * - Nada se borra: los registros se anulan con una `Anulacion`.
 */

export interface Anulacion {
  motivo: string;
  responsable: string;
  fecha: string;
}

/** Unidad en la que se expresa un monto. UM y UR se pasan a pesos con la cotización vigente. */
export type Unidad = 'UYU' | 'UM' | 'UR';

export interface Cotizacion {
  id: string;
  unidad: 'UM' | 'UR';
  vigente_desde: string;
  valor: number;
  cargada_por: string;
}

/** Parámetros que cambian año a año con el reglamento. Nunca se escriben fijos en el código. */
export interface ParametrosTemporada {
  monto_inscripcion: number;
  monto_pase: number;
  monto_pase_especial: number;
  pases_especiales_por_equipo: number;
  cupos_primera: number;
  cupos_primera_equipo_nuevo: number;
  cupos_oriundo: number;
  cupos_juvenil: number;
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
  pena_externa_minima: number;
  puntos_victoria: number;
  puntos_empate: number;
}

export interface Temporada {
  id: string;
  anio: number;
  nombre: string;
  inicio: string;
  fin: string;
  dia_pases: string;
  inicio_liguilla: string;
  parametros: ParametrosTemporada;
}

/**
 * - `rueda`: suma en la tabla de la temporada (Apertura, Clausura).
 * - `liguilla`: tiene su tabla, y sus tarjetas cuentan aparte (estatuto, art. 70 c y e).
 */
export type TipoTorneo = 'rueda' | 'liguilla';

export interface Torneo {
  id: string;
  temporada_id: string;
  tipo: TipoTorneo;
  nombre: string;
  orden: number;
  anulacion?: Anulacion | null;
}

export interface Equipo {
  id: string;
  nombre: string;
  iniciales: string;
  escudo: string | null;
}

export type EstadoEquipoTemporada = 'activo' | 'pendiente-asamblea';

export interface EquipoTemporada {
  id: string;
  equipo_id: string;
  temporada_id: string;
  confirmado: boolean;
  estado: EstadoEquipoTemporada;
  baja?: Anulacion | null;
  bajas_anteriores?: Anulacion[];
}

export interface Cancha {
  id: string;
  nombre: string;
}

export interface Jugador {
  id: string;
  cedula: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string | null;
}

/** Cupo especial de la inscripción. `null` indica Libre. */
export type Cupo = 'primera' | 'oriundo' | 'juvenil';

export interface Baja {
  fecha: string;
  motivo: 'pase' | 'otro';
  pase_id: string | null;
}

export type TipoDocumentoInscripcion = 'cedula' | 'foto' | 'firma';

export interface DocumentoPresentado {
  fecha: string;
  responsable: string;
}

export interface Inscripcion {
  id: string;
  jugador_id: string;
  equipo_temporada_id: string;
  numero_lbf: number;
  cupo: Cupo | null;
  procedencia?: string | null;
  fecha: string;
  cedula_validada_el: string | null;
  foto_validada_el: string | null;
  firma_validada_el: string | null;
  documentos_presentados?: Partial<Record<TipoDocumentoInscripcion, DocumentoPresentado>>;
  documentos_validados_por?: Partial<Record<TipoDocumentoInscripcion, string>>;
  pena_ofi: boolean;
  descartado_desde: string | null;
  baja: Baja | null;
  cargada_por: string;
  anulacion: Anulacion | null;
}

export type TipoPase = 'entre-temporadas' | 'dia-de-pases';

export interface Pase {
  id: string;
  jugador_id: string;
  inscripcion_origen_id: string | null;
  inscripcion_destino_id: string;
  fecha: string;
  tipo: TipoPase;
  cargo_id: string | null;
  anulacion: Anulacion | null;
}

export interface Fecha {
  id: string;
  torneo_id: string;
  numero: number;
  dia: string | null;
  anulacion?: Anulacion | null;
}

export type EstadoPartido = 'sin-programar' | 'programado' | 'jugado' | 'suspendido';

export interface Partido {
  id: string;
  fecha_id: string;
  local_id: string;
  visitante_id: string;
  cancha_id: string | null;
  dia: string | null;
  hora_inicio: string | null;
  goles_local: number | null;
  goles_visitante: number | null;
  estado: EstadoPartido;
  anulacion?: Anulacion | null;
}

export type VersionPlanillaPartido = Omit<PlanillaPartido, 'id' | 'versiones'>;

export interface PlanillaPartido {
  id: string;
  partido_id: string;
  equipo_temporada_id: string;
  firmaron: string[];
  tecnico: string;
  ayudante: string;
  delegado: string;
  cargada_por: string;
  cargada_el: string;
  versiones?: VersionPlanillaPartido[];
}

export type TipoEvento = 'gol' | 'amarilla' | 'roja';

export interface EventoPartido {
  tipo: TipoEvento;
  inscripcion_id: string;
  jugador_id: string;
  equipo_temporada_id: string;
  minuto: number | null;
}

export type VersionFormularioArbitral = Omit<FormularioArbitral, 'id' | 'versiones'>;

export interface FormularioArbitral {
  id: string;
  partido_id: string;
  terna: [string, string, string];
  observaciones: string;
  eventos: EventoPartido[];
  cargado_por: string;
  cargado_el: string;
  versiones?: VersionFormularioArbitral[];
}

export type TipoSancion = 'suspension' | 'multa';
export type OrigenSancion = 'roja' | 'acumulacion' | 'multa-rojas' | 'manual';
export type EstadoSancion = 'vigente' | 'cumplida' | 'anulada';

export interface PersonaSancionada {
  nombre: string;
  rol: 'tecnico' | 'ayudante' | 'delegado';
}

export interface Sancion {
  id: string;
  temporada_id: string;
  tipo: TipoSancion;
  origen: OrigenSancion;
  jugador_id: string | null;
  persona?: PersonaSancionada | null;
  inscripcion_id: string | null;
  equipo_temporada_id: string;
  fechas: number;
  monto: number;
  unidad?: Unidad;
  partido_id: string | null;
  fecha: string;
  observaciones: string;
  motivo?: string | null;
  articulo?: string | null;
  fallo_el?: string | null;
  cargo_id: string | null;
  anulacion: Anulacion | null;
}

export type OrigenCargo = 'inscripcion' | 'pase' | 'confirmacion' | 'multa' | 'manual';

export interface Cargo {
  id: string;
  temporada_id: string;
  concepto: string;
  unidad: Unidad;
  monto: number;
  monto_restante: number;
  equipo_temporada_id: string;
  inscripcion_id: string | null;
  origen: OrigenCargo;
  origen_id: string | null;
  fecha: string;
  anulacion: Anulacion | null;
}

export interface Movimiento {
  id: string;
  tipo: 'ingreso' | 'egreso';
  fecha: string;
  responsable: string;
  concepto: string;
  rubro: string;
  observaciones: string;
  comprobante: string;
  monto: number;
  cargo_id: string | null;
  cotizacion?: number | null;
  monto_cancelado?: number | null;
  anulacion: Anulacion | null;
}

export type Rol = 'cuerpo-neutral' | 'delegado';

export interface Usuario {
  id: string;
  nombre: string;
  rol: Rol;
  cargo: string | null;
  equipo_id: string | null;
}

export interface Noticia {
  id: string;
  fecha: string;
  categoria: string;
  titulo: string;
  resumen: string;
  parrafos: string[];
  imagen?: { src: string; alt: string };
  usuario_id: string | null;
  ejemplo?: boolean;
}

export interface Motivo {
  codigo: string;
  texto: string;
}

export interface Habilitacion {
  habilitado: boolean;
  motivos: Motivo[];
  avisos: Motivo[];
}
