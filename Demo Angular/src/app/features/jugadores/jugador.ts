import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import {
  type ContextoTemporada,
  contextoTemporada,
  habilitacionEnContexto,
  habilitacionVisible,
  proximoPartido,
} from '../../core/data/habilitaciones';
import { type HistorialJugador, historialJugador } from '../../core/data/jugadores';
import { anularSancion, crearSancion, registrarFallo } from '../../core/data/sanciones';
import { temporadaActual, temporadaVistaSignal } from '../../core/data/temporadas';
import { saldoCargo } from '../../core/domain/deuda';
import type {
  Cupo,
  Equipo,
  Inscripcion,
  Partido,
  Sancion,
  Temporada,
} from '../../core/domain/modelos';
import {
  estadoSancion,
  fechasPendientes,
  MOTIVOS_FRECUENTES,
} from '../../core/domain/sanciones';
import {
  formatearCedula,
  formatearFecha,
  formatearFechaCorta,
  formatearImporte,
  hoyIso,
  parsearFecha,
} from '../../core/formato';
import {
  type ColumnaTabla,
  DialogoService,
  type FilaTabla,
  normalizarBusqueda,
  type OpcionChip,
  ordenarPor,
  type OrdenTabla,
  type TipoEstado,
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
  UiListaTabla,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

const POR_PAGINA = 25;

const CUPOS: Record<Cupo, string> = {
  primera: 'Primera',
  oriundo: 'Oriundo',
  juvenil: 'Juvenil',
};

const ORIGEN_TEXTO: Record<string, string> = {
  roja: 'Roja',
  acumulacion: 'Acumulación de amarillas',
  manual: 'Manual',
};

interface EstadoBadge {
  tipo: TipoEstado;
  texto?: string;
}

interface FilaHistorialInterna {
  id: string;
  routerLink?: string[];
  fecha: string;
  detalle: string;
  equipo?: string;
  numero?: number;
  eventos?: string;
  monto?: number;
  saldo?: number;
  unidad?: 'UYU' | 'UM' | 'UR';
  estadoBadge?: EstadoBadge;
  atenuada?: boolean;
  sancionIdAccion?: string;
}

interface DatosJugador {
  historia: HistorialJugador;
  actual: Temporada;
  temporadas: Temporada[];
  temporada: Temporada | null;
  ctx: ContextoTemporada | null;
  hoy: string;
}

function sinArticulo(texto: string): string | null {
  return texto.trim().replace(/^art(ículo|\.)?\s*/i, '') || null;
}

/**
 * Legajo del jugador: habilitación primero, consulta histórica de fechas,
 * datos personales (por permisos), estadísticas e historial de todas las temporadas.
 */
@Component({
  selector: 'app-jugador',
  imports: [
    UiAlerta,
    UiBoton,
    UiBusquedaLista,
    UiCampo,
    UiCeldaDirective,
    UiChips,
    UiDialogo,
    UiEscudo,
    UiEstado,
    UiListaTabla,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './jugador.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else if (datos(); as d) {
      @if (!d.historia.jugador) {
        <ui-vacio
          icono="usuario"
          titulo="No encontramos ese jugador"
          texto="Revisá el nombre o el número en el buscador."
        />
      } @else if (!d.temporada || !d.ctx) {
        <ui-vacio
          icono="usuario"
          [titulo]="d.historia.jugador.nombre + ' ' + d.historia.jugador.apellido"
          texto="Este jugador todavía no tiene inscripciones."
        />
      } @else {
        @let jugador = d.historia.jugador;
        @let ins = inscripcionSeleccionada();
        @let equipo = equipoSeleccionado();
        @let hab = habilitacionActual();

        <section class="l-pagina f-jugadores">
          @if (hab) {
            <ui-alerta
              [tono]="hab.habilitado ? 'exito' : 'peligro'"
              [titulo]="
                (hab.habilitado ? 'Habilitado' : 'No habilitado') +
                ' para el ' +
                formatearFecha(fechaCalculo())
              "
              [tieneContenido]="hab.motivos.length > 0"
            >
              @if (hab.motivos.length) {
                <ul class="f-jugadores__motivos">
                  @for (m of hab.motivos; track $index) {
                    <li>{{ m.texto }}</li>
                  }
                </ul>
              }
            </ui-alerta>
          }

          <header class="f-jugadores__encabezado">
            <div class="f-jugadores__identidad">
              @if (equipo) {
                <ui-escudo [equipo]="equipo" tamano="md" />
              }
              <div class="l-pagina__titulos">
                <h1>{{ jugador.nombre }} {{ jugador.apellido }}</h1>
                <p class="l-pagina__subtitulo">
                  {{ equipo?.nombre ?? '' }}{{ ins ? ' · N° ' + ins.numero_lbf : '' }}
                </p>
              </div>
            </div>

            @if (puedeSancionar() && ins && d.temporada.id === d.actual.id) {
              <div class="l-pagina__acciones">
                <ui-boton
                  texto="Sancionar"
                  icono="tarjeta"
                  accionAttr="sancionar"
                  (pulsar)="abrirSancionar()"
                />
              </div>
            }
          </header>

          @if (hab?.avisos?.length) {
            <ui-alerta tono="aviso" titulo="A tener en cuenta">
              <ul class="f-jugadores__motivos">
                @for (a of hab!.avisos; track $index) {
                  <li>{{ a.texto }}</li>
                }
              </ul>
            </ui-alerta>
          }

          <details
            class="f-jugadores__consulta"
            [open]="!!fechaElegida() || d.temporada.id !== d.actual.id"
          >
            <summary class="f-jugadores__consulta-titulo">
              Consultar otra fecha o temporada
            </summary>
            <form
              class="f-jugadores__filtros"
              data-form="consulta"
              (submit)="consultarEstado($event)"
            >
              <ui-campo id="jug-temporada" etiqueta="Temporada de consulta">
                <select
                  class="ui-campo__control"
                  id="jug-temporada"
                  name="temporada"
                  [value]="temporadaForm()"
                  (change)="temporadaForm.set(valorSelect($event))"
                >
                  @for (t of d.temporadas; track t.id) {
                    <option [value]="t.id" [selected]="t.id === temporadaForm()">
                      {{ t.nombre }}
                    </option>
                  }
                </select>
              </ui-campo>
              <ui-campo id="jug-dia" etiqueta="Día de consulta (opcional)">
                <input
                  class="ui-campo__control"
                  id="jug-dia"
                  name="dia"
                  placeholder="dd/mm/aaaa"
                  aria-describedby="jug-dia-ayuda"
                  [value]="diaForm()"
                  (input)="onDiaInput($event)"
                />
              </ui-campo>
              <ui-boton texto="Consultar estado" tipo="submit" />
              <p class="f-jugadores__ayuda" id="jug-dia-ayuda">
                Sin día, se consulta el próximo partido, o hoy si no tiene.
              </p>
            </form>
          </details>

          @if (verDatosPersonales() && ins) {
            <dl class="f-jugadores__datos">
              <div>
                <dt>Cédula</dt>
                <dd>{{ formatearCedula(jugador.cedula) }}</dd>
              </div>
              <div>
                <dt>Nacimiento</dt>
                <dd>{{ formatearFecha(jugador.fecha_nacimiento) }}</dd>
              </div>
              <div>
                <dt>Cupo</dt>
                <dd>{{ ins.cupo ? nombreCupo(ins.cupo) : 'Libre' }}</dd>
              </div>
              @if (ins.procedencia) {
                <div>
                  <dt>Viene de</dt>
                  <dd>{{ ins.procedencia }}</dd>
                </div>
              }
            </dl>
          } @else {
            <p class="l-pagina__subtitulo">
              Los datos personales y los motivos de habilitación los ven su equipo y el cuerpo
              neutral.
            </p>
          }

          <dl class="f-jugadores__numeros">
            <div>
              <dt>Partidos jugados</dt>
              <dd>{{ estadisticas().partidos }}</dd>
            </div>
            <div>
              <dt>Goles</dt>
              <dd>{{ estadisticas().goles }}</dd>
            </div>
            <div>
              <dt>Amarillas</dt>
              <dd>{{ estadisticas().amarillas }}</dd>
            </div>
            <div>
              <dt>Rojas</dt>
              <dd>{{ estadisticas().rojas }}</dd>
            </div>
          </dl>

          <section class="l-pagina__seccion">
            <h2 class="l-pagina__seccion-titulo">Historial de todas las temporadas</h2>
            <div class="f-jugadores__historial">
              <ui-chips
                etiqueta="Ver historial de"
                accionAttr="vista"
                [opciones]="opcionesVista()"
                [elegido]="vista()"
                (elegidoChange)="cambiarVista($event)"
              />
              <ui-busqueda-lista
                id="jug-buscar"
                etiqueta="Buscar en el historial"
                placeholder="Equipo, temporada o concepto"
                [valor]="textoBusqueda()"
                (valorChange)="onBuscar($event)"
              />
            </div>

            <div data-lista>
              <ui-lista-tabla
                etiqueta="Historial del jugador"
                [columnas]="columnasHistorial()"
                [filas]="filasHistorial()"
                [orden]="ordenTabla()"
                [total]="totalHistorial()"
                [tieneVacio]="true"
                (ordenar)="onOrdenar($event)"
                (mostrarMas)="onMostrarMas()"
              >
                <ui-vacio
                  tabla-vacio
                  icono="reloj"
                  titulo="No hay registros para esta consulta"
                  texto="Cambiá la búsqueda o elegí otra parte del historial."
                />

                <ng-template uiCelda="estado" let-fila>
                  @if (badgeDeFila(fila); as b) {
                    <ui-estado [tipo]="b.tipo" [texto]="b.texto" />
                  }
                </ng-template>

                <ng-template uiCelda="acciones" let-fila>
                  @if (sancionIdDeFila(fila); as sanId) {
                    <ui-boton
                      texto="Fallo del Tribunal o anular"
                      variante="fantasma"
                      icono="mas"
                      [soloIcono]="true"
                      accionAttr="sancion"
                      [valorAttr]="sanId"
                      (pulsar)="abrirSancion(sanId)"
                    />
                  }
                </ng-template>
              </ui-lista-tabla>
            </div>
          </section>
        </section>

        <!-- Datalist compartida de motivos frecuentes -->
        <datalist id="jug-motivos">
          @for (m of motivosFrecuentes; track m) {
            <option [value]="m"></option>
          }
        </datalist>

        <!-- Diálogo: Sancionar jugador -->
        <ui-dialogo
          [abierto]="sancionarAbierto()"
          [titulo]="'Sancionar a ' + jugador.nombre + ' ' + jugador.apellido"
          (cerrar)="sancionarAbierto.set(false)"
        >
          @if (sancionarAbierto()) {
            <form class="ui-dialogo__form" novalidate (submit)="guardarNuevaSancion($event)">
              <ui-campo id="san-fechas" etiqueta="Fechas de suspensión">
                <input
                  class="ui-campo__control"
                  id="san-fechas"
                  name="fechas"
                  type="number"
                  min="1"
                  max="99"
                  required
                  inputmode="numeric"
                  [value]="sanFechas()"
                  (input)="onSanFechasInput($event)"
                />
              </ui-campo>
              <ui-campo id="san-motivo" etiqueta="Motivo">
                <input
                  class="ui-campo__control"
                  id="san-motivo"
                  name="motivo"
                  list="jug-motivos"
                  autocomplete="off"
                  [value]="sanMotivo()"
                  (input)="sanMotivo.set(valorInput($event))"
                />
              </ui-campo>
              <ui-campo
                id="san-articulo"
                etiqueta="Artículo (opcional)"
                ayuda="Del código de penas, por ejemplo 8 o 9.10."
              >
                <input
                  class="ui-campo__control"
                  id="san-articulo"
                  name="articulo"
                  autocomplete="off"
                  [value]="sanArticulo()"
                  (input)="sanArticulo.set(valorInput($event))"
                />
              </ui-campo>
              <ui-campo id="san-partido" etiqueta="Partido (opcional)">
                <select
                  class="ui-campo__control"
                  id="san-partido"
                  name="partido"
                  [value]="sanPartido()"
                  (change)="sanPartido.set(valorSelect($event))"
                >
                  <option value="">Sin partido</option>
                  @for (p of partidosJugadosEquipo(); track p.id) {
                    <option [value]="p.id">{{ p.etiqueta }}</option>
                  }
                </select>
              </ui-campo>
              <div class="ui-dialogo__acciones">
                <ui-boton
                  texto="Cancelar"
                  accionAttr="cerrar-dialogo"
                  (pulsar)="sancionarAbierto.set(false)"
                />
                <ui-boton texto="Guardar sanción" variante="primario" tipo="submit" />
              </div>
            </form>
          }
        </ui-dialogo>

        <!-- Diálogo: Fallo del Tribunal o anular sanción -->
        <ui-dialogo
          [abierto]="sancionAbierta()"
          [titulo]="tituloModalSancion()"
          (cerrar)="sancionAbierta.set(false)"
        >
          @if (sancionEditando(); as s) {
            <div class="ui-dialogo__form">
              <p class="l-pagina__subtitulo">{{ resumenModalSancion() }}</p>

              <form
                class="ui-dialogo__form"
                data-form="fallo"
                novalidate
                (submit)="guardarFallo($event)"
              >
                <ui-campo id="fallo-fechas" etiqueta="Fechas que fijó el Tribunal de Penas">
                  <input
                    class="ui-campo__control"
                    id="fallo-fechas"
                    name="fechas"
                    type="number"
                    min="1"
                    max="99"
                    required
                    inputmode="numeric"
                    [value]="falloFechas()"
                    (input)="falloFechas.set(valorInput($event))"
                  />
                </ui-campo>
                <ui-campo id="fallo-motivo" etiqueta="Motivo">
                  <input
                    class="ui-campo__control"
                    id="fallo-motivo"
                    name="motivo"
                    list="jug-motivos"
                    autocomplete="off"
                    [value]="falloMotivo()"
                    (input)="falloMotivo.set(valorInput($event))"
                  />
                </ui-campo>
                <ui-campo id="fallo-articulo" etiqueta="Artículo (opcional)">
                  <input
                    class="ui-campo__control"
                    id="fallo-articulo"
                    name="articulo"
                    autocomplete="off"
                    [value]="falloArticulo()"
                    (input)="falloArticulo.set(valorInput($event))"
                  />
                </ui-campo>
                <div class="ui-dialogo__acciones">
                  <ui-boton texto="Guardar fallo" variante="primario" tipo="submit" />
                </div>
              </form>

              <details class="f-jugadores__anular">
                <summary>Anular sanción</summary>
                <form
                  class="ui-dialogo__form"
                  data-form="anular"
                  novalidate
                  (submit)="confirmarAnularSancion($event)"
                >
                  <p class="l-pagina__subtitulo">
                    No se borra: queda en el historial como anulada.
                  </p>
                  <ui-campo id="anular-motivo" etiqueta="Motivo">
                    <textarea
                      class="ui-campo__control"
                      id="anular-motivo"
                      name="motivo"
                      rows="2"
                      required
                      [value]="anularMotivo()"
                      (input)="anularMotivo.set(valorInput($event))"
                    ></textarea>
                  </ui-campo>
                  <div class="ui-dialogo__acciones">
                    <ui-boton texto="Anular sanción" variante="peligro" tipo="submit" />
                  </div>
                </form>
              </details>
            </div>
          }
        </ui-dialogo>
      }
    }
  `,
})
export class JugadorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly sesion = inject(SesionService);
  private readonly toast = inject(ToastService);
  private readonly dialogo = inject(DialogoService);

  private readonly paramMap = toSignal(this.route.paramMap);
  protected readonly jugadorId = computed(() => this.paramMap()?.get('id') ?? '');

  protected readonly cargando = signal(true);
  protected readonly datos = signal<DatosJugador | null>(null);

  // Estado de filtros y consulta histórica
  protected readonly temporadaElegidaId = signal<string | null>(null);
  protected readonly fechaElegida = signal('');
  protected readonly temporadaForm = signal('');
  protected readonly diaForm = signal('');
  protected readonly vista = signal('inscripciones');
  protected readonly textoBusqueda = signal('');
  protected readonly cantidadMostrar = signal(POR_PAGINA);
  protected readonly ordenTabla = signal<OrdenTabla>({ clave: 'fecha', desc: true });

  // Modal Sancionar
  protected readonly sancionarAbierto = signal(false);
  protected readonly sanFechas = signal('1');
  protected readonly sanMotivo = signal('');
  protected readonly sanArticulo = signal('');
  protected readonly sanPartido = signal('');

  // Modal Fallo / Anular
  protected readonly sancionAbierta = signal(false);
  protected readonly sancionEditando = signal<Sancion | null>(null);
  protected readonly falloFechas = signal('1');
  protected readonly falloMotivo = signal('');
  protected readonly falloArticulo = signal('');
  protected readonly anularMotivo = signal('');

  protected readonly motivosFrecuentes = MOTIVOS_FRECUENTES;
  protected readonly formatearFecha = formatearFecha;
  protected readonly formatearCedula = formatearCedula;

  private cargaSeq = 0;
  private ultimoJugadorCargado = '';

  protected readonly puedeSancionar = computed(() =>
    puede(this.sesion.usuario(), 'gestionar:sanciones'),
  );

  protected readonly inscripcionSeleccionada = computed<Inscripcion | null>(() => {
    const d = this.datos();
    const id = this.jugadorId();
    if (!d?.ctx) return null;
    const dia = this.fechaElegida() || d.hoy;
    const activas = d.ctx.inscripciones.find(
      (i) =>
        i.jugador_id === id &&
        !i.anulacion &&
        i.fecha <= dia &&
        !(i.baja && i.baja.fecha <= dia),
    );
    if (activas) return activas;
    return (
      d.ctx.inscripciones
        .filter((i) => i.jugador_id === id)
        .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null
    );
  });

  protected readonly equipoSeleccionado = computed<Equipo | null>(() => {
    const d = this.datos();
    const ins = this.inscripcionSeleccionada();
    if (!d || !ins) return null;
    return this.equipoDe(d.historia, ins.equipo_temporada_id) ?? null;
  });

  protected readonly verDatosPersonales = computed(() => {
    const d = this.datos();
    const ins = this.inscripcionSeleccionada();
    if (!d || !ins) return false;
    return this.puedeVer(d.historia, ins.equipo_temporada_id, 'ver:datos-personales');
  });

  protected readonly fechaCalculo = computed(() => {
    const d = this.datos();
    const ins = this.inscripcionSeleccionada();
    if (!d) return hoyIso();
    const proximo = ins && d.ctx ? proximoPartido(d.ctx, ins.equipo_temporada_id, d.hoy) : null;
    return this.fechaElegida() || proximo?.dia || d.hoy;
  });

  protected readonly habilitacionActual = computed(() => {
    const d = this.datos();
    const ins = this.inscripcionSeleccionada();
    const equipo = this.equipoSeleccionado();
    const usuario = this.sesion.usuario();
    if (!d?.ctx || !ins) return null;
    return habilitacionVisible(
      habilitacionEnContexto(d.ctx, ins, this.fechaCalculo()),
      usuario,
      equipo?.id ?? '',
    );
  });

  protected readonly estadisticas = computed(() => {
    const d = this.datos();
    if (!d) return { partidos: 0, goles: 0, amarillas: 0, rojas: 0 };
    const partidos = d.historia.partidosJugados.filter((p) => p.partido.estado === 'jugado');
    const eventos = partidos.flatMap((p) => p.eventos);
    return {
      partidos: partidos.length,
      goles: eventos.filter((e) => e.tipo === 'gol').length,
      amarillas: eventos.filter((e) => e.tipo === 'amarilla').length,
      rojas: eventos.filter((e) => e.tipo === 'roja').length,
    };
  });

  protected readonly opcionesVista = computed<OpcionChip[]>(() => {
    const d = this.datos();
    const base: OpcionChip[] = [
      { valor: 'inscripciones', texto: 'Inscripciones' },
      { valor: 'partidos', texto: 'Partidos jugados' },
      { valor: 'sanciones', texto: 'Sanciones' },
    ];
    if (d?.historia.inscripciones.some((i) => this.puedeVer(d.historia, i.equipo_temporada_id, 'ver:deuda'))) {
      base.push({ valor: 'cargos', texto: 'Cargos y deudas' });
    }
    return base;
  });

  protected readonly columnasHistorial = computed<ColumnaTabla[]>(() => {
    const v = this.vista();
    if (v === 'partidos') {
      return [
        { clave: 'detalle', titulo: 'Partido', principal: true, ordenable: true },
        { clave: 'equipo', titulo: 'Equipo', ordenable: true, sinEtiqueta: true },
        { clave: 'fecha', titulo: 'Día', ordenable: true, sinEtiqueta: true },
        { clave: 'eventos', titulo: 'Formulario arbitral', sinEtiqueta: true },
      ];
    }
    if (v === 'sanciones') {
      return [
        { clave: 'detalle', titulo: 'Sanción', principal: true, ordenable: true },
        { clave: 'equipo', titulo: 'Equipo', ordenable: true, sinEtiqueta: true },
        { clave: 'fecha', titulo: 'Desde', ordenable: true },
        { clave: 'estado', titulo: 'Estado', sinEtiqueta: true },
        ...(this.puedeSancionar() ? [{ clave: 'acciones', titulo: 'Acciones', fin: true }] : []),
      ];
    }
    if (v === 'pases') {
      return [
        { clave: 'detalle', titulo: 'Pase', principal: true, ordenable: true },
        { clave: 'fecha', titulo: 'Día', ordenable: true, sinEtiqueta: true },
        { clave: 'estado', titulo: 'Estado', fin: true },
      ];
    }
    if (v === 'cargos') {
      return [
        { clave: 'detalle', titulo: 'Cargo', principal: true, ordenable: true },
        { clave: 'equipo', titulo: 'Equipo', ordenable: true, sinEtiqueta: true },
        { clave: 'fecha', titulo: 'Fecha', ordenable: true, sinEtiqueta: true },
        { clave: 'monto', titulo: 'Monto', numerica: true, ordenable: true },
        { clave: 'saldo', titulo: 'Saldo', numerica: true, ordenable: true },
        { clave: 'estado', titulo: 'Estado', fin: true },
      ];
    }
    return [
      { clave: 'detalle', titulo: 'Inscripción', principal: true, ordenable: true },
      { clave: 'equipo', titulo: 'Equipo', ordenable: true, sinEtiqueta: true },
      { clave: 'numero', titulo: 'Número', numerica: true, ordenable: true },
      { clave: 'fecha', titulo: 'Fecha', ordenable: true, sinEtiqueta: true },
      { clave: 'estado', titulo: 'Estado', sinEtiqueta: true },
    ];
  });

  private readonly filasHistorialOrdenadas = computed<FilaHistorialInterna[]>(() => {
    const d = this.datos();
    if (!d) return [];
    const { historia, hoy } = d;
    const v = this.vista();
    let filas: FilaHistorialInterna[];

    if (v === 'partidos') {
      filas = historia.partidosJugados.map((p) => ({
        id: p.partido.id,
        routerLink: ['/partidos', p.partido.id],
        fecha: p.partido.dia ?? '',
        detalle: `${this.nombreTemporada(historia, p.equipo_temporada_id)} · ${p.torneo?.nombre ?? ''} · vs ${this.nombreEquipo(historia, p.rivalId)}`,
        equipo: this.nombreEquipo(historia, p.equipo_temporada_id),
        eventos:
          p.partido.estado !== 'jugado'
            ? 'Partido sin jugar: firmó la planilla'
            : p.conFormulario
              ? `${p.eventos.filter((e) => e.tipo === 'gol').length} goles · ${p.eventos.filter((e) => e.tipo === 'amarilla').length} amarillas · ${p.eventos.filter((e) => e.tipo === 'roja').length} rojas`
              : 'Sin formulario arbitral',
      }));
    } else if (v === 'sanciones') {
      filas = historia.sanciones.map((s) => ({
        id: s.id,
        fecha: s.fecha,
        detalle: `${this.nombreTemporada(historia, s.equipo_temporada_id)} · ${s.fechas} ${
          s.fechas === 1 ? 'fecha' : 'fechas'
        } · ${ORIGEN_TEXTO[s.origen] ?? s.origen}${s.motivo ? ` · ${s.motivo}` : ''}${
          s.articulo ? ` (art. ${s.articulo})` : ''
        }${
          s.origen === 'roja' && !s.fallo_el && !s.anulacion
            ? ' · falta el fallo del Tribunal'
            : ''
        }`,
        equipo: this.nombreEquipo(historia, s.equipo_temporada_id),
        estadoBadge: {
          tipo: estadoSancion(s, {
            fecha: hoy,
            partidosEquipo: historia.partidosDeEquipo(s.equipo_temporada_id),
          }),
        },
        atenuada: !!s.anulacion,
        sancionIdAccion: !s.anulacion && s.tipo === 'suspension' ? s.id : undefined,
      }));
    } else if (v === 'pases') {
      const insDe = (id: string | null) => historia.inscripciones.find((i) => i.id === id);
      filas = historia.pases.map((p) => ({
        id: p.id,
        fecha: p.fecha,
        detalle: `${this.nombreEquipo(historia, insDe(p.inscripcion_origen_id)?.equipo_temporada_id)} → ${this.nombreEquipo(historia, insDe(p.inscripcion_destino_id)?.equipo_temporada_id)}`,
        estadoBadge: {
          tipo: p.anulacion ? 'anulada' : 'cumplida',
          texto: p.anulacion ? 'Pase anulado' : 'Pase registrado',
        },
        atenuada: !!p.anulacion,
      }));
    } else if (v === 'cargos') {
      filas = historia.cargos
        .filter((c) => this.puedeVer(historia, c.equipo_temporada_id, 'ver:deuda'))
        .map((c) => {
          const saldo = saldoCargo(c, historia.movimientosDe(c.id), hoy);
          return {
            id: c.id,
            fecha: c.fecha,
            detalle: `${this.nombreTemporada(historia, c.equipo_temporada_id)} · ${c.concepto}`,
            equipo: this.nombreEquipo(historia, c.equipo_temporada_id),
            unidad: c.unidad,
            monto: c.monto,
            saldo,
            estadoBadge: {
              tipo: c.anulacion ? 'anulada' : saldo > 0 ? 'deuda' : 'cumplida',
              texto: c.anulacion ? 'Cargo anulado' : saldo > 0 ? 'Pendiente' : 'Pagado',
            },
            atenuada: !!c.anulacion,
          };
        });
    } else {
      filas = historia.inscripciones.map((i) => ({
        id: i.id,
        fecha: i.fecha,
        detalle: this.nombreTemporada(historia, i.equipo_temporada_id),
        equipo: this.nombreEquipo(historia, i.equipo_temporada_id),
        numero: i.numero_lbf,
        estadoBadge: {
          tipo: i.anulacion ? 'anulada' : i.baja ? 'cumplida' : 'habilitado',
          texto: i.anulacion
            ? 'Inscripción anulada'
            : i.baja
              ? `Baja por ${i.baja.motivo} · ${formatearFecha(i.baja.fecha)}`
              : 'Inscripción activa',
        },
        atenuada: !!i.anulacion || !!i.baja,
      }));
    }

    const texto = this.textoBusqueda();
    if (texto) {
      const normalizado = normalizarBusqueda(texto);
      filas = filas.filter((f) =>
        normalizarBusqueda(`${f.detalle} ${f.equipo ?? ''}`).includes(normalizado),
      );
    }

    const ord = this.ordenTabla();
    const valorOrden = (f: FilaHistorialInterna): string | number => {
      switch (ord.clave) {
        case 'detalle':
          return f.detalle;
        case 'equipo':
          return f.equipo ?? '';
        case 'numero':
          return f.numero ?? 0;
        case 'monto':
          return f.monto ?? 0;
        case 'saldo':
          return f.saldo ?? 0;
        case 'fecha':
        default:
          return f.fecha;
      }
    };
    return ordenarPor(filas, valorOrden, ord.desc);
  });

  protected readonly totalHistorial = computed(() => this.filasHistorialOrdenadas().length);

  protected readonly filasHistorial = computed<FilaTabla[]>(() => {
    const v = this.vista();
    return this.filasHistorialOrdenadas()
      .slice(0, this.cantidadMostrar())
      .map((f) => ({
        id: f.id,
        routerLink: f.routerLink,
        atenuada: f.atenuada,
        datos: f,
        celdas: {
          detalle: f.detalle,
          equipo: f.equipo ?? '',
          numero: f.numero,
          eventos: f.eventos ?? '',
          fecha: formatearFecha(f.fecha),
          ...(v === 'cargos'
            ? {
                monto: formatearImporte(f.monto ?? 0, f.unidad),
                saldo: formatearImporte(f.saldo ?? 0, f.unidad),
              }
            : {}),
          estado: '',
          acciones: '',
        },
      }));
  });

  protected readonly partidosJugadosEquipo = computed(() => {
    const d = this.datos();
    const ins = this.inscripcionSeleccionada();
    if (!d?.ctx || !ins) return [];
    return (d.ctx.partidosPorEquipo.get(ins.equipo_temporada_id) ?? [])
      .filter((p): p is Partido & { dia: string } => p.estado === 'jugado' && !!p.dia)
      .sort((a, b) => b.dia.localeCompare(a.dia))
      .map((p) => {
        const rivalId = p.local_id === ins.equipo_temporada_id ? p.visitante_id : p.local_id;
        return {
          id: p.id,
          etiqueta: `${formatearFechaCorta(p.dia)} · vs ${this.nombreEquipo(d.historia, rivalId)}`,
        };
      });
  });

  protected readonly tituloModalSancion = computed(() => {
    const s = this.sancionEditando();
    if (!s) return 'Suspensión';
    if (s.origen === 'roja') return 'Suspensión por roja';
    if (s.origen === 'acumulacion') return 'Suspensión por amarillas';
    return 'Suspensión';
  });

  protected readonly resumenModalSancion = computed(() => {
    const d = this.datos();
    const s = this.sancionEditando();
    if (!d || !s) return '';
    const pendientes = fechasPendientes(s, d.historia.partidosDeEquipo(s.equipo_temporada_id), d.hoy);
    const quedan = pendientes
      ? `le ${pendientes === 1 ? 'queda 1' : `quedan ${pendientes}`}`
      : 'cumplida';
    const fallo = s.fallo_el ? ` · falló el Tribunal el ${formatearFecha(s.fallo_el)}` : '';
    return `Desde el ${formatearFecha(s.fecha)} · ${s.fechas} ${
      s.fechas === 1 ? 'fecha' : 'fechas'
    } · ${quedan}${fallo}`;
  });

  constructor() {
    effect(() => {
      const id = this.jugadorId();
      this.sesion.usuario();
      versionDatosSignal();
      temporadaVistaSignal();
      this.temporadaElegidaId();
      void this.cargar(id);
    });
  }

  private async cargar(id: string): Promise<void> {
    const seq = ++this.cargaSeq;
    if (!id) {
      this.datos.set(null);
      this.cargando.set(false);
      return;
    }

    const cambioJugador = id !== this.ultimoJugadorCargado;
    if (cambioJugador) {
      this.ultimoJugadorCargado = id;
      this.cargando.set(true);
      this.temporadaElegidaId.set(null);
      this.fechaElegida.set('');
      this.diaForm.set('');
      this.vista.set('inscripciones');
      this.textoBusqueda.set('');
      this.cantidadMostrar.set(POR_PAGINA);
      this.ordenTabla.set({ clave: 'fecha', desc: true });
    }

    const hoy = hoyIso();
    const [historia, actual] = await Promise.all([historialJugador(id), temporadaActual(hoy)]);
    if (seq !== this.cargaSeq) return;

    if (!historia.jugador) {
      this.datos.set({ historia, actual, temporadas: [], temporada: null, ctx: null, hoy });
      this.cargando.set(false);
      return;
    }

    const inscripciones = historia.inscripciones;
    const temporadas = [...historia.temporadas.values()]
      .filter((t) =>
        inscripciones.some(
          (i) => historia.equiposTemporada.get(i.equipo_temporada_id)?.temporada_id === t.id,
        ),
      )
      .sort((a, b) => b.anio - a.anio);

    const elegida = this.temporadaElegidaId();
    const temporada =
      (elegida ? temporadas.find((t) => t.id === elegida) : null) ??
      temporadas.find((t) => t.id === actual.id) ??
      temporadas[0] ??
      null;

    if (!temporada) {
      this.datos.set({ historia, actual, temporadas, temporada: null, ctx: null, hoy });
      this.cargando.set(false);
      return;
    }

    const ctx = await contextoTemporada(temporada.id);
    if (seq !== this.cargaSeq) return;

    this.temporadaForm.set(temporada.id);
    this.datos.set({ historia, actual, temporadas, temporada, ctx, hoy });
    this.cargando.set(false);
  }

  private equipoDe(historia: HistorialJugador, etId: string | undefined): Equipo | undefined {
    if (!etId) return undefined;
    const equipoId = historia.equiposTemporada.get(etId)?.equipo_id;
    return equipoId ? historia.equipos.get(equipoId) : undefined;
  }

  private nombreEquipo(historia: HistorialJugador, etId: string | undefined): string {
    return this.equipoDe(historia, etId)?.nombre ?? 'Sin equipo anterior';
  }

  private nombreTemporada(historia: HistorialJugador, etId: string): string {
    const temporadaId = historia.equiposTemporada.get(etId)?.temporada_id;
    return temporadaId ? (historia.temporadas.get(temporadaId)?.nombre ?? '') : '';
  }

  private puedeVer(historia: HistorialJugador, etId: string, accion: string): boolean {
    return puede(this.sesion.usuario(), accion, { equipo_id: this.equipoDe(historia, etId)?.id });
  }

  protected nombreCupo(cupo: Cupo): string {
    return CUPOS[cupo];
  }

  protected badgeDeFila(fila: FilaTabla): EstadoBadge | null {
    const f = fila.datos as FilaHistorialInterna | undefined;
    return f?.estadoBadge ?? null;
  }

  protected sancionIdDeFila(fila: FilaTabla): string | null {
    const f = fila.datos as FilaHistorialInterna | undefined;
    return f?.sancionIdAccion ?? null;
  }

  // ---------- Consulta de fecha / temporada ----------

  protected onDiaInput(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    input.setCustomValidity('');
    this.diaForm.set(input.value);
  }

  protected consultarEstado(evento: Event): void {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    const textoDia = this.diaForm().trim();
    const fecha = textoDia ? parsearFecha(textoDia) : '';
    const input = form.elements.namedItem('dia') as HTMLInputElement | null;
    if (textoDia && !fecha) {
      input?.setCustomValidity('Revisá la fecha. Usá por ejemplo 1/12/2026.');
      input?.reportValidity();
      return;
    }
    this.fechaElegida.set(fecha ?? '');
    this.diaForm.set(fecha ? formatearFecha(fecha) : '');
    const tempId = this.temporadaForm();
    if (tempId && tempId !== this.temporadaElegidaId()) {
      this.temporadaElegidaId.set(tempId);
    }
  }

  // ---------- Historial ----------

  protected cambiarVista(nueva: string): void {
    this.vista.set(nueva);
    this.cantidadMostrar.set(POR_PAGINA);
    this.ordenTabla.set({ clave: 'fecha', desc: true });
  }

  protected onBuscar(valor: string): void {
    this.textoBusqueda.set(valor);
    this.cantidadMostrar.set(POR_PAGINA);
  }

  protected onOrdenar(clave: string): void {
    this.ordenTabla.update((actual) => ({
      clave,
      desc: actual.clave === clave && !actual.desc,
    }));
  }

  protected onMostrarMas(): void {
    this.cantidadMostrar.update((n) => n + POR_PAGINA);
  }

  // ---------- Sancionar ----------

  protected abrirSancionar(): void {
    if (!this.inscripcionSeleccionada()) return;
    this.sanFechas.set('1');
    this.sanMotivo.set('');
    this.sanArticulo.set('');
    this.sanPartido.set('');
    this.sancionarAbierto.set(true);
  }

  protected onSanFechasInput(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    input.setCustomValidity('');
    this.sanFechas.set(input.value);
  }

  protected async guardarNuevaSancion(evento: Event): Promise<void> {
    evento.preventDefault();
    const d = this.datos();
    const ins = this.inscripcionSeleccionada();
    const jugador = d?.historia.jugador;
    if (!d?.temporada || !d.ctx || !ins || !jugador) return;

    const form = evento.target as HTMLFormElement;
    const fechas = Number(this.sanFechas());
    const inputFechas = form.querySelector<HTMLInputElement>('#san-fechas');
    if (!Number.isInteger(fechas) || fechas < 1) {
      inputFechas?.setCustomValidity('Escribí cuántas fechas, por ejemplo 2.');
      inputFechas?.reportValidity();
      return;
    }

    const partidoId = this.sanPartido();
    const partido = (d.ctx.partidosPorEquipo.get(ins.equipo_temporada_id) ?? []).find(
      (p) => p.id === partidoId,
    );

    await crearSancion({
      temporada_id: d.temporada.id,
      tipo: 'suspension',
      origen: 'manual',
      jugador_id: jugador.id,
      persona: null,
      inscripcion_id: ins.id,
      equipo_temporada_id: ins.equipo_temporada_id,
      fechas,
      monto: 0,
      partido_id: partido?.id ?? null,
      fecha: partido?.dia ?? d.hoy,
      observaciones: '',
      motivo: this.sanMotivo().trim() || null,
      articulo: sinArticulo(this.sanArticulo()),
      fallo_el: null,
      anulacion: null,
    });

    this.sancionarAbierto.set(false);
    this.vista.set('sanciones');
    await this.cargar(jugador.id);
    this.toast.mostrar(
      `Sanción guardada: ${fechas} ${fechas === 1 ? 'fecha' : 'fechas'} de suspensión.`,
    );
  }

  // ---------- Fallo del Tribunal o anular ----------

  protected abrirSancion(sancionId: string): void {
    const d = this.datos();
    const s = d?.historia.sanciones.find((x) => x.id === sancionId);
    if (!s) return;
    this.sancionEditando.set(s);
    this.falloFechas.set(String(s.fechas));
    this.falloMotivo.set(s.motivo ?? '');
    this.falloArticulo.set(s.articulo ?? '');
    this.anularMotivo.set('');
    this.sancionAbierta.set(true);
  }

  protected async guardarFallo(evento: Event): Promise<void> {
    evento.preventDefault();
    const d = this.datos();
    const s = this.sancionEditando();
    if (!d || !s) return;

    const fechas = Number(this.falloFechas());
    if (!Number.isInteger(fechas) || fechas < 1) return;

    const nota = `Fallo del Tribunal de Penas del ${formatearFecha(d.hoy)}${
      fechas !== s.fechas ? `: de ${s.fechas} a ${fechas} fechas` : ''
    }.`;
    await registrarFallo(s.id, {
      fechas,
      motivo: this.falloMotivo().trim() || null,
      articulo: sinArticulo(this.falloArticulo()),
      fallo_el: d.hoy,
      observaciones: s.observaciones ? `${s.observaciones} ${nota}` : nota,
    });

    this.sancionAbierta.set(false);
    await this.cargar(this.jugadorId());
    this.toast.mostrar(
      `Guardaste el fallo: ${fechas} ${fechas === 1 ? 'fecha' : 'fechas'} de suspensión.`,
    );
  }

  protected async confirmarAnularSancion(evento: Event): Promise<void> {
    evento.preventDefault();
    const s = this.sancionEditando();
    const usuario = this.sesion.usuario();
    if (!s || !usuario) return;

    const motivo = this.anularMotivo().trim();
    if (!motivo) return;

    const ok = await this.dialogo.confirmar({
      titulo: '¿Anular la sanción?',
      texto: 'Queda en el historial como anulada y deja de contar para la habilitación.',
      textoConfirmar: 'Anular sanción',
      peligro: true,
    });
    if (!ok) return;

    await anularSancion(s.id, { motivo, responsable: usuario.id });
    this.sancionAbierta.set(false);
    await this.cargar(this.jugadorId());
    this.toast.mostrar('La sanción quedó anulada.');
  }

  protected valorInput(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected valorSelect(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }
}
