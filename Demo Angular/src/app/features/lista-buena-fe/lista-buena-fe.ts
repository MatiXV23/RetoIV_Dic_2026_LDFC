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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { equipoDelUsuario, puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { type EquipoEnTemporada, equiposDeTemporada } from '../../core/data/equipos';
import {
  contextoTemporada,
  habilitacionEnContexto,
  habilitacionVisible,
  proximoPartido,
} from '../../core/data/habilitaciones';
import {
  buscarJugadorPorCedula,
  correspondePase,
  cuposDeEquipo,
  inscribirJugador,
  marcarDescartado,
  presentarDocumentacion,
  validarDocumento,
  validarListaBuenaFe,
} from '../../core/data/inscripciones';
import { listarFechas } from '../../core/data/partidos';
import {
  listarTorneos,
  temporadaEnVista,
  temporadaVistaSignal,
} from '../../core/data/temporadas';
import { descargarPdf } from '../../core/descarga';
import { generarPlanillaJugadores } from '../../core/documentos/planilla-jugadores';
import { esCedulaValida } from '../../core/domain/cedula';
import type { CuposEquipo } from '../../core/domain/cupos';
import { deudaTotal } from '../../core/domain/deuda';
import {
  documentosParaValidar,
  fechaDocumentoPresentado,
} from '../../core/domain/lista-buena-fe';
import type {
  Cupo,
  Habilitacion,
  Inscripcion,
  Jugador,
  Temporada,
  TipoDocumentoInscripcion,
} from '../../core/domain/modelos';
import { fechasPendientes } from '../../core/domain/sanciones';
import {
  formatearCedula,
  formatearFecha,
  formatearFechaCorta,
  formatearMonto,
  hoyIso,
  parsearMonto,
} from '../../core/formato';
import {
  type ColumnaTabla,
  DialogoService,
  type FilaTabla,
  normalizarBusqueda,
  type OpcionChip,
  ordenarPor,
  type OrdenTabla,
  ToastService,
  UiAlerta,
  UiBoton,
  UiBusquedaLista,
  UiCampo,
  UiCeldaDirective,
  UiChips,
  UiDialogo,
  UiEscudo,
  UiEstado,
  UiIcono,
  UiInputCedula,
  UiInputMonto,
  UiListaTabla,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

const POR_PAGINA = 25;

const CUPOS_LISTA: readonly { valor: Cupo; texto: string }[] = [
  { valor: 'primera', texto: 'Primera' },
  { valor: 'oriundo', texto: 'Oriundo' },
  { valor: 'juvenil', texto: 'Juvenil' },
];
const SIN_CUPO = 'Libre';

const FILTROS_CHIPS: OpcionChip[] = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'habilitados', texto: 'Habilitados' },
  { valor: 'no-habilitados', texto: 'No habilitados' },
  { valor: 'bajas', texto: 'Bajas' },
];

const DOCUMENTOS: readonly { clave: TipoDocumentoInscripcion; etiqueta: string }[] = [
  { clave: 'cedula', etiqueta: 'Cédula vigente' },
  { clave: 'foto', etiqueta: 'Foto (distinta a la de la cédula)' },
  { clave: 'firma', etiqueta: 'Firma del jugador' },
];

interface FilaJugador {
  ins: Inscripcion;
  jugador: Jugador;
  deBaja: boolean;
  hab: Habilitacion | null;
  deuda: number;
  faltan: string[];
  suspension: number;
  enCapilla: boolean;
  et: EquipoEnTemporada;
}

interface DatosPantalla {
  temporada: Temporada;
  soloConsulta: boolean;
  hoy: string;
  todos: EquipoEnTemporada[];
  equipos: EquipoEnTemporada[];
  rivalProximo: string;
  miEquipo: string | null;
  deudaEquipo: number | null;
  et: EquipoEnTemporada | null;
  fecha: string;
  esProximo: boolean;
  rival: string;
  filas: FilaJugador[];
  verDatos: boolean;
  verDeuda: boolean;
  puedeInscribir: boolean;
  puedeValidar: boolean;
  puedeValidarLista: boolean;
  puedePresentar: boolean;
  puedeDescargar: boolean;
}

interface PartidoSugerido {
  numero: number | undefined;
  dia: string;
  esLocal: boolean;
  rival: string;
}

/**
 * Listas de buena fe, por equipo, con habilitación, sanciones, inscripción y validación documental.
 * Sirve tanto `/lista-buena-fe` ("Mi equipo" / "Listas de buena fe") como `/rivales` ("Rivales").
 */
@Component({
  selector: 'app-lista-buena-fe',
  imports: [
    RouterLink,
    UiAlerta,
    UiBoton,
    UiBusquedaLista,
    UiCampo,
    UiCeldaDirective,
    UiChips,
    UiDialogo,
    UiEscudo,
    UiEstado,
    UiIcono,
    UiInputCedula,
    UiInputMonto,
    UiListaTabla,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './lista-buena-fe.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else if (datos(); as d) {
      @if (!d.equipos.length) {
        @if (d.todos.length) {
          <ui-vacio
            icono="lista"
            [titulo]="'Tu equipo no participa en la ' + d.temporada.nombre"
            texto="Las listas de los demás equipos están en Rivales."
          />
        } @else {
          <ui-vacio
            icono="lista"
            titulo="No hay equipos en la temporada"
            texto="Cuando el cuerpo neutral cargue los equipos, vas a ver sus listas acá."
          />
        }
      } @else {
        <section class="l-pagina f-lista-buena-fe">
          <header class="l-pagina__encabezado">
            <div class="l-pagina__titulos">
              <h1>{{ titulo() }}</h1>
              <p class="l-pagina__subtitulo">
                {{ d.temporada.nombre }} · Habilitación {{ cuando() }}
              </p>
            </div>

            @if ((d.puedeValidarLista && pendientesValidacion().length) || d.puedeInscribir) {
              <div class="l-pagina__acciones">
                @if (d.puedeDescargar) {
                  <ui-boton
                    texto="Descargar planilla para firmar"
                    icono="flecha-abajo"
                    accionAttr="descargar-planilla"
                    (pulsar)="abrirDescarga()"
                  />
                }
                @if (d.puedeInscribir && d.puedeValidarLista && pendientesValidacion().length) {
                  <ui-boton
                    texto="Inscribir jugador"
                    accionAttr="inscribir"
                    (pulsar)="abrirInscripcion()"
                  />
                }
                <div class="f-lista-buena-fe__accion">
                  @if (d.puedeValidarLista && pendientesValidacion().length) {
                    <ui-boton
                      [texto]="'Validar lista (' + pendientesValidacion().length + ')'"
                      variante="primario"
                      accionAttr="validar-lista"
                      [bloque]="true"
                      (pulsar)="revisarLista()"
                    />
                  } @else {
                    <ui-boton
                      texto="Inscribir jugador"
                      variante="primario"
                      accionAttr="inscribir"
                      [bloque]="true"
                      (pulsar)="abrirInscripcion()"
                    />
                  }
                </div>
              </div>
            }
          </header>

          @if (d.equipos.length > 1) {
            <div class="f-lista-buena-fe__equipo">
              @if (d.et; as etSel) {
                <ui-escudo [equipo]="etSel.equipo" tamano="md" />
              }
              <div class="f-lista-buena-fe__select">
                <ui-campo id="lbf-equipo" [etiqueta]="esRivales() ? 'Rival' : 'Equipo'">
                  <select
                    class="ui-campo__control"
                    id="lbf-equipo"
                    [value]="equipoSeleccionadoId()"
                    (change)="cambiarEquipo($event)"
                  >
                    <option value="" [selected]="!d.et">
                      {{ esRivales() ? 'Todos los rivales' : 'Todos los equipos' }}
                    </option>
                    @for (e of d.equipos; track e.id) {
                      <option [value]="e.id" [selected]="e.id === d.et?.id">
                        {{ e.equipo.nombre }}{{ e.id === d.rivalProximo ? ' (próximo rival)' : ''
                        }}{{ e.baja ? ' (de baja)' : '' }}
                      </option>
                    }
                  </select>
                </ui-campo>
              </div>
            </div>
          }

          @if (d.deudaEquipo !== null && puedeVerCuentas()) {
            <a class="f-lista-buena-fe__cuentas" routerLink="/cuentas">
              <ui-icono nombre="dinero" tamano="lg" />
              <span class="f-lista-buena-fe__cuentas-texto">
                <strong>Cuentas del equipo</strong>
                <span>
                  {{
                    d.deudaEquipo > 0
                      ? 'Debe ' + formatearMonto(d.deudaEquipo) + ' hoy'
                      : 'No debe nada'
                  }}
                  · lo pagado y los gastos de la liga
                </span>
              </span>
              <ui-icono nombre="derecha" />
            </a>
          }

          @if (d.verDatos && d.et) {
            <div class="f-lista-buena-fe__validacion">
              @if (listaValidada()) {
                <ui-estado tipo="cumplida" texto="Lista validada" />
              } @else if (pendientesValidacion().length) {
                <ui-estado
                  tipo="pendiente"
                  [texto]="
                    pendientesValidacion().length +
                    ' ' +
                    (pendientesValidacion().length === 1
                      ? 'documento para validar'
                      : 'documentos para validar')
                  "
                />
              } @else {
                <ui-estado tipo="aviso" texto="Faltan documentos por presentar" />
              }
            </div>
          }

          <div class="f-lista-buena-fe__filtros">
            <ui-busqueda-lista
              id="lbf-buscar"
              [etiqueta]="
                d.verDatos ? 'Buscar por nombre, número o cédula' : 'Buscar por nombre o número'
              "
              [placeholder]="d.verDatos ? 'Nombre, N° o cédula' : 'Nombre o N°'"
              [valor]="textoBusqueda()"
              (valorChange)="onBuscar($event)"
            />
            <ui-chips
              etiqueta="Filtrar por estado"
              accionAttr="filtrar"
              [opciones]="filtrosChips"
              [elegido]="filtroEstado()"
              (elegidoChange)="onFiltrar($event)"
            />
          </div>

          <div class="f-lista-buena-fe__lista" data-region="lista">
            <ui-lista-tabla
              etiqueta="Jugadores de la lista de buena fe"
              [columnas]="columnasTabla()"
              [filas]="filasTabla()"
              [orden]="ordenTabla()"
              [total]="totalFiltradas()"
              [tieneVacio]="true"
              (ordenar)="onOrdenar($event)"
              (mostrarMas)="onMostrarMas()"
            >
              <ui-vacio
                tabla-vacio
                icono="lista"
                [titulo]="
                  consultaNormalizada() || filtroEstado() !== 'todos'
                    ? 'Ningún jugador coincide'
                    : 'Todavía no hay jugadores'
                "
                [texto]="
                  consultaNormalizada() || filtroEstado() !== 'todos'
                    ? 'Probá con otro nombre o sacá el filtro.'
                    : d.soloConsulta
                      ? 'No hay listas cargadas de esta temporada.'
                      : 'Inscribí al primer jugador de la lista.'
                "
              />

              <ng-template uiCelda="jugador" let-fila>
                @if (filaComoJugador(fila); as f) {
                  <span class="f-lista-buena-fe__jugador">
                    <span>{{ f.jugador.nombre }} {{ f.jugador.apellido }}</span>
                    <span class="f-lista-buena-fe__ci">
                      <span class="f-lista-buena-fe__num-movil">
                        N° {{ f.ins.numero_lbf }}{{ d.verDatos ? ' · ' : '' }}
                      </span>
                      {{ d.verDatos ? 'CI ' + formatearCedula(f.jugador.cedula) : '' }}
                    </span>
                  </span>
                }
              </ng-template>

              <ng-template uiCelda="equipo" let-fila>
                @if (filaComoJugador(fila); as f) {
                  <span class="f-lista-buena-fe__equipo-celda">
                    <ui-escudo [equipo]="f.et.equipo" />
                    <span>{{ f.et.equipo.nombre }}</span>
                  </span>
                }
              </ng-template>

              <ng-template uiCelda="estado" let-fila>
                @if (filaComoJugador(fila); as f) {
                  @if (f.deBaja) {
                    <ui-estado
                      tipo="anulada"
                      [texto]="f.ins.baja?.motivo === 'pase' ? 'Baja por pase' : 'Baja'"
                    />
                  } @else if (f.hab?.habilitado) {
                    <ui-estado tipo="habilitado" />
                  } @else {
                    @let motivos = motivosSinSancion(f);
                    @if (!motivos.length) {
                      <ui-estado tipo="no-habilitado" />
                    } @else {
                      <span class="f-lista-buena-fe__estado">
                        <ui-estado tipo="no-habilitado" />
                        <span class="f-lista-buena-fe__motivo">
                          {{ motivos[0].texto
                          }}{{ motivos.length > 1 ? ' (y ' + (motivos.length - 1) + ' más)' : '' }}
                        </span>
                      </span>
                    }
                  }
                }
              </ng-template>

              <ng-template uiCelda="sancion" let-fila>
                @if (filaComoJugador(fila); as f) {
                  @if (f.suspension > 0) {
                    <ui-estado
                      tipo="vigente"
                      [texto]="
                        'Suspendido: ' +
                        (f.suspension === 1
                          ? 'le queda 1 fecha'
                          : 'le quedan ' + f.suspension + ' fechas')
                      "
                    />
                  } @else if (f.enCapilla) {
                    <ui-estado tipo="aviso" texto="En capilla: una amarilla más" />
                  }
                }
              </ng-template>

              <ng-template uiCelda="acciones" let-fila>
                @if (filaComoJugador(fila); as f) {
                  @if (!f.deBaja) {
                    <ui-boton
                      [texto]="'Documentación de ' + f.jugador.nombre + ' ' + f.jugador.apellido"
                      variante="fantasma"
                      icono="mas"
                      [soloIcono]="true"
                      accionAttr="documentacion"
                      [valorAttr]="f.ins.id"
                      (pulsar)="abrirDocumentacion(f.ins.id)"
                    />
                  }
                }
              </ng-template>
            </ui-lista-tabla>
          </div>
        </section>

        <!-- Diálogo: Descargar planilla para firmar -->
        <ui-dialogo
          [abierto]="descargaAbierta()"
          titulo="Planilla de jugadores para firmar"
          (cerrar)="descargaAbierta.set(false)"
        >
          @if (descargaAbierta() && d.et; as etDesc) {
            <form
              class="ui-dialogo__form"
              data-form="descargar-planilla"
              (submit)="descargarPlanillaSubmit($event)"
            >
              <p class="f-lista-buena-fe__ayuda">
                {{ etDesc.equipo.nombre }} ·
                {{
                  jugadoresParaPlanilla().length === 1
                    ? '1 jugador'
                    : jugadoresParaPlanilla().length + ' jugadores'
                }}
                de la lista de buena fe.
                @if (descargaSugerido(); as sug) {
                  Completamos los datos del próximo partido:
                  {{ sug.dia ? formatearFechaCorta(sug.dia) + ' ' : '' }}contra {{ sug.rival }}.
                }
              </p>
              <ui-campo id="planilla-fecha" etiqueta="Número de fecha">
                <input
                  class="ui-campo__control"
                  id="planilla-fecha"
                  name="fecha"
                  type="number"
                  min="1"
                  step="1"
                  inputmode="numeric"
                  required
                  [value]="descargaFecha()"
                  (input)="descargaFecha.set(valorInput($event))"
                />
              </ui-campo>
              <fieldset class="f-lista-buena-fe__fieldset">
                <legend class="f-lista-buena-fe__legend">{{ etDesc.equipo.nombre }} juega de</legend>
                <label class="f-lista-buena-fe__check">
                  <input
                    class="f-lista-buena-fe__check-control"
                    type="radio"
                    name="lado"
                    value="local"
                    required
                    [checked]="descargaLado() === 'local'"
                    (change)="descargaLado.set('local')"
                  />
                  <span class="f-lista-buena-fe__check-texto">Local</span>
                </label>
                <label class="f-lista-buena-fe__check">
                  <input
                    class="f-lista-buena-fe__check-control"
                    type="radio"
                    name="lado"
                    value="visitante"
                    required
                    [checked]="descargaLado() === 'visitante'"
                    (change)="descargaLado.set('visitante')"
                  />
                  <span class="f-lista-buena-fe__check-texto">Visitante</span>
                </label>
              </fieldset>
              <div class="f-lista-buena-fe__form-acciones">
                <ui-boton
                  texto="Cancelar"
                  variante="secundario"
                  accionAttr="cerrar-dialogo"
                  (pulsar)="descargaAbierta.set(false)"
                />
                <ui-boton texto="Descargar planilla" variante="primario" tipo="submit" />
              </div>
            </form>
          }
        </ui-dialogo>

        <!-- Diálogo: Inscribir jugador -->
        <ui-dialogo
          [abierto]="inscripcionAbierta()"
          titulo="Inscribir jugador"
          (cerrar)="inscripcionAbierta.set(false)"
        >
          @if (inscripcionAbierta() && d.et; as etIns) {
            <form
              class="ui-dialogo__form f-lista-buena-fe__form"
              data-form="inscribir"
              (submit)="inscribirSubmit($event)"
            >
              <p class="f-lista-buena-fe__ayuda">
                @if (fijaMontos()) {
                  Se inscribe en <strong>{{ etIns.equipo.nombre }}</strong> para la
                  {{ d.temporada.nombre }}. Abajo fijás lo que se le cobra al equipo; si la
                  temporada anterior estuvo en otro equipo, también el pase. Reuní la cédula, la
                  foto y la firma para validarlas.
                } @else {
                  Se inscribe en <strong>{{ etIns.equipo.nombre }}</strong> para la
                  {{ d.temporada.nombre }}. Se genera el cargo de inscripción de
                  {{ formatearMonto(d.temporada.parametros.monto_inscripcion) }} a abonar a la liga
                  por el delegado; si la temporada anterior estuvo en otro equipo, se suma el pase
                  de {{ formatearMonto(d.temporada.parametros.monto_pase) }}. Reuní la cédula, la
                  foto y la firma para que el cuerpo neutral las valide.
                }
              </p>

              <div data-region="errores">
                @if (insErroresOtros().length) {
                  <ui-alerta tono="peligro" titulo="No se pudo inscribir">
                    @for (err of insErroresOtros(); track $index) {
                      <p>{{ err }}</p>
                    }
                  </ui-alerta>
                }
              </div>

              <fieldset class="f-lista-buena-fe__fieldset f-lista-buena-fe__fieldset--form">
                <legend class="f-lista-buena-fe__legend">Jugador</legend>
                <div class="f-lista-buena-fe__cedula">
                  <div
                    class="f-lista-buena-fe__cedula-campo"
                    data-region="campo-cedula"
                    (focusout)="revisarCedula()"
                  >
                    <ui-campo
                      id="ins-cedula"
                      etiqueta="Cédula"
                      ayuda="Escribila como quieras: 12345678 o 1.234.567-8. Si ya jugó en la liga, reutilizamos sus datos."
                      [error]="insErrorCedula()"
                    >
                      <ui-input-cedula id="ins-cedula" [(valor)]="insCedula" />
                    </ui-campo>
                  </div>
                  <ui-boton
                    texto="Buscar"
                    icono="buscar"
                    accionAttr="buscar-cedula"
                    (pulsar)="buscarCedulaManual()"
                  />
                </div>

                <div class="f-lista-buena-fe__jugador-nuevo" data-region="jugador">
                  @if (insExistente(); as ex) {
                    <ui-alerta
                      tono="info"
                      [titulo]="ex.nombre + ' ' + ex.apellido + ' ya está en la liga'"
                    >
                      Reutilizamos sus datos de otras temporadas: no hace falta cargarlos de nuevo.
                    </ui-alerta>
                  } @else {
                    <ui-campo id="ins-nombre" etiqueta="Nombre">
                      <input
                        class="ui-campo__control"
                        id="ins-nombre"
                        name="nombre"
                        required
                        autocomplete="off"
                        [value]="insNombre()"
                        (input)="insNombre.set(valorInput($event))"
                      />
                    </ui-campo>
                    <ui-campo id="ins-apellido" etiqueta="Apellido">
                      <input
                        class="ui-campo__control"
                        id="ins-apellido"
                        name="apellido"
                        required
                        autocomplete="off"
                        [value]="insApellido()"
                        (input)="insApellido.set(valorInput($event))"
                      />
                    </ui-campo>
                    <ui-campo
                      id="ins-nacimiento"
                      etiqueta="Fecha de nacimiento"
                      ayuda="Obligatoria solo para el cupo Juvenil."
                    >
                      <input
                        class="ui-campo__control"
                        id="ins-nacimiento"
                        name="fecha_nacimiento"
                        type="date"
                        [max]="d.hoy"
                        [required]="insCupo() === 'juvenil'"
                        [value]="insNacimiento()"
                        (input)="insNacimiento.set(valorInput($event))"
                      />
                    </ui-campo>
                  }
                </div>
              </fieldset>

              <fieldset class="f-lista-buena-fe__fieldset f-lista-buena-fe__fieldset--form">
                <legend class="f-lista-buena-fe__legend">Inscripción</legend>
                <ui-campo
                  id="ins-cupo"
                  etiqueta="Cupo"
                  ayuda="Primera: la temporada pasada jugó en mayores en una liga de FIFA u OFI. Oriundo: igual que Primera, pero ya estuvo en este equipo en alguna de las últimas 3 temporadas. Juvenil: viene del Consejo Único Juvenil; si cumple 18 este año no ocupa lugar."
                >
                  <select
                    class="ui-campo__control"
                    id="ins-cupo"
                    name="cupo"
                    [value]="insCupo()"
                    (change)="insCupo.set(valorSelect($event))"
                  >
                    <option value="">{{ sinCupo }}</option>
                    @if (insCupos(); as c) {
                      @for (item of cuposLista; track item.valor) {
                        <option [value]="item.valor">
                          {{ item.texto }} ({{ c[item.valor].usados }} de
                          {{ c[item.valor].tope }} usados)
                        </option>
                      }
                    }
                  </select>
                </ui-campo>

                <ui-campo
                  id="ins-procedencia"
                  etiqueta="Viene de (opcional)"
                  ayuda="Equipo o liga donde jugó antes, si corresponde."
                >
                  <input
                    class="ui-campo__control"
                    id="ins-procedencia"
                    name="procedencia"
                    autocomplete="off"
                    list="ins-procedencias"
                    [value]="insProcedencia()"
                    (input)="insProcedencia.set(valorInput($event))"
                  />
                  <datalist id="ins-procedencias">
                    @for (e of d.equipos; track e.id) {
                      @if (e.id !== etIns.id) {
                        <option [value]="e.equipo.nombre"></option>
                      }
                    }
                  </datalist>
                </ui-campo>

                <div data-region="campo-pena">
                  <ui-campo
                    id="ins-pena"
                    etiqueta="Pena en otra liga (partidos)"
                    [ayuda]="
                      'En OFI u otra organización deportiva. Con ' +
                      d.temporada.parametros.pena_externa_minima +
                      ' o más no se puede inscribir.'
                    "
                    [error]="insErrorPena()"
                  >
                    <input
                      class="ui-campo__control"
                      id="ins-pena"
                      name="pena"
                      type="number"
                      min="0"
                      step="1"
                      inputmode="numeric"
                      [value]="insPena()"
                      (input)="insPena.set(valorInput($event))"
                    />
                  </ui-campo>
                </div>
              </fieldset>

              @if (fijaMontos()) {
                <fieldset class="f-lista-buena-fe__fieldset f-lista-buena-fe__fieldset--form">
                  <legend class="f-lista-buena-fe__legend">Lo que se cobra</legend>
                  <ui-campo
                    id="ins-monto"
                    etiqueta="Monto de la inscripción"
                    ayuda="Se genera un cargo al equipo por este monto. Poné 0 si no se cobra."
                  >
                    <ui-input-monto
                      id="ins-monto"
                      nombre="monto_inscripcion"
                      [(valor)]="insMontoInscripcion"
                    />
                  </ui-campo>
                  <div data-region="campo-pase">
                    @if (insConPase()) {
                      <ui-campo
                        id="ins-monto-pase"
                        etiqueta="Monto del pase"
                        ayuda="La temporada pasada terminó en otro equipo: se inscribe con pase (art. 20). Poné 0 si no se cobra."
                      >
                        <ui-input-monto
                          id="ins-monto-pase"
                          nombre="monto_pase"
                          [(valor)]="insMontoPase"
                        />
                      </ui-campo>
                    }
                  </div>
                </fieldset>
              }

              <div class="f-lista-buena-fe__form-acciones">
                <ui-boton
                  texto="Cancelar"
                  variante="secundario"
                  accionAttr="cerrar-dialogo"
                  (pulsar)="inscripcionAbierta.set(false)"
                />
                <ui-boton texto="Inscribir jugador" variante="primario" tipo="submit" />
              </div>
            </form>
          }
        </ui-dialogo>

        <!-- Diálogo: Documentación del jugador -->
        <ui-dialogo
          [abierto]="docAbierta()"
          titulo="Documentación del jugador"
          (cerrar)="docAbierta.set(false)"
        >
          @if (docFila(); as f) {
            <form
              class="ui-dialogo__form"
              data-form="documentacion"
              (submit)="guardarDocumentacion($event)"
            >
              <p class="f-lista-buena-fe__ayuda">
                {{ f.jugador.nombre }} {{ f.jugador.apellido }} · N° {{ f.ins.numero_lbf }} ·
                {{ d.et?.equipo?.nombre ?? f.et.equipo.nombre }}
              </p>

              @if (!d.puedeValidar) {
                <p class="f-lista-buena-fe__ayuda">
                  Marcá la documentación que entregás a la liga. El cuerpo neutral la revisa y
                  valida después.
                </p>
              }

              <fieldset class="f-lista-buena-fe__fieldset">
                <legend class="f-lista-buena-fe__legend">
                  {{ d.puedeValidar ? 'Validación de documentación' : 'Documentación presentada' }}
                </legend>
                @for (item of itemsDocModal(); track item.clave) {
                  <label class="f-lista-buena-fe__check">
                    <input
                      class="f-lista-buena-fe__check-control"
                      type="checkbox"
                      [name]="item.clave"
                      [checked]="item.marcado"
                      [disabled]="item.bloqueado"
                      (change)="toggleDocCheck(item.clave, $event)"
                    />
                    <span class="f-lista-buena-fe__check-texto">
                      <span>{{ item.etiqueta }}</span>
                      <span class="f-lista-buena-fe__check-ayuda">{{ item.ayuda }}</span>
                    </span>
                  </label>
                }
              </fieldset>

              @if (d.puedeValidar) {
                <fieldset class="f-lista-buena-fe__fieldset">
                  <legend class="f-lista-buena-fe__legend">Liga oficial</legend>
                  <label class="f-lista-buena-fe__check">
                    <input
                      class="f-lista-buena-fe__check-control"
                      type="checkbox"
                      name="descartado"
                      [checked]="docDescartado()"
                      (change)="docDescartado.set(esChecked($event))"
                    />
                    <span class="f-lista-buena-fe__check-texto">
                      <span>Jugó en la liga oficial esta temporada (queda descartado)</span>
                      <span class="f-lista-buena-fe__check-ayuda">
                        {{
                          f.ins.descartado_desde
                            ? 'Descartado desde el ' + formatearFecha(f.ins.descartado_desde)
                            : 'No está descartado'
                        }}
                      </span>
                    </span>
                  </label>
                </fieldset>
              }

              <div class="f-lista-buena-fe__form-acciones">
                <ui-boton
                  texto="Cancelar"
                  variante="secundario"
                  accionAttr="cerrar-dialogo"
                  (pulsar)="docAbierta.set(false)"
                />
                <ui-boton
                  [texto]="d.puedeValidar ? 'Guardar validación' : 'Presentar documentación'"
                  variante="primario"
                  tipo="submit"
                  [deshabilitado]="docEnviando()"
                />
              </div>
            </form>
          }
        </ui-dialogo>
      }
    }
  `,
})
export class ListaBuenaFeComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sesion = inject(SesionService);
  private readonly toast = inject(ToastService);
  private readonly dialogo = inject(DialogoService);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly routeData = toSignal(this.route.data);
  private readonly queryParams = toSignal(this.route.queryParamMap);

  protected readonly esRivales = computed(
    () =>
      Boolean(this.routeData()?.['soloRivales']) ||
      this.route.snapshot.routeConfig?.path === 'rivales',
  );

  protected readonly cargando = signal(true);
  protected readonly datos = signal<DatosPantalla | null>(null);
  protected readonly equipoSeleccionadoId = signal('');
  protected readonly textoBusqueda = signal('');
  protected readonly filtroEstado = signal('todos');
  protected readonly ordenTabla = signal<OrdenTabla>({ clave: 'numero', desc: false });
  protected readonly cantidadMostrar = signal(POR_PAGINA);

  // ---------- Estado modal Descargar planilla ----------
  protected readonly descargaAbierta = signal(false);
  protected readonly descargaSugerido = signal<PartidoSugerido | null>(null);
  protected readonly descargaFecha = signal('');
  protected readonly descargaLado = signal<'local' | 'visitante' | ''>('');

  // ---------- Estado modal Inscribir jugador ----------
  protected readonly inscripcionAbierta = signal(false);
  protected readonly insCupos = signal<CuposEquipo | null>(null);
  protected readonly insCedula = signal('');
  protected readonly insErrorCedula = signal<string | undefined>(undefined);
  protected readonly insExistente = signal<Jugador | null>(null);
  protected readonly insNombre = signal('');
  protected readonly insApellido = signal('');
  protected readonly insNacimiento = signal('');
  protected readonly insCupo = signal('');
  protected readonly insProcedencia = signal('');
  protected readonly insPena = signal('0');
  protected readonly insErrorPena = signal<string | undefined>(undefined);
  protected readonly insMontoInscripcion = signal('');
  protected readonly insConPase = signal(false);
  protected readonly insMontoPase = signal('');
  protected readonly insErroresOtros = signal<string[]>([]);
  private cedulaRevisada = '';

  // ---------- Estado modal Documentación ----------
  protected readonly docAbierta = signal(false);
  protected readonly docFila = signal<FilaJugador | null>(null);
  protected readonly docChecks = signal<Record<TipoDocumentoInscripcion, boolean>>({
    cedula: false,
    foto: false,
    firma: false,
  });
  protected readonly docDescartado = signal(false);
  protected readonly docEnviando = signal(false);

  protected readonly filtrosChips = FILTROS_CHIPS;
  protected readonly cuposLista = CUPOS_LISTA;
  protected readonly sinCupo = SIN_CUPO;
  protected readonly formatearMonto = formatearMonto;
  protected readonly formatearCedula = formatearCedula;
  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearFechaCorta = formatearFechaCorta;

  private cargaSeq = 0;
  private contextoClave = '';
  private inscribirQueryProcesado = false;

  protected readonly fijaMontos = computed(() =>
    puede(this.sesion.usuario(), 'gestionar:contabilidad'),
  );

  protected readonly puedeVerCuentas = computed(() =>
    puede(this.sesion.usuario(), 'ver:cuentas'),
  );

  protected readonly titulo = computed(() => {
    const d = this.datos();
    if (!d) return '';
    if (this.esRivales()) return 'Rivales';
    return d.et?.equipo_id === d.miEquipo ? 'Mi equipo' : 'Listas de buena fe';
  });

  protected readonly cuando = computed(() => {
    const d = this.datos();
    if (!d) return '';
    if (!d.et && !d.soloConsulta) return 'para el próximo partido de cada equipo';
    if (d.esProximo) {
      return `para el ${formatearFechaCorta(d.fecha)}${d.rival ? ` contra ${d.rival}` : ''}`;
    }
    return d.soloConsulta ? 'al final de la temporada' : 'para hoy';
  });

  protected readonly pendientesValidacion = computed(() => {
    const d = this.datos();
    if (!d) return [];
    return documentosParaValidar(
      d.filas.map((f) => f.ins),
      d.hoy,
    );
  });

  protected readonly listaValidada = computed(() => {
    const d = this.datos();
    if (!d) return false;
    const activos = d.filas.filter((f) => !f.deBaja);
    return activos.length > 0 && activos.every((f) => !f.faltan.length);
  });

  protected readonly consultaNormalizada = computed(() => normalizarBusqueda(this.textoBusqueda()));

  private readonly filasFiltradasYOrdenadas = computed<FilaJugador[]>(() => {
    const d = this.datos();
    if (!d) return [];
    const consulta = this.consultaNormalizada();
    const digitos = consulta.replace(/\D/g, '');
    const palabras = consulta.split(/\s+/).filter(Boolean);
    const esNumerica = /^[\d.\-\s]+$/.test(consulta) && digitos.length > 0;
    const filtro = this.filtroEstado();

    const visibles = d.filas.filter((f) => {
      if (filtro === 'bajas' ? !f.deBaja : f.deBaja) return false;
      if (filtro === 'habilitados' && !f.hab?.habilitado) return false;
      if (filtro === 'no-habilitados' && f.hab?.habilitado) return false;
      if (!consulta) return true;
      if (esNumerica) {
        return (
          String(f.ins.numero_lbf) === digitos ||
          (d.verDatos && digitos.length >= 4 && f.jugador.cedula.includes(digitos))
        );
      }
      const nombre = normalizarBusqueda(
        `${f.jugador.nombre} ${f.jugador.apellido} ${d.et ? '' : f.et.equipo.nombre}`,
      );
      return palabras.every((p) => nombre.includes(p));
    });

    const orden = this.ordenTabla();
    const selector = (f: FilaJugador): string | number => {
      switch (orden.clave) {
        case 'jugador':
          return `${f.jugador.apellido} ${f.jugador.nombre}`;
        case 'equipo':
          return f.et.equipo.nombre;
        case 'estado':
          return f.hab?.habilitado ? 1 : 0;
        case 'sancion':
          return f.suspension * 2 + (f.enCapilla ? 1 : 0);
        case 'numero':
        default:
          return f.ins.numero_lbf;
      }
    };
    return ordenarPor(visibles, selector, orden.desc);
  });

  protected readonly totalFiltradas = computed(() => this.filasFiltradasYOrdenadas().length);

  protected readonly columnasTabla = computed<ColumnaTabla[]>(() => {
    const d = this.datos();
    if (!d) return [];
    return [
      { clave: 'numero', titulo: 'N°', ordenable: true, numerica: true, soloDesktop: true },
      { clave: 'jugador', titulo: 'Jugador', ordenable: true, principal: true },
      ...(!d.et ? [{ clave: 'equipo', titulo: 'Equipo', ordenable: true, sinEtiqueta: true }] : []),
      { clave: 'estado', titulo: 'Habilitación', ordenable: true, sinEtiqueta: true },
      { clave: 'sancion', titulo: 'Sanción', ordenable: true, sinEtiqueta: true },
      ...(d.et && (d.puedeValidar || d.puedePresentar)
        ? [{ clave: 'acciones', titulo: 'Acciones', fin: true }]
        : []),
    ];
  });

  protected readonly filasTabla = computed<FilaTabla[]>(() =>
    this.filasFiltradasYOrdenadas()
      .slice(0, this.cantidadMostrar())
      .map((f) => ({
        id: f.ins.id,
        routerLink: ['/jugadores', f.jugador.id],
        atenuada: f.deBaja,
        datos: f,
        celdas: {
          numero: f.ins.numero_lbf,
          jugador: `${f.jugador.nombre} ${f.jugador.apellido}`,
          equipo: f.et.equipo.nombre,
          estado: '',
          sancion: '',
          acciones: '',
        },
      })),
  );

  protected readonly jugadoresParaPlanilla = computed(() => {
    const d = this.datos();
    if (!d) return [];
    return d.filas
      .filter((f) => !f.deBaja)
      .map(({ ins, jugador }) => ({
        numero: ins.numero_lbf,
        nombre: jugador.nombre,
        apellido: jugador.apellido,
      }));
  });

  protected readonly itemsDocModal = computed(() => {
    const d = this.datos();
    const f = this.docFila();
    if (!d || !f) return [];
    const esRevision = d.puedeValidar;
    const checks = this.docChecks();
    return DOCUMENTOS.map(({ clave, etiqueta }) => {
      const presentadaEl = fechaDocumentoPresentado(f.ins, clave);
      const validadaEl = f.ins[`${clave}_validada_el`];
      if (esRevision) {
        return {
          clave,
          etiqueta,
          marcado: checks[clave],
          bloqueado: false,
          ayuda: validadaEl
            ? `Validada el ${formatearFecha(validadaEl)}`
            : presentadaEl
              ? `Presentada el ${formatearFecha(presentadaEl)} · Sin validar`
              : 'Sin presentar',
        };
      }
      return {
        clave,
        etiqueta,
        marcado: checks[clave],
        bloqueado: !!presentadaEl,
        ayuda: presentadaEl
          ? `${validadaEl ? 'Validada por la liga' : 'Presentada'} el ${formatearFecha(presentadaEl)}`
          : 'Sin presentar',
      };
    });
  });

  constructor() {
    effect(() => {
      this.sesion.usuario();
      this.esRivales();
      versionDatosSignal();
      temporadaVistaSignal();
      this.equipoSeleccionadoId();
      void this.cargar();
    });

    effect(() => {
      const qp = this.queryParams();
      const d = this.datos();
      if (!qp || !d || this.inscribirQueryProcesado) return;
      if (qp.has('inscribir')) {
        this.inscribirQueryProcesado = true;
        void this.router.navigate([], { replaceUrl: true, queryParams: {} });
        if (d.puedeInscribir) void this.abrirInscripcion();
      }
    });
  }

  private async cargar(): Promise<void> {
    const seq = ++this.cargaSeq;
    const usuario = this.sesion.usuario();
    if (!usuario) return;

    const { temporada, soloConsulta } = await temporadaEnVista(hoyIso());
    const hoy = soloConsulta ? temporada.fin : hoyIso();
    const ctx = await contextoTemporada(temporada.id);
    const inscriptos = new Set(ctx.inscripciones.map((i) => i.equipo_temporada_id));
    const todos = (await equiposDeTemporada(temporada.id)).filter(
      (et) => !et.baja || inscriptos.has(et.id),
    );
    const miEquipo = equipoDelUsuario(usuario);
    const esRivales = this.esRivales();
    const equipos = !miEquipo
      ? todos
      : todos.filter((e) => (e.equipo_id === miEquipo) !== esRivales);

    const miEt = todos.find((e) => e.equipo_id === miEquipo);
    const proximoMio = miEt ? proximoPartido(ctx, miEt.id, hoy) : null;
    const rivalProximo = proximoMio
      ? proximoMio.local_id === miEt?.id
        ? proximoMio.visitante_id
        : proximoMio.local_id
      : '';

    const nuevaClave = `${temporada.id}|${usuario.id}|${esRivales}`;
    let etIdActual = this.equipoSeleccionadoId();

    if (nuevaClave !== this.contextoClave) {
      this.contextoClave = nuevaClave;
      etIdActual =
        equipos.length === 0
          ? ''
          : miEquipo
            ? (
                equipos.find((e) => e.id === rivalProximo) ??
                equipos.find((e) => e.equipo_id === miEquipo) ??
                equipos[0]
              ).id
            : '';
      this.equipoSeleccionadoId.set(etIdActual);
      this.textoBusqueda.set('');
      this.filtroEstado.set('todos');
      this.ordenTabla.set({ clave: 'numero', desc: false });
      this.cantidadMostrar.set(POR_PAGINA);
    } else if (etIdActual && !equipos.some((e) => e.id === etIdActual)) {
      etIdActual = miEquipo && equipos[0] ? equipos[0].id : '';
      this.equipoSeleccionadoId.set(etIdActual);
    }

    const elegidos = etIdActual ? equipos.filter((e) => e.id === etIdActual) : equipos;
    const et = etIdActual ? (elegidos[0] ?? null) : null;
    const proximo = et ? proximoPartido(ctx, et.id, hoy) : null;
    const fecha = proximo?.dia ?? hoy;
    let rival = '';
    if (et && proximo) {
      const rivalId = proximo.local_id === et.id ? proximo.visitante_id : proximo.local_id;
      const etRival = ctx.equiposTemporada.get(rivalId);
      rival = (etRival && ctx.equipos.get(etRival.equipo_id)?.nombre) ?? '';
    }

    const filas: FilaJugador[] = elegidos.flatMap((equipoTemp) => {
      const fechaEquipo = proximoPartido(ctx, equipoTemp.id, hoy)?.dia ?? hoy;
      return ctx.inscripciones
        .filter((i) => i.equipo_temporada_id === equipoTemp.id && !i.anulacion)
        .flatMap((ins) => {
          const jugador = ctx.jugadores.get(ins.jugador_id);
          if (!jugador) return [];
          const deBaja = !!(ins.baja && ins.baja.fecha <= hoy);
          const cargos = ctx.cargosPorInscripcion.get(ins.id) ?? [];
          const movimientos = cargos.flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []);
          const hab = deBaja
            ? null
            : habilitacionVisible(
                habilitacionEnContexto(ctx, ins, fechaEquipo),
                usuario,
                equipoTemp.equipo_id,
              );
          const partidosEquipo = ctx.partidosPorEquipo.get(equipoTemp.id) ?? [];
          const suspension = (ctx.sancionesPorJugador.get(ins.jugador_id) ?? [])
            .filter((s) => s.equipo_temporada_id === equipoTemp.id)
            .reduce((max, s) => Math.max(max, fechasPendientes(s, partidosEquipo, fechaEquipo)), 0);
          return [
            {
              ins,
              jugador,
              deBaja,
              hab,
              deuda: deudaTotal(cargos, movimientos, hoy, ctx.cotizaciones),
              faltan: DOCUMENTOS.filter(({ clave }) => !ins[`${clave}_validada_el`]).map(
                ({ clave }) => (clave === 'cedula' ? 'cédula' : clave),
              ),
              suspension: deBaja ? 0 : suspension,
              enCapilla: !!hab?.avisos.some((a) => a.codigo === 'amarilla-mas'),
              et: equipoTemp,
            },
          ];
        });
    });

    const todosPueden = (accion: string) =>
      elegidos.every((e) => puede(usuario, accion, { equipo_id: e.equipo_id }));
    const esMiEquipo = !esRivales && !!et && et.equipo_id === miEquipo;
    const cargosDelEquipo =
      esMiEquipo && et
        ? [
            ...(ctx.cargosPorEquipo.get(et.id) ?? []),
            ...filas.flatMap((f) => ctx.cargosPorInscripcion.get(f.ins.id) ?? []),
          ]
        : [];
    const deudaEquipo = esMiEquipo
      ? deudaTotal(
          cargosDelEquipo,
          cargosDelEquipo.flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []),
          hoy,
          ctx.cotizaciones,
        )
      : null;

    if (seq !== this.cargaSeq) return;
    this.datos.set({
      temporada,
      soloConsulta,
      hoy,
      todos,
      equipos,
      rivalProximo,
      miEquipo,
      deudaEquipo,
      et,
      fecha,
      esProximo: !!proximo,
      rival,
      filas,
      verDatos: todosPueden('ver:datos-personales'),
      verDeuda: todosPueden('ver:deuda'),
      puedeInscribir:
        !soloConsulta && !!et && !et.baja && puede(usuario, 'inscribir:jugador', { equipo_id: et.equipo_id }),
      puedeValidar: !soloConsulta && puede(usuario, 'validar:inscripcion'),
      puedeValidarLista: !soloConsulta && !!et && puede(usuario, 'validar:inscripcion'),
      puedePresentar:
        !soloConsulta && !!et && puede(usuario, 'presentar:documentacion', { equipo_id: et.equipo_id }),
      puedeDescargar:
        !soloConsulta && !!et && puede(usuario, 'cargar:planilla', { equipo_id: et.equipo_id }),
    });
    this.cargando.set(false);
  }

  protected filaComoJugador(fila: FilaTabla): FilaJugador | null {
    return (fila.datos as FilaJugador | undefined) ?? null;
  }

  protected motivosSinSancion(f: FilaJugador) {
    const hab = f.hab;
    if (!hab) return [];
    return f.suspension > 0 ? hab.motivos.filter((m) => m.codigo !== 'sancion') : hab.motivos;
  }

  protected cambiarEquipo(evento: Event): void {
    const val = (evento.target as HTMLSelectElement).value;
    this.equipoSeleccionadoId.set(val);
    this.textoBusqueda.set('');
    this.filtroEstado.set('todos');
    this.cantidadMostrar.set(POR_PAGINA);
  }

  protected onBuscar(valor: string): void {
    this.textoBusqueda.set(valor);
    this.cantidadMostrar.set(POR_PAGINA);
  }

  protected onFiltrar(valor: string): void {
    this.filtroEstado.set(valor);
    this.cantidadMostrar.set(POR_PAGINA);
  }

  protected onOrdenar(clave: string): void {
    this.ordenTabla.update((actual) =>
      actual.clave === clave ? { clave, desc: !actual.desc } : { clave, desc: false },
    );
  }

  protected onMostrarMas(): void {
    this.cantidadMostrar.update((n) => n + POR_PAGINA);
  }

  // ---------- Descargar planilla para firmar ----------

  private async partidoSugerido(equipoTemporadaId: string): Promise<PartidoSugerido | null> {
    const d = this.datos();
    if (!d) return null;
    const [ctx, torneos] = await Promise.all([
      contextoTemporada(d.temporada.id),
      listarTorneos(d.temporada.id),
    ]);
    const fechas = new Map((await listarFechas(torneos.map((t) => t.id))).map((f) => [f.id, f]));
    const sinJugar = (ctx.partidosPorEquipo.get(equipoTemporadaId) ?? [])
      .filter((p) => p.estado === 'programado' || p.estado === 'sin-programar')
      .map((p) => ({
        partido: p,
        numero: fechas.get(p.fecha_id)?.numero,
        dia: p.dia ?? fechas.get(p.fecha_id)?.dia ?? '',
      }))
      .filter((x) => !x.dia || x.dia >= d.hoy)
      .sort(
        (a, b) =>
          (a.dia || '9999').localeCompare(b.dia || '9999') ||
          (a.numero ?? 0) - (b.numero ?? 0),
      );
    if (!sinJugar.length) return null;

    const { partido, numero, dia } = sinJugar[0];
    const esLocal = partido.local_id === equipoTemporadaId;
    const rival =
      d.todos.find((e) => e.id === (esLocal ? partido.visitante_id : partido.local_id))?.equipo
        .nombre ?? '';
    return { numero, dia, esLocal, rival };
  }

  protected async abrirDescarga(): Promise<void> {
    const d = this.datos();
    if (!d?.puedeDescargar || !d.et) return;
    const sugerido = await this.partidoSugerido(d.et.id);
    this.descargaSugerido.set(sugerido);
    this.descargaFecha.set(sugerido?.numero !== undefined ? String(sugerido.numero) : '');
    this.descargaLado.set(sugerido ? (sugerido.esLocal ? 'local' : 'visitante') : '');
    this.descargaAbierta.set(true);
  }

  protected descargarPlanillaSubmit(evento: Event): void {
    evento.preventDefault();
    const d = this.datos();
    if (!d?.et) return;
    const numFecha = Number(this.descargaFecha());
    const pdf = generarPlanillaJugadores(
      numFecha,
      d.et.equipo.nombre,
      this.descargaLado() === 'local',
      this.jugadoresParaPlanilla(),
    );
    descargarPdf(pdf, ['planilla-fecha', numFecha, d.et.equipo.nombre]);
    this.descargaAbierta.set(false);
    this.toast.mostrar(`Descargaste la planilla de ${d.et.equipo.nombre}.`);
  }

  // ---------- Inscribir jugador ----------

  protected async abrirInscripcion(): Promise<void> {
    const d = this.datos();
    if (!d?.puedeInscribir || !d.et) return;
    const cupos = await cuposDeEquipo(d.et.id);
    this.insCupos.set(cupos);
    this.insCedula.set('');
    this.insErrorCedula.set(undefined);
    this.insExistente.set(null);
    this.insNombre.set('');
    this.insApellido.set('');
    this.insNacimiento.set('');
    this.insCupo.set('');
    this.insProcedencia.set('');
    this.insPena.set('0');
    this.insErrorPena.set(undefined);
    this.insMontoInscripcion.set(String(d.temporada.parametros.monto_inscripcion));
    this.insConPase.set(false);
    this.insMontoPase.set(String(d.temporada.parametros.monto_pase));
    this.insErroresOtros.set([]);
    this.cedulaRevisada = '';
    this.inscripcionAbierta.set(true);

    setTimeout(() => {
      this.hostRef.nativeElement.querySelector<HTMLInputElement>('#ins-cedula')?.focus();
    }, 0);
  }

  protected buscarCedulaManual(): void {
    this.cedulaRevisada = '';
    void this.revisarCedula();
  }

  protected async revisarCedula(): Promise<void> {
    const d = this.datos();
    if (!d?.et) return;
    const valor = this.insCedula().trim();
    if (!valor || valor === this.cedulaRevisada) return;
    this.cedulaRevisada = valor;
    if (!esCedulaValida(valor)) {
      this.insErrorCedula.set('La cédula no es válida. Revisá el dígito verificador.');
      return;
    }
    this.insErrorCedula.set(undefined);
    const formateada = formatearCedula(valor);
    this.insCedula.set(formateada);
    this.cedulaRevisada = formateada;

    const encontrado = await buscarJugadorPorCedula(valor);
    this.insExistente.set(encontrado);
    if (this.fijaMontos()) {
      const conPase = !!encontrado && (await correspondePase(valor, d.et.id));
      this.insConPase.set(conPase);
      if (conPase) {
        this.insMontoPase.set(String(d.temporada.parametros.monto_pase));
      }
    }
  }

  protected async inscribirSubmit(evento: Event): Promise<void> {
    evento.preventDefault();
    const d = this.datos();
    const usuario = this.sesion.usuario();
    if (!d?.et || !usuario) return;

    const cedula = this.insCedula();
    const pena = Number(this.insPena() || 0);
    const fija = this.fijaMontos();
    const montoInscripcion = fija ? (parsearMonto(this.insMontoInscripcion()) ?? Number.NaN) : undefined;
    const montoPase =
      fija && this.insConPase() ? (parsearMonto(this.insMontoPase()) ?? Number.NaN) : undefined;

    this.insErrorCedula.set(undefined);
    this.insErrorPena.set(undefined);
    this.insErroresOtros.set([]);

    const resultado = await inscribirJugador({
      equipo_temporada_id: d.et.id,
      cedula,
      nombre: this.insNombre(),
      apellido: this.insApellido(),
      fecha_nacimiento: this.insNacimiento(),
      cupo: (this.insCupo() || null) as Cupo | null,
      procedencia: this.insProcedencia(),
      penaOfiPartidos: Number.isFinite(pena) ? pena : 0,
      fecha: d.hoy,
      usuarioId: usuario.id,
      montos: fija ? { inscripcion: montoInscripcion, pase: montoPase } : undefined,
    });

    if (!resultado.ok) {
      const deCedula = resultado.errores.filter(
        (e) => e.codigo === 'cedula-invalida' || e.codigo === 'ya-inscripto',
      );
      const dePena = resultado.errores.find((e) => e.codigo === 'pena-ofi');
      const otros = resultado.errores.filter((e) => !deCedula.includes(e) && e !== dePena);
      if (deCedula.length) {
        this.insErrorCedula.set(deCedula.map((e) => e.texto).join(' '));
      }
      if (dePena) {
        this.insErrorPena.set(dePena.texto);
      }
      if (otros.length) {
        this.insErroresOtros.set(otros.map((e) => e.texto));
      }
      return;
    }

    this.inscripcionAbierta.set(false);
    const { jugador, inscripcion, conPase, cobrado } = resultado;
    this.toast.mostrar(
      `Inscribiste a ${jugador.nombre} ${jugador.apellido} con el N° ${inscripcion.numero_lbf}. ${
        !cobrado
          ? 'No se generó ningún cargo'
          : conPase
            ? `Se cobra la inscripción con pase: ${formatearMonto(cobrado)}`
            : `Se generó el cargo de ${formatearMonto(cobrado)}`
      }.`,
    );
    this.textoBusqueda.set('');
    this.filtroEstado.set('todos');
    this.ordenTabla.set({ clave: 'numero', desc: true });
    this.cantidadMostrar.set(POR_PAGINA);
    await this.cargar();
  }

  // ---------- Validación masiva e individual ----------

  protected async revisarLista(): Promise<void> {
    const d = this.datos();
    const usuario = this.sesion.usuario();
    if (!d?.et || !usuario || !puede(usuario, 'validar:lista-buena-fe')) return;
    const pendientes = this.pendientesValidacion();
    if (!pendientes.length) return;

    const ok = await this.dialogo.confirmar({
      titulo: `Validar la lista de ${d.et.equipo.nombre}`,
      texto: `Confirmá que revisaste ${
        pendientes.length === 1
          ? 'el documento presentado pendiente'
          : `los ${pendientes.length} documentos presentados pendientes`
      } de validación. Los documentos sin presentar seguirán pendientes.`,
      textoConfirmar: 'Validar lista',
    });
    if (!ok) return;

    try {
      const cantidad = await validarListaBuenaFe(d.et.id, d.hoy, usuario);
      await this.cargar();
      this.toast.mostrar(
        `Validaste ${cantidad} ${cantidad === 1 ? 'documento' : 'documentos'} de la lista de buena fe.`,
      );
    } catch (error) {
      const mensaje =
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo validar la lista. Volvé a intentar.';
      this.toast.mostrar(mensaje, { tono: 'peligro' });
    }
  }

  protected abrirDocumentacion(inscripcionId: string): void {
    const d = this.datos();
    if (!d || (!d.puedeValidar && !d.puedePresentar)) return;
    const fila = d.filas.find((f) => f.ins.id === inscripcionId);
    if (!fila) return;

    this.docFila.set(fila);
    this.docEnviando.set(false);
    if (d.puedeValidar) {
      this.docChecks.set({
        cedula: !!fila.ins.cedula_validada_el,
        foto: !!fila.ins.foto_validada_el,
        firma: !!fila.ins.firma_validada_el,
      });
      this.docDescartado.set(!!fila.ins.descartado_desde);
    } else {
      this.docChecks.set({
        cedula: !!fechaDocumentoPresentado(fila.ins, 'cedula'),
        foto: !!fechaDocumentoPresentado(fila.ins, 'foto'),
        firma: !!fechaDocumentoPresentado(fila.ins, 'firma'),
      });
      this.docDescartado.set(false);
    }
    this.docAbierta.set(true);
  }

  protected toggleDocCheck(clave: TipoDocumentoInscripcion, evento: Event): void {
    const checked = (evento.target as HTMLInputElement).checked;
    this.docChecks.update((prev) => ({ ...prev, [clave]: checked }));
  }

  protected async guardarDocumentacion(evento: Event): Promise<void> {
    evento.preventDefault();
    const d = this.datos();
    const fila = this.docFila();
    const usuario = this.sesion.usuario();
    if (!d || !fila || !usuario) return;

    const { ins, jugador } = fila;
    const nombre = `${jugador.nombre} ${jugador.apellido}`;
    const checks = this.docChecks();

    if (!d.puedeValidar) {
      this.docEnviando.set(true);
      try {
        const docs = DOCUMENTOS.filter(({ clave }) => checks[clave]).map(({ clave }) => clave);
        await presentarDocumentacion(ins.id, docs, d.hoy, usuario);
        this.docAbierta.set(false);
        await this.cargar();
        this.toast.mostrar(
          'Presentaste la documentación. Queda pendiente de validación por la liga.',
        );
      } catch (error) {
        this.docEnviando.set(false);
        const mensaje =
          error instanceof Error && error.message
            ? error.message
            : 'No se pudo presentar la documentación. Volvé a intentar.';
        this.toast.mostrar(mensaje, { tono: 'peligro' });
      }
      return;
    }

    const descartar = this.docDescartado();
    if (descartar && !ins.descartado_desde) {
      const ok = await this.dialogo.confirmar({
        titulo: `¿Marcar a ${nombre} como descartado?`,
        texto:
          'Jugó en la liga oficial durante la temporada: no va a estar habilitado por el resto de la temporada.',
        textoConfirmar: 'Marcar como descartado',
        peligro: true,
      });
      if (!ok) return;
    }

    for (const { clave } of DOCUMENTOS) {
      const antes = !!ins[`${clave}_validada_el`];
      if (checks[clave] !== antes) {
        await validarDocumento(ins.id, clave, checks[clave], d.hoy, usuario);
      }
    }
    if (descartar !== !!ins.descartado_desde) {
      await marcarDescartado(ins.id, descartar ? d.hoy : null);
    }

    this.docAbierta.set(false);
    await this.cargar();
    const actualizados = this.datos();
    const nueva = actualizados?.filas.find((f) => f.ins.id === ins.id);
    const cuando = actualizados?.esProximo
      ? `para el ${formatearFechaCorta(actualizados.fecha)}`
      : 'hoy';
    if (nueva?.hab?.habilitado) {
      this.toast.mostrar(`Guardaste la documentación: ${nombre} quedó habilitado ${cuando}.`);
    } else {
      const motivo = nueva?.hab?.motivos[0]?.texto ?? '';
      this.toast.mostrar(
        `Guardaste la documentación. ${nombre} sigue no habilitado: ${motivo}`,
        { tono: 'info' },
      );
    }
  }

  protected valorInput(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected valorSelect(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }

  protected esChecked(evento: Event): boolean {
    return (evento.target as HTMLInputElement).checked;
  }
}
