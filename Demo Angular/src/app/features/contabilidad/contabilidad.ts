import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import {
  anularCargo,
  anularMovimiento,
  cargosDeTemporada,
  crearCargoManual,
  listarMovimientos,
  registrarMovimiento,
} from '../../core/data/contabilidad';
import { contextoTemporada, type ContextoTemporada } from '../../core/data/habilitaciones';
import { temporadaActual } from '../../core/data/temporadas';
import { listarUsuarios } from '../../core/data/usuarios';
import { RUBROS_DE_PAGO, resumenMovimientos, rubroDeCobro } from '../../core/domain/contabilidad';
import { valorUnidad } from '../../core/domain/cotizaciones';
import { montoCancelado, saldoCargo, saldoEnPesos } from '../../core/domain/deuda';
import type {
  Cargo,
  EquipoTemporada,
  Movimiento,
  OrigenCargo,
  Temporada,
  Unidad,
} from '../../core/domain/modelos';
import {
  formatearFecha,
  formatearImporte,
  formatearMonto,
  hoyIso,
  parsearFecha,
  parsearMonto,
} from '../../core/formato';
import {
  DialogoService,
  normalizarBusqueda,
  ordenarPor,
  ToastService,
  UiAlerta,
  UiBoton,
  UiBusquedaLista,
  UiCampo,
  UiCeldaDirective,
  UiChips,
  UiDialogo,
  UiEstado,
  UiIcono,
  UiInputMonto,
  UiListaTabla,
  UiSegmentos,
  UiSkeleton,
  UiVacio,
  type ColumnaTabla,
  type FilaTabla,
  type OpcionChip,
  type OpcionSegmento,
  type OrdenTabla,
  type TipoEstado,
} from '../../shared/ui';

const POR_PAGINA = 25;

const TIPOS: Record<'ingreso' | 'egreso', string> = {
  ingreso: 'Cobro',
  egreso: 'Pago',
};

const ORIGENES: Record<OrigenCargo, string> = {
  inscripcion: 'Inscripción',
  pase: 'Pase',
  confirmacion: 'Confirmación del equipo',
  multa: 'Multa',
  manual: 'Cargado a mano',
};

const UNIDADES: { valor: Unidad; texto: string }[] = [
  { valor: 'UYU', texto: 'Pesos' },
  { valor: 'UM', texto: 'UM' },
  { valor: 'UR', texto: 'UR' },
];

type SituacionCargo = 'pendientes' | 'pagados' | 'anulados';

interface FilaCargoCalculada {
  cargo: Cargo;
  saldo: number;
  situacion: SituacionCargo;
  detalle: string;
  equipo: string;
}

interface CargoPendienteCobro {
  cargo: Cargo;
  saldo: number;
  saldoPesos: number;
  detalle: string;
}

/**
 * Pagos (solo cuerpo neutral): los cobros y pagos de la liga, y lo que deben los equipos.
 */
@Component({
  selector: 'app-contabilidad',
  imports: [
    UiAlerta,
    UiBoton,
    UiBusquedaLista,
    UiCampo,
    UiCeldaDirective,
    UiChips,
    UiDialogo,
    UiEstado,
    UiIcono,
    UiInputMonto,
    UiListaTabla,
    UiSegmentos,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './contabilidad.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else {
      <section class="l-pagina f-contabilidad">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Pagos</h1>
            <p class="l-pagina__subtitulo">
              {{
                enCargos()
                  ? 'Lo que deben los equipos y sus jugadores.'
                  : 'Cobros y pagos de la liga.'
              }}
            </p>
          </div>
          <div class="l-pagina__acciones">
            @if (enCargos()) {
              <ui-boton
                texto="Nuevo cargo"
                variante="primario"
                icono="dinero"
                accionAttr="nuevo-cargo"
                (pulsar)="abrirNuevoCargo()"
              />
            } @else {
              <ui-boton
                texto="Registrar pago"
                icono="flecha-abajo"
                accionAttr="nuevo"
                valorAttr="egreso"
                (pulsar)="abrirRegistro('egreso')"
              />
              <ui-boton
                texto="Registrar cobro"
                variante="primario"
                icono="flecha-arriba"
                accionAttr="nuevo"
                valorAttr="ingreso"
                (pulsar)="abrirRegistro('ingreso')"
              />
            }
          </div>
        </header>

        <ui-segmentos
          etiqueta="Qué ver"
          accionAttr="vista"
          [elegido]="vista()"
          [opciones]="opcionesVista"
          (elegidoChange)="cambiarVista($event)"
        />

        @if (enCargos()) {
          <dl class="f-contabilidad__balance">
            <div>
              <dt>Por cobrar hoy</dt>
              <dd>{{ formatearMonto(resumenCargos().porCobrar) }}</dd>
            </div>
            <div>
              <dt>Cargos pendientes</dt>
              <dd>{{ resumenCargos().pendientes }}</dd>
            </div>
            <div>
              <dt>Equipos con deuda</dt>
              <dd>{{ resumenCargos().equipos }}</dd>
            </div>
          </dl>
        } @else {
          <dl class="f-contabilidad__balance">
            <div>
              <dt>Cobros</dt>
              <dd class="f-contabilidad__monto--ingreso">
                {{ formatearMonto(balanceCaja().ingresos) }}
              </dd>
            </div>
            <div>
              <dt>Pagos</dt>
              <dd class="f-contabilidad__monto--egreso">
                {{ formatearMonto(balanceCaja().egresos) }}
              </dd>
            </div>
            <div>
              <dt>Saldo de caja</dt>
              <dd>{{ formatearMonto(balanceCaja().saldo) }}</dd>
            </div>
          </dl>
        }

        <div class="f-contabilidad__filtros">
          <ui-busqueda-lista
            id="cont-buscar"
            etiqueta="Buscar"
            [placeholder]="
              enCargos() ? 'Buscá por concepto o equipo' : 'Buscá por concepto o rubro'
            "
            [valor]="textoBusqueda()"
            (valorChange)="alCambiarBusqueda($event)"
          />
          @if (enCargos()) {
            <ui-chips
              etiqueta="Qué cargos mostrar"
              accionAttr="filtrar"
              [elegido]="filtroEstado()"
              [opciones]="opcionesEstadoCargo"
              (elegidoChange)="cambiarFiltroCargo($event)"
            />
          } @else {
            <ui-chips
              etiqueta="Qué mostrar"
              accionAttr="filtrar"
              [elegido]="filtroTipo()"
              [opciones]="opcionesTipoMov"
              (elegidoChange)="cambiarFiltroMov($event)"
            />
          }
        </div>

        @if (enCargos()) {
          <ui-lista-tabla
            etiqueta="Cargos"
            [columnas]="columnasCargos"
            [filas]="filasCargosTabla()"
            [orden]="orden()"
            [total]="cargosFiltrados().length"
            [tieneVacio]="true"
            (ordenar)="cambiarOrden($event)"
            (mostrarMas)="mostrarMas()"
            (pulsarFila)="abrirDetalleCargoPorId($event.id)"
          >
            <ng-template uiCelda="estado" let-fila>
              @if (datosCargo(fila); as x) {
                <ui-estado [tipo]="tipoEstadoCargo(x)" [texto]="textoEstadoCargo(x)" />
              }
            </ng-template>
            <ng-template uiCelda="saldo" let-fila>
              @if (datosCargo(fila); as x) {
                <span class="f-contabilidad__monto">{{
                  x.situacion === 'pendientes'
                    ? formatearImporte(x.saldo, x.cargo.unidad)
                    : '—'
                }}</span>
              }
            </ng-template>
            <ui-vacio
              tabla-vacio
              icono="dinero"
              [titulo]="
                filtroEstado() === 'pendientes' && !textoNormalizado()
                  ? 'Nadie debe nada'
                  : 'No hay cargos con esos filtros'
              "
              [texto]="
                filtroEstado() === 'pendientes' && !textoNormalizado()
                  ? 'Cuando un equipo deba algo, aparece acá.'
                  : 'Probá con otro filtro o borrá la búsqueda.'
              "
            />
          </ui-lista-tabla>
        } @else {
          <ui-lista-tabla
            etiqueta="Movimientos"
            [columnas]="columnasMovimientos"
            [filas]="filasMovimientosTabla()"
            [orden]="orden()"
            [total]="movimientosFiltrados().length"
            [tieneVacio]="true"
            (ordenar)="cambiarOrden($event)"
            (mostrarMas)="mostrarMas()"
            (pulsarFila)="abrirDetalleMovimientoPorId($event.id)"
          >
            <ng-template uiCelda="tipo" let-fila>
              @if (datosMovimiento(fila); as m) {
                <span [class]="'f-contabilidad__tipo f-contabilidad__tipo--' + m.tipo">
                  <ui-icono [nombre]="m.tipo === 'ingreso' ? 'flecha-arriba' : 'flecha-abajo'" />
                  <span>{{ nombreTipo(m.tipo) }}</span>
                </span>
              }
            </ng-template>
            <ng-template uiCelda="monto" let-fila>
              @if (datosMovimiento(fila); as m) {
                <span [class]="'f-contabilidad__monto f-contabilidad__monto--' + m.tipo"
                  >{{ m.tipo === 'ingreso' ? '+' : '−' }} {{ formatearMonto(m.monto) }}</span
                >
              }
            </ng-template>
            <ui-vacio
              tabla-vacio
              icono="dinero"
              titulo="No hay movimientos con esos filtros"
              texto="Probá con otro filtro o borrá la búsqueda."
            />
          </ui-lista-tabla>
        }
      </section>

      <!-- Diálogo: Nuevo cargo -->
      <ui-dialogo
        titulo="Nuevo cargo"
        [abierto]="modalNuevoCargo()"
        (cerrar)="modalNuevoCargo.set(false)"
      >
        <form class="ui-dialogo__form" novalidate (submit)="guardarNuevoCargo($event)">
          <ui-campo id="car-equipo" etiqueta="Equipo">
            <select
              class="ui-campo__control"
              id="car-equipo"
              name="equipo"
              required
              [value]="cargoEquipoId()"
              (change)="cargoEquipoId.set(valorControl($event))"
            >
              <option value="" [selected]="cargoEquipoId() === ''">Elegí el equipo</option>
              @for (et of equiposOrdenados(); track et.id) {
                <option [value]="et.id" [selected]="et.id === cargoEquipoId()">
                  {{ nombreEquipo(et.id) }}
                </option>
              }
            </select>
          </ui-campo>

          <ui-campo id="car-concepto" etiqueta="Concepto">
            <input
              class="ui-campo__control"
              id="car-concepto"
              name="concepto"
              required
              maxlength="160"
              autocomplete="off"
              placeholder="Por ejemplo: Arbitraje adeudado de la fecha 5"
              [value]="cargoConcepto()"
              (input)="cargoConcepto.set(valorControl($event))"
            />
          </ui-campo>

          <ui-campo
            id="car-unidad"
            etiqueta="Unidad"
            ayuda="En UM o UR se cobra al valor del día del pago."
          >
            <select
              class="ui-campo__control"
              id="car-unidad"
              name="unidad"
              aria-describedby="car-unidad-ayuda"
              [value]="cargoUnidad()"
              (change)="alCambiarUnidadCargo($event)"
            >
              @for (u of unidades; track u.valor) {
                <option [value]="u.valor" [selected]="u.valor === cargoUnidad()">
                  {{ u.texto }}
                </option>
              }
            </select>
          </ui-campo>

          <ui-campo id="car-monto" etiqueta="Monto">
            <input
              class="ui-campo__control"
              id="car-monto"
              name="monto"
              required
              inputmode="decimal"
              autocomplete="off"
              placeholder="Por ejemplo: 1.500"
              [value]="cargoMonto()"
              (input)="cargoMonto.set(valorControl($event))"
            />
          </ui-campo>

          <ui-campo id="car-fecha" etiqueta="Fecha">
            <input
              class="ui-campo__control"
              id="car-fecha"
              name="fecha"
              required
              inputmode="numeric"
              [value]="cargoFecha()"
              (input)="cargoFecha.set(valorControl($event))"
            />
          </ui-campo>

          <p class="f-contabilidad__error" data-error role="alert">{{ errorNuevoCargo() }}</p>

          <div class="ui-dialogo__acciones">
            <ui-boton
              texto="Cancelar"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalNuevoCargo.set(false)"
            />
            <ui-boton texto="Guardar cargo" tipo="submit" variante="primario" />
          </div>
        </form>
      </ui-dialogo>

      <!-- Diálogo: Detalle del cargo -->
      <ui-dialogo
        [titulo]="cargoDetalle()?.detalle ?? ''"
        [abierto]="cargoDetalle() !== null"
        (cerrar)="cargoDetalleId.set(null)"
      >
        @if (cargoDetalle(); as x) {
          <div class="ui-dialogo__form">
            <dl class="f-contabilidad__datos">
              <div>
                <dt>Equipo</dt>
                <dd>{{ x.equipo }}</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd><ui-estado [tipo]="tipoEstadoCargo(x)" [texto]="textoEstadoCargo(x)" /></dd>
              </div>
              <div>
                <dt>Monto</dt>
                <dd class="f-contabilidad__monto">
                  {{ formatearImporte(x.cargo.monto, x.cargo.unidad) }}
                </dd>
              </div>
              <div>
                <dt>Debe</dt>
                <dd class="f-contabilidad__monto">
                  {{ formatearImporte(x.saldo, x.cargo.unidad)
                  }}{{
                    x.cargo.unidad !== 'UYU' && x.saldo > 0
                      ? ' (' + formatearMonto(saldoEnPesosHoy(x.cargo, x.saldo)) + ' hoy)'
                      : ''
                  }}
                </dd>
              </div>
              <div>
                <dt>Fecha</dt>
                <dd>{{ formatearFecha(x.cargo.fecha) }}</dd>
              </div>
              <div>
                <dt>Origen</dt>
                <dd>{{ origenCargoTexto(x.cargo.origen) }}</dd>
              </div>
            </dl>

            @if (pagosDelCargoDetalle().length > 0) {
              <section aria-label="Cobros de este cargo">
                <h3 class="f-contabilidad__subtitulo">Cobros</h3>
                <ul class="f-contabilidad__cobros" role="list">
                  @for (m of pagosDelCargoDetalle(); track m.id) {
                    <li class="f-contabilidad__cobro">
                      <span>{{ formatearFecha(m.fecha) }}</span>
                      <span class="f-contabilidad__monto f-contabilidad__monto--ingreso"
                        >+ {{ formatearMonto(m.monto)
                        }}{{
                          x.cargo.unidad !== 'UYU'
                            ? ' (' +
                              formatearImporte(montoCancelado(m), x.cargo.unidad) +
                              ')'
                            : ''
                        }}</span
                      >
                    </li>
                  }
                </ul>
              </section>
            }

            @if (x.cargo.anulacion; as an) {
              <ui-alerta tono="info" titulo="Anulado">
                {{ an.motivo }} · {{ formatearFecha(an.fecha) }} ·
                {{ nombreUsuario(an.responsable) }}
              </ui-alerta>
            }

            @if (x.situacion === 'pendientes' && x.cargo.fecha <= hoy()) {
              <div class="ui-dialogo__acciones">
                <ui-boton
                  texto="Registrar cobro"
                  variante="primario"
                  icono="flecha-arriba"
                  accionAttr="cobrar-cargo"
                  (pulsar)="cobrarDesdeCargo(x.cargo)"
                />
              </div>
            }

            @if (cargoDetalleAnulable()) {
              <details class="f-contabilidad__anular">
                <summary>Anular cargo</summary>
                <form
                  class="ui-dialogo__form"
                  novalidate
                  (submit)="anularCargoDetalle($event, x.cargo)"
                >
                  <p class="l-pagina__subtitulo">
                    No se borra: queda en el historial como anulado y deja de contar como deuda.
                  </p>
                  <ui-campo id="anular-cargo-motivo" etiqueta="Motivo">
                    <textarea
                      class="ui-campo__control"
                      id="anular-cargo-motivo"
                      name="motivo"
                      rows="2"
                      required
                      [value]="motivoAnularCargo()"
                      (input)="motivoAnularCargo.set(valorControl($event))"
                    ></textarea>
                  </ui-campo>
                  <div class="ui-dialogo__acciones">
                    <ui-boton texto="Anular cargo" tipo="submit" variante="peligro" />
                  </div>
                </form>
              </details>
            }
          </div>
        }
      </ui-dialogo>

      <!-- Diálogo: Registrar cobro / pago -->
      <ui-dialogo
        [titulo]="regTipo() === 'ingreso' ? 'Registrar cobro' : 'Registrar pago'"
        [abierto]="modalRegistro()"
        (cerrar)="modalRegistro.set(false)"
      >
        <form class="ui-dialogo__form" novalidate (submit)="guardarRegistro($event)">
          @if (regTipo() === 'ingreso') {
            <ui-campo
              id="mov-equipo"
              etiqueta="Equipo (opcional)"
              ayuda="Si el equipo paga algo que debe, elegilo: así se actualiza la habilitación."
            >
              <select
                class="ui-campo__control"
                id="mov-equipo"
                name="equipo"
                [value]="regEquipoId()"
                (change)="alCambiarEquipoRegistro($event)"
              >
                <option value="" [selected]="regEquipoId() === ''">Ninguno</option>
                @for (et of equiposOrdenados(); track et.id) {
                  <option [value]="et.id" [selected]="et.id === regEquipoId()">
                    {{ nombreEquipo(et.id) }}
                  </option>
                }
              </select>
            </ui-campo>

            <div data-region="cargo" [hidden]="!regEquipoId()">
              <ui-campo id="mov-cargo" etiqueta="Qué paga">
                <select
                  class="ui-campo__control"
                  id="mov-cargo"
                  name="cargo"
                  [value]="regCargoId()"
                  (change)="alCambiarCargoRegistro($event)"
                >
                  @for (p of pendientesEquipoRegistro(); track p.cargo.id) {
                    <option [value]="p.cargo.id" [selected]="p.cargo.id === regCargoId()">
                      {{ p.detalle }}: debe {{ formatearImporte(p.saldo, p.cargo.unidad)
                      }}{{
                        p.cargo.unidad !== 'UYU'
                          ? ' (' + formatearMonto(p.saldoPesos) + ' hoy)'
                          : ''
                      }}
                    </option>
                  }
                  <option value="" [selected]="regCargoId() === ''">Otro concepto</option>
                </select>
              </ui-campo>
            </div>
          }

          <ui-campo id="mov-concepto" etiqueta="Concepto">
            <input
              class="ui-campo__control"
              id="mov-concepto"
              name="concepto"
              required
              autocomplete="off"
              [placeholder]="
                regTipo() === 'ingreso'
                  ? 'Por ejemplo: Entradas del sábado'
                  : 'Por ejemplo: Pago a los árbitros'
              "
              [value]="regConcepto()"
              (input)="regConcepto.set(valorControl($event))"
            />
          </ui-campo>

          @if (regTipo() === 'egreso') {
            <ui-campo
              id="mov-rubro"
              etiqueta="Rubro"
              ayuda="Los delegados ven el total de cada rubro, no el detalle."
            >
              <select
                class="ui-campo__control"
                id="mov-rubro"
                name="rubro"
                required
                [value]="regRubro()"
                (change)="regRubro.set(valorControl($event))"
              >
                @for (r of rubrosPago; track r) {
                  <option [value]="r" [selected]="r === regRubro()">{{ r }}</option>
                }
              </select>
            </ui-campo>
          }

          <ui-campo id="mov-monto" etiqueta="Monto" [ayuda]="ayudaConversionRegistro()">
            <ui-input-monto id="mov-monto" [(valor)]="regMonto" />
          </ui-campo>

          <ui-campo id="mov-fecha" etiqueta="Fecha">
            <input
              class="ui-campo__control"
              id="mov-fecha"
              name="fecha"
              required
              inputmode="numeric"
              [value]="regFecha()"
              (input)="regFecha.set(valorControl($event))"
            />
          </ui-campo>

          <p class="f-contabilidad__error" data-error role="alert">{{ errorRegistro() }}</p>

          <div class="ui-dialogo__acciones">
            <ui-boton
              texto="Cancelar"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalRegistro.set(false)"
            />
            <ui-boton
              [texto]="regTipo() === 'ingreso' ? 'Guardar cobro' : 'Guardar pago'"
              tipo="submit"
              variante="primario"
            />
          </div>
        </form>
      </ui-dialogo>

      <!-- Diálogo: Detalle del movimiento -->
      <ui-dialogo
        [titulo]="movimientoDetalle()?.concepto ?? ''"
        [abierto]="movimientoDetalle() !== null"
        (cerrar)="movimientoDetalleId.set(null)"
      >
        @if (movimientoDetalle(); as m) {
          <div class="ui-dialogo__form">
            <dl class="f-contabilidad__datos">
              <div>
                <dt>Tipo</dt>
                <dd>
                  <span [class]="'f-contabilidad__tipo f-contabilidad__tipo--' + m.tipo">
                    <ui-icono [nombre]="m.tipo === 'ingreso' ? 'flecha-arriba' : 'flecha-abajo'" />
                    <span>{{ nombreTipo(m.tipo) }}</span>
                  </span>
                </dd>
              </div>
              <div>
                <dt>Monto</dt>
                <dd>
                  <span [class]="'f-contabilidad__monto f-contabilidad__monto--' + m.tipo"
                    >{{ m.tipo === 'ingreso' ? '+' : '−' }} {{ formatearMonto(m.monto) }}</span
                  >
                </dd>
              </div>
              <div>
                <dt>Rubro</dt>
                <dd>{{ m.rubro }}</dd>
              </div>
              <div>
                <dt>Fecha</dt>
                <dd>{{ formatearFecha(m.fecha) }}</dd>
              </div>
              <div>
                <dt>Registró</dt>
                <dd>{{ nombreUsuario(m.responsable) || '—' }}</dd>
              </div>
            </dl>

            @if (m.anulacion; as an) {
              <ui-alerta tono="info" titulo="Anulado">
                {{ an.motivo }} · {{ formatearFecha(an.fecha) }} ·
                {{ nombreUsuario(an.responsable) }}
              </ui-alerta>
            } @else {
              <details class="f-contabilidad__anular">
                <summary>Anular</summary>
                <form
                  class="ui-dialogo__form"
                  novalidate
                  (submit)="anularMovimientoDetalle($event, m)"
                >
                  <p class="l-pagina__subtitulo">
                    No se borra: queda en el historial como anulado.{{
                      m.cargo_id ? ' Lo que se había pagado vuelve a quedar como deuda.' : ''
                    }}
                  </p>
                  <ui-campo id="anular-motivo" etiqueta="Motivo">
                    <textarea
                      class="ui-campo__control"
                      id="anular-motivo"
                      name="motivo"
                      rows="2"
                      required
                      [value]="motivoAnularMov()"
                      (input)="motivoAnularMov.set(valorControl($event))"
                    ></textarea>
                  </ui-campo>
                  <div class="ui-dialogo__acciones">
                    <ui-boton texto="Anular" tipo="submit" variante="peligro" />
                  </div>
                </form>
              </details>
            }
          </div>
        }
      </ui-dialogo>
    }
  `,
})
export class ContabilidadComponent {
  private readonly sesion = inject(SesionService);
  private readonly dialogo = inject(DialogoService);
  private readonly toast = inject(ToastService);

  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearImporte = formatearImporte;
  protected readonly formatearMonto = formatearMonto;
  protected readonly montoCancelado = montoCancelado;
  protected readonly unidades = UNIDADES;
  protected readonly rubrosPago = RUBROS_DE_PAGO;

  protected readonly opcionesVista: OpcionSegmento[] = [
    { valor: 'movimientos', texto: 'Movimientos' },
    { valor: 'cargos', texto: 'Cargos' },
  ];

  protected readonly opcionesTipoMov: OpcionChip[] = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'ingreso', texto: 'Cobros' },
    { valor: 'egreso', texto: 'Pagos' },
    { valor: 'anulados', texto: 'Anulados' },
  ];

  protected readonly opcionesEstadoCargo: OpcionChip[] = [
    { valor: 'pendientes', texto: 'Pendientes' },
    { valor: 'pagados', texto: 'Pagados' },
    { valor: 'anulados', texto: 'Anulados' },
    { valor: 'todos', texto: 'Todos' },
  ];

  protected readonly columnasMovimientos: ColumnaTabla[] = [
    { clave: 'tipo', titulo: 'Tipo', ordenable: true, sinEtiqueta: true },
    { clave: 'concepto', titulo: 'Concepto', principal: true, ordenable: true },
    { clave: 'rubro', titulo: 'Rubro', ordenable: true, soloDesktop: true },
    { clave: 'fecha', titulo: 'Fecha', ordenable: true, sinEtiqueta: true },
    { clave: 'monto', titulo: 'Monto', numerica: true, ordenable: true, fin: true },
  ];

  protected readonly columnasCargos: ColumnaTabla[] = [
    { clave: 'concepto', titulo: 'Concepto', principal: true, ordenable: true },
    { clave: 'equipo', titulo: 'Equipo', ordenable: true },
    { clave: 'fecha', titulo: 'Fecha', ordenable: true },
    { clave: 'estado', titulo: 'Estado', sinEtiqueta: true },
    { clave: 'saldo', titulo: 'Debe', numerica: true, ordenable: true, fin: true },
  ];

  protected readonly cargando = signal(true);
  protected readonly hoy = signal(hoyIso());
  private readonly temporada = signal<Temporada | null>(null);
  private readonly ctx = signal<ContextoTemporada | null>(null);
  private readonly usuarios = signal<Map<string, string>>(new Map());
  private readonly cargos = signal<Cargo[]>([]);
  private readonly movimientos = signal<Movimiento[]>([]);

  // Filtros y vista
  protected readonly vista = signal<'movimientos' | 'cargos'>('movimientos');
  protected readonly filtroTipo = signal<string>('todos');
  protected readonly filtroEstado = signal<string>('pendientes');
  protected readonly textoBusqueda = signal('');
  protected readonly orden = signal<OrdenTabla>({ clave: 'fecha', desc: true });
  protected readonly mostrar = signal(POR_PAGINA);

  protected readonly enCargos = computed(() => this.vista() === 'cargos');
  protected readonly textoNormalizado = computed(() => normalizarBusqueda(this.textoBusqueda()));

  // Modal: Nuevo cargo
  protected readonly modalNuevoCargo = signal(false);
  protected readonly cargoEquipoId = signal('');
  protected readonly cargoConcepto = signal('');
  protected readonly cargoUnidad = signal<Unidad>('UYU');
  protected readonly cargoMonto = signal('');
  protected readonly cargoFecha = signal('');
  protected readonly errorNuevoCargo = signal('');
  private guardandoCargo = false;

  // Modal: Detalle cargo
  protected readonly cargoDetalleId = signal<string | null>(null);
  protected readonly motivoAnularCargo = signal('');

  // Modal: Registrar cobro / pago
  protected readonly modalRegistro = signal(false);
  protected readonly regTipo = signal<'ingreso' | 'egreso'>('ingreso');
  protected readonly regEquipoId = signal('');
  protected readonly regCargoId = signal('');
  protected readonly regConcepto = signal('');
  protected readonly regRubro = signal<string>(RUBROS_DE_PAGO[0] ?? 'Arbitrajes');
  protected readonly regMonto = signal('');
  protected readonly regFecha = signal('');
  protected readonly errorRegistro = signal('');
  private guardandoRegistro = false;

  // Modal: Detalle movimiento
  protected readonly movimientoDetalleId = signal<string | null>(null);
  protected readonly motivoAnularMov = signal('');

  protected readonly equiposOrdenados = computed<EquipoTemporada[]>(() => {
    const contexto = this.ctx();
    const temp = this.temporada();
    if (!contexto || !temp) return [];
    return [...contexto.equiposTemporada.values()]
      .filter((et) => et.temporada_id === temp.id)
      .sort((a, b) => this.nombreEquipo(a.id).localeCompare(this.nombreEquipo(b.id), 'es'));
  });

  protected readonly filasCargos = computed<FilaCargoCalculada[]>(() => {
    const movs = this.movimientos();
    return this.cargos().map((cargo) => {
      const saldo = cargo.anulacion
        ? 0
        : saldoCargo({ ...cargo, fecha: '0000-01-01' }, movs, '9999-12-31');
      const situacion: SituacionCargo = cargo.anulacion
        ? 'anulados'
        : saldo > 0
          ? 'pendientes'
          : 'pagados';
      return {
        cargo,
        saldo,
        situacion,
        detalle: this.detalleCargo(cargo),
        equipo: this.nombreEquipo(cargo.equipo_temporada_id),
      };
    });
  });

  protected readonly balanceCaja = computed(() => resumenMovimientos(this.movimientos(), this.hoy()));

  protected readonly resumenCargos = computed(() => {
    const contexto = this.ctx();
    const cotizaciones = contexto?.cotizaciones ?? [];
    const hoy = this.hoy();
    const pendientes = this.filasCargos().filter((x) => x.situacion === 'pendientes');
    const porCobrar = pendientes.reduce(
      (total, x) => total + saldoEnPesos(x.cargo, x.saldo, cotizaciones, hoy),
      0,
    );
    const equipos = new Set(pendientes.map((x) => x.cargo.equipo_temporada_id)).size;
    return { porCobrar, pendientes: pendientes.length, equipos };
  });

  protected readonly movimientosFiltrados = computed<Movimiento[]>(() => {
    const texto = this.textoNormalizado();
    const tipo = this.filtroTipo();
    const lista = this.movimientos().filter((m) => {
      if (tipo === 'anulados' ? !m.anulacion : !!m.anulacion) return false;
      if ((tipo === 'ingreso' || tipo === 'egreso') && m.tipo !== tipo) return false;
      return !texto || normalizarBusqueda(`${m.concepto} ${m.rubro}`).includes(texto);
    });
    const ord = this.orden();
    const valores: Record<string, (m: Movimiento) => string | number> = {
      fecha: (m) => m.fecha,
      concepto: (m) => m.concepto,
      monto: (m) => (m.tipo === 'ingreso' ? m.monto : -m.monto),
      tipo: (m) => m.tipo,
      rubro: (m) => m.rubro,
    };
    return ordenarPor(lista, valores[ord.clave] ?? valores['fecha'], ord.desc);
  });

  protected readonly filasMovimientosTabla = computed<FilaTabla[]>(() =>
    this.movimientosFiltrados()
      .slice(0, this.mostrar())
      .map((m) => ({
        id: m.id,
        accion: 'detalle',
        atenuada: !!m.anulacion,
        datos: m,
        celdas: {
          tipo: m.tipo,
          concepto: m.concepto,
          rubro: m.rubro,
          fecha: formatearFecha(m.fecha),
          monto: m.monto,
        },
      })),
  );

  protected readonly cargosFiltrados = computed<FilaCargoCalculada[]>(() => {
    const texto = this.textoNormalizado();
    const estado = this.filtroEstado();
    const cotizaciones = this.ctx()?.cotizaciones ?? [];
    const hoy = this.hoy();
    const lista = this.filasCargos().filter(
      (x) =>
        (estado === 'todos' || x.situacion === estado) &&
        (!texto || normalizarBusqueda(`${x.detalle} ${x.equipo}`).includes(texto)),
    );
    const ord = this.orden();
    const valores: Record<string, (x: FilaCargoCalculada) => string | number> = {
      fecha: (x) => x.cargo.fecha,
      concepto: (x) => x.detalle,
      equipo: (x) => x.equipo,
      saldo: (x) =>
        saldoEnPesos(
          x.cargo,
          x.situacion === 'pendientes' ? x.saldo : x.cargo.monto,
          cotizaciones,
          hoy,
        ),
    };
    return ordenarPor(lista, valores[ord.clave] ?? valores['fecha'], ord.desc);
  });

  protected readonly filasCargosTabla = computed<FilaTabla[]>(() =>
    this.cargosFiltrados()
      .slice(0, this.mostrar())
      .map((x) => ({
        id: x.cargo.id,
        accion: 'detalle-cargo',
        atenuada: x.situacion === 'anulados',
        datos: x,
        celdas: {
          concepto: x.detalle,
          equipo: x.equipo,
          fecha: formatearFecha(x.cargo.fecha),
          estado: x.situacion,
          saldo: x.saldo,
        },
      })),
  );

  protected readonly cargoDetalle = computed<FilaCargoCalculada | null>(() => {
    const id = this.cargoDetalleId();
    if (!id) return null;
    return this.filasCargos().find((f) => f.cargo.id === id) ?? null;
  });

  protected readonly pagosDelCargoDetalle = computed<Movimiento[]>(() => {
    const detalle = this.cargoDetalle();
    if (!detalle) return [];
    return this.movimientos().filter(
      (m) => m.cargo_id === detalle.cargo.id && m.tipo === 'ingreso' && !m.anulacion,
    );
  });

  protected readonly cargoDetalleAnulable = computed(() => {
    const detalle = this.cargoDetalle();
    if (!detalle) return false;
    return (
      !detalle.cargo.anulacion &&
      detalle.cargo.origen === 'manual' &&
      this.pagosDelCargoDetalle().length === 0
    );
  });

  protected readonly movimientoDetalle = computed<Movimiento | null>(() => {
    const id = this.movimientoDetalleId();
    if (!id) return null;
    return this.movimientos().find((m) => m.id === id) ?? null;
  });

  protected readonly pendientesEquipoRegistro = computed<CargoPendienteCobro[]>(() => {
    const etId = this.regEquipoId();
    if (!etId) return [];
    return this.pendientesDe(etId);
  });

  /** Conversión en vivo de UM/UR al cobrar un cargo expresado en unidades. */
  protected readonly ayudaConversionRegistro = computed<string | undefined>(() => {
    if (this.regTipo() !== 'ingreso') return undefined;
    const cargoId = this.regCargoId();
    if (!cargoId) return undefined;
    const pendiente = this.pendientesEquipoRegistro().find((p) => p.cargo.id === cargoId);
    if (!pendiente || pendiente.cargo.unidad === 'UYU') return undefined;
    const unidad = pendiente.cargo.unidad;
    const cotizaciones = this.ctx()?.cotizaciones ?? [];
    const fechaPago = parsearFecha(this.regFecha()) ?? this.hoy();
    const valor = valorUnidad(cotizaciones, unidad, fechaPago);
    if (valor === null) {
      return `No hay valor de la ${unidad} para esa fecha. Cargalo en Temporada.`;
    }
    const saldoPesosFecha = saldoEnPesos(pendiente.cargo, pendiente.saldo, cotizaciones, fechaPago);
    const montoIngresado = parsearMonto(this.regMonto());
    if (!montoIngresado || montoIngresado <= 0) {
      return `Saldo: ${formatearImporte(pendiente.saldo, unidad)} (${formatearMonto(saldoPesosFecha)} a ${formatearMonto(valor)} por ${unidad}).`;
    }
    if (montoIngresado >= saldoPesosFecha) {
      return `Cancela todo el saldo (${formatearImporte(pendiente.saldo, unidad)} a ${formatearMonto(valor)} por ${unidad}).`;
    }
    const equivale = montoIngresado / valor;
    return `Pago parcial: cancela ${formatearImporte(equivale, unidad)} de ${formatearImporte(pendiente.saldo, unidad)} (1 ${unidad} = ${formatearMonto(valor)}).`;
  });

  private cargaId = 0;

  constructor() {
    effect(() => {
      const usr = this.sesion.usuario();
      versionDatosSignal();
      if (!usr) return;
      void this.cargarTodo();
    });
  }

  private async cargarTodo(): Promise<void> {
    const esta = ++this.cargaId;
    const hoy = hoyIso();
    this.hoy.set(hoy);
    const [temp, listaUsuarios] = await Promise.all([temporadaActual(hoy), listarUsuarios()]);
    if (esta !== this.cargaId) return;
    const [contexto, listaCargos, listaMovimientos] = await Promise.all([
      contextoTemporada(temp.id),
      cargosDeTemporada(temp.id),
      listarMovimientos(),
    ]);
    if (esta !== this.cargaId) return;
    this.temporada.set(temp);
    this.usuarios.set(new Map(listaUsuarios.map((u) => [u.id, u.nombre])));
    this.ctx.set(contexto);
    this.cargos.set(listaCargos);
    this.movimientos.set(listaMovimientos);
    this.cargando.set(false);
  }

  protected nombreEquipo(etId: string): string {
    const contexto = this.ctx();
    if (!contexto) return '';
    return contexto.equipos.get(contexto.equiposTemporada.get(etId)?.equipo_id ?? '')?.nombre ?? '';
  }

  protected nombreUsuario(id: string): string {
    return this.usuarios().get(id) ?? '';
  }

  protected nombreTipo(tipo: 'ingreso' | 'egreso'): string {
    return TIPOS[tipo];
  }

  protected origenCargoTexto(origen: OrigenCargo): string {
    return ORIGENES[origen] ?? '—';
  }

  protected saldoEnPesosHoy(cargo: Cargo, saldo: number): number {
    return saldoEnPesos(cargo, saldo, this.ctx()?.cotizaciones ?? [], this.hoy());
  }

  protected datosMovimiento(fila: FilaTabla): Movimiento | null {
    return (fila.datos as Movimiento | undefined) ?? null;
  }

  protected datosCargo(fila: FilaTabla): FilaCargoCalculada | null {
    return (fila.datos as FilaCargoCalculada | undefined) ?? null;
  }

  protected tipoEstadoCargo(x: FilaCargoCalculada): TipoEstado {
    if (x.situacion === 'anulados') return 'anulada';
    if (x.situacion === 'pagados') return 'cumplida';
    return 'deuda';
  }

  protected textoEstadoCargo(x: FilaCargoCalculada): string {
    if (x.situacion === 'anulados') return 'Anulado';
    if (x.situacion === 'pagados') return 'Pagado';
    return 'Pendiente';
  }

  protected valorControl(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }

  private detalleCargo(cargo: Cargo): string {
    const contexto = this.ctx();
    if (!contexto) return cargo.concepto;
    const ins = cargo.inscripcion_id
      ? contexto.inscripciones.find((i) => i.id === cargo.inscripcion_id)
      : null;
    const j = ins ? contexto.jugadores.get(ins.jugador_id) : null;
    return ins && j
      ? `${cargo.concepto} de ${j.nombre} ${j.apellido} (N° ${ins.numero_lbf})`
      : cargo.concepto;
  }

  private pendientesDe(etId: string): CargoPendienteCobro[] {
    const hoy = this.hoy();
    const movs = this.movimientos();
    const cotizaciones = this.ctx()?.cotizaciones ?? [];
    return this.cargos()
      .filter((c) => c.equipo_temporada_id === etId && !c.anulacion && c.fecha <= hoy)
      .map((cargo) => ({ cargo, saldo: saldoCargo(cargo, movs, '9999-12-31') }))
      .filter((x) => x.saldo > 0)
      .map((x) => ({
        ...x,
        saldoPesos: saldoEnPesos(x.cargo, x.saldo, cotizaciones, hoy),
        detalle: this.detalleCargo(x.cargo),
      }));
  }

  // ---------- Filtros y navegación ----------

  protected cambiarVista(valor: string): void {
    const nueva = valor === 'cargos' ? 'cargos' : 'movimientos';
    if (nueva === this.vista()) return;
    this.vista.set(nueva);
    this.textoBusqueda.set('');
    this.orden.set({ clave: 'fecha', desc: true });
    this.mostrar.set(POR_PAGINA);
  }

  protected alCambiarBusqueda(valor: string): void {
    this.textoBusqueda.set(valor);
    this.mostrar.set(POR_PAGINA);
  }

  protected cambiarFiltroMov(valor: string): void {
    this.filtroTipo.set(valor);
    this.mostrar.set(POR_PAGINA);
  }

  protected cambiarFiltroCargo(valor: string): void {
    this.filtroEstado.set(valor);
    this.mostrar.set(POR_PAGINA);
  }

  protected cambiarOrden(clave: string): void {
    const actual = this.orden();
    this.orden.set({
      clave,
      desc: actual.clave === clave ? !actual.desc : clave === 'fecha' || clave === 'saldo',
    });
    this.mostrar.set(POR_PAGINA);
  }

  protected mostrarMas(): void {
    this.mostrar.update((n) => n + POR_PAGINA);
  }

  // ---------- Nuevo cargo ----------

  protected abrirNuevoCargo(): void {
    this.cargoEquipoId.set('');
    this.cargoConcepto.set('');
    this.cargoUnidad.set('UYU');
    this.cargoMonto.set('');
    this.cargoFecha.set(formatearFecha(this.hoy()));
    this.errorNuevoCargo.set('');
    this.modalNuevoCargo.set(true);
  }

  protected alCambiarUnidadCargo(evento: Event): void {
    const valor = this.valorControl(evento) as Unidad;
    this.cargoUnidad.set(valor || 'UYU');
  }

  protected async guardarNuevoCargo(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.guardandoCargo) return;
    const temp = this.temporada();
    if (!temp) return;

    const equipoId = this.cargoEquipoId().trim();
    const concepto = this.cargoConcepto().trim();
    const unidad = this.cargoUnidad();
    const monto = parsearMonto(this.cargoMonto().trim());
    const fecha = parsearFecha(this.cargoFecha().trim());

    if (!equipoId) {
      this.errorNuevoCargo.set('Elegí el equipo que debe.');
      return;
    }
    if (!concepto) {
      this.errorNuevoCargo.set('Escribí el concepto.');
      return;
    }
    if (!monto || monto <= 0) {
      this.errorNuevoCargo.set(
        unidad === 'UYU'
          ? 'Escribí un monto, por ejemplo 1.500.'
          : 'Escribí un monto, por ejemplo 0,5.',
      );
      return;
    }
    if (!fecha) {
      this.errorNuevoCargo.set('Revisá la fecha. Usá por ejemplo 1/12/2026.');
      return;
    }

    this.guardandoCargo = true;
    this.errorNuevoCargo.set('');
    try {
      await crearCargoManual({
        temporada_id: temp.id,
        equipo_temporada_id: equipoId,
        concepto,
        unidad,
        monto,
        fecha,
      });
      const nombreEq = this.nombreEquipo(equipoId);
      this.modalNuevoCargo.set(false);
      this.filtroEstado.set('pendientes');
      this.toast.mostrar(`Cargo guardado: ${nombreEq} debe ${formatearImporte(monto, unidad)}.`);
    } catch (e) {
      this.errorNuevoCargo.set((e as Error).message);
    } finally {
      this.guardandoCargo = false;
    }
  }

  // ---------- Detalle de cargo ----------

  protected abrirDetalleCargoPorId(id: string): void {
    this.motivoAnularCargo.set('');
    this.cargoDetalleId.set(id);
  }

  protected cobrarDesdeCargo(cargo: Cargo): void {
    this.cargoDetalleId.set(null);
    this.abrirRegistro('ingreso', cargo);
  }

  protected async anularCargoDetalle(evento: Event, cargo: Cargo): Promise<void> {
    evento.preventDefault();
    const usuario = this.sesion.usuario();
    if (!usuario) return;
    const motivo = this.motivoAnularCargo().trim();
    if (!motivo) return;
    const ok = await this.dialogo.confirmar({
      titulo: '¿Anular este cargo?',
      texto:
        'El equipo deja de deberlo. Se conserva con el motivo, quién lo anuló y la fecha.',
      textoConfirmar: 'Anular cargo',
      peligro: true,
    });
    if (!ok) return;
    await anularCargo(cargo.id, { motivo, responsable: usuario.id });
    this.cargoDetalleId.set(null);
    this.toast.mostrar('El cargo quedó anulado.');
  }

  // ---------- Registrar cobro / pago ----------

  protected abrirRegistro(tipo: 'ingreso' | 'egreso', cargoElegido?: Cargo): void {
    this.regTipo.set(tipo);
    this.regEquipoId.set('');
    this.regCargoId.set('');
    this.regConcepto.set('');
    this.regRubro.set(RUBROS_DE_PAGO[0] ?? 'Arbitrajes');
    this.regMonto.set('');
    this.regFecha.set(formatearFecha(this.hoy()));
    this.errorRegistro.set('');

    if (tipo === 'ingreso' && cargoElegido) {
      this.regEquipoId.set(cargoElegido.equipo_temporada_id);
      this.regCargoId.set(cargoElegido.id);
      this.aplicarCargoElegido(cargoElegido.id);
    }

    this.modalRegistro.set(true);
  }

  protected alCambiarEquipoRegistro(evento: Event): void {
    const etId = this.valorControl(evento);
    this.regEquipoId.set(etId);
    const pendientes = etId ? this.pendientesDe(etId) : [];
    const primero = pendientes[0]?.cargo.id ?? '';
    this.regCargoId.set(primero);
    if (primero) {
      this.aplicarCargoElegido(primero);
    }
  }

  protected alCambiarCargoRegistro(evento: Event): void {
    const cargoId = this.valorControl(evento);
    this.regCargoId.set(cargoId);
    if (cargoId) {
      this.aplicarCargoElegido(cargoId);
    }
  }

  private aplicarCargoElegido(cargoId: string): void {
    const elegido = this.pendientesEquipoRegistro().find((p) => p.cargo.id === cargoId);
    if (!elegido) return;
    this.regConcepto.set(elegido.detalle);
    this.regMonto.set(formatearMonto(elegido.saldoPesos).replace(/^\$\s*/, ''));
  }

  protected async guardarRegistro(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.guardandoRegistro) return;
    const usuario = this.sesion.usuario();
    if (!usuario) return;

    const esCobro = this.regTipo() === 'ingreso';
    const concepto = this.regConcepto().trim();
    const monto = parsearMonto(this.regMonto().trim());
    const fecha = parsearFecha(this.regFecha().trim());

    if (!concepto) {
      this.errorRegistro.set('Escribí el concepto.');
      return;
    }
    if (!monto || monto <= 0) {
      this.errorRegistro.set('Escribí un monto, por ejemplo 1.500.');
      return;
    }
    if (!fecha) {
      this.errorRegistro.set('Revisá la fecha. Usá por ejemplo 1/12/2026.');
      return;
    }

    this.guardandoRegistro = true;
    this.errorRegistro.set('');
    try {
      await registrarMovimiento({
        tipo: this.regTipo(),
        fecha,
        monto,
        concepto,
        rubro: esCobro ? rubroDeCobro(null) : this.regRubro(),
        comprobante: '',
        observaciones: '',
        responsable: usuario.id,
        cargo_id: (esCobro && this.regCargoId()) || null,
      });
      this.modalRegistro.set(false);
      this.toast.mostrar(
        `Registraste ${esCobro ? 'un cobro' : 'un pago'} de ${formatearMonto(monto)}.`,
      );
    } catch (e) {
      this.errorRegistro.set((e as Error).message);
    } finally {
      this.guardandoRegistro = false;
    }
  }

  // ---------- Detalle de movimiento ----------

  protected abrirDetalleMovimientoPorId(id: string): void {
    this.motivoAnularMov.set('');
    this.movimientoDetalleId.set(id);
  }

  protected async anularMovimientoDetalle(evento: Event, m: Movimiento): Promise<void> {
    evento.preventDefault();
    const usuario = this.sesion.usuario();
    if (!usuario) return;
    const motivo = this.motivoAnularMov().trim();
    if (!motivo) return;
    const ok = await this.dialogo.confirmar({
      titulo: '¿Anular este movimiento?',
      texto: 'Se conserva con el motivo, quién lo anuló y la fecha.',
      textoConfirmar: 'Anular',
      peligro: true,
    });
    if (!ok) return;
    await anularMovimiento(m.id, { motivo, responsable: usuario.id });
    this.movimientoDetalleId.set(null);
    this.toast.mostrar('El movimiento quedó anulado.');
  }
}
