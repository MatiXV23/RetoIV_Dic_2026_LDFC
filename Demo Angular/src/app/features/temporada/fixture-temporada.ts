import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { versionDatosSignal } from '../../core/data/almacen';
import { listarCanchas } from '../../core/data/canchas';
import { equiposDeTemporada, type EquipoEnTemporada } from '../../core/data/equipos';
import {
  guardarFecha,
  guardarPartido,
  guardarRueda,
  partidosConLegajo,
  quitarDelFixture,
} from '../../core/data/fixture';
import { listarFechas, partidosDeFechas } from '../../core/data/partidos';
import { listarTorneos } from '../../core/data/temporadas';
import { fechaSugerida, impedimentoParaQuitar } from '../../core/domain/armado-fixture';
import type { Cancha, Fecha, Motivo, Partido, TipoTorneo, Torneo } from '../../core/domain/modelos';
import { HORARIO_DESDE, HORARIO_HASTA } from '../../core/domain/programacion';
import { formatearFechaCorta } from '../../core/formato';
import {
  DialogoService,
  ToastService,
  UiAlerta,
  UiBoton,
  UiCampo,
  UiDialogo,
  UiEstado,
  UiListaPartidos,
  UiPartido,
  UiPlegable,
  UiSegmentos,
  UiVacio,
  type EquipoEscudo,
  type OpcionSegmento,
} from '../../shared/ui';

/** Clave de las secciones plegadas de parámetros (montos y reglas), que no son fechas. */
export const PARAMETROS = 'parametros';

const TIPOS: Record<TipoTorneo, string> = {
  rueda: 'Suma en la tabla de la temporada',
  liguilla: 'Va aparte: tiene su tabla y sus tarjetas (Liguilla)',
};

const TIPOS_LISTA: { valor: TipoTorneo; texto: string }[] = [
  { valor: 'rueda', texto: TIPOS.rueda },
  { valor: 'liguilla', texto: TIPOS.liguilla },
];

function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

/**
 * Temporada -> ruedas, fechas y partidos: se cargan, se cambian y se quitan a mano.
 * Se monta sobre `<section class="l-pagina__seccion" appFixtureTemporada>` para preservar
 * la jerarquía DOM directa de `.f-temporada > .l-pagina__seccion`.
 */
@Component({
  selector: 'section[appFixtureTemporada]',
  imports: [
    UiAlerta,
    UiBoton,
    UiCampo,
    UiDialogo,
    UiEstado,
    UiListaPartidos,
    UiPartido,
    UiPlegable,
    UiSegmentos,
    UiVacio,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="f-temporada__seccion-encabezado">
      <h2 class="l-pagina__seccion-titulo" id="temporada-fixture">Ruedas, fechas y partidos</h2>
      @if (editable()) {
        <ui-boton
          texto="Agregar rueda"
          accionAttr="agregar-rueda"
          (pulsar)="abrirFormularioRueda(null)"
        />
      }
    </div>

    @if (ruedaActual(); as rueda) {
      <ui-segmentos
        etiqueta="Rueda"
        accionAttr="ver-rueda"
        [elegido]="ruedaId()"
        [opciones]="opcionesRueda()"
        (elegidoChange)="ruedaId.set($event)"
      />

      <div class="f-temporada__rueda">
        <div class="f-temporada__seccion-encabezado">
          <p class="l-pagina__subtitulo">
            {{ plural(fechasRuedaActual().length, 'fecha', 'fechas') }} ·
            {{ plural(partidosRuedaActual().length, 'partido', 'partidos') }} ·
            {{ descripcionTipo(rueda.tipo) }}
          </p>
          @if (editable()) {
            <div class="f-temporada__acciones">
              <ui-boton
                [texto]="'Editar ' + rueda.nombre"
                variante="fantasma"
                accionAttr="editar-rueda"
                [valorAttr]="rueda.id"
                (pulsar)="abrirFormularioRueda(rueda)"
              />
              @if (fechasRuedaActual().length > 0) {
                <ui-boton
                  texto="Agregar fecha"
                  accionAttr="agregar-fecha"
                  [valorAttr]="rueda.id"
                  (pulsar)="abrirFormularioFecha(rueda.id, null)"
                />
              }
            </div>
          }
        </div>

        @if (fechasRuedaActual().length > 0) {
          <div class="f-temporada__fechas">
            @for (f of fechasRuedaActual(); track f.id) {
              @let partidosFecha = partidosDeFecha(f.id);
              <ui-plegable
                [clave]="f.id"
                [titulo]="'Fecha ' + f.numero"
                [detalle]="f.dia ? formatearFechaCorta(f.dia) : 'Día a definir'"
                [abierto]="estaAbierta(f.id)"
                (toggleAbierto)="alPlegarFecha(f.id, $event)"
              >
                <span plegable-fin>{{
                  partidosFecha.length
                    ? plural(partidosFecha.length, 'partido', 'partidos')
                    : 'Sin partidos'
                }}</span>

                @if (partidosFecha.length > 0) {
                  <ui-lista-partidos>
                    @for (p of partidosFecha; track p.id) {
                      <ui-partido
                        [local]="equipoDe(p.local_id)"
                        [visitante]="equipoDe(p.visitante_id)"
                        [centro]="centroPartido(p)"
                        [esResultado]="p.estado === 'jugado'"
                        [detalle]="detallePartidoTexto(p, f)"
                        [conAccion]="puedeEditarPartido(p)"
                      >
                        @if (p.estado === 'suspendido') {
                          <ui-estado partido-detalle tipo="anulada" texto="Suspendido" />
                        } @else if (p.estado === 'sin-programar') {
                          <ui-estado partido-detalle tipo="pendiente" texto="Sin programar" />
                        }

                        @if (puedeEditarPartido(p)) {
                          <ui-boton
                            partido-accion
                            [texto]="'Editar ' + crucePartido(p)"
                            variante="fantasma"
                            icono="mas"
                            [soloIcono]="true"
                            accionAttr="editar-partido"
                            [valorAttr]="p.id"
                            (pulsar)="abrirFormularioPartido(f, p)"
                          />
                        }
                      </ui-partido>
                    }
                  </ui-lista-partidos>
                }

                @if (editable()) {
                  <div class="f-temporada__acciones f-temporada__acciones--fecha">
                    <ui-boton
                      texto="Editar fecha"
                      variante="fantasma"
                      accionAttr="editar-fecha"
                      [valorAttr]="f.id"
                      (pulsar)="abrirFormularioFecha(f.torneo_id, f)"
                    />
                    <ui-boton
                      texto="Agregar partido"
                      accionAttr="agregar-partido"
                      [valorAttr]="f.id"
                      (pulsar)="abrirFormularioPartido(f, null)"
                    />
                  </div>
                }
              </ui-plegable>
            }
          </div>
        } @else {
          <ui-vacio
            icono="calendario"
            [titulo]="rueda.nombre + ' todavía no tiene fechas'"
            [texto]="editable() ? 'Agregá cada fecha con sus partidos.' : undefined"
          >
            @if (editable()) {
              <div class="f-temporada__acciones">
                <ui-boton
                  texto="Agregar fecha"
                  accionAttr="agregar-fecha"
                  [valorAttr]="rueda.id"
                  (pulsar)="abrirFormularioFecha(rueda.id, null)"
                />
              </div>
            }
          </ui-vacio>
        }
      </div>
    } @else {
      <ui-vacio
        icono="calendario"
        titulo="La temporada todavía no tiene ruedas"
        [texto]="
          editable()
            ? 'Agregá la primera, por ejemplo Apertura. Después le cargás las fechas y los partidos.'
            : undefined
        "
      />
    }

    <!-- Diálogo: Rueda -->
    <ui-dialogo
      [titulo]="ruedaEditando() ? 'Editar ' + ruedaEditando()!.nombre : 'Agregar rueda'"
      [abierto]="modalRueda()"
      (cerrar)="modalRueda.set(false)"
    >
      <form class="ui-dialogo__form f-temporada__form" novalidate (submit)="guardarFormRueda($event)">
        <div class="f-temporada__errores" aria-live="assertive">
          @if (erroresRueda().length > 0) {
            <ui-alerta
              tono="peligro"
              [titulo]="erroresRueda().length === 1 ? 'Revisá este dato' : 'Revisá estos datos'"
            >
              <ul class="f-temporada__lista-errores">
                @for (e of erroresRueda(); track e.codigo + '-' + $index) {
                  <li>{{ e.texto }}</li>
                }
              </ul>
            </ui-alerta>
          }
        </div>

        <ui-campo id="rueda-nombre" etiqueta="Nombre">
          <input
            class="ui-campo__control"
            id="rueda-nombre"
            name="nombre"
            list="rueda-nombres"
            maxlength="30"
            autocomplete="off"
            required
            [value]="formRuedaNombre()"
            (input)="formRuedaNombre.set(valorControl($event))"
          />
          <datalist id="rueda-nombres">
            <option value="Apertura"></option>
            <option value="Clausura"></option>
            <option value="Liguilla"></option>
          </datalist>
        </ui-campo>

        <ui-campo id="rueda-tipo" etiqueta="Cómo cuenta">
          <select
            class="ui-campo__control"
            id="rueda-tipo"
            name="tipo"
            [value]="formRuedaTipo()"
            (change)="alCambiarTipoRueda($event)"
          >
            @for (op of tiposLista; track op.valor) {
              <option [value]="op.valor" [selected]="op.valor === formRuedaTipo()">
                {{ op.texto }}
              </option>
            }
          </select>
        </ui-campo>

        @if (cantidadOrdenRueda().length > 1) {
          <ui-campo id="rueda-orden" etiqueta="Lugar en la temporada">
            <select
              class="ui-campo__control"
              id="rueda-orden"
              name="orden"
              [value]="formRuedaOrden()"
              (change)="formRuedaOrden.set(Number(valorControl($event)))"
            >
              @for (n of cantidadOrdenRueda(); track n) {
                <option [value]="n" [selected]="n === formRuedaOrden()">{{ n }}.º</option>
              }
            </select>
          </ui-campo>
        }

        <div class="ui-dialogo__acciones">
          <ui-boton
            texto="Cancelar"
            variante="secundario"
            accionAttr="cerrar-dialogo"
            (pulsar)="modalRueda.set(false)"
          />
          <ui-boton
            [texto]="ruedaEditando() ? 'Guardar rueda' : 'Agregar rueda'"
            variante="primario"
            tipo="submit"
          />
        </div>

        @if (ruedaEditando(); as t) {
          <div class="f-temporada__quitar">
            @if (impedimentoRuedaEditando(); as imp) {
              <p class="l-pagina__subtitulo">No se puede quitar. {{ imp.texto }}</p>
            } @else {
              <ui-boton
                texto="Quitar rueda"
                variante="peligro"
                accionAttr="quitar"
                (pulsar)="quitarRueda(t)"
              />
            }
          </div>
        }
      </form>
    </ui-dialogo>

    <!-- Diálogo: Fecha -->
    <ui-dialogo
      [titulo]="fechaEditando() ? 'Editar la fecha ' + fechaEditando()!.numero : 'Agregar fecha'"
      [abierto]="modalFecha()"
      (cerrar)="modalFecha.set(false)"
    >
      <form class="ui-dialogo__form f-temporada__form" novalidate (submit)="guardarFormFecha($event)">
        <div class="f-temporada__errores" aria-live="assertive">
          @if (erroresFecha().length > 0) {
            <ui-alerta
              tono="peligro"
              [titulo]="erroresFecha().length === 1 ? 'Revisá este dato' : 'Revisá estos datos'"
            >
              <ul class="f-temporada__lista-errores">
                @for (e of erroresFecha(); track e.codigo + '-' + $index) {
                  <li>{{ e.texto }}</li>
                }
              </ul>
            </ui-alerta>
          }
        </div>

        <ui-campo id="fecha-numero" etiqueta="Número de fecha">
          <input
            class="ui-campo__control"
            id="fecha-numero"
            name="numero"
            type="number"
            min="1"
            step="1"
            inputmode="numeric"
            required
            [value]="formFechaNumero()"
            (input)="formFechaNumero.set(valorControl($event))"
          />
        </ui-campo>

        <ui-campo
          id="fecha-dia"
          etiqueta="Día previsto"
          ayuda="Dejalo vacío si todavía no se sabe."
        >
          <input
            class="ui-campo__control"
            id="fecha-dia"
            name="dia"
            type="date"
            [value]="formFechaDia()"
            (input)="formFechaDia.set(valorControl($event))"
          />
        </ui-campo>

        <div class="ui-dialogo__acciones">
          <ui-boton
            texto="Cancelar"
            variante="secundario"
            accionAttr="cerrar-dialogo"
            (pulsar)="modalFecha.set(false)"
          />
          <ui-boton
            [texto]="fechaEditando() ? 'Guardar fecha' : 'Agregar fecha'"
            variante="primario"
            tipo="submit"
          />
        </div>

        @if (fechaEditando(); as f) {
          <div class="f-temporada__quitar">
            @if (impedimentoFechaEditando(); as imp) {
              <p class="l-pagina__subtitulo">No se puede quitar. {{ imp.texto }}</p>
            } @else {
              <ui-boton
                texto="Quitar fecha"
                variante="peligro"
                accionAttr="quitar"
                (pulsar)="quitarFecha(f)"
              />
            }
          </div>
        }
      </form>
    </ui-dialogo>

    <!-- Diálogo: Partido -->
    <ui-dialogo
      [titulo]="
        partidoEditando()
          ? 'Editar partido'
          : 'Agregar partido a la fecha ' + (fechaDePartido()?.numero ?? '')
      "
      [abierto]="modalPartido()"
      (cerrar)="modalPartido.set(false)"
    >
      <form
        class="ui-dialogo__form f-temporada__form"
        novalidate
        (submit)="guardarFormPartido($event)"
      >
        <div class="f-temporada__errores" aria-live="assertive">
          @if (erroresPartido().length > 0) {
            <ui-alerta
              tono="peligro"
              [titulo]="erroresPartido().length === 1 ? 'Revisá este dato' : 'Revisá estos datos'"
            >
              <ul class="f-temporada__lista-errores">
                @for (e of erroresPartido(); track e.codigo + '-' + $index) {
                  <li>{{ e.texto }}</li>
                }
              </ul>
            </ui-alerta>
          }
        </div>

        <ui-campo id="partido-local_id" etiqueta="Local">
          <select
            class="ui-campo__control"
            id="partido-local_id"
            name="local_id"
            required
            [value]="formPartidoLocal()"
            (change)="formPartidoLocal.set(valorControl($event))"
          >
            <option value="" [selected]="formPartidoLocal() === ''">Elegí un equipo</option>
            @for (et of equiposLibresPartido(); track et.id) {
              <option [value]="et.id" [selected]="et.id === formPartidoLocal()">
                {{ et.equipo.nombre }}
              </option>
            }
          </select>
        </ui-campo>

        <ui-campo id="partido-visitante_id" etiqueta="Visitante">
          <select
            class="ui-campo__control"
            id="partido-visitante_id"
            name="visitante_id"
            required
            [value]="formPartidoVisitante()"
            (change)="formPartidoVisitante.set(valorControl($event))"
          >
            <option value="" [selected]="formPartidoVisitante() === ''">Elegí un equipo</option>
            @for (et of equiposLibresPartido(); track et.id) {
              <option [value]="et.id" [selected]="et.id === formPartidoVisitante()">
                {{ et.equipo.nombre }}
              </option>
            }
          </select>
        </ui-campo>

        <ui-campo
          id="partido-canchaId"
          etiqueta="Cancha"
          ayuda="Sin cancha, el partido queda sin programar. Después lo podés programar acá o desde el fixture."
        >
          <select
            class="ui-campo__control"
            id="partido-canchaId"
            name="cancha_id"
            [value]="formPartidoCancha()"
            (change)="formPartidoCancha.set(valorControl($event))"
          >
            <option value="" [selected]="formPartidoCancha() === ''">Sin programar</option>
            @for (c of canchas(); track c.id) {
              <option [value]="c.id" [selected]="c.id === formPartidoCancha()">
                {{ c.nombre }}
              </option>
            }
          </select>
        </ui-campo>

        <fieldset class="f-temporada__grupo" data-con-cancha [hidden]="!formPartidoCancha()">
          <legend class="u-oculto-visual">Día y hora</legend>
          <ui-campo id="partido-dia" etiqueta="Día">
            <input
              class="ui-campo__control"
              id="partido-dia"
              name="dia"
              type="date"
              [value]="formPartidoDia()"
              (input)="formPartidoDia.set(valorControl($event))"
            />
          </ui-campo>
          <ui-campo id="partido-hora_inicio" etiqueta="Hora">
            <input
              class="ui-campo__control"
              id="partido-hora_inicio"
              name="hora_inicio"
              type="time"
              [min]="horarioDesde"
              [max]="horarioHasta"
              [value]="formPartidoHora()"
              (input)="formPartidoHora.set(valorControl($event))"
            />
          </ui-campo>
        </fieldset>

        <div class="ui-dialogo__acciones">
          @if (puedeCargarOtroPartido()) {
            <ui-boton
              texto="Agregar y cargar otro"
              variante="secundario"
              tipo="submit"
              accionAttr="guardar-y-otro"
            />
          } @else {
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalPartido.set(false)"
            />
          }
          <ui-boton
            [texto]="partidoEditando() ? 'Guardar partido' : 'Agregar partido'"
            variante="primario"
            tipo="submit"
          />
        </div>

        @if (partidoEditando(); as p) {
          <div class="f-temporada__quitar">
            @if (impedimentoPartidoEditando(); as imp) {
              <p class="l-pagina__subtitulo">No se puede quitar. {{ imp.texto }}</p>
            } @else {
              <ui-boton
                texto="Quitar partido"
                variante="peligro"
                accionAttr="quitar"
                (pulsar)="quitarPartido(p)"
              />
            }
          </div>
        }
      </form>
    </ui-dialogo>
  `,
})
export class FixtureTemporadaComponent {
  private readonly dialogo = inject(DialogoService);
  private readonly toast = inject(ToastService);

  readonly temporadaId = input.required<string>();
  readonly editable = input.required<boolean>();
  readonly usuarioId = input.required<string>();

  protected readonly Number = Number;
  protected readonly formatearFechaCorta = formatearFechaCorta;
  protected readonly plural = plural;
  protected readonly tiposLista = TIPOS_LISTA;
  protected readonly horarioDesde = HORARIO_DESDE;
  protected readonly horarioHasta = HORARIO_HASTA;

  private readonly torneos = signal<Torneo[]>([]);
  private readonly fechas = signal<Fecha[]>([]);
  private readonly partidos = signal<Partido[]>([]);
  private readonly equipos = signal<EquipoEnTemporada[]>([]);
  protected readonly canchas = signal<Cancha[]>([]);
  private readonly conLegajo = signal<Set<string>>(new Set());

  protected readonly ruedaId = signal('');
  private readonly abiertas = signal<Set<string>>(new Set());

  // Modal: Rueda
  protected readonly modalRueda = signal(false);
  protected readonly ruedaEditando = signal<Torneo | null>(null);
  protected readonly formRuedaNombre = signal('');
  protected readonly formRuedaTipo = signal<TipoTorneo>('rueda');
  protected readonly formRuedaOrden = signal(1);
  protected readonly erroresRueda = signal<Motivo[]>([]);

  // Modal: Fecha
  protected readonly modalFecha = signal(false);
  private readonly fechaTorneoId = signal('');
  protected readonly fechaEditando = signal<Fecha | null>(null);
  protected readonly formFechaNumero = signal('1');
  protected readonly formFechaDia = signal('');
  protected readonly erroresFecha = signal<Motivo[]>([]);

  // Modal: Partido
  protected readonly modalPartido = signal(false);
  protected readonly fechaDePartido = signal<Fecha | null>(null);
  protected readonly partidoEditando = signal<Partido | null>(null);
  protected readonly formPartidoLocal = signal('');
  protected readonly formPartidoVisitante = signal('');
  protected readonly formPartidoCancha = signal('');
  protected readonly formPartidoDia = signal('');
  protected readonly formPartidoHora = signal(HORARIO_DESDE);
  protected readonly erroresPartido = signal<Motivo[]>([]);

  protected readonly opcionesRueda = computed<OpcionSegmento[]>(() =>
    this.torneos().map((t) => ({ valor: t.id, texto: t.nombre })),
  );

  protected readonly ruedaActual = computed<Torneo | null>(
    () => this.torneos().find((t) => t.id === this.ruedaId()) ?? null,
  );

  protected readonly fechasRuedaActual = computed<Fecha[]>(() => {
    const r = this.ruedaActual();
    if (!r) return [];
    return this.fechas().filter((f) => f.torneo_id === r.id);
  });

  protected readonly partidosRuedaActual = computed<Partido[]>(() => {
    const ids = new Set(this.fechasRuedaActual().map((f) => f.id));
    return this.partidos().filter((p) => ids.has(p.fecha_id));
  });

  protected readonly cantidadOrdenRueda = computed<number[]>(() => {
    const total = this.torneos().length + (this.ruedaEditando() ? 0 : 1);
    return Array.from({ length: total }, (_, i) => i + 1);
  });

  protected readonly impedimentoRuedaEditando = computed<Motivo | null>(() => {
    const t = this.ruedaEditando();
    if (!t) return null;
    const ids = new Set(this.fechas().filter((f) => f.torneo_id === t.id).map((f) => f.id));
    return impedimentoParaQuitar(
      this.partidos().filter((p) => ids.has(p.fecha_id)),
      this.conLegajo(),
    );
  });

  protected readonly impedimentoFechaEditando = computed<Motivo | null>(() => {
    const f = this.fechaEditando();
    if (!f) return null;
    return impedimentoParaQuitar(this.partidosDeFecha(f.id), this.conLegajo());
  });

  protected readonly impedimentoPartidoEditando = computed<Motivo | null>(() => {
    const p = this.partidoEditando();
    if (!p) return null;
    return impedimentoParaQuitar([p], this.conLegajo());
  });

  protected readonly equiposLibresPartido = computed<EquipoEnTemporada[]>(() => {
    const f = this.fechaDePartido();
    if (!f) return [];
    const p = this.partidoEditando();
    return this.libresParaFecha(f, p);
  });

  protected readonly puedeCargarOtroPartido = computed(
    () => !this.partidoEditando() && this.equiposLibresPartido().length >= 4,
  );

  private cargaId = 0;

  constructor() {
    effect(() => {
      const id = this.temporadaId();
      versionDatosSignal();
      if (!id) return;
      void this.cargar(id);
    });
  }

  private async cargar(id: string): Promise<void> {
    const esta = ++this.cargaId;
    const torneos = await listarTorneos(id);
    if (esta !== this.cargaId) return;
    const fechas = (await listarFechas(torneos.map((t) => t.id))).sort(
      (a, b) => a.numero - b.numero,
    );
    const [partidos, equipos, canchas, conLegajo] = await Promise.all([
      partidosDeFechas(fechas.map((f) => f.id)),
      equiposDeTemporada(id),
      listarCanchas(),
      partidosConLegajo(),
    ]);
    if (esta !== this.cargaId) return;

    this.torneos.set(torneos);
    this.fechas.set(fechas);
    this.partidos.set(partidos);
    this.equipos.set(equipos);
    this.canchas.set(canchas);
    this.conLegajo.set(conLegajo);

    if (!torneos.some((t) => t.id === this.ruedaId())) {
      this.ruedaId.set(torneos[0]?.id ?? '');
    }
  }

  protected descripcionTipo(tipo: TipoTorneo): string {
    return TIPOS[tipo];
  }

  protected partidosDeFecha(fechaId: string): Partido[] {
    return this.partidos().filter((p) => p.fecha_id === fechaId);
  }

  protected estaAbierta(fechaId: string): boolean {
    return this.abiertas().has(fechaId);
  }

  protected alPlegarFecha(fechaId: string, abierto: boolean): void {
    this.abiertas.update((prev) => {
      const siguiente = new Set(prev);
      if (abierto) siguiente.add(fechaId);
      else siguiente.delete(fechaId);
      return siguiente;
    });
  }

  protected equipoDe(etId: string): EquipoEscudo {
    return (
      this.equipos().find((et) => et.id === etId)?.equipo ?? {
        nombre: '—',
        iniciales: '—',
        escudo: null,
      }
    );
  }

  protected nombreEquipo(etId: string): string {
    return this.equipos().find((et) => et.id === etId)?.equipo.nombre ?? '—';
  }

  protected crucePartido(p: Partido): string {
    return `${this.nombreEquipo(p.local_id)} vs ${this.nombreEquipo(p.visitante_id)}`;
  }

  protected centroPartido(p: Partido): string {
    if (p.estado === 'jugado') return `${p.goles_local} – ${p.goles_visitante}`;
    if (p.estado === 'programado') return p.hora_inicio ?? 'vs';
    return 'vs';
  }

  protected detallePartidoTexto(p: Partido, f: Fecha): string | undefined {
    if (p.estado === 'suspendido' || p.estado === 'sin-programar') return undefined;
    const otroDia = p.dia && p.dia !== f.dia ? formatearFechaCorta(p.dia) : '';
    const cancha = this.canchas().find((c) => c.id === p.cancha_id)?.nombre ?? '';
    const texto = [otroDia, cancha].filter(Boolean).join(' · ');
    return texto || undefined;
  }

  protected puedeEditarPartido(p: Partido): boolean {
    return this.editable() && !impedimentoParaQuitar([p], this.conLegajo());
  }

  protected valorControl(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }

  private libresParaFecha(f: Fecha, p: Partido | null): EquipoEnTemporada[] {
    const ocupados = new Set(
      this.partidosDeFecha(f.id)
        .filter((x) => x.id !== p?.id)
        .flatMap((x) => [x.local_id, x.visitante_id]),
    );
    return this.equipos().filter(
      (et) => !ocupados.has(et.id) && (!et.baja || et.id === p?.local_id || et.id === p?.visitante_id),
    );
  }

  // ---------- Quitar ----------

  private async ejecutarQuitar(
    que: 'rueda' | 'fecha' | 'partido',
    id: string,
    nombre: string,
    partidosAfectados: Partido[],
  ): Promise<void> {
    const ok = await this.dialogo.confirmar({
      titulo: `¿Quitar ${nombre}?`,
      texto:
        que === 'partido' || !partidosAfectados.length
          ? 'Deja de aparecer en el fixture.'
          : `Deja de aparecer en el fixture, con ${
              partidosAfectados.length === 1
                ? 'su partido'
                : `sus ${partidosAfectados.length} partidos`
            }.`,
      textoConfirmar: `Quitar ${que}`,
      peligro: true,
    });
    if (!ok) return;
    const resultado = await quitarDelFixture(que, id, this.usuarioId());
    if (resultado.ok) this.toast.mostrar(`Quitaste ${nombre} del fixture.`);
    else this.toast.mostrar(resultado.errores[0].texto, { tono: 'peligro' });
  }

  // ---------- Formulario Rueda ----------

  protected abrirFormularioRueda(t: Torneo | null): void {
    const lista = this.torneos();
    const cantidad = lista.length + (t ? 0 : 1);
    const lugar = t ? lista.findIndex((x) => x.id === t.id) + 1 : cantidad;
    this.ruedaEditando.set(t);
    this.formRuedaNombre.set(t?.nombre ?? '');
    this.formRuedaTipo.set(t?.tipo ?? 'rueda');
    this.formRuedaOrden.set(lugar);
    this.erroresRueda.set([]);
    this.modalRueda.set(true);
  }

  protected alCambiarTipoRueda(evento: Event): void {
    const val = this.valorControl(evento);
    this.formRuedaTipo.set(val === 'liguilla' ? 'liguilla' : 'rueda');
  }

  protected async guardarFormRueda(evento: Event): Promise<void> {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const editando = this.ruedaEditando();
    const resultado = await guardarRueda({
      id: editando?.id,
      temporada_id: this.temporadaId(),
      nombre: this.formRuedaNombre(),
      tipo: this.formRuedaTipo(),
      orden: this.formRuedaOrden(),
    });
    if (!resultado.ok) {
      this.erroresRueda.set(resultado.errores);
      return;
    }
    this.ruedaId.set(resultado.torneo.id);
    this.modalRueda.set(false);
    this.toast.mostrar(
      editando ? 'Guardaste la rueda.' : 'Agregaste la rueda. Ahora cargale las fechas.',
    );
  }

  protected quitarRueda(t: Torneo): void {
    this.modalRueda.set(false);
    const fechasIds = new Set(this.fechas().filter((f) => f.torneo_id === t.id).map((f) => f.id));
    const afectados = this.partidos().filter((p) => fechasIds.has(p.fecha_id));
    void this.ejecutarQuitar('rueda', t.id, t.nombre, afectados);
  }

  // ---------- Formulario Fecha ----------

  protected abrirFormularioFecha(torneoId: string, f: Fecha | null): void {
    const valores = f ?? fechaSugerida(this.fechas().filter((x) => x.torneo_id === torneoId));
    this.fechaTorneoId.set(torneoId);
    this.fechaEditando.set(f);
    this.formFechaNumero.set(String(valores.numero));
    this.formFechaDia.set(valores.dia ?? '');
    this.erroresFecha.set([]);
    this.modalFecha.set(true);
  }

  protected async guardarFormFecha(evento: Event): Promise<void> {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const editando = this.fechaEditando();
    const resultado = await guardarFecha({
      id: editando?.id,
      torneo_id: this.fechaTorneoId(),
      numero: Number(this.formFechaNumero()),
      dia: this.formFechaDia() || null,
    });
    if (!resultado.ok) {
      this.erroresFecha.set(resultado.errores);
      return;
    }
    this.abiertas.update((prev) => new Set(prev).add(resultado.fecha.id));
    this.modalFecha.set(false);
    this.toast.mostrar(
      editando ? 'Guardaste la fecha.' : 'Agregaste la fecha. Ahora cargale los partidos.',
    );
  }

  protected quitarFecha(f: Fecha): void {
    this.modalFecha.set(false);
    void this.ejecutarQuitar('fecha', f.id, `la fecha ${f.numero}`, this.partidosDeFecha(f.id));
  }

  // ---------- Formulario Partido ----------

  protected abrirFormularioPartido(f: Fecha, p: Partido | null): void {
    const libres = this.libresParaFecha(f, p);
    if (libres.length < 2) {
      this.toast.mostrar(`Todos los equipos ya juegan en la fecha ${f.numero}.`, {
        tono: 'peligro',
      });
      return;
    }
    this.fechaDePartido.set(f);
    this.partidoEditando.set(p);
    this.formPartidoLocal.set(p?.local_id ?? '');
    this.formPartidoVisitante.set(p?.visitante_id ?? '');
    this.formPartidoCancha.set(p?.cancha_id ?? '');
    this.formPartidoDia.set(p?.dia ?? f.dia ?? '');
    this.formPartidoHora.set(p?.hora_inicio ?? HORARIO_DESDE);
    this.erroresPartido.set([]);
    this.modalPartido.set(true);
  }

  protected async guardarFormPartido(evento: SubmitEvent): Promise<void> {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const f = this.fechaDePartido();
    if (!f) return;
    const editando = this.partidoEditando();
    const cargarOtro = evento.submitter?.getAttribute('data-accion') === 'guardar-y-otro';

    const canchaId = this.formPartidoCancha();
    const resultado = await guardarPartido({
      id: editando?.id,
      fecha_id: f.id,
      local_id: this.formPartidoLocal(),
      visitante_id: this.formPartidoVisitante(),
      programacion: canchaId
        ? {
            cancha_id: canchaId,
            dia: this.formPartidoDia(),
            hora_inicio: this.formPartidoHora(),
          }
        : null,
    });
    if (!resultado.ok) {
      this.erroresPartido.set(resultado.errores);
      return;
    }

    this.toast.mostrar(editando ? 'Guardaste el partido.' : 'Agregaste el partido.');

    if (cargarOtro) {
      await this.cargar(this.temporadaId());
      const libres = this.libresParaFecha(f, null);
      if (libres.length >= 2) {
        this.formPartidoLocal.set('');
        this.formPartidoVisitante.set('');
        this.formPartidoCancha.set('');
        this.formPartidoDia.set(f.dia ?? '');
        this.formPartidoHora.set(HORARIO_DESDE);
        this.erroresPartido.set([]);
        return;
      }
    }

    this.modalPartido.set(false);
  }

  protected quitarPartido(p: Partido): void {
    this.modalPartido.set(false);
    void this.ejecutarQuitar('partido', p.id, this.crucePartido(p), [p]);
  }
}
