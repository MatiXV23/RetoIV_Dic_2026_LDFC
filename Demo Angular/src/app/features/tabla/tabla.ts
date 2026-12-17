import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { equipoDelUsuario } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { type EquipoEnTemporada, equiposDeTemporada } from '../../core/data/equipos';
import { type ContextoTemporada, contextoTemporada } from '../../core/data/habilitaciones';
import { listarFechas, partidosDeFechas } from '../../core/data/partidos';
import {
  listarTorneos,
  temporadaEnVista,
  temporadaVistaSignal,
} from '../../core/data/temporadas';
import type { Equipo, Fecha, Partido, Temporada, Torneo } from '../../core/domain/modelos';
import {
  calcularFairPlay,
  calcularGoleadores,
  calcularTabla,
} from '../../core/domain/tabla-posiciones';
import { hoyIso } from '../../core/formato';
import {
  type ColumnaTabla,
  type FilaTabla,
  type OpcionSegmento,
  UiCeldaDirective,
  UiEscudo,
  UiListaTabla,
  UiSegmentos,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

const GOLEADORES_POR_PAGINA = 20;

interface FiltroTabla {
  valor: string;
  texto: string;
  ids: string[];
}

interface DatosFilaEquipo {
  equipo: Equipo | undefined;
}

interface DatosFilaGoleador {
  pos: number;
  nombreJugador: string;
  equipo: Equipo | undefined;
}

function conSigno(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

/**
 * Tabla de posiciones y goleadores, calculadas con los resultados (core/domain/tabla-posiciones.ts).
 * Mismo orden de columnas que las piezas de la liga: posición, escudo, equipo, PJ, DIF, PTS.
 */
@Component({
  selector: 'app-tabla',
  imports: [UiCeldaDirective, UiEscudo, UiListaTabla, UiSegmentos, UiSkeleton, UiVacio],
  styleUrl: './tabla.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else if (temporada(); as temp) {
      <section class="l-pagina f-tabla">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Tabla y goleadores</h1>
            <p class="l-pagina__subtitulo">
              {{ temp.nombre }} ·
              {{ jugados() === 1 ? '1 partido jugado' : jugados() + ' partidos jugados' }}
            </p>
          </div>
        </header>

        <ui-segmentos
          etiqueta="Qué partidos contar"
          accionAttr="filtrar"
          [elegido]="filtro()"
          [opciones]="opcionesSegmento()"
          (elegidoChange)="alCambiarFiltro($event)"
        />

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Posiciones</h2>
          <ui-lista-tabla
            etiqueta="Tabla de posiciones"
            [compacta]="true"
            [columnas]="columnasPosiciones"
            [filas]="filasPosiciones()"
            [tieneVacio]="true"
          >
            <ng-template uiCelda="equipo" let-fila>
              @let eq = equipoDeFila(fila);
              @let esMio = esMiEquipo(eq);
              <span class="f-tabla__equipo" [class.f-tabla__equipo--mio]="esMio">
                @if (eq) {
                  <ui-escudo [equipo]="eq" />
                }
                <span class="f-tabla__nombre">{{ eq?.nombre ?? '—' }}</span>
                @if (esMio) {
                  <span class="f-tabla__tu-equipo">Tu equipo</span>
                }
              </span>
            </ng-template>
            <ng-template uiCelda="pts" let-fila>
              <strong>{{ fila.celdas['pts'] }}</strong>
            </ng-template>
            <ui-vacio tabla-vacio icono="tabla" titulo="Todavía no hay partidos en esta rueda" />
          </ui-lista-tabla>
          <p class="f-tabla__nota">
            Los empates en puntos se ordenan por diferencia de gol y goles a favor. Es un orden
            provisorio: el desempate oficial lo define el reglamento (art. 83).
          </p>
        </section>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Goleadores</h2>
          <ui-lista-tabla
            etiqueta="Goleadores"
            [columnas]="columnasGoleadores"
            [filas]="filasGoleadores()"
            [total]="goleadores().length"
            [tieneVacio]="true"
            (mostrarMas)="mostrarMasGoleadores()"
          >
            <ng-template uiCelda="jugador" let-fila>
              @let datos = datosGoleador(fila);
              <span class="f-tabla__pos-movil">{{ datos.pos }}.</span> {{ datos.nombreJugador }}
            </ng-template>
            <ng-template uiCelda="equipo" let-fila>
              @let datos = datosGoleador(fila);
              @let eq = datos.equipo;
              <span class="f-tabla__equipo" [class.f-tabla__equipo--mio]="esMiEquipo(eq)">
                @if (eq) {
                  <ui-escudo [equipo]="eq" />
                }
                <span>{{ eq?.nombre ?? '—' }}</span>
              </span>
            </ng-template>
            <ng-template uiCelda="goles" let-fila>
              <strong class="f-tabla__goles">{{ fila.celdas['goles'] }}</strong>
            </ng-template>
            <ui-vacio
              tabla-vacio
              icono="tabla"
              titulo="Todavía no hay goles"
              texto="Aparecen cuando se cargan los formularios arbitrales."
            />
          </ui-lista-tabla>
        </section>

        <section class="l-pagina__seccion f-tabla__fair-play">
          <h2 class="l-pagina__seccion-titulo">Fair play</h2>
          <ui-lista-tabla
            etiqueta="Tarjetas por equipo"
            [compacta]="true"
            [columnas]="columnasFairPlay"
            [filas]="filasFairPlay()"
            [tieneVacio]="true"
          >
            <ng-template uiCelda="equipo" let-fila>
              @let eq = equipoDeFila(fila);
              <span class="f-tabla__equipo" [class.f-tabla__equipo--mio]="esMiEquipo(eq)">
                @if (eq) {
                  <ui-escudo [equipo]="eq" />
                }
                <span class="f-tabla__nombre">{{ eq?.nombre ?? '—' }}</span>
              </span>
            </ng-template>
            <ui-vacio tabla-vacio icono="tarjeta" titulo="Todavía no hay tarjetas" />
          </ui-lista-tabla>
          <p class="f-tabla__nota">
            Primero el que tiene menos rojas y, después, menos amarillas. Es un orden provisorio: el
            reglamento no define un puntaje de fair play.
          </p>
        </section>
      </section>
    }
  `,
})
export class TablaComponent {
  private readonly sesion = inject(SesionService);

  protected readonly cargando = signal(true);
  protected readonly temporada = signal<Temporada | null>(null);
  private readonly equipos = signal<EquipoEnTemporada[]>([]);
  private readonly torneos = signal<Torneo[]>([]);
  private readonly fechas = signal<Fecha[]>([]);
  private readonly partidos = signal<Partido[]>([]);
  private readonly contexto = signal<ContextoTemporada | null>(null);

  protected readonly filtro = signal('todo');
  private readonly goleadoresVisibles = signal(GOLEADORES_POR_PAGINA);

  private cargaId = 0;
  private ultimaTemporadaId: string | null = null;

  protected readonly columnasPosiciones: ColumnaTabla[] = [
    { clave: 'pos', titulo: '#', numerica: true },
    { clave: 'equipo', titulo: 'Equipo', principal: true },
    { clave: 'pj', titulo: 'PJ', numerica: true },
    { clave: 'pg', titulo: 'PG', numerica: true, soloDesktop: true },
    { clave: 'pe', titulo: 'PE', numerica: true, soloDesktop: true },
    { clave: 'pp', titulo: 'PP', numerica: true, soloDesktop: true },
    { clave: 'gf', titulo: 'GF', numerica: true, soloDesktop: true },
    { clave: 'gc', titulo: 'GC', numerica: true, soloDesktop: true },
    { clave: 'dif', titulo: 'DIF', numerica: true },
    { clave: 'pts', titulo: 'PTS', numerica: true },
  ];

  protected readonly columnasGoleadores: ColumnaTabla[] = [
    { clave: 'pos', titulo: 'Pos.', numerica: true, soloDesktop: true },
    { clave: 'jugador', titulo: 'Jugador', principal: true },
    { clave: 'equipo', titulo: 'Equipo', sinEtiqueta: true },
    { clave: 'goles', titulo: 'Goles', numerica: true, fin: true },
  ];

  protected readonly columnasFairPlay: ColumnaTabla[] = [
    { clave: 'equipo', titulo: 'Equipo', principal: true },
    { clave: 'amarillas', titulo: 'Amarillas', numerica: true },
    { clave: 'rojas', titulo: 'Rojas', numerica: true },
  ];

  private readonly miEquipoId = computed(() => equipoDelUsuario(this.sesion.usuario()));

  private readonly torneoDeFecha = computed(
    () => new Map(this.fechas().map((f) => [f.id, f.torneo_id])),
  );

  private readonly equipoPorEt = computed(
    () => new Map(this.equipos().map((et) => [et.id, et.equipo])),
  );

  // "Temporada" suma las ruedas que cuentan para el acumulado; las de tipo Liguilla van aparte. Además, cada rueda sola.
  private readonly filtros = computed<FiltroTabla[]>(() => {
    const lista = this.torneos();
    const ruedas = lista.filter((t) => t.tipo === 'rueda');
    return [
      { valor: 'todo', texto: 'Temporada', ids: ruedas.map((t) => t.id) },
      ...lista.map((t) => ({ valor: t.id, texto: t.nombre, ids: [t.id] })),
    ];
  });

  protected readonly opcionesSegmento = computed<OpcionSegmento[]>(() =>
    this.filtros().map(({ valor, texto }) => ({ valor, texto })),
  );

  private readonly partidosDelFiltro = computed(() => {
    const ids = this.filtros().find((f) => f.valor === this.filtro())?.ids ?? [];
    const mapa = this.torneoDeFecha();
    return this.partidos().filter((p) => ids.includes(mapa.get(p.fecha_id) ?? ''));
  });

  private readonly tablaCalculada = computed(() => {
    const temp = this.temporada();
    if (!temp) return [];
    const delFiltro = this.partidosDelFiltro();
    // En una rueda solo aparecen los que la juegan; en la temporada, todos menos los que se dieron de baja sin jugar.
    const participan = new Set(delFiltro.flatMap((p) => [p.local_id, p.visitante_id]));
    const filtroActual = this.filtro();
    return calcularTabla(
      this.equipos()
        .filter((et) => participan.has(et.id) || (filtroActual === 'todo' && !et.baja))
        .map((et) => et.id),
      delFiltro,
      temp.parametros,
    );
  });

  private readonly jugadosIds = computed(
    () => new Set(this.partidosDelFiltro().filter((p) => p.estado === 'jugado').map((p) => p.id)),
  );

  protected readonly jugados = computed(() => this.jugadosIds().size);

  private readonly eventosDelFiltro = computed(() => {
    const ctx = this.contexto();
    if (!ctx) return [];
    const ids = this.jugadosIds();
    return ctx.eventosTemporada.filter((e) => ids.has(e.partido_id));
  });

  protected readonly goleadores = computed(() => calcularGoleadores(this.eventosDelFiltro()));

  private readonly fairPlay = computed(() =>
    calcularFairPlay(
      this.tablaCalculada().map((f) => f.equipo_temporada_id),
      this.eventosDelFiltro(),
    ),
  );

  protected readonly filasPosiciones = computed<FilaTabla[]>(() => {
    const mapaEquipos = this.equipoPorEt();
    return this.tablaCalculada().map((fila) => {
      const equipo = mapaEquipos.get(fila.equipo_temporada_id);
      return {
        id: fila.equipo_temporada_id,
        datos: { equipo } satisfies DatosFilaEquipo,
        celdas: {
          pos: fila.posicion,
          equipo: equipo?.nombre ?? '—',
          pj: fila.pj,
          pg: fila.pg,
          pe: fila.pe,
          pp: fila.pp,
          gf: fila.gf,
          gc: fila.gc,
          dif: conSigno(fila.dif),
          pts: fila.pts,
        },
      };
    });
  });

  protected readonly filasGoleadores = computed<FilaTabla[]>(() => {
    const ctx = this.contexto();
    const mapaEquipos = this.equipoPorEt();
    return this.goleadores()
      .slice(0, this.goleadoresVisibles())
      .map((g, i) => {
        const jugador = ctx?.jugadores.get(g.jugador_id);
        const equipo = mapaEquipos.get(g.equipo_temporada_id);
        const nombreJugador = jugador ? `${jugador.nombre} ${jugador.apellido}` : '—';
        return {
          id: g.jugador_id,
          routerLink: ['/jugadores', g.jugador_id],
          datos: { pos: i + 1, nombreJugador, equipo } satisfies DatosFilaGoleador,
          celdas: {
            pos: i + 1,
            jugador: nombreJugador,
            equipo: equipo?.nombre ?? '—',
            goles: g.goles,
          },
        };
      });
  });

  protected readonly filasFairPlay = computed<FilaTabla[]>(() => {
    const mapaEquipos = this.equipoPorEt();
    return this.fairPlay().map((f) => {
      const equipo = mapaEquipos.get(f.equipo_temporada_id);
      return {
        id: f.equipo_temporada_id,
        datos: { equipo } satisfies DatosFilaEquipo,
        celdas: {
          equipo: equipo?.nombre ?? '—',
          amarillas: f.amarillas,
          rojas: f.rojas,
        },
      };
    });
  });

  constructor() {
    effect(() => {
      temporadaVistaSignal();
      versionDatosSignal();
      void this.cargar();
    });
  }

  private async cargar(): Promise<void> {
    const esta = ++this.cargaId;
    const { temporada } = await temporadaEnVista(hoyIso());
    const [equipos, torneos, ctx] = await Promise.all([
      equiposDeTemporada(temporada.id),
      listarTorneos(temporada.id),
      contextoTemporada(temporada.id),
    ]);
    const fechas = await listarFechas(torneos.map((t) => t.id));
    const partidos = await partidosDeFechas(fechas.map((f) => f.id));
    if (esta !== this.cargaId) return;

    const cambioTemporada = this.ultimaTemporadaId !== temporada.id;
    this.ultimaTemporadaId = temporada.id;

    this.temporada.set(temporada);
    this.equipos.set(equipos);
    this.torneos.set(torneos);
    this.fechas.set(fechas);
    this.partidos.set(partidos);
    this.contexto.set(ctx);

    if (cambioTemporada || !this.filtros().some((f) => f.valor === this.filtro())) {
      this.filtro.set('todo');
      this.goleadoresVisibles.set(GOLEADORES_POR_PAGINA);
    }
    this.cargando.set(false);
  }

  protected alCambiarFiltro(valor: string): void {
    this.filtro.set(valor || 'todo');
    this.goleadoresVisibles.set(GOLEADORES_POR_PAGINA);
  }

  protected mostrarMasGoleadores(): void {
    this.goleadoresVisibles.update((n) => n + GOLEADORES_POR_PAGINA);
  }

  protected equipoDeFila(fila: FilaTabla): Equipo | undefined {
    return (fila.datos as DatosFilaEquipo | undefined)?.equipo;
  }

  protected datosGoleador(fila: FilaTabla): DatosFilaGoleador {
    return fila.datos as DatosFilaGoleador;
  }

  protected esMiEquipo(equipo: Equipo | undefined): boolean {
    const mio = this.miEquipoId();
    return !!equipo && !!mio && equipo.id === mio;
  }
}
