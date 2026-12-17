import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { equipoDelUsuario, puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { listarCanchas } from '../../core/data/canchas';
import {
  type ContextoTemporada,
  contextoTemporada,
  habilitacionDeEquipoEnContexto,
  habilitacionEnContexto,
} from '../../core/data/habilitaciones';
import {
  corregirFormulario,
  guardarFormulario,
  guardarPlanilla,
  sancionesSugeridas,
} from '../../core/data/legajo';
import {
  formularioDePartido,
  listarFechas,
  obtenerPartido,
  planillasDePartido,
} from '../../core/data/partidos';
import {
  listarTemporadas,
  listarTorneos,
  temporadaActual,
  temporadaVistaSignal,
} from '../../core/data/temporadas';
import { listarUsuarios } from '../../core/data/usuarios';
import { descargarPdf } from '../../core/descarga';
import { generarFormulariosPartido } from '../../core/documentos/formularios-partido';
import { generarPlanillaJugadores } from '../../core/documentos/planilla-jugadores';
import type {
  Cancha,
  Equipo,
  EstadoPartido,
  EventoPartido,
  Fecha,
  FormularioArbitral,
  Habilitacion,
  Inscripcion,
  Jugador,
  Motivo,
  Partido,
  PlanillaPartido,
  Sancion,
  Temporada,
  TipoEvento,
  Torneo,
  VersionFormularioArbitral,
} from '../../core/domain/modelos';
import {
  type BorradorSancion,
  equiposObservados,
  fechasPendientes,
} from '../../core/domain/sanciones';
import {
  formatearFecha,
  formatearFechaCorta,
  formatearImporte,
  hoyIso,
} from '../../core/formato';
import {
  normalizarBusqueda,
  type TipoEstado,
  ToastService,
  UiAlerta,
  UiBoton,
  UiBusquedaLista,
  UiCampo,
  UiDialogo,
  UiEscudo,
  UiEstado,
  UiIcono,
  UiPlegable,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

const NOMBRE_TIPO_EVENTO: Record<TipoEvento, string> = {
  gol: 'Gol',
  amarilla: 'Amarilla',
  roja: 'Roja',
};

const ESTADO_PARTIDO: Record<EstadoPartido, { tipo: TipoEstado; texto: string }> = {
  jugado: { tipo: 'cumplida', texto: 'Jugado' },
  programado: { tipo: 'pendiente', texto: 'Programado' },
  'sin-programar': { tipo: 'pendiente', texto: 'Sin programar' },
  suspendido: { tipo: 'anulada', texto: 'Suspendido' },
};

interface FirmanteLegajo {
  inscripcion: Inscripcion;
  jugador: Jugador | undefined;
  habilitacion: Habilitacion;
}

interface LadoLegajo {
  etId: string;
  equipo: Equipo;
  activas: Inscripcion[];
  habPorInscripcion: Map<string, Habilitacion>;
  planilla: PlanillaPartido | null;
  firmantes: FirmanteLegajo[];
  habEquipo: { habilitado: boolean; motivos: Motivo[] };
  verDeuda: boolean;
  puedeCargarPlanilla: boolean;
  esDelUsuario: boolean;
}

interface DatosLegajo {
  partido: Partido;
  temporada: Temporada;
  fecha: Fecha;
  torneo: Torneo | null;
  dia: string;
  ctx: ContextoTemporada;
  formulario: FormularioArbitral | null;
  soloConsulta: boolean;
  lados: [LadoLegajo, LadoLegajo];
  cancha: Cancha | null;
  nombreUsuario: Map<string, string>;
}

interface EventoEnEdicion {
  uid: number;
  tipo: TipoEvento;
  etId: string;
  inscripcion_id: string;
  minuto: string;
}

interface ItemSancionRevision {
  indice: number;
  sancion: BorradorSancion;
  titulo: string;
  aplicar: boolean;
  valor: string;
}

interface FormularioPendiente {
  terna: [string, string, string];
  observaciones: string;
  eventos: EventoPartido[];
}

function fechaLarga(iso: string): string {
  return `${formatearFechaCorta(iso)}/${iso.slice(0, 4)}`;
}

function momento(iso: string): string {
  const d = new Date(iso);
  const dos = (n: number) => String(n).padStart(2, '0');
  const dia = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  return `${formatearFecha(dia)} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

function textosMotivos(motivos: readonly Motivo[], verDeuda: boolean): string[] {
  if (!verDeuda) return motivos.length ? ['Los motivos los ven su equipo y el cuerpo neutral.'] : [];
  return motivos
    .filter((m) => m.codigo !== 'deuda-equipo')
    .map((m) =>
      m.codigo === 'deuda-jugador' && !verDeuda
        ? 'Motivo administrativo (lo ven su equipo y el cuerpo neutral).'
        : m.texto,
    );
}

function nombreConNumero(ins: Inscripcion, jugador: Jugador | undefined): string {
  return `N° ${ins.numero_lbf} · ${jugador ? `${jugador.nombre} ${jugador.apellido}` : 'Jugador'}`;
}

/**
 * Legajo del partido: todo lo de un partido en una pantalla.
 * Alertas de habilitación, marcador, planillas de jugadores y formulario arbitral.
 */
@Component({
  selector: 'app-legajo',
  imports: [
    RouterLink,
    UiAlerta,
    UiBoton,
    UiBusquedaLista,
    UiCampo,
    UiDialogo,
    UiEscudo,
    UiEstado,
    UiIcono,
    UiPlegable,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './legajo.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else if (!datos()) {
      <ui-vacio
        icono="calendario"
        titulo="No encontramos ese partido"
        texto="Puede que el link esté mal. Buscalo en el fixture."
      >
        <ui-boton texto="Ir al fixture" [routerLink]="['/inicio']" />
      </ui-vacio>
    } @else if (datos(); as d) {
      <section class="l-pagina f-partidos">
        <a class="l-pagina__volver" routerLink="/inicio">
          <ui-icono nombre="izquierda" />Volver al fixture
        </a>

        <header class="f-partidos__partido">
          <h1 class="u-oculto-visual">
            Legajo del partido: {{ d.lados[0].equipo.nombre }} vs {{ d.lados[1].equipo.nombre }}
          </h1>
          <div class="f-partidos__contexto">
            <span>{{ d.torneo?.nombre ?? '' }} · Fecha {{ d.fecha.numero }}</span>
            <ui-estado [tipo]="estadoPartido().tipo" [texto]="estadoPartido().texto" />
          </div>
          <div class="f-partidos__marcador">
            <div class="f-partidos__equipo">
              <ui-escudo [equipo]="d.lados[0].equipo" tamano="md" />
              <span class="f-partidos__equipo-nombre">{{ d.lados[0].equipo.nombre }}</span>
            </div>
            <div
              class="f-partidos__resultado"
              [attr.aria-label]="
                esJugado()
                  ? 'Resultado ' + d.partido.goles_local + ' a ' + d.partido.goles_visitante
                  : 'Sin resultado'
              "
            >
              @if (esJugado()) {
                <span>{{ d.partido.goles_local }}</span>
                <span class="f-partidos__guion">–</span>
                <span>{{ d.partido.goles_visitante }}</span>
              } @else {
                <span class="f-partidos__vs">vs</span>
              }
            </div>
            <div class="f-partidos__equipo f-partidos__equipo--visitante">
              <ui-escudo [equipo]="d.lados[1].equipo" tamano="md" />
              <span class="f-partidos__equipo-nombre">{{ d.lados[1].equipo.nombre }}</span>
            </div>
          </div>
          <p class="f-partidos__detalles">{{ detallesEncabezado() }}</p>
        </header>

        @if (d.partido.estado === 'suspendido') {
          <ui-alerta tono="aviso" titulo="Partido suspendido">
            No cuenta como fecha cumplida para las sanciones.
          </ui-alerta>
        } @else {
          <section class="f-partidos__alertas" aria-label="Alertas de habilitación">
            @if (!esJugado() && !d.partido.dia) {
              <p class="l-pagina__subtitulo">
                Calculado para
                {{
                  d.fecha.dia
                    ? 'el día previsto de la fecha (' + fechaLarga(d.dia) + ')'
                    : 'hoy'
                }}: todavía no tiene día ni cancha.
              </p>
            }

            @if (esJugado()) {
              @for (obs of observados(); track obs.etId) {
                <ui-alerta
                  tono="aviso"
                  [titulo]="
                    obs.nombre +
                    ': ' +
                    d.temporada.parametros.expulsados_para_observacion +
                    ' o más expulsados en este partido'
                  "
                >
                  Queda observado por el Tribunal de Penas ante el Consejo Superior. Si reincide,
                  puede perder 3 puntos.
                </ui-alerta>
              }
            } @else if (cuerpoTecnicoSuspendido().length) {
              <ui-alerta
                tono="peligro"
                [titulo]="
                  cuerpoTecnicoSuspendido().length === 1
                    ? 'Cuerpo técnico suspendido'
                    : 'Cuerpos técnicos suspendidos'
                "
              >
                <ul class="f-partidos__lista-alerta">
                  @for (item of cuerpoTecnicoSuspendido(); track item.id) {
                    <li>
                      <strong>{{ item.nombre }}</strong> ({{ item.equipo }}): le
                      {{ item.pendientes === 1 ? 'queda 1 fecha' : 'quedan ' + item.pendientes + ' fechas' }}
                      de suspensión.
                    </li>
                  }
                </ul>
              </ui-alerta>
            }

            @for (alertaLado of alertasPorLado(); track alertaLado.etId) {
              @if (alertaLado.alertaEquipo; as ae) {
                <ui-alerta tono="peligro" [titulo]="ae.titulo">{{ ae.motivo }}</ui-alerta>
              }

              @if (alertaLado.sinPlanilla) {
                <ui-alerta
                  tono="aviso"
                  [titulo]="alertaLado.equipoNombre + ': no hay planilla de jugadores cargada'"
                >
                  Sin la planilla no se puede saber quién jugó.
                </ui-alerta>
              } @else if (alertaLado.irregulares.length) {
                <ui-alerta tono="peligro" [titulo]="alertaLado.tituloIrregulares">
                  <ul class="f-partidos__lista-alerta">
                    @for (item of alertaLado.irregulares; track item.id) {
                      <li>
                        <strong>{{ item.etiqueta }}</strong
                        >: {{ item.texto }}
                      </li>
                    }
                  </ul>
                </ui-alerta>
              } @else {
                <ui-alerta
                  tono="exito"
                  [titulo]="alertaLado.tituloOk"
                  [tieneContenido]="false"
                />
              }
            }

            @if (!esJugado() && avisosPrevios().length) {
              <ui-alerta tono="info" titulo="A tener en cuenta">
                <ul class="f-partidos__lista-alerta">
                  @for (texto of avisosPrevios(); track $index) {
                    <li>{{ texto }}</li>
                  }
                </ul>
              </ui-alerta>
            }
          </section>
        }

        <section class="l-pagina__seccion">
          <div class="f-partidos__seccion-encabezado">
            <h2 class="l-pagina__seccion-titulo">Planillas de jugadores</h2>
            @if (descargables(); as desc) {
              <ui-boton
                [texto]="
                  desc === 'todos' ? 'Descargar formularios' : 'Descargar planilla para firmar'
                "
                icono="flecha-abajo"
                accionAttr="descargar-formularios"
                (pulsar)="descargarFormularios()"
              />
            }
          </div>
          <div class="f-partidos__planillas">
            @for (lado of d.lados; track lado.etId) {
              <article class="f-partidos__planilla">
                <header class="f-partidos__planilla-encabezado">
                  <ui-escudo [equipo]="lado.equipo" />
                  <h3 class="f-partidos__planilla-titulo">{{ lado.equipo.nombre }}</h3>
                </header>

                @if (lado.planilla; as pl) {
                  <p class="f-partidos__meta">{{ pl.firmaron.length }} firmaron (jugaron)</p>
                  <ul class="f-partidos__firmantes" role="list">
                    @for (f of lado.firmantes; track f.inscripcion.id) {
                      <li class="f-partidos__firmante">
                        <span class="f-partidos__numero">{{ f.inscripcion.numero_lbf }}</span>
                        <span class="f-partidos__firmante-nombre">
                          {{ f.jugador ? f.jugador.nombre + ' ' + f.jugador.apellido : '—' }}
                        </span>
                        @if (!f.habilitacion.habilitado) {
                          <ui-estado
                            tipo="no-habilitado"
                            [texto]="esJugado() ? 'No estaba habilitado' : undefined"
                          />
                        }
                      </li>
                    }
                  </ul>
                  <dl class="f-partidos__staff">
                    <div>
                      <dt>Técnico</dt>
                      <dd>{{ pl.tecnico || '—' }}</dd>
                    </div>
                    <div>
                      <dt>Ayudante</dt>
                      <dd>{{ pl.ayudante || '—' }}</dd>
                    </div>
                    <div>
                      <dt>Delegado</dt>
                      <dd>{{ pl.delegado || '—' }}</dd>
                    </div>
                  </dl>
                  <p class="f-partidos__meta">
                    Cargada por {{ d.nombreUsuario.get(pl.cargada_por) ?? '—' }} el
                    {{ momento(pl.cargada_el)
                    }}@if (pl.versiones?.length; as cant) {
                      · corregida {{ cant === 1 ? '1 vez' : cant + ' veces' }}
                    }
                  </p>
                } @else {
                  <p class="f-partidos__sin-datos">
                    Todavía no se cargó la planilla de jugadores.
                  </p>
                }

                @if (puedeCargarPlanilla(lado)) {
                  <ui-boton
                    [texto]="
                      lado.planilla ? 'Corregir planilla' : 'Cargar planilla de jugadores'
                    "
                    [variante]="primarioPlanilla() && lado.esDelUsuario ? 'primario' : 'secundario'"
                    accionAttr="cargar-planilla"
                    [valorAttr]="lado.etId"
                    [bloque]="true"
                    (pulsar)="abrirPlanilla(lado)"
                  />
                }
              </article>
            }
          </div>
        </section>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Formulario arbitral</h2>
          @if (!d.formulario) {
            <ui-vacio
              icono="tarjeta"
              titulo="Todavía no se cargó el formulario arbitral"
              [texto]="
                d.partido.dia
                  ? 'Lo carga el cuerpo neutral después del partido.'
                  : 'Primero hay que programar el partido.'
              "
            >
              @if (puedeCargarFormularioNuevo()) {
                <ui-boton
                  texto="Cargar formulario arbitral"
                  variante="primario"
                  accionAttr="cargar-formulario"
                  (pulsar)="abrirFormulario()"
                />
              }
            </ui-vacio>
          } @else {
            <div class="f-partidos__formulario">
              <p><strong>Terna:</strong> {{ ternaFormulario() }}</p>
              <div class="f-partidos__eventos-equipos">
                @for (grupo of eventosFormularioPorLado(); track grupo.etId) {
                  <div class="f-partidos__eventos-equipo">
                    <h3 class="f-partidos__eventos-titulo">
                      <ui-escudo [equipo]="grupo.equipo" /> {{ grupo.equipo.nombre }}
                    </h3>
                    @if (grupo.eventos.length) {
                      <ul class="f-partidos__eventos" role="list">
                        @for (e of grupo.eventos; track $index) {
                          <li class="f-partidos__evento">
                            <span
                              [class]="
                                'f-partidos__evento-tipo f-partidos__evento-tipo--' + e.tipo
                              "
                            >
                              {{ e.nombreTipo }}
                            </span>
                            <span class="f-partidos__evento-minuto">{{ e.minutoTexto }}</span>
                            <span>{{ e.jugadorTexto }}</span>
                          </li>
                        }
                      </ul>
                    } @else {
                      <p class="f-partidos__sin-datos">Sin goles ni tarjetas.</p>
                    }
                  </div>
                }
              </div>

              @if (d.formulario.observaciones) {
                <p><strong>Observaciones:</strong> {{ d.formulario.observaciones }}</p>
              }

              <p class="f-partidos__meta">
                {{ d.formulario.versiones?.length ? 'Corregido' : 'Cargado' }} por
                {{ d.nombreUsuario.get(d.formulario.cargado_por) ?? '—' }} el
                {{ momento(d.formulario.cargado_el) }}
              </p>

              @if (d.formulario.versiones?.length) {
                <ui-plegable
                  [titulo]="
                    d.formulario.versiones!.length === 1
                      ? 'Ver versión anterior (1)'
                      : 'Ver versiones anteriores (' + d.formulario.versiones!.length + ')'
                  "
                  [conAire]="true"
                >
                  <ul class="f-partidos__lista-alerta">
                    @for (v of versionesFormulario(); track $index) {
                      <li>
                        <strong>Versión {{ $index + 1 }}</strong> ·
                        {{ d.nombreUsuario.get(v.cargado_por) ?? '—' }} el
                        {{ momento(v.cargado_el) }} · {{ resumenVersion(v) }}
                      </li>
                    }
                  </ul>
                </ui-plegable>
              }

              @if (puedeFormulario()) {
                <div class="f-partidos__acciones-formulario">
                  <ui-boton
                    texto="Corregir formulario arbitral"
                    variante="secundario"
                    accionAttr="corregir-formulario"
                    (pulsar)="abrirFormulario()"
                  />
                </div>
              }
            </div>
          }
        </section>
      </section>

      <!-- Diálogo: Planilla de jugadores -->
      <ui-dialogo
        [abierto]="planillaAbierta()"
        [titulo]="
          planillaLado() ? 'Planilla de jugadores: ' + planillaLado()!.equipo.nombre : 'Planilla de jugadores'
        "
        [ancho]="true"
        (cerrar)="cerrarPlanilla()"
      >
        @if (planillaLado(); as lado) {
          <form class="ui-dialogo__form f-partidos__form" novalidate (submit)="guardarPlanillaForm($event)">
            <p class="l-pagina__subtitulo">
              Marcá a los que firmaron la planilla: quien firma, jugó. El estado es el del
              {{ fechaLarga(d.dia) }}.
            </p>
            <ui-busqueda-lista
              id="planilla-busqueda"
              etiqueta="Buscar en la lista de buena fe"
              placeholder="Buscar por nombre o N°"
              [(valor)]="planillaBusqueda"
            />
            <fieldset class="f-partidos__fieldset">
              <legend class="u-oculto-visual">Jugadores que firmaron</legend>
              <ul class="f-partidos__checks" role="list">
                @for (item of filasPlanillaModal(); track item.ins.id) {
                  <li
                    class="f-partidos__check-fila"
                    [attr.data-busqueda]="item.buscar"
                    [hidden]="!item.visible"
                  >
                    <label class="f-partidos__check">
                      <input
                        type="checkbox"
                        name="firmo"
                        [value]="item.ins.id"
                        [attr.data-habilitado]="item.habilitado ? 'si' : 'no'"
                        [checked]="item.marcado"
                        (change)="toggleFirmante(item.ins.id, $event)"
                      />
                      <span class="f-partidos__numero">{{ item.ins.numero_lbf }}</span>
                      <span class="f-partidos__check-nombre">{{ item.nombre }}</span>
                      <ui-estado [tipo]="item.habilitado ? 'habilitado' : 'no-habilitado'" />
                    </label>
                    @if (!item.habilitado) {
                      <p class="f-partidos__aviso-firma" [hidden]="!item.marcado">
                        Firmó sin estar habilitado: {{ item.motivosTexto }}
                      </p>
                    }
                  </li>
                }
              </ul>
            </fieldset>
            <div class="f-partidos__campos">
              <ui-campo id="planilla-tecnico" etiqueta="Técnico">
                <input
                  class="ui-campo__control"
                  id="planilla-tecnico"
                  name="tecnico"
                  [value]="planillaTecnico()"
                  (input)="planillaTecnico.set(valorInput($event))"
                />
              </ui-campo>
              <ui-campo id="planilla-ayudante" etiqueta="Ayudante">
                <input
                  class="ui-campo__control"
                  id="planilla-ayudante"
                  name="ayudante"
                  [value]="planillaAyudante()"
                  (input)="planillaAyudante.set(valorInput($event))"
                />
              </ui-campo>
              <ui-campo id="planilla-delegado" etiqueta="Delegado">
                <input
                  class="ui-campo__control"
                  id="planilla-delegado"
                  name="delegado"
                  [value]="planillaDelegado()"
                  (input)="planillaDelegado.set(valorInput($event))"
                />
              </ui-campo>
            </div>
            <div class="f-partidos__resumen" aria-live="polite">
              @if (planillaErrorVacio()) {
                <div class="m-shake">
                  <ui-alerta
                    tono="peligro"
                    titulo="Marcá al menos un jugador que firmó la planilla."
                    [tieneContenido]="false"
                  />
                </div>
              } @else {
                <p class="f-partidos__meta">
                  {{
                    resumenPlanilla().marcadas === 1
                      ? 'Marcaste 1 jugador.'
                      : 'Marcaste ' + resumenPlanilla().marcadas + ' jugadores.'
                  }}
                </p>
                @if (resumenPlanilla().irregulares > 0) {
                  <ui-alerta
                    tono="peligro"
                    [titulo]="
                      resumenPlanilla().irregulares === 1
                        ? 'Firmó 1 jugador no habilitado'
                        : 'Firmaron ' + resumenPlanilla().irregulares + ' jugadores no habilitados'
                    "
                  >
                    Revisá la planilla: si jugaron sin estar habilitados, el rival puede protestar.
                  </ui-alerta>
                }
              }
            </div>
            <div class="ui-dialogo__acciones">
              <ui-boton
                texto="Cancelar"
                variante="secundario"
                accionAttr="cerrar-dialogo"
                (pulsar)="cerrarPlanilla()"
              />
              <ui-boton texto="Guardar planilla" variante="primario" tipo="submit" />
            </div>
          </form>
        }
      </ui-dialogo>

      <!-- Diálogo: Formulario arbitral -->
      <ui-dialogo
        [abierto]="formularioAbierto()"
        [titulo]="
          (formularioCorrigiendo() ? 'Corregir el formulario arbitral' : 'Formulario arbitral') +
          ': ' +
          d.lados[0].equipo.nombre +
          ' vs ' +
          d.lados[1].equipo.nombre
        "
        [ancho]="true"
        (cerrar)="cerrarFormulario()"
      >
        @if (formularioRenderizado()) {
          <form
            class="ui-dialogo__form f-partidos__form"
            novalidate
            (submit)="enviarFormularioArbitral($event)"
          >
            @if (formularioCorrigiendo()) {
              <ui-alerta tono="info" titulo="Estás corrigiendo un formulario ya guardado">
                Al guardar se recalculan el resultado, la tabla y los goleadores. Si cambian las
                tarjetas, vas a revisar de nuevo las sanciones. La versión anterior queda guardada.
              </ui-alerta>
            }

            <fieldset class="f-partidos__fieldset">
              <legend class="f-partidos__legend">Terna</legend>
              <div class="f-partidos__campos">
                <ui-campo id="terna-1" etiqueta="Integrante 1 de la terna">
                  <input
                    class="ui-campo__control"
                    id="terna-1"
                    name="terna-1"
                    required
                    autocomplete="off"
                    [value]="terna()[0]"
                    (input)="actualizarTerna(0, valorInput($event))"
                  />
                </ui-campo>
                <ui-campo id="terna-2" etiqueta="Integrante 2 de la terna">
                  <input
                    class="ui-campo__control"
                    id="terna-2"
                    name="terna-2"
                    required
                    autocomplete="off"
                    [value]="terna()[1]"
                    (input)="actualizarTerna(1, valorInput($event))"
                  />
                </ui-campo>
                <ui-campo id="terna-3" etiqueta="Integrante 3 de la terna">
                  <input
                    class="ui-campo__control"
                    id="terna-3"
                    name="terna-3"
                    required
                    autocomplete="off"
                    [value]="terna()[2]"
                    (input)="actualizarTerna(2, valorInput($event))"
                  />
                </ui-campo>
              </div>
            </fieldset>

            <fieldset class="f-partidos__fieldset">
              <legend class="f-partidos__legend">Goles y tarjetas</legend>
              <p class="f-partidos__resultado-vivo" aria-live="polite">
                Resultado: {{ d.lados[0].equipo.nombre }}
                <strong>{{ golesEnVivo().local }} – {{ golesEnVivo().visitante }}</strong>
                {{ d.lados[1].equipo.nombre }}
              </p>

              <div class="f-partidos__filas-eventos">
                @if (eventosEdicion().length) {
                  <ul class="f-partidos__lista-eventos" role="list">
                    @for (e of eventosEdicion(); track e.uid; let i = $index) {
                      <li class="f-partidos__fila-evento" [attr.data-indice]="i">
                        <span
                          [class]="'f-partidos__evento-tipo f-partidos__evento-tipo--' + e.tipo"
                        >
                          {{ nombreTipoEvento(e.tipo) }}
                        </span>
                        <ui-campo [id]="'evento-' + i + '-equipo'" etiqueta="Equipo">
                          <select
                            class="ui-campo__control"
                            [id]="'evento-' + i + '-equipo'"
                            name="equipo"
                            [value]="e.etId"
                            (change)="cambiarEquipoEvento(e.uid, valorSelect($event))"
                          >
                            @for (l of d.lados; track l.etId) {
                              <option [value]="l.etId" [selected]="l.etId === e.etId">
                                {{ l.equipo.nombre }}
                              </option>
                            }
                          </select>
                        </ui-campo>
                        <ui-campo [id]="'evento-' + i + '-jugador'" etiqueta="Jugador">
                          <select
                            class="ui-campo__control"
                            [id]="'evento-' + i + '-jugador'"
                            name="jugador"
                            required
                            [value]="e.inscripcion_id"
                            (change)="cambiarJugadorEvento(e.uid, valorSelect($event))"
                          >
                            <option value="">Elegí un jugador</option>
                            @for (j of jugadoresElegiblesDe(e.etId); track j.ins.id) {
                              <option
                                [value]="j.ins.id"
                                [selected]="j.ins.id === e.inscripcion_id"
                              >
                                {{ j.etiqueta }}
                              </option>
                            }
                          </select>
                        </ui-campo>
                        <ui-campo [id]="'evento-' + i + '-minuto'" etiqueta="Minuto">
                          <input
                            class="ui-campo__control f-partidos__minuto"
                            [id]="'evento-' + i + '-minuto'"
                            name="minuto"
                            inputmode="numeric"
                            [value]="e.minuto"
                            placeholder="—"
                            (input)="cambiarMinutoEvento(e.uid, valorInput($event))"
                          />
                        </ui-campo>
                        <ui-boton
                          [texto]="'Quitar ' + nombreTipoEvento(e.tipo).toLowerCase()"
                          variante="fantasma"
                          icono="cerrar"
                          [soloIcono]="true"
                          accionAttr="quitar-evento"
                          [valorAttr]="'' + i"
                          (pulsar)="quitarEvento(e.uid)"
                        />
                      </li>
                    }
                  </ul>
                } @else {
                  <p class="f-partidos__sin-datos">Sin goles ni tarjetas por ahora.</p>
                }
              </div>

              <div class="f-partidos__agregar">
                <ui-boton
                  texto="Agregar gol"
                  variante="secundario"
                  accionAttr="agregar-evento"
                  valorAttr="gol"
                  (pulsar)="agregarEvento('gol')"
                />
                <ui-boton
                  texto="Agregar amarilla"
                  variante="secundario"
                  accionAttr="agregar-evento"
                  valorAttr="amarilla"
                  (pulsar)="agregarEvento('amarilla')"
                />
                <ui-boton
                  texto="Agregar roja"
                  variante="secundario"
                  accionAttr="agregar-evento"
                  valorAttr="roja"
                  (pulsar)="agregarEvento('roja')"
                />
              </div>
            </fieldset>

            <ui-campo id="formulario-observaciones" etiqueta="Observaciones">
              <textarea
                class="ui-campo__control f-partidos__textarea"
                id="formulario-observaciones"
                name="observaciones"
                rows="3"
                [value]="observacionesFormulario()"
                (input)="observacionesFormulario.set(valorInput($event))"
              ></textarea>
            </ui-campo>

            <div class="f-partidos__errores" aria-live="assertive">
              @if (erroresFormulario(); as err) {
                <div class="m-shake">
                  <ui-alerta
                    tono="peligro"
                    [titulo]="err.titulo"
                    [tieneContenido]="err.lista.length > 0"
                  >
                    @if (err.lista.length) {
                      <ul class="f-partidos__lista-alerta">
                        @for (p of err.lista; track $index) {
                          <li>{{ p }}</li>
                        }
                      </ul>
                    }
                  </ui-alerta>
                </div>
              }
            </div>

            <div class="ui-dialogo__acciones">
              <ui-boton
                texto="Cancelar"
                variante="secundario"
                accionAttr="cerrar-dialogo"
                (pulsar)="cerrarFormulario()"
              />
              <ui-boton
                [texto]="
                  formularioCorrigiendo() ? 'Guardar corrección' : 'Guardar formulario arbitral'
                "
                variante="primario"
                tipo="submit"
              />
            </div>
          </form>
        }
      </ui-dialogo>

      <!-- Diálogo: Revisar sanciones sugeridas -->
      <ui-dialogo
        [abierto]="sancionesAbierto()"
        titulo="Revisá las sanciones"
        (cerrar)="cancelarSanciones()"
      >
        @if (sancionesRevision().length) {
          <form
            class="ui-dialogo__form f-partidos__form"
            (submit)="confirmarSanciones($event)"
          >
            <p>
              Por las tarjetas del formulario corresponden estas sanciones. Fijá las fechas o el
              monto, y destildá las que no van.
            </p>
            @for (item of sancionesRevision(); track item.indice) {
              <fieldset
                class="f-partidos__fieldset f-partidos__sancion"
                [attr.data-indice]="item.indice"
              >
                <legend class="u-oculto-visual">{{ item.titulo }}</legend>
                <label class="f-partidos__check">
                  <input
                    type="checkbox"
                    [name]="'aplicar-' + item.indice"
                    [checked]="item.aplicar"
                    (change)="toggleSancionRevision(item.indice, $event)"
                  />
                  <span class="f-partidos__check-nombre f-partidos__sancion-titulo">
                    {{ item.titulo }}
                  </span>
                </label>
                @if (item.sancion.observaciones) {
                  <p class="f-partidos__meta">{{ item.sancion.observaciones }}</p>
                }
                @if (item.sancion.tipo === 'multa') {
                  <ui-campo
                    [id]="'san-monto-' + item.indice"
                    [etiqueta]="'Monto (' + (item.sancion.unidad ?? 'UYU') + ')'"
                    ayuda="Se genera un cargo al equipo por este monto."
                  >
                    <input
                      class="ui-campo__control"
                      [id]="'san-monto-' + item.indice"
                      [name]="'valor-' + item.indice"
                      type="number"
                      min="0.01"
                      step="any"
                      [value]="item.valor"
                      inputmode="decimal"
                      required
                      [disabled]="!item.aplicar"
                      (input)="cambiarValorSancion(item.indice, valorInput($event))"
                    />
                  </ui-campo>
                } @else {
                  <ui-campo
                    [id]="'san-fechas-' + item.indice"
                    etiqueta="Fechas de suspensión"
                  >
                    <input
                      class="ui-campo__control"
                      [id]="'san-fechas-' + item.indice"
                      [name]="'valor-' + item.indice"
                      type="number"
                      min="1"
                      step="1"
                      [value]="item.valor"
                      inputmode="numeric"
                      required
                      [disabled]="!item.aplicar"
                      (input)="cambiarValorSancion(item.indice, valorInput($event))"
                    />
                  </ui-campo>
                }
              </fieldset>
            }
            <div class="ui-dialogo__acciones">
              <ui-boton
                texto="Volver al formulario"
                variante="secundario"
                accionAttr="cerrar-dialogo"
                (pulsar)="cancelarSanciones()"
              />
              <ui-boton texto="Guardar formulario" variante="primario" tipo="submit" />
            </div>
          </form>
        }
      </ui-dialogo>
    }
  `,
})
export class LegajoComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly sesion = inject(SesionService);
  private readonly toast = inject(ToastService);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly paramMap = toSignal(this.route.paramMap);
  protected readonly partidoId = computed(() => this.paramMap()?.get('id') ?? '');

  protected readonly cargando = signal(true);
  protected readonly datos = signal<DatosLegajo | null>(null);
  private cargaSeq = 0;
  private siguienteEventoUid = 1;

  // ---------- Estado modal Planilla ----------
  protected readonly planillaAbierta = signal(false);
  protected readonly planillaLado = signal<LadoLegajo | null>(null);
  protected readonly planillaMarcados = signal<Set<string>>(new Set());
  protected readonly planillaBusqueda = signal('');
  protected readonly planillaTecnico = signal('');
  protected readonly planillaAyudante = signal('');
  protected readonly planillaDelegado = signal('');
  protected readonly planillaErrorVacio = signal(false);

  // ---------- Estado modal Formulario arbitral ----------
  protected readonly formularioAbierto = signal(false);
  protected readonly formularioRenderizado = signal(false);
  protected readonly formularioCorrigiendo = signal(false);
  protected readonly terna = signal<[string, string, string]>(['', '', '']);
  protected readonly eventosEdicion = signal<EventoEnEdicion[]>([]);
  protected readonly observacionesFormulario = signal('');
  protected readonly erroresFormulario = signal<{ titulo: string; lista: string[] } | null>(null);

  // ---------- Estado modal Revisar sanciones ----------
  protected readonly sancionesAbierto = signal(false);
  protected readonly sancionesRevision = signal<ItemSancionRevision[]>([]);
  private formularioPendiente: FormularioPendiente | null = null;

  protected readonly fechaLarga = fechaLarga;
  protected readonly momento = momento;

  protected readonly esJugado = computed(() => this.datos()?.partido.estado === 'jugado');

  protected readonly estadoPartido = computed(() => {
    const estado = this.datos()?.partido.estado ?? 'sin-programar';
    return ESTADO_PARTIDO[estado];
  });

  protected readonly detallesEncabezado = computed(() => {
    const d = this.datos();
    if (!d) return '';
    const { partido, fecha, cancha } = d;
    return [
      partido.dia
        ? fechaLarga(partido.dia)
        : `Día previsto: ${fecha.dia ? fechaLarga(fecha.dia) : 'a definir'}`,
      partido.hora_inicio ?? null,
      cancha?.nombre ?? null,
    ]
      .filter((x): x is string => Boolean(x))
      .join(' · ');
  });

  protected readonly puedeFormulario = computed(() => {
    const d = this.datos();
    const u = this.sesion.usuario();
    return !!d && !d.soloConsulta && puede(u, 'cargar:formulario-arbitral');
  });

  protected readonly primarioPlanilla = computed(() => !this.puedeFormulario());

  protected readonly puedeCargarFormularioNuevo = computed(() => {
    const d = this.datos();
    return (
      this.puedeFormulario() &&
      !!d?.partido.dia &&
      d.partido.estado !== 'suspendido'
    );
  });

  protected readonly descargables = computed<'todos' | 'planilla' | null>(() => {
    const d = this.datos();
    const u = this.sesion.usuario();
    if (!d || d.soloConsulta || d.partido.estado === 'jugado') return null;
    if (puede(u, 'cargar:formulario-arbitral')) return 'todos';
    return d.lados.some((lado) => lado.puedeCargarPlanilla) ? 'planilla' : null;
  });

  protected readonly observados = computed(() => {
    const d = this.datos();
    if (!d?.formulario || !d.temporada) return [];
    return equiposObservados(d.formulario.eventos, d.temporada.parametros).map((etId) => ({
      etId,
      nombre: d.lados.find((l) => l.etId === etId)?.equipo.nombre ?? 'Un equipo',
    }));
  });

  protected readonly cuerpoTecnicoSuspendido = computed(() => {
    const d = this.datos();
    if (!d) return [];
    return d.lados.flatMap((lado) =>
      (d.ctx.sancionesCuerpoTecnico.get(lado.etId) ?? [])
        .map((s) => ({
          id: s.id,
          nombre: s.persona?.nombre ?? '',
          equipo: lado.equipo.nombre,
          pendientes: fechasPendientes(s, d.ctx.partidosPorEquipo.get(lado.etId) ?? [], d.dia),
        }))
        .filter((x) => x.pendientes > 0),
    );
  });

  protected readonly alertasPorLado = computed(() => {
    const d = this.datos();
    if (!d) return [];
    const jugado = d.partido.estado === 'jugado';
    return d.lados.map((lado) => {
      const alertaEquipo = !lado.habEquipo.habilitado
        ? {
            titulo: `${jugado ? 'Equipo no habilitado ese día' : 'Equipo no habilitado'}: ${lado.equipo.nombre}`,
            motivo: lado.verDeuda
              ? lado.habEquipo.motivos.map((m) => m.texto).join(' ')
              : 'Los motivos los ven su equipo y el cuerpo neutral.',
          }
        : null;

      if (jugado) {
        if (!lado.planilla) {
          return {
            etId: lado.etId,
            equipoNombre: lado.equipo.nombre,
            alertaEquipo,
            sinPlanilla: true,
            irregulares: [] as { id: string; etiqueta: string; texto: string }[],
            tituloIrregulares: '',
            tituloOk: '',
          };
        }
        const irregulares = lado.firmantes
          .map((f) => ({
            id: f.inscripcion.id,
            etiqueta: nombreConNumero(f.inscripcion, f.jugador),
            textos: textosMotivos(f.habilitacion.motivos, lado.verDeuda),
          }))
          .filter((f) => f.textos.length > 0)
          .map((f) => ({ id: f.id, etiqueta: f.etiqueta, texto: f.textos.join(' ') }));

        return {
          etId: lado.etId,
          equipoNombre: lado.equipo.nombre,
          alertaEquipo,
          sinPlanilla: false,
          irregulares,
          tituloIrregulares: `${lado.equipo.nombre}: ${
            irregulares.length === 1
              ? 'firmó 1 jugador que no estaba habilitado'
              : `firmaron ${irregulares.length} jugadores que no estaban habilitados`
          } ese día`,
          tituloOk: `${lado.equipo.nombre}: todos los que firmaron estaban habilitados ese día`,
        };
      }

      const noHabilitados = lado.activas
        .map((ins) => {
          const hab = lado.habPorInscripcion.get(ins.id);
          return {
            id: ins.id,
            etiqueta: nombreConNumero(ins, d.ctx.jugadores.get(ins.jugador_id)),
            textos: textosMotivos(hab?.motivos ?? [], lado.verDeuda),
          };
        })
        .filter((x) => x.textos.length > 0)
        .map((x) => ({ id: x.id, etiqueta: x.etiqueta, texto: x.textos.join(' ') }));

      return {
        etId: lado.etId,
        equipoNombre: lado.equipo.nombre,
        alertaEquipo,
        sinPlanilla: false,
        irregulares: noHabilitados,
        tituloIrregulares: `${lado.equipo.nombre}: ${noHabilitados.length} ${
          noHabilitados.length === 1 ? 'no habilitado' : 'no habilitados'
        }`,
        tituloOk: `${lado.equipo.nombre}: todos los de la lista de buena fe están habilitados`,
      };
    });
  });

  protected readonly avisosPrevios = computed(() => {
    const d = this.datos();
    if (!d) return [];
    return d.lados.flatMap((lado) =>
      lado.activas.flatMap((ins) => {
        const h = lado.habPorInscripcion.get(ins.id);
        const etiqueta = nombreConNumero(ins, d.ctx.jugadores.get(ins.jugador_id));
        return (h?.avisos ?? []).map((a) => `${etiqueta} (${lado.equipo.nombre}): ${a.texto}`);
      }),
    );
  });

  protected readonly ternaFormulario = computed(() =>
    (this.datos()?.formulario?.terna ?? []).filter(Boolean).join(', '),
  );

  protected readonly eventosFormularioPorLado = computed(() => {
    const d = this.datos();
    const formulario = d?.formulario;
    if (!d || !formulario) return [];
    const inscripcionPorId = new Map(d.ctx.inscripciones.map((i) => [i.id, i]));
    return d.lados.map((lado) => {
      const eventos = formulario.eventos
        .filter((e) => e.equipo_temporada_id === lado.etId)
        .sort((a, b) => (a.minuto ?? 999) - (b.minuto ?? 999))
        .map((e) => {
          const ins = inscripcionPorId.get(e.inscripcion_id);
          const jugador = d.ctx.jugadores.get(e.jugador_id);
          return {
            tipo: e.tipo,
            nombreTipo: NOMBRE_TIPO_EVENTO[e.tipo],
            minutoTexto: e.minuto ? `${e.minuto}'` : '',
            jugadorTexto: `${ins ? `N° ${ins.numero_lbf} · ` : ''}${
              jugador ? `${jugador.nombre} ${jugador.apellido}` : '—'
            }`,
          };
        });
      return { etId: lado.etId, equipo: lado.equipo, eventos };
    });
  });

  protected readonly versionesFormulario = computed<VersionFormularioArbitral[]>(() => {
    return this.datos()?.formulario?.versiones ?? [];
  });

  // ---------- Computed del modal Planilla ----------
  protected readonly filasPlanillaModal = computed(() => {
    const d = this.datos();
    const lado = this.planillaLado();
    if (!d || !lado) return [];
    const marcados = this.planillaMarcados();
    const palabras = normalizarBusqueda(this.planillaBusqueda()).split(/\s+/).filter(Boolean);
    return lado.activas.map((ins) => {
      const jugador = d.ctx.jugadores.get(ins.jugador_id);
      const h = lado.habPorInscripcion.get(ins.id);
      const nombre = jugador ? `${jugador.nombre} ${jugador.apellido}` : '—';
      const buscar = normalizarBusqueda(`${ins.numero_lbf} ${nombre}`);
      return {
        ins,
        nombre,
        buscar,
        visible: palabras.every((p) => buscar.includes(p)),
        habilitado: h?.habilitado ?? true,
        motivosTexto: (h?.motivos ?? []).map((m) => m.texto).join(' '),
        marcado: marcados.has(ins.id),
      };
    });
  });

  protected readonly resumenPlanilla = computed(() => {
    const lado = this.planillaLado();
    if (!lado) return { marcadas: 0, irregulares: 0 };
    const marcados = this.planillaMarcados();
    let irregulares = 0;
    for (const id of marcados) {
      if (lado.habPorInscripcion.get(id)?.habilitado === false) irregulares++;
    }
    return { marcadas: marcados.size, irregulares };
  });

  // ---------- Computed del modal Formulario arbitral ----------
  protected readonly jugadoresElegiblesMapa = computed(() => {
    const d = this.datos();
    if (!d) return new Map<string, { ins: Inscripcion; etiqueta: string }[]>();
    return new Map(
      d.lados.map((lado) => {
        const inscripciones = lado.planilla ? lado.firmantes.map((f) => f.inscripcion) : lado.activas;
        return [
          lado.etId,
          inscripciones.map((ins) => {
            const j = d.ctx.jugadores.get(ins.jugador_id);
            return {
              ins,
              etiqueta: `N° ${ins.numero_lbf} · ${j ? `${j.nombre} ${j.apellido}` : '—'}`,
            };
          }),
        ];
      }),
    );
  });

  protected readonly golesEnVivo = computed(() => {
    const d = this.datos();
    if (!d) return { local: 0, visitante: 0 };
    const evs = this.eventosEdicion();
    return {
      local: evs.filter((e) => e.tipo === 'gol' && e.etId === d.lados[0].etId).length,
      visitante: evs.filter((e) => e.tipo === 'gol' && e.etId === d.lados[1].etId).length,
    };
  });

  constructor() {
    effect(() => {
      const id = this.partidoId();
      this.sesion.usuario();
      versionDatosSignal();
      temporadaVistaSignal();
      void this.cargar(id);
    });
  }

  private async cargar(partidoId: string): Promise<void> {
    const seq = ++this.cargaSeq;
    if (!partidoId) {
      this.datos.set(null);
      this.cargando.set(false);
      return;
    }

    const resultado = await this.cargarDatos(partidoId);
    if (seq !== this.cargaSeq) return;
    this.datos.set(resultado);
    this.cargando.set(false);
  }

  private async cargarDatos(partidoId: string): Promise<DatosLegajo | null> {
    const partido = await obtenerPartido(partidoId);
    if (!partido) return null;

    let temporada: Temporada | null = null;
    let fecha: Fecha | null = null;
    let torneo: Torneo | null = null;
    for (const t of await listarTemporadas()) {
      const torneos = await listarTorneos(t.id);
      const fechas = await listarFechas(torneos.map((x) => x.id));
      const f = fechas.find((x) => x.id === partido.fecha_id);
      if (f) {
        temporada = t;
        fecha = f;
        torneo = torneos.find((x) => x.id === f.torneo_id) ?? null;
        break;
      }
    }
    if (!temporada || !fecha) return null;

    const soloConsulta = temporada.anio < (await temporadaActual(hoyIso())).anio;

    const [ctx, planillas, formulario, canchas, usuarios] = await Promise.all([
      contextoTemporada(temporada.id),
      planillasDePartido(partidoId),
      formularioDePartido(partidoId),
      listarCanchas(),
      listarUsuarios(),
    ]);

    const dia = partido.dia ?? fecha.dia ?? hoyIso();
    const usuario = this.sesion.usuario();
    const inscripcionPorId = new Map(ctx.inscripciones.map((i) => [i.id, i]));

    const armarLado = (etId: string): LadoLegajo => {
      const et = ctx.equiposTemporada.get(etId);
      const equipo = ctx.equipos.get(et?.equipo_id ?? '')!;
      const activas = ctx.inscripciones
        .filter(
          (i) =>
            i.equipo_temporada_id === etId &&
            !i.anulacion &&
            i.fecha <= dia &&
            !(i.baja && i.baja.fecha <= dia),
        )
        .sort((a, b) => a.numero_lbf - b.numero_lbf);
      const habPorInscripcion = new Map<string, Habilitacion>(
        activas.map((i) => [i.id, habilitacionEnContexto(ctx, i, dia)]),
      );
      const planilla = planillas.find((p) => p.equipo_temporada_id === etId) ?? null;
      const firmantes: FirmanteLegajo[] = (planilla?.firmaron ?? [])
        .map((id) => inscripcionPorId.get(id))
        .filter((i): i is Inscripcion => !!i)
        .map((i) => ({
          inscripcion: i,
          jugador: ctx.jugadores.get(i.jugador_id),
          habilitacion: habPorInscripcion.get(i.id) ?? habilitacionEnContexto(ctx, i, dia),
        }))
        .sort((a, b) => a.inscripcion.numero_lbf - b.inscripcion.numero_lbf);

      return {
        etId,
        equipo,
        activas,
        habPorInscripcion,
        planilla,
        firmantes,
        habEquipo: habilitacionDeEquipoEnContexto(ctx, etId, dia),
        verDeuda: puede(usuario, 'ver:deuda', { equipo_id: equipo?.id }),
        puedeCargarPlanilla: !soloConsulta && puede(usuario, 'cargar:planilla', { equipo_id: equipo?.id }),
        esDelUsuario: !!equipo && equipoDelUsuario(usuario) === equipo.id,
      };
    };

    return {
      partido,
      temporada,
      fecha,
      torneo,
      dia,
      ctx,
      formulario,
      soloConsulta,
      lados: [armarLado(partido.local_id), armarLado(partido.visitante_id)],
      cancha: canchas.find((c) => c.id === partido.cancha_id) ?? null,
      nombreUsuario: new Map(usuarios.map((u) => [u.id, u.nombre])),
    };
  }

  protected puedeCargarPlanilla(lado: LadoLegajo): boolean {
    const estado = this.datos()?.partido.estado;
    return lado.puedeCargarPlanilla && estado !== 'sin-programar' && estado !== 'suspendido';
  }

  protected nombreTipoEvento(tipo: TipoEvento): string {
    return NOMBRE_TIPO_EVENTO[tipo];
  }

  protected jugadoresElegiblesDe(etId: string): { ins: Inscripcion; etiqueta: string }[] {
    return this.jugadoresElegiblesMapa().get(etId) ?? [];
  }

  protected resumenVersion(v: VersionFormularioArbitral): string {
    const d = this.datos();
    if (!d) return '';
    const golesLocal = v.eventos.filter(
      (e) => e.tipo === 'gol' && e.equipo_temporada_id === d.lados[0].etId,
    ).length;
    const golesVisitante = v.eventos.filter(
      (e) => e.tipo === 'gol' && e.equipo_temporada_id === d.lados[1].etId,
    ).length;
    const tarjetas = v.eventos.filter((e) => e.tipo !== 'gol').length;
    return `${golesLocal}–${golesVisitante}, ${tarjetas} ${tarjetas === 1 ? 'tarjeta' : 'tarjetas'}`;
  }

  // ---------- Descarga PDF ----------

  protected descargarFormularios(): void {
    const d = this.datos();
    const cuales = this.descargables();
    if (!d || !cuales) return;
    const { numero } = d.fecha;
    const [local, visitante] = d.lados.map((lado) => ({
      nombre: lado.equipo.nombre,
      propio: lado.puedeCargarPlanilla,
      jugadores: lado.activas.flatMap((ins) => {
        const jugador = d.ctx.jugadores.get(ins.jugador_id);
        return jugador
          ? [{ numero: ins.numero_lbf, nombre: jugador.nombre, apellido: jugador.apellido }]
          : [];
      }),
    }));

    if (cuales === 'todos') {
      const rueda = d.torneo?.nombre ?? '';
      const pdf = generarFormulariosPartido(
        numero,
        rueda,
        local.nombre,
        local.jugadores,
        visitante.nombre,
        visitante.jugadores,
      );
      descargarPdf(pdf, ['formularios-fecha', numero, local.nombre, 'vs', visitante.nombre]);
      this.toast.mostrar('Descargaste el formulario arbitral y las dos planillas.');
    }
    if (cuales === 'planilla') {
      const equipo = local.propio ? local : visitante;
      descargarPdf(
        generarPlanillaJugadores(numero, equipo.nombre, equipo === local, equipo.jugadores),
        ['planilla-fecha', numero, equipo.nombre],
      );
      this.toast.mostrar(`Descargaste la planilla de ${equipo.nombre}.`);
    }
  }

  // ---------- Modal Planilla ----------

  protected abrirPlanilla(lado: LadoLegajo): void {
    const usuario = this.sesion.usuario();
    if (!usuario) return;
    this.planillaLado.set(lado);
    this.planillaMarcados.set(new Set(lado.planilla?.firmaron ?? []));
    this.planillaBusqueda.set('');
    this.planillaTecnico.set(lado.planilla?.tecnico ?? '');
    this.planillaAyudante.set(lado.planilla?.ayudante ?? '');
    this.planillaDelegado.set(lado.planilla?.delegado ?? (lado.esDelUsuario ? usuario.nombre : ''));
    this.planillaErrorVacio.set(false);
    this.planillaAbierta.set(true);
  }

  protected cerrarPlanilla(): void {
    this.planillaAbierta.set(false);
  }

  protected toggleFirmante(insId: string, evento: Event): void {
    const checked = (evento.target as HTMLInputElement).checked;
    this.planillaErrorVacio.set(false);
    this.planillaMarcados.update((prev) => {
      const copia = new Set(prev);
      if (checked) copia.add(insId);
      else copia.delete(insId);
      return copia;
    });
  }

  protected async guardarPlanillaForm(evento: Event): Promise<void> {
    evento.preventDefault();
    const d = this.datos();
    const lado = this.planillaLado();
    const usuario = this.sesion.usuario();
    if (!d || !lado || !usuario) return;

    const firmaron = [...this.planillaMarcados()];
    if (!firmaron.length) {
      this.planillaErrorVacio.set(true);
      return;
    }

    const irregulares = firmaron.filter((id) => lado.habPorInscripcion.get(id)?.habilitado === false).length;

    await guardarPlanilla(
      {
        partido_id: d.partido.id,
        equipo_temporada_id: lado.etId,
        firmaron,
        tecnico: this.planillaTecnico().trim(),
        ayudante: this.planillaAyudante().trim(),
        delegado: this.planillaDelegado().trim(),
      },
      usuario.id,
    );

    this.planillaAbierta.set(false);
    this.toast.mostrar(
      irregulares
        ? `Planilla de ${lado.equipo.nombre} guardada, con ${
            irregulares === 1 ? '1 jugador no habilitado' : `${irregulares} jugadores no habilitados`
          }.`
        : `Planilla de ${lado.equipo.nombre} guardada.`,
      { tono: irregulares ? 'info' : 'exito' },
    );
    await this.cargar(d.partido.id);
  }

  // ---------- Modal Formulario arbitral ----------

  protected abrirFormulario(): void {
    const d = this.datos();
    const usuario = this.sesion.usuario();
    if (!d || !usuario) return;
    const anterior = d.formulario;
    this.formularioCorrigiendo.set(!!anterior);
    this.terna.set([
      anterior?.terna[0] ?? '',
      anterior?.terna[1] ?? '',
      anterior?.terna[2] ?? '',
    ]);
    this.eventosEdicion.set(
      (anterior?.eventos ?? []).map((e) => ({
        uid: this.siguienteEventoUid++,
        tipo: e.tipo,
        etId: e.equipo_temporada_id,
        inscripcion_id: e.inscripcion_id,
        minuto: e.minuto ? String(e.minuto) : '',
      })),
    );
    this.observacionesFormulario.set(anterior?.observaciones ?? '');
    this.erroresFormulario.set(null);
    this.formularioRenderizado.set(true);
    this.formularioAbierto.set(true);
  }

  protected cerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.sancionesAbierto.set(false);
    this.formularioPendiente = null;
  }

  protected actualizarTerna(indice: 0 | 1 | 2, valor: string): void {
    this.terna.update((prev) => {
      const copia: [string, string, string] = [...prev];
      copia[indice] = valor;
      return copia;
    });
  }

  protected agregarEvento(tipo: TipoEvento): void {
    const d = this.datos();
    if (!d) return;
    const actuales = this.eventosEdicion();
    const ultimo = actuales.at(-1);
    const nuevoIndice = actuales.length;
    this.eventosEdicion.set([
      ...actuales,
      {
        uid: this.siguienteEventoUid++,
        tipo,
        etId: ultimo?.etId ?? d.lados[0].etId,
        inscripcion_id: '',
        minuto: '',
      },
    ]);
    setTimeout(() => {
      const el = this.hostRef.nativeElement.querySelector<HTMLElement>(
        `[data-indice="${nuevoIndice}"] select[name="jugador"]`,
      );
      el?.focus();
    }, 0);
  }

  protected quitarEvento(uid: number): void {
    this.eventosEdicion.update((lista) => lista.filter((e) => e.uid !== uid));
  }

  protected cambiarEquipoEvento(uid: number, etId: string): void {
    this.eventosEdicion.update((lista) =>
      lista.map((e) => (e.uid === uid ? { ...e, etId, inscripcion_id: '' } : e)),
    );
  }

  protected cambiarJugadorEvento(uid: number, inscripcion_id: string): void {
    this.eventosEdicion.update((lista) =>
      lista.map((e) => (e.uid === uid ? { ...e, inscripcion_id } : e)),
    );
  }

  protected cambiarMinutoEvento(uid: number, minuto: string): void {
    this.eventosEdicion.update((lista) =>
      lista.map((e) => (e.uid === uid ? { ...e, minuto } : e)),
    );
  }

  protected async enviarFormularioArbitral(evento: Event): Promise<void> {
    evento.preventDefault();
    const d = this.datos();
    const usuario = this.sesion.usuario();
    if (!d || !usuario) return;

    const terna = this.terna().map((t) => t.trim()) as [string, string, string];
    const eventos = this.eventosEdicion();
    const problemas: string[] = [];
    if (terna.some((t) => !t)) problemas.push('Completá los tres integrantes de la terna.');
    if (eventos.some((e) => !e.inscripcion_id)) {
      problemas.push('Elegí el jugador de cada gol o tarjeta.');
    }
    if (eventos.some((e) => e.minuto && !/^\d{1,3}$/.test(e.minuto.trim()))) {
      problemas.push('El minuto tiene que ser un número, por ejemplo 23.');
    }
    if (problemas.length) {
      this.erroresFormulario.set({ titulo: 'Revisá el formulario', lista: problemas });
      return;
    }

    this.erroresFormulario.set(null);
    const inscripcionPorId = new Map(d.ctx.inscripciones.map((i) => [i.id, i]));
    const eventosFormulario: EventoPartido[] = eventos.map((e) => ({
      tipo: e.tipo,
      inscripcion_id: e.inscripcion_id,
      jugador_id: inscripcionPorId.get(e.inscripcion_id)?.jugador_id ?? '',
      equipo_temporada_id: e.etId,
      minuto: e.minuto ? Number(e.minuto) : null,
    }));

    const corrigiendo = this.formularioCorrigiendo();
    const sugeridas = await sancionesSugeridas(d.partido.id, eventosFormulario, { corrigiendo });
    if (!sugeridas.ok) {
      this.erroresFormulario.set({ titulo: sugeridas.error, lista: [] });
      return;
    }

    const pendiente: FormularioPendiente = {
      terna,
      observaciones: this.observacionesFormulario().trim(),
      eventos: eventosFormulario,
    };

    if (sugeridas.sanciones.length > 0) {
      this.formularioPendiente = pendiente;
      this.sancionesRevision.set(
        sugeridas.sanciones.map((s, indice) => {
          const texto = this.describirSancion(d, s).replace(/ \(\d+ fechas?\)$/, '');
          const titulo = texto.charAt(0).toUpperCase() + texto.slice(1);
          return {
            indice,
            sancion: s,
            titulo,
            aplicar: true,
            valor: String(s.tipo === 'multa' ? s.monto : s.fechas),
          };
        }),
      );
      this.sancionesAbierto.set(true);
      return;
    }

    await this.ejecutarGuardadoFormulario(pendiente, []);
  }

  protected toggleSancionRevision(indice: number, evento: Event): void {
    const aplicar = (evento.target as HTMLInputElement).checked;
    this.sancionesRevision.update((lista) =>
      lista.map((item) => (item.indice === indice ? { ...item, aplicar } : item)),
    );
  }

  protected cambiarValorSancion(indice: number, valor: string): void {
    this.sancionesRevision.update((lista) =>
      lista.map((item) => (item.indice === indice ? { ...item, valor } : item)),
    );
  }

  protected cancelarSanciones(): void {
    this.sancionesAbierto.set(false);
    this.formularioPendiente = null;
  }

  protected async confirmarSanciones(evento: Event): Promise<void> {
    evento.preventDefault();
    const pendiente = this.formularioPendiente;
    if (!pendiente) return;

    const sanciones: BorradorSancion[] = this.sancionesRevision().flatMap((item) => {
      if (!item.aplicar) return [];
      const valor = Number(item.valor);
      return [
        item.sancion.tipo === 'multa'
          ? { ...item.sancion, monto: valor }
          : { ...item.sancion, fechas: valor },
      ];
    });

    this.sancionesAbierto.set(false);
    this.formularioPendiente = null;
    await this.ejecutarGuardadoFormulario(pendiente, sanciones);
  }

  private async ejecutarGuardadoFormulario(
    pendiente: FormularioPendiente,
    sanciones: BorradorSancion[],
  ): Promise<void> {
    const d = this.datos();
    const usuario = this.sesion.usuario();
    if (!d || !usuario) return;

    const guardado = {
      partido_id: d.partido.id,
      terna: pendiente.terna,
      observaciones: pendiente.observaciones,
      eventos: pendiente.eventos,
      sanciones,
    };

    if (this.formularioCorrigiendo()) {
      const respuesta = await corregirFormulario(guardado, usuario.id);
      if (!respuesta.ok) {
        this.erroresFormulario.set({ titulo: respuesta.error, lista: [] });
        return;
      }
      this.formularioAbierto.set(false);
      const partes: string[] = [];
      if (respuesta.creadas.length) {
        partes.push(`nuevas: ${respuesta.creadas.map((s) => this.describirSancion(d, s)).join(', ')}`);
      }
      if (respuesta.anuladas.length) {
        partes.push(
          `anuladas: ${respuesta.anuladas.map((s) => this.describirSancion(d, s)).join(', ')}`,
        );
      }
      this.toast.mostrar(
        partes.length
          ? `Corregiste el formulario. Sanciones ${partes.join('; ')}.`
          : 'Corregiste el formulario arbitral.',
      );
      await this.cargar(d.partido.id);
      return;
    }

    const respuesta = await guardarFormulario(guardado, usuario.id);
    if (!respuesta.ok) {
      this.erroresFormulario.set({ titulo: respuesta.error, lista: [] });
      return;
    }

    this.formularioAbierto.set(false);
    const descripciones = respuesta.sanciones.map((s) => this.describirSancion(d, s));
    this.toast.mostrar(
      descripciones.length
        ? `Formulario guardado. Se ${
            descripciones.length === 1
              ? 'generó 1 sanción'
              : `generaron ${descripciones.length} sanciones`
          }: ${descripciones.join(', ')}.`
        : 'Formulario arbitral guardado.',
    );
    await this.cargar(d.partido.id);
  }

  private describirSancion(datos: DatosLegajo, s: Omit<Sancion, 'id' | 'cargo_id'>): string {
    if (s.tipo === 'multa') {
      const equipo =
        datos.lados.find((l) => l.etId === s.equipo_temporada_id)?.equipo.nombre ?? 'el equipo';
      return `multa de ${formatearImporte(s.monto, s.unidad)} a ${equipo}`;
    }
    const j = datos.ctx.jugadores.get(s.jugador_id ?? '');
    const nombre = j ? `${j.nombre} ${j.apellido}` : 'un jugador';
    const fechas = s.fechas === 1 ? '1 fecha' : `${s.fechas} fechas`;
    return s.origen === 'acumulacion'
      ? `suspensión por acumulación de amarillas a ${nombre} (${fechas})`
      : `suspensión a ${nombre} (${fechas})`;
  }

  protected valorInput(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected valorSelect(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }
}
