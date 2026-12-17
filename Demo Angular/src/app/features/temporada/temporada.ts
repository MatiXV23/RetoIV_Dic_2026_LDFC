import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { agregarCotizacion, listarCotizaciones } from '../../core/data/contabilidad';
import {
  actualizarTemporada,
  crearTemporada,
  listarTemporadas,
  temporadaActual,
  temporadaEnVista,
  temporadaVistaSignal,
  verTemporada,
} from '../../core/data/temporadas';
import { validarCotizacion, valorUnidad } from '../../core/domain/cotizaciones';
import type { Motivo, Temporada } from '../../core/domain/modelos';
import { validarFechasClave } from '../../core/domain/parametros-temporada';
import { formatearFecha, formatearMonto, hoyIso, parsearMonto } from '../../core/formato';
import {
  ToastService,
  UiAlerta,
  UiBoton,
  UiCampo,
  UiDialogo,
  UiIcono,
  UiInputMonto,
} from '../../shared/ui';
import { FixtureTemporadaComponent, PARAMETROS } from './fixture-temporada';

function diasEntre(desde: string, hasta: string): number {
  const ms = (iso: string): number => {
    const [a, m, d] = iso.split('-').map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((ms(hasta) - ms(desde)) / 86_400_000);
}

function cuanto(fecha: string, hoy: string): string {
  const dias = diasEntre(hoy, fecha);
  if (dias === 0) return 'Es hoy';
  if (dias < 0) return 'Ya pasó';
  return dias === 1 ? 'Falta 1 día' : `Faltan ${dias} días`;
}

function unAnioDespues(iso: string): string {
  return `${Number(iso.slice(0, 4)) + 1}${iso.slice(4).replace('-02-29', '-02-28')}`;
}

function leerMontoOpcional(textoCrudo: string): number | null {
  const texto = textoCrudo.trim();
  if (!texto) return null;
  return parsearMonto(texto) ?? Number.NaN;
}

/**
 * Temporada: ruedas, fechas y partidos, fechas clave y cotizaciones de UM y UR.
 * Acá se elige qué temporada se está viendo; las anteriores son solo para consultar.
 */
@Component({
  selector: 'app-temporada',
  imports: [
    FixtureTemporadaComponent,
    UiAlerta,
    UiBoton,
    UiCampo,
    UiDialogo,
    UiIcono,
    UiInputMonto,
  ],
  styleUrls: ['./temporada.css', '../../shared/ui/plegable/plegable.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (temporada(); as t) {
      <section class="l-pagina f-temporada">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>{{ t.nombre }}</h1>
            <p class="l-pagina__subtitulo">
              Del {{ formatearFecha(t.inicio) }} al {{ formatearFecha(t.fin) }}.
              {{
                soloConsulta()
                  ? 'Es una temporada anterior: solo se puede consultar.'
                  : 'El formato y las fechas se definen cada año.'
              }}
            </p>
          </div>
          <div class="f-temporada__elegir">
            <ui-campo id="temporada-vista" etiqueta="Temporada que estás viendo">
              <select
                class="ui-campo__control"
                id="temporada-vista"
                [value]="t.id"
                (change)="cambiarTemporadaVista($event)"
              >
                @for (tm of temporadas(); track tm.id) {
                  <option [value]="tm.id" [selected]="tm.id === t.id">
                    {{ tm.anio }}{{ tm.id === actualId() ? ' (actual)' : '' }}
                  </option>
                }
              </select>
            </ui-campo>
            @if (puedeGestionar()) {
              <ui-boton
                texto="Crear temporada"
                accionAttr="crear-temporada"
                (pulsar)="abrirCrearTemporada()"
              />
            }
          </div>
        </header>

        <section
          class="l-pagina__seccion"
          appFixtureTemporada
          aria-labelledby="temporada-fixture"
          [temporadaId]="t.id"
          [editable]="editable()"
          [usuarioId]="usuarioId()"
        ></section>

        <section class="l-pagina__seccion">
          <div class="f-temporada__seccion-encabezado">
            <h2 class="l-pagina__seccion-titulo">Fechas clave</h2>
            @if (editable()) {
              <ui-boton
                texto="Editar fechas"
                variante="secundario"
                accionAttr="editar-fechas"
                (pulsar)="abrirEditarFechas()"
              />
            }
          </div>
          <dl class="f-temporada__datos">
            <div class="f-temporada__dato">
              <dt class="f-temporada__etiqueta">Día de pases</dt>
              <dd class="f-temporada__valor">
                {{ formatearFecha(t.dia_pases) }}
                <span class="f-temporada__nota">{{ cuanto(t.dia_pases, hoy()) }}</span>
              </dd>
            </div>
            <div class="f-temporada__dato">
              <dt class="f-temporada__etiqueta">Inicio de la Liguilla</dt>
              <dd class="f-temporada__valor">
                {{ formatearFecha(t.inicio_liguilla) }}
                <span class="f-temporada__nota"
                  >Cierre de inscripciones · {{ cuanto(t.inicio_liguilla, hoy()) }}</span
                >
              </dd>
            </div>
          </dl>
        </section>

        @if (puedeGestionar()) {
          <details
            class="ui-plegable"
            [attr.data-plegable]="claveParametros"
            [open]="umUrAbierto()"
            (toggle)="onToggleUmUr($event)"
          >
            <summary class="ui-plegable__resumen">
              <span class="ui-plegable__titulo">UM y UR</span>
              <span class="ui-plegable__fin">
                <span class="ui-plegable__flecha"><ui-icono nombre="derecha" /></span>
              </span>
            </summary>
            <div class="ui-plegable__contenido ui-plegable__contenido--aire">
              @if (editable()) {
                <div class="f-temporada__plegable-accion">
                  <ui-boton
                    texto="Cambiar UM y UR"
                    variante="secundario"
                    accionAttr="editar-unidades"
                    (pulsar)="abrirEditarUnidades()"
                  />
                </div>
              }
              <dl class="f-temporada__datos">
                <div class="f-temporada__dato">
                  <dt class="f-temporada__etiqueta">Valor de la UM</dt>
                  <dd class="f-temporada__valor">
                    {{ formatearMonto(valorUm()) }}
                    <span class="f-temporada__nota">{{
                      vigenteUm() ? 'Desde el ' + formatearFecha(vigenteUm()) : 'Sin valor cargado'
                    }}</span>
                  </dd>
                </div>
                <div class="f-temporada__dato">
                  <dt class="f-temporada__etiqueta">Valor de la UR</dt>
                  <dd class="f-temporada__valor">
                    {{ formatearMonto(valorUr()) }}
                    <span class="f-temporada__nota">{{
                      vigenteUr() ? 'Desde el ' + formatearFecha(vigenteUr()) : 'Sin valor cargado'
                    }}</span>
                  </dd>
                </div>
              </dl>
              <p class="f-temporada__nota">
                Las deudas en UM o UR se cobran al valor del día del pago. Un valor nuevo no cambia
                los pagos ya hechos.
              </p>
            </div>
          </details>
        }
      </section>

      <!-- Diálogo: Crear temporada -->
      <ui-dialogo
        titulo="Crear temporada"
        [abierto]="modalCrear()"
        (cerrar)="modalCrear.set(false)"
      >
        <form
          class="ui-dialogo__form f-temporada__form"
          novalidate
          (submit)="guardarNuevaTemporada($event)"
        >
          <div class="f-temporada__errores" aria-live="assertive">
            @if (erroresCrear().length > 0) {
              <ui-alerta
                tono="peligro"
                [titulo]="erroresCrear().length === 1 ? 'Revisá este dato' : 'Revisá estos datos'"
              >
                <ul class="f-temporada__lista-errores">
                  @for (e of erroresCrear(); track e.codigo + '-' + $index) {
                    <li>{{ e.texto }}</li>
                  }
                </ul>
              </ui-alerta>
            }
          </div>

          @if (baseCrear(); as base) {
            <p class="l-pagina__subtitulo">
              Copia los montos y las reglas de {{ base.anio }}; después los podés cambiar. Empieza
              sin ruedas ni partidos.
            </p>
          }

          <ui-campo id="temporada-anio" etiqueta="Año">
            <input
              class="ui-campo__control"
              id="temporada-anio"
              name="anio"
              type="number"
              inputmode="numeric"
              min="1980"
              step="1"
              required
              [value]="crearAnio()"
              (input)="crearAnio.set(valorControl($event))"
            />
          </ui-campo>

          @if (baseCrear(); as base) {
            <label class="f-temporada__check">
              <input
                type="checkbox"
                name="conEquipos"
                [checked]="crearConEquipos()"
                (change)="crearConEquipos.set(checkedControl($event))"
              />
              <span>Traer los equipos de {{ base.anio }}</span>
            </label>
          }

          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Fechas clave</legend>
            <ui-campo id="temporada-crear-inicio" etiqueta="Inicio">
              <input
                class="ui-campo__control"
                id="temporada-crear-inicio"
                name="inicio"
                type="date"
                required
                [value]="crearInicio()"
                (input)="crearInicio.set(valorControl($event))"
              />
            </ui-campo>
            <ui-campo id="temporada-crear-fin" etiqueta="Fin">
              <input
                class="ui-campo__control"
                id="temporada-crear-fin"
                name="fin"
                type="date"
                required
                [value]="crearFin()"
                (input)="crearFin.set(valorControl($event))"
              />
            </ui-campo>
            <ui-campo id="temporada-crear-dia_pases" etiqueta="Día de pases">
              <input
                class="ui-campo__control"
                id="temporada-crear-dia_pases"
                name="dia_pases"
                type="date"
                required
                [value]="crearDiaPases()"
                (input)="crearDiaPases.set(valorControl($event))"
              />
            </ui-campo>
            <ui-campo
              id="temporada-crear-inicio_liguilla"
              etiqueta="Inicio de la Liguilla"
              ayuda="También es el último día para inscribir jugadores."
            >
              <input
                class="ui-campo__control"
                id="temporada-crear-inicio_liguilla"
                name="inicio_liguilla"
                type="date"
                required
                [value]="crearInicioLiguilla()"
                (input)="crearInicioLiguilla.set(valorControl($event))"
              />
            </ui-campo>
          </fieldset>

          <div class="ui-dialogo__acciones">
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalCrear.set(false)"
            />
            <ui-boton texto="Crear temporada" variante="primario" tipo="submit" />
          </div>
        </form>
      </ui-dialogo>

      <!-- Diálogo: Editar fechas clave -->
      <ui-dialogo
        titulo="Fechas clave"
        [abierto]="modalFechas()"
        (cerrar)="modalFechas.set(false)"
      >
        <form
          class="ui-dialogo__form f-temporada__form"
          novalidate
          (submit)="guardarFechasClave($event)"
        >
          <div class="f-temporada__errores" aria-live="assertive">
            @if (erroresFechas().length > 0) {
              <ui-alerta
                tono="peligro"
                [titulo]="erroresFechas().length === 1 ? 'Revisá este dato' : 'Revisá estos datos'"
              >
                <ul class="f-temporada__lista-errores">
                  @for (e of erroresFechas(); track e.codigo + '-' + $index) {
                    <li>{{ e.texto }}</li>
                  }
                </ul>
              </ui-alerta>
            }
          </div>

          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Temporada</legend>
            <ui-campo id="temporada-inicio" etiqueta="Inicio">
              <input
                class="ui-campo__control"
                id="temporada-inicio"
                name="inicio"
                type="date"
                required
                [value]="editInicio()"
                (input)="editInicio.set(valorControl($event))"
              />
            </ui-campo>
            <ui-campo id="temporada-fin" etiqueta="Fin">
              <input
                class="ui-campo__control"
                id="temporada-fin"
                name="fin"
                type="date"
                required
                [value]="editFin()"
                (input)="editFin.set(valorControl($event))"
              />
            </ui-campo>
          </fieldset>

          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Plazos</legend>
            <ui-campo
              id="temporada-dia_pases"
              etiqueta="Día de pases"
              ayuda="Cuando se abren los pases durante la temporada."
            >
              <input
                class="ui-campo__control"
                id="temporada-dia_pases"
                name="dia_pases"
                type="date"
                required
                [value]="editDiaPases()"
                (input)="editDiaPases.set(valorControl($event))"
              />
            </ui-campo>
            <ui-campo
              id="temporada-inicio_liguilla"
              etiqueta="Inicio de la Liguilla"
              ayuda="También es el último día para inscribir jugadores."
            >
              <input
                class="ui-campo__control"
                id="temporada-inicio_liguilla"
                name="inicio_liguilla"
                type="date"
                required
                [value]="editInicioLiguilla()"
                (input)="editInicioLiguilla.set(valorControl($event))"
              />
            </ui-campo>
          </fieldset>

          <div class="ui-dialogo__acciones">
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalFechas.set(false)"
            />
            <ui-boton texto="Guardar fechas" variante="primario" tipo="submit" />
          </div>
        </form>
      </ui-dialogo>

      <!-- Diálogo: Cambiar UM y UR -->
      <ui-dialogo
        titulo="UM y UR"
        [abierto]="modalUnidades()"
        (cerrar)="modalUnidades.set(false)"
      >
        <form
          class="ui-dialogo__form f-temporada__form"
          novalidate
          (submit)="guardarUnidades($event)"
        >
          <div class="f-temporada__errores" aria-live="assertive">
            @if (erroresUnidades().length > 0) {
              <ui-alerta
                tono="peligro"
                [titulo]="
                  erroresUnidades().length === 1 ? 'Revisá este dato' : 'Revisá estos datos'
                "
              >
                <ul class="f-temporada__lista-errores">
                  @for (e of erroresUnidades(); track e.codigo + '-' + $index) {
                    <li>{{ e.texto }}</li>
                  }
                </ul>
              </ui-alerta>
            }
          </div>

          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Valor en pesos</legend>
            <ui-campo id="temporada-valorUm" etiqueta="Valor de la UM">
              <ui-input-monto id="temporada-valorUm" nombre="valorUm" [(valor)]="editValorUm" />
            </ui-campo>
            <ui-campo id="temporada-valorUr" etiqueta="Valor de la UR">
              <ui-input-monto id="temporada-valorUr" nombre="valorUr" [(valor)]="editValorUr" />
            </ui-campo>
            <ui-campo
              id="temporada-vigente_desde"
              etiqueta="Vale desde"
              ayuda="Los pagos anteriores a ese día conservan el valor que tenían."
            >
              <input
                class="ui-campo__control"
                id="temporada-vigente_desde"
                name="vigente_desde"
                type="date"
                required
                [value]="editVigenteDesde()"
                (input)="editVigenteDesde.set(valorControl($event))"
              />
            </ui-campo>
          </fieldset>

          <div class="ui-dialogo__acciones">
            <ui-boton
              texto="Cancelar"
              variante="secundario"
              accionAttr="cerrar-dialogo"
              (pulsar)="modalUnidades.set(false)"
            />
            <ui-boton texto="Guardar valores" variante="primario" tipo="submit" />
          </div>
        </form>
      </ui-dialogo>
    }
  `,
})
export class TemporadaComponent {
  private readonly sesion = inject(SesionService);
  private readonly toast = inject(ToastService);

  protected readonly claveParametros = PARAMETROS;
  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearMonto = formatearMonto;
  protected readonly cuanto = cuanto;

  protected readonly hoy = signal(hoyIso());
  protected readonly temporada = signal<Temporada | null>(null);
  protected readonly actualId = signal('');
  protected readonly temporadas = signal<Temporada[]>([]);
  protected readonly soloConsulta = signal(false);

  protected readonly valorUm = signal(0);
  protected readonly valorUr = signal(0);
  protected readonly vigenteUm = signal('');
  protected readonly vigenteUr = signal('');
  protected readonly umUrAbierto = signal(false);

  protected readonly usuarioId = computed(() => this.sesion.usuario()?.id ?? '');
  protected readonly puedeGestionar = computed(() =>
    puede(this.sesion.usuario(), 'gestionar:temporada'),
  );
  protected readonly editable = computed(() => this.puedeGestionar() && !this.soloConsulta());

  // Modal: Crear temporada
  protected readonly modalCrear = signal(false);
  protected readonly baseCrear = signal<Temporada | null>(null);
  protected readonly crearAnio = signal('');
  protected readonly crearConEquipos = signal(true);
  protected readonly crearInicio = signal('');
  protected readonly crearFin = signal('');
  protected readonly crearDiaPases = signal('');
  protected readonly crearInicioLiguilla = signal('');
  protected readonly erroresCrear = signal<Motivo[]>([]);

  // Modal: Editar fechas clave
  protected readonly modalFechas = signal(false);
  protected readonly editInicio = signal('');
  protected readonly editFin = signal('');
  protected readonly editDiaPases = signal('');
  protected readonly editInicioLiguilla = signal('');
  protected readonly erroresFechas = signal<Motivo[]>([]);

  // Modal: Editar UM y UR
  protected readonly modalUnidades = signal(false);
  protected readonly editValorUm = signal('');
  protected readonly editValorUr = signal('');
  protected readonly editVigenteDesde = signal('');
  protected readonly erroresUnidades = signal<Motivo[]>([]);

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
    const [vista, actual, lista, cotizaciones] = await Promise.all([
      temporadaEnVista(hoy),
      temporadaActual(hoy),
      listarTemporadas(),
      listarCotizaciones(),
    ]);
    if (esta !== this.cargaId) return;

    const desde = (u: 'UM' | 'UR'): string =>
      cotizaciones.find((c) => c.unidad === u && c.vigente_desde <= hoy)?.vigente_desde ?? '';

    this.valorUm.set(valorUnidad(cotizaciones, 'UM', hoy) ?? 0);
    this.valorUr.set(valorUnidad(cotizaciones, 'UR', hoy) ?? 0);
    this.vigenteUm.set(desde('UM'));
    this.vigenteUr.set(desde('UR'));
    this.temporada.set(vista.temporada);
    this.soloConsulta.set(vista.soloConsulta);
    this.actualId.set(actual.id);
    this.temporadas.set(lista);
  }

  protected valorControl(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected checkedControl(evento: Event): boolean {
    return (evento.target as HTMLInputElement).checked;
  }

  protected cambiarTemporadaVista(evento: Event): void {
    verTemporada(this.valorControl(evento));
  }

  protected onToggleUmUr(evento: Event): void {
    const details = evento.target as HTMLDetailsElement;
    this.umUrAbierto.set(details.open);
  }

  // ---------- Crear temporada ----------

  protected async abrirCrearTemporada(): Promise<void> {
    const [base] = await listarTemporadas();
    if (!base) return;
    this.baseCrear.set(base);
    this.crearAnio.set(String(base.anio + 1));
    this.crearConEquipos.set(true);
    this.crearInicio.set(unAnioDespues(base.inicio));
    this.crearFin.set(unAnioDespues(base.fin));
    this.crearDiaPases.set(unAnioDespues(base.dia_pases));
    this.crearInicioLiguilla.set(unAnioDespues(base.inicio_liguilla));
    this.erroresCrear.set([]);
    this.modalCrear.set(true);
  }

  protected async guardarNuevaTemporada(evento: Event): Promise<void> {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const base = this.baseCrear();
    if (!base) return;
    const resultado = await crearTemporada(
      {
        anio: Number(this.crearAnio()),
        inicio: this.crearInicio(),
        fin: this.crearFin(),
        dia_pases: this.crearDiaPases(),
        inicio_liguilla: this.crearInicioLiguilla(),
      },
      base,
      { conEquipos: this.crearConEquipos() },
    );
    if (!resultado.ok) {
      this.erroresCrear.set(resultado.errores);
      return;
    }
    verTemporada(resultado.temporada.id);
    this.modalCrear.set(false);
    this.toast.mostrar('Creaste la temporada. Ahora agregale las ruedas.');
  }

  // ---------- Fechas clave ----------

  protected abrirEditarFechas(): void {
    const t = this.temporada();
    if (!t || !this.editable()) return;
    this.editInicio.set(t.inicio);
    this.editFin.set(t.fin);
    this.editDiaPases.set(t.dia_pases);
    this.editInicioLiguilla.set(t.inicio_liguilla);
    this.erroresFechas.set([]);
    this.modalFechas.set(true);
  }

  protected async guardarFechasClave(evento: Event): Promise<void> {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const t = this.temporada();
    if (!t) return;
    const fechas = {
      inicio: this.editInicio(),
      fin: this.editFin(),
      dia_pases: this.editDiaPases(),
      inicio_liguilla: this.editInicioLiguilla(),
    };
    const errores = validarFechasClave(fechas);
    if (errores.length > 0) {
      this.erroresFechas.set(errores);
      return;
    }
    await actualizarTemporada(t.id, fechas);
    this.modalFechas.set(false);
    this.toast.mostrar('Guardaste los cambios de la temporada.');
  }

  // ---------- UM y UR ----------

  protected abrirEditarUnidades(): void {
    if (!this.editable()) return;
    this.editValorUm.set(String(this.valorUm()));
    this.editValorUr.set(String(this.valorUr()));
    this.editVigenteDesde.set(hoyIso());
    this.erroresUnidades.set([]);
    this.modalUnidades.set(true);
  }

  protected async guardarUnidades(evento: Event): Promise<void> {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const usuario = this.sesion.usuario();
    if (!usuario) return;

    const vigenteDesde = this.editVigenteDesde();
    const actuales = { UM: this.valorUm(), UR: this.valorUr() };
    const pares: readonly ['UM' | 'UR', number | null][] = [
      ['UM', leerMontoOpcional(this.editValorUm())],
      ['UR', leerMontoOpcional(this.editValorUr())],
    ];
    const nuevas = pares
      .filter(([unidad, valor]) => valor !== actuales[unidad])
      .map(([unidad, valor]) => ({
        unidad,
        valor: valor ?? Number.NaN,
        vigente_desde: vigenteDesde,
        cargada_por: usuario.id,
      }));
    const errores = nuevas.flatMap((c) => validarCotizacion(c));
    if (errores.length > 0) {
      this.erroresUnidades.set(errores);
      return;
    }
    for (const c of nuevas) {
      await agregarCotizacion(c);
    }
    this.modalUnidades.set(false);
    this.toast.mostrar('Guardaste los cambios de la temporada.');
  }
}
