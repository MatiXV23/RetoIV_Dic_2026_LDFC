import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { crearCancha, listarCanchas, renombrarCancha } from '../../core/data/canchas';
import {
  actualizarEquipoTemporada,
  darDeBajaEquipo,
  equiposDeTemporada,
  guardarEquipo,
  listarEquipos,
  reincorporarEquipo,
  sumarEquipoATemporada,
  type EquipoEnTemporada,
} from '../../core/data/equipos';
import { contextoTemporada, type ContextoTemporada } from '../../core/data/habilitaciones';
import { anularSancion, crearSancion, sancionesDeTemporada } from '../../core/data/sanciones';
import { temporadaEnVista, temporadaVistaSignal } from '../../core/data/temporadas';
import { listarUsuarios } from '../../core/data/usuarios';
import type {
  Cancha,
  Equipo,
  EstadoEquipoTemporada,
  PersonaSancionada,
  Sancion,
  Temporada,
  Unidad,
  Usuario,
} from '../../core/domain/modelos';
import {
  fechasPendientes,
  MOTIVOS_FRECUENTES,
  ROLES_SANCIONABLES,
} from '../../core/domain/sanciones';
import { formatearFecha, formatearImporte, hoyIso, parsearMonto } from '../../core/formato';
import {
  DialogoService,
  ToastService,
  UiBoton,
  UiCampo,
  UiCeldaDirective,
  UiDialogo,
  UiEscudo,
  UiEstado,
  UiListaTabla,
  UiVacio,
  type ColumnaTabla,
  type FilaTabla,
} from '../../shared/ui';

const ESTADOS_EQUIPO: Record<EstadoEquipoTemporada, string> = {
  activo: 'Activo',
  'pendiente-asamblea': 'Pendiente de asamblea',
};

const ESTADOS_EQUIPO_LISTA: { valor: EstadoEquipoTemporada; texto: string }[] = [
  { valor: 'activo', texto: ESTADOS_EQUIPO.activo },
  { valor: 'pendiente-asamblea', texto: ESTADOS_EQUIPO['pendiente-asamblea'] },
];

const ROLES_SANCIONABLES_LISTA: { valor: PersonaSancionada['rol']; texto: string }[] = [
  { valor: 'tecnico', texto: ROLES_SANCIONABLES.tecnico },
  { valor: 'ayudante', texto: ROLES_SANCIONABLES.ayudante },
  { valor: 'delegado', texto: ROLES_SANCIONABLES.delegado },
];

/**
 * Equipos y canchas (solo cuerpo neutral).
 */
@Component({
  selector: 'app-equipos',
  imports: [
    UiBoton,
    UiCampo,
    UiCeldaDirective,
    UiDialogo,
    UiEscudo,
    UiEstado,
    UiListaTabla,
    UiVacio,
  ],
  styleUrl: './equipos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (temporada(); as t) {
      <section class="l-pagina f-equipos">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Equipos y canchas</h1>
            <p class="l-pagina__subtitulo">
              {{ t.nombre }} · {{ equiposActivosCount() }} equipos · {{ canchas().length }} canchas
            </p>
          </div>
        </header>

        <section class="l-pagina__seccion" aria-labelledby="equipos-titulo">
          <div class="f-equipos__seccion-encabezado">
            <h2 class="l-pagina__seccion-titulo" id="equipos-titulo">
              Equipos de la {{ t.nombre }}
            </h2>
            @if (puedeCambiarEquipos()) {
              <ui-boton
                texto="Agregar equipo"
                variante="primario"
                accionAttr="agregar-equipo"
                (pulsar)="abrirAgregarEquipo()"
              />
            }
          </div>

          <ui-lista-tabla
            etiqueta="Equipos de la temporada"
            [columnas]="columnasEquipos()"
            [filas]="filasEquipos()"
            [tieneVacio]="true"
          >
            <ng-template uiCelda="equipo" let-fila>
              @if (datosEquipo(fila); as et) {
                <span class="f-equipos__equipo">
                  <ui-escudo [equipo]="et.equipo" tamano="md" />
                  <span>{{ et.equipo.nombre }}</span>
                  @if (et.baja) {
                    <ui-estado tipo="anulada" texto="De baja" />
                  } @else if (et.estado === 'pendiente-asamblea') {
                    <ui-estado tipo="pendiente" [texto]="estadosEquipo['pendiente-asamblea']" />
                  }
                </span>
              }
            </ng-template>
            <ng-template uiCelda="acciones" let-fila>
              @if (datosEquipo(fila); as et) {
                <ui-boton
                  [texto]="'Opciones de ' + et.equipo.nombre"
                  variante="fantasma"
                  icono="mas"
                  [soloIcono]="true"
                  accionAttr="opciones-equipo"
                  [valorAttr]="et.id"
                  (pulsar)="abrirOpcionesEquipo(et)"
                />
              }
            </ng-template>
            <ui-vacio
              tabla-vacio
              icono="equipos"
              titulo="No hay equipos en la temporada"
              [texto]="puedeCambiarEquipos() ? 'Agregá los equipos que van a jugar.' : undefined"
            />
          </ui-lista-tabla>
        </section>

        <section class="l-pagina__seccion" aria-labelledby="canchas-titulo">
          <div class="f-equipos__seccion-encabezado">
            <h2 class="l-pagina__seccion-titulo" id="canchas-titulo">Canchas</h2>
            @if (puedeGestionar()) {
              <ui-boton
                texto="Agregar cancha"
                variante="secundario"
                accionAttr="agregar-cancha"
                (pulsar)="abrirEditarCancha(null)"
              />
            }
          </div>

          <ui-lista-tabla
            etiqueta="Canchas"
            [columnas]="columnasCanchas()"
            [filas]="filasCanchas()"
            [tieneVacio]="true"
          >
            <ng-template uiCelda="acciones" let-fila>
              @if (datosCancha(fila); as c) {
                <ui-boton
                  texto="Renombrar"
                  variante="fantasma"
                  accionAttr="renombrar-cancha"
                  [valorAttr]="c.id"
                  (pulsar)="abrirEditarCancha(c)"
                />
              }
            </ng-template>
            <ui-vacio
              tabla-vacio
              icono="calendario"
              titulo="Todavía no hay canchas"
              texto="Agregá las canchas donde juega la liga."
            />
          </ui-lista-tabla>
        </section>
      </section>

      <!-- Diálogo: Opciones del equipo -->
      <ui-dialogo
        [titulo]="equipoOpciones()?.equipo?.nombre ?? ''"
        [abierto]="equipoOpciones() !== null"
        (cerrar)="equipoOpcionesId.set(null)"
      >
        @if (equipoOpciones(); as et) {
          <div class="f-equipos__opciones-equipo">
            @if (et.baja; as b) {
              <p class="l-pagina__subtitulo">
                De baja desde el {{ formatearFecha(b.fecha.slice(0, 10)) }}. Motivo: {{ b.motivo }}
              </p>
            }
            <ui-boton
              texto="Editar datos del equipo"
              icono="ajustes"
              accionAttr="editar"
              [bloque]="true"
              (pulsar)="abrirEditarEquipo(et)"
            />
            <ui-boton
              texto="Sancionar al equipo"
              icono="tarjeta"
              accionAttr="sancionar"
              [bloque]="true"
              (pulsar)="abrirSancionarEquipo(et)"
            />
            <div class="f-equipos__separada">
              @if (et.baja) {
                <ui-boton
                  texto="Volver a sumar a la temporada"
                  icono="reiniciar"
                  accionAttr="reincorporar"
                  [bloque]="true"
                  (pulsar)="volverASumar(et)"
                />
              } @else {
                <ui-boton
                  texto="Dar de baja"
                  variante="peligro"
                  accionAttr="baja"
                  [bloque]="true"
                  (pulsar)="abrirBajaEquipo(et)"
                />
              }
            </div>
          </div>
        }
      </ui-dialogo>

      <!-- Diálogo: Agregar equipo -->
      <ui-dialogo
        titulo="Agregar equipo"
        [abierto]="modalAgregarEquipo()"
        (cerrar)="modalAgregarEquipo.set(false)"
      >
        <form class="ui-dialogo__form" (submit)="guardarAgregarEquipo($event)">
          @if (otros().length > 0) {
            <ui-campo
              id="eq-cual"
              etiqueta="Equipo"
              ayuda="Si ya jugó otra temporada, elegilo de la lista."
            >
              <select
                class="ui-campo__control"
                id="eq-cual"
                name="equipo_id"
                [value]="addEquipoId()"
                (change)="alCambiarEquipoExistente($event)"
              >
                <option value="" [selected]="addEquipoId() === ''">Equipo nuevo</option>
                @for (e of otros(); track e.id) {
                  <option [value]="e.id" [selected]="e.id === addEquipoId()">{{ e.nombre }}</option>
                }
              </select>
            </ui-campo>
          }

          <fieldset
            class="f-equipos__grupo"
            data-nuevo
            [hidden]="!!addEquipoId()"
            [disabled]="!!addEquipoId()"
          >
            <legend class="u-oculto-visual">Datos del equipo nuevo</legend>
            <ui-campo id="eq-nombre-add" etiqueta="Nombre">
              <input
                class="ui-campo__control"
                id="eq-nombre-add"
                name="nombre"
                required
                maxlength="40"
                autocomplete="off"
                [value]="addNombre()"
                (input)="addNombre.set(valorControl($event))"
              />
            </ui-campo>
            <ui-campo
              id="eq-iniciales-add"
              etiqueta="Iniciales"
              ayuda="Se muestran en un círculo mientras no tengamos el escudo del equipo."
            >
              <input
                class="ui-campo__control"
                id="eq-iniciales-add"
                name="iniciales"
                required
                maxlength="4"
                autocomplete="off"
                [value]="addIniciales()"
                (input)="addIniciales.set(valorControl($event))"
              />
            </ui-campo>
          </fieldset>

          <ui-campo
            id="eq-estado-add"
            [etiqueta]="'Estado en la ' + t.nombre"
            ayuda="Un equipo nuevo queda pendiente hasta que lo apruebe la asamblea."
          >
            <select
              class="ui-campo__control"
              id="eq-estado-add"
              name="estado"
              [value]="addEstado()"
              (change)="alCambiarEstadoAdd($event)"
            >
              @for (op of estadosEquipoLista; track op.valor) {
                <option [value]="op.valor" [selected]="op.valor === addEstado()">
                  {{ op.texto }}
                </option>
              }
            </select>
          </ui-campo>

          <p class="f-equipos__error" data-error role="alert">{{ errorAgregarEquipo() }}</p>

          <div class="f-equipos__form-acciones">
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalAgregarEquipo.set(false)"
            />
            <ui-boton texto="Agregar equipo" variante="primario" tipo="submit" />
          </div>
        </form>
      </ui-dialogo>

      <!-- Diálogo: Editar equipo -->
      <ui-dialogo
        [titulo]="equipoEditando() ? 'Editar ' + equipoEditando()!.equipo.nombre : ''"
        [abierto]="equipoEditando() !== null"
        (cerrar)="equipoEditandoId.set(null)"
      >
        <form class="ui-dialogo__form" (submit)="guardarEditarEquipo($event)">
          <ui-campo id="eq-nombre" etiqueta="Nombre">
            <input
              class="ui-campo__control"
              id="eq-nombre"
              name="nombre"
              required
              maxlength="40"
              autocomplete="off"
              [value]="editNombre()"
              (input)="editNombre.set(valorControl($event))"
            />
          </ui-campo>
          <ui-campo
            id="eq-iniciales"
            etiqueta="Iniciales"
            ayuda="Se muestran en un círculo mientras no tengamos el escudo del equipo."
          >
            <input
              class="ui-campo__control"
              id="eq-iniciales"
              name="iniciales"
              required
              maxlength="4"
              autocomplete="off"
              [value]="editIniciales()"
              (input)="editIniciales.set(valorControl($event))"
            />
          </ui-campo>
          <ui-campo
            id="eq-estado"
            [etiqueta]="'Estado en la ' + t.nombre"
            ayuda="Un equipo nuevo queda pendiente hasta que lo apruebe la asamblea."
          >
            <select
              class="ui-campo__control"
              id="eq-estado"
              name="estado"
              [value]="editEstado()"
              (change)="alCambiarEstadoEdit($event)"
            >
              @for (op of estadosEquipoLista; track op.valor) {
                <option [value]="op.valor" [selected]="op.valor === editEstado()">
                  {{ op.texto }}
                </option>
              }
            </select>
          </ui-campo>

          <p class="f-equipos__error" data-error role="alert">{{ errorEditarEquipo() }}</p>

          <div class="f-equipos__form-acciones">
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="equipoEditandoId.set(null)"
            />
            <ui-boton texto="Guardar equipo" variante="primario" tipo="submit" />
          </div>
        </form>
      </ui-dialogo>

      <!-- Diálogo: Dar de baja -->
      <ui-dialogo
        [titulo]="equipoBaja() ? 'Dar de baja a ' + equipoBaja()!.equipo.nombre : ''"
        [abierto]="equipoBaja() !== null"
        (cerrar)="equipoBajaId.set(null)"
      >
        <form class="ui-dialogo__form" (submit)="guardarBajaEquipo($event)">
          <p>
            Deja de participar en la {{ t.nombre }}: no puede inscribir jugadores ni recibir pases,
            y no aparece al armar partidos. Se conservan sus partidos, su lista, sus sanciones y su
            deuda.
          </p>
          @if (partidosPorJugarBaja() > 0) {
            <p>
              Tiene
              {{
                partidosPorJugarBaja() === 1
                  ? '1 partido sin jugar, que sigue'
                  : partidosPorJugarBaja() + ' partidos sin jugar, que siguen'
              }}
              en el fixture. Después quitalos o cambialos en Temporada.
            </p>
          }

          <ui-campo id="eq-motivo" etiqueta="Motivo">
            <input
              class="ui-campo__control"
              id="eq-motivo"
              name="motivo"
              required
              maxlength="120"
              autocomplete="off"
              placeholder="Por ejemplo: se retiró de la liga"
              [value]="bajaMotivo()"
              (input)="bajaMotivo.set(valorControl($event))"
            />
          </ui-campo>

          <p class="f-equipos__error" data-error role="alert">{{ errorBajaEquipo() }}</p>

          <div class="f-equipos__form-acciones">
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="equipoBajaId.set(null)"
            />
            <ui-boton texto="Dar de baja" variante="peligro" tipo="submit" />
          </div>
        </form>
      </ui-dialogo>

      <!-- Diálogo: Sancionar al equipo -->
      <ui-dialogo
        [titulo]="equipoSancionar() ? 'Sancionar a ' + equipoSancionar()!.equipo.nombre : ''"
        [abierto]="equipoSancionar() !== null"
        (cerrar)="equipoSancionarId.set(null)"
      >
        @if (equipoSancionar(); as et) {
          <form
            class="ui-dialogo__form"
            data-form="sancion"
            novalidate
            (submit)="guardarSancionEquipo($event, et)"
          >
            <fieldset class="f-equipos__opciones">
              <legend class="f-equipos__leyenda">Qué sanción</legend>
              <label class="f-equipos__opcion">
                <input
                  type="radio"
                  name="tipo"
                  value="multa"
                  [checked]="sanTipo() === 'multa'"
                  (change)="sanTipo.set('multa')"
                />
                Multa al equipo
              </label>
              <label class="f-equipos__opcion">
                <input
                  type="radio"
                  name="tipo"
                  value="persona"
                  [checked]="sanTipo() === 'persona'"
                  (change)="sanTipo.set('persona')"
                />
                Suspensión al cuerpo técnico o al delegado
              </label>
            </fieldset>

            <fieldset
              class="f-equipos__grupo"
              data-tipo="multa"
              [hidden]="sanTipo() !== 'multa'"
              [disabled]="sanTipo() !== 'multa'"
            >
              <legend class="u-oculto-visual">Multa</legend>
              <ui-campo id="mul-descripcion" etiqueta="Descripción">
                <input
                  class="ui-campo__control"
                  id="mul-descripcion"
                  name="descripcion"
                  maxlength="160"
                  autocomplete="off"
                  placeholder="Por ejemplo: el local no presentó pelotas"
                  [value]="sanDescripcion()"
                  (input)="sanDescripcion.set(valorControl($event))"
                />
              </ui-campo>
              <ui-campo
                id="mul-unidad"
                etiqueta="Unidad"
                ayuda="En UM o UR se cobra al valor del día del pago."
              >
                <select
                  class="ui-campo__control"
                  id="mul-unidad"
                  name="unidad"
                  aria-describedby="mul-unidad-ayuda"
                  [value]="sanUnidad()"
                  (change)="alCambiarUnidadSancion($event)"
                >
                  <option value="UM" [selected]="sanUnidad() === 'UM'">UM</option>
                  <option value="UR" [selected]="sanUnidad() === 'UR'">UR</option>
                  <option value="UYU" [selected]="sanUnidad() === 'UYU'">Pesos</option>
                </select>
              </ui-campo>
              <ui-campo id="mul-monto" etiqueta="Monto">
                <input
                  class="ui-campo__control"
                  id="mul-monto"
                  name="monto"
                  inputmode="decimal"
                  autocomplete="off"
                  placeholder="Por ejemplo: 2"
                  [value]="sanMonto()"
                  (input)="sanMonto.set(valorControl($event))"
                />
              </ui-campo>
            </fieldset>

            <fieldset
              class="f-equipos__grupo"
              data-tipo="persona"
              [hidden]="sanTipo() !== 'persona'"
              [disabled]="sanTipo() !== 'persona'"
            >
              <legend class="u-oculto-visual">Suspensión</legend>
              <ui-campo id="sus-nombre" etiqueta="Nombre y apellido">
                <input
                  class="ui-campo__control"
                  id="sus-nombre"
                  name="persona"
                  autocomplete="off"
                  [value]="sanPersona()"
                  (input)="sanPersona.set(valorControl($event))"
                />
              </ui-campo>
              <ui-campo id="sus-rol" etiqueta="Rol">
                <select
                  class="ui-campo__control"
                  id="sus-rol"
                  name="rol"
                  [value]="sanRol()"
                  (change)="alCambiarRolSancion($event)"
                >
                  @for (r of rolesSancionables; track r.valor) {
                    <option [value]="r.valor" [selected]="r.valor === sanRol()">
                      {{ r.texto }}
                    </option>
                  }
                </select>
              </ui-campo>
              <ui-campo id="sus-fechas" etiqueta="Fechas de suspensión">
                <input
                  class="ui-campo__control"
                  id="sus-fechas"
                  name="fechas"
                  type="number"
                  min="1"
                  max="99"
                  inputmode="numeric"
                  [value]="sanFechas()"
                  (input)="sanFechas.set(valorControl($event))"
                />
              </ui-campo>
              <ui-campo id="sus-motivo" etiqueta="Motivo">
                <input
                  class="ui-campo__control"
                  id="sus-motivo"
                  name="motivo"
                  list="equipos-motivos"
                  autocomplete="off"
                  [value]="sanMotivo()"
                  (input)="sanMotivo.set(valorControl($event))"
                />
                <datalist id="equipos-motivos">
                  @for (m of motivosFrecuentes; track m) {
                    <option [value]="m"></option>
                  }
                </datalist>
              </ui-campo>
            </fieldset>

            <ui-campo
              id="san-observaciones"
              etiqueta="Observaciones (opcional)"
              ayuda="Por ejemplo, el artículo del estatuto o del reglamento que se aplica."
            >
              <textarea
                class="ui-campo__control"
                id="san-observaciones"
                name="observaciones"
                rows="2"
                maxlength="300"
                aria-describedby="san-observaciones-ayuda"
                [value]="sanObservaciones()"
                (input)="sanObservaciones.set(valorControl($event))"
              ></textarea>
            </ui-campo>

            <p class="f-equipos__error" data-error role="alert">{{ errorSancion() }}</p>

            <div class="f-equipos__form-acciones">
              <ui-boton
                texto="Cancelar"
                variante="secundario"
                accionAttr="cerrar-dialogo"
                (pulsar)="equipoSancionarId.set(null)"
              />
              <ui-boton texto="Guardar sanción" variante="primario" tipo="submit" />
            </div>
          </form>

          @if (sancionesVigentesEquipo().length > 0) {
            <section class="f-equipos__vigentes" aria-label="Sanciones vigentes del equipo">
              <h3 class="f-equipos__leyenda">Vigentes</h3>
              <ul class="f-equipos__lista-vigentes" role="list">
                @for (x of sancionesVigentesEquipo(); track x.id) {
                  <li class="f-equipos__vigente">
                    <span>
                      {{ describirSancion(x) }}
                      <span class="l-pagina__subtitulo"
                        >· desde el {{ formatearFecha(x.fecha) }}</span
                      >
                    </span>
                    <ui-boton
                      texto="Anular"
                      variante="fantasma"
                      accionAttr="anular-sancion"
                      [valorAttr]="x.id"
                      (pulsar)="anularSancionEquipo(x)"
                    />
                  </li>
                }
              </ul>
            </section>
          }
        }
      </ui-dialogo>

      <!-- Diálogo: Agregar / Renombrar cancha -->
      <ui-dialogo
        [titulo]="canchaEditando() ? 'Renombrar ' + canchaEditando()!.nombre : 'Agregar cancha'"
        [abierto]="modalCancha()"
        (cerrar)="modalCancha.set(false)"
      >
        <form class="ui-dialogo__form" (submit)="guardarCancha($event)">
          <div data-region="nombre">
            <ui-campo
              id="can-nombre"
              etiqueta="Nombre de la cancha"
              [error]="errorCancha() || undefined"
            >
              <input
                #inputCancha
                class="ui-campo__control"
                id="can-nombre"
                name="nombre"
                required
                autocomplete="off"
                placeholder="Por ejemplo: Arsenal 3"
                [value]="canchaNombre()"
                (input)="canchaNombre.set(valorControl($event))"
              />
            </ui-campo>
          </div>
          <div class="f-equipos__form-acciones">
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalCancha.set(false)"
            />
            <ui-boton
              [texto]="canchaEditando() ? 'Guardar nombre' : 'Agregar cancha'"
              variante="primario"
              tipo="submit"
            />
          </div>
        </form>
      </ui-dialogo>
    }
  `,
})
export class EquiposComponent {
  private readonly sesion = inject(SesionService);
  private readonly dialogo = inject(DialogoService);
  private readonly toast = inject(ToastService);

  private readonly inputCanchaRef = viewChild<ElementRef<HTMLInputElement>>('inputCancha');

  protected readonly formatearFecha = formatearFecha;
  protected readonly estadosEquipo = ESTADOS_EQUIPO;
  protected readonly estadosEquipoLista = ESTADOS_EQUIPO_LISTA;
  protected readonly rolesSancionables = ROLES_SANCIONABLES_LISTA;
  protected readonly motivosFrecuentes = MOTIVOS_FRECUENTES;

  private readonly hoy = signal(hoyIso());
  protected readonly temporada = signal<Temporada | null>(null);
  private readonly soloConsulta = signal(false);
  private readonly equipos = signal<EquipoEnTemporada[]>([]);
  protected readonly otros = signal<Equipo[]>([]);
  private readonly usuarios = signal<Usuario[]>([]);
  protected readonly canchas = signal<Cancha[]>([]);
  private readonly activos = signal<Map<string, number>>(new Map());
  private readonly delEquipo = signal<Sancion[]>([]);
  private readonly ctx = signal<ContextoTemporada | null>(null);

  protected readonly puedeGestionar = computed(() =>
    puede(this.sesion.usuario(), 'gestionar:equipos'),
  );
  protected readonly puedeCambiarEquipos = computed(
    () => this.puedeGestionar() && !this.soloConsulta(),
  );

  protected readonly equiposActivosCount = computed(
    () => this.equipos().filter((et) => !et.baja).length,
  );

  protected readonly columnasEquipos = computed<ColumnaTabla[]>(() => [
    { clave: 'equipo', titulo: 'Equipo', principal: true },
    { clave: 'delegados', titulo: 'Delegados' },
    { clave: 'inscriptos', titulo: 'Inscriptos', numerica: true },
    ...(this.puedeCambiarEquipos() ? [{ clave: 'acciones', titulo: 'Acciones', fin: true }] : []),
  ]);

  protected readonly filasEquipos = computed<FilaTabla[]>(() => {
    const listaUsuarios = this.usuarios();
    const mapaActivos = this.activos();
    return this.equipos().map((et) => {
      const delegados = listaUsuarios.filter((u) => u.equipo_id === et.equipo_id);
      return {
        id: et.id,
        datos: et,
        celdas: {
          equipo: et.equipo.nombre,
          delegados: delegados.length ? delegados.map((u) => u.nombre).join(', ') : 'Sin delegado',
          inscriptos: mapaActivos.get(et.id) ?? 0,
          acciones: '',
        },
      };
    });
  });

  protected readonly columnasCanchas = computed<ColumnaTabla[]>(() => [
    { clave: 'nombre', titulo: 'Cancha', principal: true },
    ...(this.puedeGestionar() ? [{ clave: 'acciones', titulo: 'Acciones', fin: true }] : []),
  ]);

  protected readonly filasCanchas = computed<FilaTabla[]>(() =>
    this.canchas().map((c) => ({
      id: c.id,
      datos: c,
      celdas: {
        nombre: c.nombre,
        acciones: '',
      },
    })),
  );

  // Modal: Opciones de equipo
  protected readonly equipoOpcionesId = signal<string | null>(null);
  protected readonly equipoOpciones = computed<EquipoEnTemporada | null>(
    () => this.equipos().find((e) => e.id === this.equipoOpcionesId()) ?? null,
  );

  // Modal: Agregar equipo
  protected readonly modalAgregarEquipo = signal(false);
  protected readonly addEquipoId = signal('');
  protected readonly addNombre = signal('');
  protected readonly addIniciales = signal('');
  protected readonly addEstado = signal<EstadoEquipoTemporada>('pendiente-asamblea');
  protected readonly errorAgregarEquipo = signal('');

  // Modal: Editar equipo
  protected readonly equipoEditandoId = signal<string | null>(null);
  protected readonly equipoEditando = computed<EquipoEnTemporada | null>(
    () => this.equipos().find((e) => e.id === this.equipoEditandoId()) ?? null,
  );
  protected readonly editNombre = signal('');
  protected readonly editIniciales = signal('');
  protected readonly editEstado = signal<EstadoEquipoTemporada>('activo');
  protected readonly errorEditarEquipo = signal('');

  // Modal: Baja equipo
  protected readonly equipoBajaId = signal<string | null>(null);
  protected readonly equipoBaja = computed<EquipoEnTemporada | null>(
    () => this.equipos().find((e) => e.id === this.equipoBajaId()) ?? null,
  );
  protected readonly bajaMotivo = signal('');
  protected readonly errorBajaEquipo = signal('');
  protected readonly partidosPorJugarBaja = computed(() => {
    const et = this.equipoBaja();
    const contexto = this.ctx();
    if (!et || !contexto) return 0;
    return (contexto.partidosPorEquipo.get(et.id) ?? []).filter((p) => p.estado !== 'jugado')
      .length;
  });

  // Modal: Sancionar equipo
  protected readonly equipoSancionarId = signal<string | null>(null);
  protected readonly equipoSancionar = computed<EquipoEnTemporada | null>(
    () => this.equipos().find((e) => e.id === this.equipoSancionarId()) ?? null,
  );
  protected readonly sanTipo = signal<'multa' | 'persona'>('multa');
  protected readonly sanDescripcion = signal('');
  protected readonly sanUnidad = signal<Unidad>('UM');
  protected readonly sanMonto = signal('');
  protected readonly sanPersona = signal('');
  protected readonly sanRol = signal<PersonaSancionada['rol']>('tecnico');
  protected readonly sanFechas = signal('1');
  protected readonly sanMotivo = signal('');
  protected readonly sanObservaciones = signal('');
  protected readonly errorSancion = signal('');

  protected readonly sancionesVigentesEquipo = computed<Sancion[]>(() => {
    const et = this.equipoSancionar();
    const contexto = this.ctx();
    if (!et || !contexto) return [];
    const hoy = this.hoy();
    const partidosEquipo = contexto.partidosPorEquipo.get(et.id) ?? [];
    return this.delEquipo().filter(
      (x) =>
        x.equipo_temporada_id === et.id &&
        (x.tipo === 'multa' || x.fecha >= hoy || fechasPendientes(x, partidosEquipo, hoy) > 0),
    );
  });

  // Modal: Cancha
  protected readonly modalCancha = signal(false);
  protected readonly canchaEditando = signal<Cancha | null>(null);
  protected readonly canchaNombre = signal('');
  protected readonly errorCancha = signal('');

  private cargaId = 0;

  constructor() {
    effect(() => {
      const usr = this.sesion.usuario();
      temporadaVistaSignal();
      versionDatosSignal();
      if (!usr) return;
      void this.cargar();
    });
  }

  private async cargar(): Promise<void> {
    const esta = ++this.cargaId;
    const hoy = hoyIso();
    this.hoy.set(hoy);
    const { temporada, soloConsulta } = await temporadaEnVista(hoy);
    if (esta !== this.cargaId) return;

    const [participan, todos, listaUsuarios, listaCanchas, contexto, sanciones] = await Promise.all([
      equiposDeTemporada(temporada.id),
      listarEquipos(),
      listarUsuarios(),
      listarCanchas(),
      contextoTemporada(temporada.id),
      sancionesDeTemporada(temporada.id),
    ]);
    if (esta !== this.cargaId) return;

    const equiposOrdenados = [...participan].sort((a, b) => Number(!!a.baja) - Number(!!b.baja));
    const otrosEquipos = todos.filter((e) => !participan.some((et) => et.equipo_id === e.id));
    const mapaActivos = new Map<string, number>();
    for (const i of contexto.inscripciones) {
      if (i.anulacion || (i.baja && i.baja.fecha <= hoy)) continue;
      mapaActivos.set(i.equipo_temporada_id, (mapaActivos.get(i.equipo_temporada_id) ?? 0) + 1);
    }
    const sancionesEquipo = sanciones.filter((x) => !x.jugador_id && !x.anulacion);

    this.temporada.set(temporada);
    this.soloConsulta.set(soloConsulta);
    this.equipos.set(equiposOrdenados);
    this.otros.set(otrosEquipos);
    this.usuarios.set(listaUsuarios);
    this.canchas.set(listaCanchas);
    this.activos.set(mapaActivos);
    this.delEquipo.set(sancionesEquipo);
    this.ctx.set(contexto);
  }

  protected datosEquipo(fila: FilaTabla): EquipoEnTemporada | null {
    return (fila.datos as EquipoEnTemporada | undefined) ?? null;
  }

  protected datosCancha(fila: FilaTabla): Cancha | null {
    return (fila.datos as Cancha | undefined) ?? null;
  }

  protected valorControl(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }

  // ---------- Opciones de equipo ----------

  protected abrirOpcionesEquipo(et: EquipoEnTemporada): void {
    if (!this.puedeCambiarEquipos()) return;
    this.equipoOpcionesId.set(et.id);
  }

  // ---------- Agregar equipo ----------

  protected abrirAgregarEquipo(): void {
    if (!this.puedeCambiarEquipos()) return;
    this.addEquipoId.set('');
    this.addNombre.set('');
    this.addIniciales.set('');
    this.addEstado.set('pendiente-asamblea');
    this.errorAgregarEquipo.set('');
    this.modalAgregarEquipo.set(true);
  }

  protected alCambiarEquipoExistente(evento: Event): void {
    const id = this.valorControl(evento);
    this.addEquipoId.set(id);
    this.addEstado.set(id ? 'activo' : 'pendiente-asamblea');
  }

  protected alCambiarEstadoAdd(evento: Event): void {
    this.addEstado.set(this.valorControl(evento) as EstadoEquipoTemporada);
  }

  protected async guardarAgregarEquipo(evento: Event): Promise<void> {
    evento.preventDefault();
    const t = this.temporada();
    if (!t) return;
    let equipo = this.otros().find((e) => e.id === this.addEquipoId());
    if (!equipo) {
      const resultado = await guardarEquipo({
        nombre: this.addNombre(),
        iniciales: this.addIniciales(),
      });
      if (!resultado.ok) {
        this.errorAgregarEquipo.set(resultado.errores.map((e) => e.texto).join(' '));
        return;
      }
      equipo = resultado.equipo;
    }
    await sumarEquipoATemporada(equipo.id, t.id, this.addEstado());
    this.modalAgregarEquipo.set(false);
    this.toast.mostrar(`Agregaste a ${equipo.nombre} a la ${t.nombre}.`);
  }

  // ---------- Editar equipo ----------

  protected abrirEditarEquipo(et: EquipoEnTemporada): void {
    this.equipoOpcionesId.set(null);
    this.editNombre.set(et.equipo.nombre);
    this.editIniciales.set(et.equipo.iniciales);
    this.editEstado.set(et.estado);
    this.errorEditarEquipo.set('');
    this.equipoEditandoId.set(et.id);
  }

  protected alCambiarEstadoEdit(evento: Event): void {
    this.editEstado.set(this.valorControl(evento) as EstadoEquipoTemporada);
  }

  protected async guardarEditarEquipo(evento: Event): Promise<void> {
    evento.preventDefault();
    const et = this.equipoEditando();
    if (!et) return;
    const resultado = await guardarEquipo({
      id: et.equipo_id,
      nombre: this.editNombre(),
      iniciales: this.editIniciales(),
    });
    if (!resultado.ok) {
      this.errorEditarEquipo.set(resultado.errores.map((e) => e.texto).join(' '));
      return;
    }
    await actualizarEquipoTemporada(et.id, { estado: this.editEstado() });
    this.equipoEditandoId.set(null);
    this.toast.mostrar(`Guardaste los datos de ${resultado.equipo.nombre}.`);
  }

  // ---------- Dar de baja / Reincorporar ----------

  protected abrirBajaEquipo(et: EquipoEnTemporada): void {
    this.equipoOpcionesId.set(null);
    this.bajaMotivo.set('');
    this.errorBajaEquipo.set('');
    this.equipoBajaId.set(et.id);
  }

  protected async guardarBajaEquipo(evento: Event): Promise<void> {
    evento.preventDefault();
    const et = this.equipoBaja();
    const t = this.temporada();
    const usuario = this.sesion.usuario();
    if (!et || !t || !usuario) return;
    const motivo = this.bajaMotivo().trim();
    if (!motivo) {
      this.errorBajaEquipo.set('Escribí el motivo de la baja.');
      return;
    }
    await darDeBajaEquipo(et.id, { motivo, responsable: usuario.id });
    this.equipoBajaId.set(null);
    this.toast.mostrar(`${et.equipo.nombre} quedó de baja en la ${t.nombre}.`);
  }

  protected async volverASumar(et: EquipoEnTemporada): Promise<void> {
    const t = this.temporada();
    if (!t) return;
    this.equipoOpcionesId.set(null);
    await reincorporarEquipo(et.id);
    this.toast.mostrar(`${et.equipo.nombre} vuelve a participar en la ${t.nombre}.`);
  }

  // ---------- Sancionar equipo ----------

  protected abrirSancionarEquipo(et: EquipoEnTemporada): void {
    this.equipoOpcionesId.set(null);
    this.sanTipo.set('multa');
    this.sanDescripcion.set('');
    this.sanUnidad.set('UM');
    this.sanMonto.set('');
    this.sanPersona.set('');
    this.sanRol.set('tecnico');
    this.sanFechas.set('1');
    this.sanMotivo.set('');
    this.sanObservaciones.set('');
    this.errorSancion.set('');
    this.equipoSancionarId.set(et.id);
  }

  protected alCambiarUnidadSancion(evento: Event): void {
    this.sanUnidad.set((this.valorControl(evento) as Unidad) || 'UYU');
  }

  protected alCambiarRolSancion(evento: Event): void {
    this.sanRol.set((this.valorControl(evento) as PersonaSancionada['rol']) || 'tecnico');
  }

  protected describirSancion(x: Sancion): string {
    return (
      (x.tipo === 'multa'
        ? `Multa de ${formatearImporte(x.monto, x.unidad)}${x.motivo ? `: ${x.motivo}` : ''}`
        : `${x.persona?.nombre ?? ''} (${ROLES_SANCIONABLES[x.persona?.rol ?? 'tecnico']}): ${x.fechas} ${x.fechas === 1 ? 'fecha' : 'fechas'}`) +
      (x.articulo ? ` (art. ${x.articulo})` : '') +
      (x.observaciones ? ` · ${x.observaciones}` : '')
    );
  }

  protected async guardarSancionEquipo(evento: Event, et: EquipoEnTemporada): Promise<void> {
    evento.preventDefault();
    const t = this.temporada();
    if (!t) return;
    const observaciones = this.sanObservaciones().trim();
    const base = {
      temporada_id: t.id,
      jugador_id: null,
      inscripcion_id: null,
      equipo_temporada_id: et.id,
      partido_id: null,
      fecha: this.hoy(),
      observaciones,
      articulo: null,
      fallo_el: null,
      anulacion: null,
    };

    if (this.sanTipo() === 'multa') {
      const motivo = this.sanDescripcion().trim();
      const monto = parsearMonto(this.sanMonto()) ?? 0;
      const unidad = this.sanUnidad();
      if (!motivo) {
        this.errorSancion.set('Escribí la descripción de la multa.');
        return;
      }
      if (!monto || monto <= 0) {
        this.errorSancion.set('Escribí el monto, por ejemplo 2.');
        return;
      }
      await crearSancion({
        ...base,
        tipo: 'multa',
        origen: 'manual',
        persona: null,
        fechas: 0,
        monto,
        unidad,
        motivo,
      });
      this.equipoSancionarId.set(null);
      this.toast.mostrar(
        `Multa guardada: ${et.equipo.nombre} debe ${formatearImporte(monto, unidad)}. Se cobra en Pagos.`,
      );
    } else {
      const nombre = this.sanPersona().trim();
      const fechas = Number(this.sanFechas());
      if (!nombre) {
        this.errorSancion.set('Escribí el nombre y el apellido.');
        return;
      }
      if (!Number.isInteger(fechas) || fechas < 1) {
        this.errorSancion.set('Escribí cuántas fechas, por ejemplo 2.');
        return;
      }
      const rol = this.sanRol();
      await crearSancion({
        ...base,
        tipo: 'suspension',
        origen: 'manual',
        persona: { nombre, rol },
        fechas,
        monto: 0,
        motivo: this.sanMotivo().trim() || null,
      });
      this.equipoSancionarId.set(null);
      this.toast.mostrar(
        `Suspensión guardada: ${nombre}, ${fechas} ${fechas === 1 ? 'fecha' : 'fechas'}.`,
      );
    }
  }

  protected async anularSancionEquipo(x: Sancion): Promise<void> {
    const usuario = this.sesion.usuario();
    if (!usuario) return;
    const ok = await this.dialogo.confirmar({
      titulo: '¿Anular la sanción?',
      texto: `${this.describirSancion(x)}. Queda en el historial como anulada${
        x.tipo === 'multa' ? ' y se anula lo que debía' : ''
      }.`,
      textoConfirmar: 'Anular sanción',
      peligro: true,
    });
    if (!ok) return;
    await anularSancion(x.id, {
      motivo: 'Anulada por el cuerpo neutral desde Equipos',
      responsable: usuario.id,
    });
    this.equipoSancionarId.set(null);
    this.toast.mostrar('La sanción quedó anulada.');
  }

  // ---------- Canchas ----------

  protected abrirEditarCancha(cancha: Cancha | null): void {
    if (!this.puedeGestionar()) return;
    this.canchaEditando.set(cancha);
    this.canchaNombre.set(cancha?.nombre ?? '');
    this.errorCancha.set('');
    this.modalCancha.set(true);
  }

  protected async guardarCancha(evento: Event): Promise<void> {
    evento.preventDefault();
    const nombre = this.canchaNombre().trim();
    if (!nombre) return;
    const cancha = this.canchaEditando();
    const repetida = this.canchas().some(
      (c) => c.id !== cancha?.id && c.nombre.toLowerCase() === nombre.toLowerCase(),
    );
    if (repetida) {
      this.errorCancha.set(`Ya hay una cancha que se llama "${nombre}". Usá otro nombre.`);
      this.inputCanchaRef()?.nativeElement.focus();
      return;
    }
    if (cancha) await renombrarCancha(cancha.id, nombre);
    else await crearCancha(nombre);
    this.modalCancha.set(false);
    this.toast.mostrar(
      cancha ? `La cancha ahora se llama ${nombre}.` : `Agregaste la cancha ${nombre}.`,
    );
  }
}
