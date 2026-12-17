import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { contextoTemporada } from '../../core/data/habilitaciones';
import { sancionesDeTemporada } from '../../core/data/sanciones';
import { listarTemporadas, temporadaActual } from '../../core/data/temporadas';
import { aPesos } from '../../core/domain/cotizaciones';
import { saldoCargo, saldoEnPesos } from '../../core/domain/deuda';
import type {
  Equipo,
  EstadoSancion,
  OrigenSancion,
  Sancion,
  Temporada,
} from '../../core/domain/modelos';
import {
  estadoSancion,
  fechasPendientes,
  ROLES_SANCIONABLES,
} from '../../core/domain/sanciones';
import {
  formatearFecha,
  formatearImporte,
  formatearMonto,
  hoyIso,
} from '../../core/formato';
import {
  type ColumnaTabla,
  type FilaTabla,
  normalizarBusqueda,
  type OpcionSegmento,
  ordenarPor,
  type OrdenTabla,
  type TipoEstado,
  UiBusquedaLista,
  UiCampo,
  UiCeldaDirective,
  UiEscudo,
  UiEstado,
  UiListaTabla,
  UiSegmentos,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

const POR_PAGINA = 25;

type VistaSanciones = 'sanciones' | 'equipos' | 'jugadores';

const VISTAS: OpcionSegmento[] = [
  { valor: 'sanciones', texto: 'Sanciones' },
  { valor: 'equipos', texto: 'Por equipo' },
  { valor: 'jugadores', texto: 'Por jugador' },
];

const ORIGEN: Record<OrigenSancion, string> = {
  roja: 'Roja',
  acumulacion: 'Acumulación de amarillas',
  'multa-rojas': 'Multa por expulsados',
  manual: 'Manual',
};

const ORDEN_ESTADO: Record<EstadoSancion, number> = { vigente: 0, cumplida: 1, anulada: 2 };

/** Una sanción con todo lo que hace falta para mostrarla y filtrarla. */
interface RegistroSancion {
  sancion: Sancion;
  temporada: string;
  sancionado: string;
  equipoNombre: string;
  equipoClave: string;
  equipo: Equipo | undefined;
  estado: EstadoSancion;
  pendientes: number;
  saldo: number;
  montoPesos: number;
}

/** Totales de un equipo en la vista "Por equipo". Las anuladas no suman. */
interface GrupoEquipo {
  clave: string;
  nombre: string;
  equipo: Equipo | undefined;
  suspensiones: number;
  fechas: number;
  multas: number;
  monto: number;
  vigentes: number;
}

interface GrupoJugador {
  jugador_id: string;
  nombre: string;
  equipos: Set<string>;
  sanciones: number;
  fechas: number;
  pendientes: number;
  ultima: string;
}

async function registrosDeTemporada(temporada: Temporada, hoy: string): Promise<RegistroSancion[]> {
  const [ctx, sanciones] = await Promise.all([
    contextoTemporada(temporada.id),
    sancionesDeTemporada(temporada.id),
  ]);
  const cargos = new Map([...ctx.cargosPorEquipo.values()].flat().map((c) => [c.id, c]));

  return sanciones.map((s) => {
    const equipo = ctx.equipos.get(ctx.equiposTemporada.get(s.equipo_temporada_id)?.equipo_id ?? '');
    const partidosEquipo = ctx.partidosPorEquipo.get(s.equipo_temporada_id) ?? [];
    const cargo = s.cargo_id ? cargos.get(s.cargo_id) : undefined;
    const saldo = cargo
      ? saldoEnPesos(
          cargo,
          saldoCargo(cargo, ctx.movimientosPorCargo.get(cargo.id) ?? [], hoy),
          ctx.cotizaciones,
          hoy,
        )
      : 0;
    const estadoHoy = estadoSancion(s, { partidosEquipo, fecha: hoy, saldoMulta: saldo });
    const jugador = s.jugador_id ? ctx.jugadores.get(s.jugador_id) : undefined;
    const equipoNombre = equipo?.nombre ?? 'Sin equipo';
    return {
      sancion: s,
      temporada: temporada.nombre,
      sancionado: jugador
        ? `${jugador.nombre} ${jugador.apellido}`
        : s.persona
          ? `${s.persona.nombre} (${ROLES_SANCIONABLES[s.persona.rol] ?? s.persona.rol})`
          : equipoNombre,
      equipoNombre,
      equipoClave: equipo?.id ?? s.equipo_temporada_id,
      equipo,
      estado: estadoHoy,
      pendientes:
        estadoHoy === 'vigente' && s.tipo === 'suspension'
          ? s.fecha >= hoy
            ? s.fechas
            : fechasPendientes(s, partidosEquipo, hoy)
          : 0,
      saldo,
      montoPesos:
        s.tipo === 'multa' ? (aPesos(s.monto, s.unidad ?? 'UYU', ctx.cotizaciones, s.fecha) ?? 0) : 0,
    };
  });
}

function detalleSancion(s: Sancion): string {
  const partes = [ORIGEN[s.origen] ?? (s.tipo === 'multa' ? 'Multa' : 'Suspensión')];
  if (s.tipo === 'suspension') partes.push(s.fechas === 1 ? '1 fecha' : `${s.fechas} fechas`);
  else partes.push(formatearImporte(s.monto, s.unidad));
  if (s.motivo) partes.push(s.articulo ? `${s.motivo} (art. ${s.articulo})` : s.motivo);
  if (s.origen === 'roja' && !s.fallo_el && !s.anulacion) partes.push('falta el fallo del Tribunal');
  if (s.anulacion) partes.push(`anulada: ${s.anulacion.motivo}`);
  return partes.join(' · ');
}

/**
 * Historial de sanciones, solo para el cuerpo neutral: todas las suspensiones y multas, de una temporada
 * o de todas, con tres vistas (cada sanción, por equipo y por jugador).
 * Es solo consulta: las sanciones se cargan, se fallan y se anulan en la ficha del jugador y en Equipos.
 * El estado se calcula para hoy. Nada se borra: las anuladas siguen en el historial.
 */
@Component({
  selector: 'app-sanciones',
  imports: [
    RouterLink,
    UiBusquedaLista,
    UiCampo,
    UiCeldaDirective,
    UiEscudo,
    UiEstado,
    UiListaTabla,
    UiSegmentos,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './sanciones.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else if (usuario()) {
      <section class="l-pagina f-sanciones">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Sanciones</h1>
            <p class="l-pagina__subtitulo">
              Historial de suspensiones y multas. Para cargar, fallar o anular una sanción, entrá a
              la ficha del jugador o a Equipos.
            </p>
          </div>
        </header>

        <ui-segmentos
          etiqueta="Cómo ver las sanciones"
          accionAttr="vista"
          [elegido]="vista()"
          [opciones]="vistas"
          (elegidoChange)="alCambiarVista($event)"
        />

        <div class="f-sanciones__filtros">
          <ui-busqueda-lista
            id="sanciones-buscar"
            etiqueta="Buscar por jugador o equipo"
            placeholder="Buscá por jugador o equipo"
            [valor]="filtroTexto()"
            (valorChange)="alBuscar($event)"
          />
          <ui-campo id="sanciones-equipo" etiqueta="Equipo">
            <select
              class="ui-campo__control"
              id="sanciones-equipo"
              name="equipo"
              [value]="filtroEquipo()"
              (change)="alCambiarFiltro('equipo', $event)"
            >
              <option value="" [selected]="filtroEquipo() === ''">Todos los equipos</option>
              @for (eq of equiposConSanciones(); track eq[0]) {
                <option [value]="eq[0]" [selected]="filtroEquipo() === eq[0]">{{ eq[1] }}</option>
              }
            </select>
          </ui-campo>
        </div>

        <details
          class="f-sanciones__mas-filtros"
          [open]="masFiltrosAbierto()"
          (toggle)="alAlternarMasFiltros($event)"
        >
          <summary class="f-sanciones__mas-filtros-titulo">Más filtros</summary>
          <div class="f-sanciones__filtros">
            <ui-campo id="sanciones-temporada" etiqueta="Temporada">
              <select
                class="ui-campo__control"
                id="sanciones-temporada"
                name="temporada"
                [value]="filtroTemporada()"
                (change)="alCambiarFiltro('temporada', $event)"
              >
                @for (t of temporadas(); track t.id) {
                  <option [value]="t.id" [selected]="filtroTemporada() === t.id">
                    {{ t.nombre }}
                  </option>
                }
                <option value="" [selected]="filtroTemporada() === ''">Todas las temporadas</option>
              </select>
            </ui-campo>
            <ui-campo id="sanciones-tipo" etiqueta="Tipo">
              <select
                class="ui-campo__control"
                id="sanciones-tipo"
                name="tipo"
                [value]="filtroTipo()"
                (change)="alCambiarFiltro('tipo', $event)"
              >
                <option value="" [selected]="filtroTipo() === ''">Suspensiones y multas</option>
                <option value="suspension" [selected]="filtroTipo() === 'suspension'">
                  Solo suspensiones
                </option>
                <option value="multa" [selected]="filtroTipo() === 'multa'">Solo multas</option>
              </select>
            </ui-campo>
            <ui-campo id="sanciones-estado" etiqueta="Estado">
              <select
                class="ui-campo__control"
                id="sanciones-estado"
                name="estado"
                [value]="filtroEstado()"
                (change)="alCambiarFiltro('estado', $event)"
              >
                <option value="" [selected]="filtroEstado() === ''">Todos</option>
                <option value="vigente" [selected]="filtroEstado() === 'vigente'">Vigentes</option>
                <option value="cumplida" [selected]="filtroEstado() === 'cumplida'">
                  Cumplidas o pagadas
                </option>
                <option value="anulada" [selected]="filtroEstado() === 'anulada'">Anuladas</option>
              </select>
            </ui-campo>
          </div>
        </details>

        <p class="f-sanciones__resumen" role="status" data-resumen>{{ textoResumen() }}</p>

        <div data-lista>
          @if (vista() === 'equipos') {
            <ui-lista-tabla
              etiqueta="Sanciones por equipo"
              [orden]="orden()"
              [columnas]="columnasEquipos"
              [filas]="filasPorEquipo()"
              [tieneVacio]="true"
              (ordenar)="alOrdenar($event)"
            >
              <ng-template uiCelda="equipo" let-fila>
                @let g = grupoEquipo(fila);
                <button
                  class="f-sanciones__grupo"
                  type="button"
                  data-accion="ver-equipo"
                  [attr.data-valor]="g.clave"
                  [attr.aria-label]="'Ver las sanciones de ' + g.nombre"
                  (click)="verEquipo(g.clave)"
                >
                  @if (g.equipo) {
                    <ui-escudo [equipo]="g.equipo" />
                  }
                  <span>{{ g.nombre }}</span>
                </button>
              </ng-template>
              <ui-vacio
                tabla-vacio
                icono="tarjeta"
                titulo="No hay sanciones con esos filtros"
                texto="Probá con otra temporada, otro equipo o quitá la búsqueda."
              />
            </ui-lista-tabla>
          } @else if (vista() === 'jugadores') {
            <ui-lista-tabla
              etiqueta="Sanciones por jugador"
              [orden]="orden()"
              [total]="totalPorJugador()"
              [columnas]="columnasJugadores"
              [filas]="filasPorJugador()"
              [tieneVacio]="true"
              (ordenar)="alOrdenar($event)"
              (mostrarMas)="mostrarMas()"
            >
              <ui-vacio
                tabla-vacio
                icono="tarjeta"
                titulo="No hay sanciones con esos filtros"
                texto="Probá con otra temporada, otro equipo o quitá la búsqueda."
              />
            </ui-lista-tabla>
          } @else {
            <ui-lista-tabla
              etiqueta="Historial de sanciones"
              [orden]="orden()"
              [total]="filtrados().length"
              [columnas]="columnasSanciones()"
              [filas]="filasSanciones()"
              [tieneVacio]="true"
              (ordenar)="alOrdenar($event)"
              (mostrarMas)="mostrarMas()"
            >
              <ng-template uiCelda="equipo" let-fila>
                @let r = registroDeFila(fila);
                <span class="f-sanciones__equipo">
                  @if (r.equipo) {
                    <ui-escudo [equipo]="r.equipo" />
                  }
                  <span>{{ r.equipoNombre }}</span>
                </span>
              </ng-template>
              <ng-template uiCelda="estado" let-fila>
                @let badge = badgeDeRegistro(registroDeFila(fila));
                <ui-estado [tipo]="badge.tipo" [texto]="badge.texto" />
              </ng-template>
              <ng-template uiCelda="partido" let-fila>
                @let pid = registroDeFila(fila).sancion.partido_id;
                @if (pid) {
                  <a class="f-sanciones__legajo" [routerLink]="['/partidos', pid]">Ver legajo</a>
                }
              </ng-template>
              <ui-vacio
                tabla-vacio
                icono="tarjeta"
                titulo="No hay sanciones con esos filtros"
                texto="Probá con otra temporada, otro equipo o quitá la búsqueda."
              />
            </ui-lista-tabla>
          }
        </div>
      </section>
    }
  `,
})
export class SancionesComponent {
  private readonly sesion = inject(SesionService);

  protected readonly usuario = this.sesion.usuario;
  protected readonly vistas = VISTAS;

  protected readonly cargando = signal(true);
  protected readonly temporadas = signal<Temporada[]>([]);
  private readonly temporadaActualId = signal<string>('');
  private readonly registros = signal<RegistroSancion[]>([]);

  protected readonly vista = signal<VistaSanciones>('sanciones');
  protected readonly filtroTemporada = signal<string>('');
  protected readonly filtroEquipo = signal<string>('');
  protected readonly filtroTipo = signal<string>('');
  protected readonly filtroEstado = signal<string>('');
  protected readonly filtroTexto = signal<string>('');
  protected readonly orden = signal<OrdenTabla>({ clave: 'fecha', desc: true });
  private readonly mostrar = signal<number>(POR_PAGINA);
  protected readonly masFiltrosAbierto = signal(false);

  private cargaId = 0;
  private inicializado = false;

  protected readonly columnasEquipos: ColumnaTabla[] = [
    { clave: 'equipo', titulo: 'Equipo', principal: true, ordenable: true },
    { clave: 'suspensiones', titulo: 'Suspensiones', numerica: true, ordenable: true },
    { clave: 'fechas', titulo: 'Fechas', numerica: true, ordenable: true, soloDesktop: true },
    { clave: 'multas', titulo: 'Multas', numerica: true, ordenable: true },
    { clave: 'monto', titulo: 'Monto de multas', numerica: true, ordenable: true, soloDesktop: true },
    { clave: 'vigentes', titulo: 'Vigentes', numerica: true, ordenable: true },
  ];

  protected readonly columnasJugadores: ColumnaTabla[] = [
    { clave: 'jugador', titulo: 'Jugador', principal: true, ordenable: true },
    { clave: 'equipo', titulo: 'Equipo' },
    { clave: 'sanciones', titulo: 'Sanciones', numerica: true, ordenable: true },
    { clave: 'fechas', titulo: 'Fechas', numerica: true, ordenable: true, soloDesktop: true },
    { clave: 'pendientes', titulo: 'Le quedan', numerica: true, ordenable: true },
    { clave: 'fecha', titulo: 'Última', ordenable: true, soloDesktop: true },
  ];

  protected readonly columnasSanciones = computed<ColumnaTabla[]>(() => {
    const variasTemporadas = !this.filtroTemporada() && this.temporadas().length > 1;
    return [
      { clave: 'sancionado', titulo: 'Sancionado', principal: true, ordenable: true },
      { clave: 'equipo', titulo: 'Equipo', ordenable: true, sinEtiqueta: true },
      { clave: 'detalle', titulo: 'Sanción', sinEtiqueta: true },
      { clave: 'fecha', titulo: 'Desde', ordenable: true, fin: true },
      ...(variasTemporadas ? [{ clave: 'temporada', titulo: 'Temporada', soloDesktop: true }] : []),
      { clave: 'estado', titulo: 'Estado', ordenable: true, sinEtiqueta: true },
      { clave: 'partido', titulo: 'Partido', soloDesktop: true },
    ];
  });

  protected readonly equiposConSanciones = computed<[string, string][]>(() =>
    [...new Map(this.registros().map((r) => [r.equipoClave, r.equipoNombre])).entries()].sort(
      (a, b) => a[1].localeCompare(b[1], 'es'),
    ),
  );

  protected readonly filtrados = computed<RegistroSancion[]>(() => {
    const temp = this.filtroTemporada();
    const equipo = this.filtroEquipo();
    const tipo = this.filtroTipo();
    const est = this.filtroEstado();
    const texto = normalizarBusqueda(this.filtroTexto());
    return this.registros().filter((r) => {
      if (temp && r.sancion.temporada_id !== temp) return false;
      if (equipo && r.equipoClave !== equipo) return false;
      if (tipo && r.sancion.tipo !== tipo) return false;
      if (est && r.estado !== est) return false;
      if (texto && !normalizarBusqueda(`${r.sancionado} ${r.equipoNombre}`).includes(texto)) {
        return false;
      }
      return true;
    });
  });

  protected readonly textoResumen = computed(() => {
    const lista = this.filtrados();
    const vigentes = lista.filter((r) => r.estado === 'vigente').length;
    const impago = lista.reduce((t, r) => t + (r.estado === 'vigente' ? r.saldo : 0), 0);
    return [
      lista.length === 1 ? '1 sanción' : `${lista.length} sanciones`,
      vigentes === 1 ? '1 vigente' : `${vigentes} vigentes`,
      impago > 0 ? `${formatearMonto(impago)} de multas impagas` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  });

  protected readonly filasSanciones = computed<FilaTabla[]>(() => {
    const { clave, desc } = this.orden();
    const valores: Record<string, (r: RegistroSancion) => string | number> = {
      fecha: (r) => r.sancion.fecha,
      sancionado: (r) => r.sancionado,
      equipo: (r) => r.equipoNombre,
      estado: (r) => ORDEN_ESTADO[r.estado],
    };
    const ordenada = ordenarPor(this.filtrados(), valores[clave] ?? valores['fecha'], desc);
    return ordenada.slice(0, this.mostrar()).map((r) => ({
      id: r.sancion.id,
      routerLink: r.sancion.jugador_id ? ['/jugadores', r.sancion.jugador_id] : undefined,
      atenuada: r.estado === 'anulada',
      datos: r,
      celdas: {
        sancionado: r.sancionado,
        equipo: r.equipoNombre,
        detalle: detalleSancion(r.sancion),
        fecha: formatearFecha(r.sancion.fecha),
        temporada: r.temporada,
        estado: r.estado,
        partido: r.sancion.partido_id ?? '',
      },
    }));
  });

  protected readonly filasPorEquipo = computed<FilaTabla[]>(() => {
    const grupos = new Map<string, GrupoEquipo>();
    for (const r of this.filtrados()) {
      const g = grupos.get(r.equipoClave) ?? {
        clave: r.equipoClave,
        nombre: r.equipoNombre,
        equipo: r.equipo,
        suspensiones: 0,
        fechas: 0,
        multas: 0,
        monto: 0,
        vigentes: 0,
      };
      if (r.estado !== 'anulada') {
        if (r.sancion.tipo === 'suspension') {
          g.suspensiones += 1;
          g.fechas += r.sancion.fechas;
        } else {
          g.multas += 1;
          g.monto += r.montoPesos;
        }
      }
      if (r.estado === 'vigente') g.vigentes += 1;
      grupos.set(r.equipoClave, g);
    }
    const { clave, desc } = this.orden();
    const valores: Record<string, (g: GrupoEquipo) => string | number> = {
      equipo: (g) => g.nombre,
      suspensiones: (g) => g.suspensiones,
      fechas: (g) => g.fechas,
      multas: (g) => g.multas,
      monto: (g) => g.monto,
      vigentes: (g) => g.vigentes,
    };
    const filas = ordenarPor([...grupos.values()], valores[clave] ?? valores['suspensiones'], desc);
    return filas.map((g) => ({
      id: g.clave,
      datos: g,
      celdas: {
        equipo: g.nombre,
        suspensiones: g.suspensiones,
        fechas: g.fechas,
        multas: g.multas,
        monto: formatearMonto(g.monto),
        vigentes: g.vigentes,
      },
    }));
  });

  private readonly gruposPorJugadorOrdenados = computed<GrupoJugador[]>(() => {
    const grupos = new Map<string, GrupoJugador>();
    for (const r of this.filtrados()) {
      const id = r.sancion.jugador_id;
      if (!id) continue;
      const g = grupos.get(id) ?? {
        jugador_id: id,
        nombre: r.sancionado,
        equipos: new Set<string>(),
        sanciones: 0,
        fechas: 0,
        pendientes: 0,
        ultima: '',
      };
      g.equipos.add(r.equipoNombre);
      if (r.estado !== 'anulada') {
        g.sanciones += 1;
        g.fechas += r.sancion.fechas;
        if (r.sancion.fecha > g.ultima) g.ultima = r.sancion.fecha;
      }
      if (r.estado === 'vigente') g.pendientes += r.pendientes;
      grupos.set(id, g);
    }
    const { clave, desc } = this.orden();
    const valores: Record<string, (g: GrupoJugador) => string | number> = {
      jugador: (g) => g.nombre,
      sanciones: (g) => g.sanciones,
      fechas: (g) => g.fechas,
      pendientes: (g) => g.pendientes,
      fecha: (g) => g.ultima,
    };
    return ordenarPor([...grupos.values()], valores[clave] ?? valores['sanciones'], desc);
  });

  protected readonly totalPorJugador = computed(() => this.gruposPorJugadorOrdenados().length);

  protected readonly filasPorJugador = computed<FilaTabla[]>(() =>
    this.gruposPorJugadorOrdenados()
      .slice(0, this.mostrar())
      .map((g) => ({
        id: g.jugador_id,
        routerLink: ['/jugadores', g.jugador_id],
        celdas: {
          jugador: g.nombre,
          equipo: [...g.equipos].join(', '),
          sanciones: g.sanciones,
          fechas: g.fechas,
          pendientes: g.pendientes,
          fecha: g.ultima ? formatearFecha(g.ultima) : '',
        },
      })),
  );

  constructor() {
    effect(() => {
      const usr = this.usuario();
      versionDatosSignal();
      if (!usr) return;
      void this.cargar();
    });
  }

  private async cargar(): Promise<void> {
    const esta = ++this.cargaId;
    const hoy = hoyIso();
    const temporadas = await listarTemporadas();
    const actual = await temporadaActual(hoy);
    const registros: RegistroSancion[] = [];
    for (const t of temporadas) {
      registros.push(...(await registrosDeTemporada(t, hoy)));
    }
    if (esta !== this.cargaId) return;

    this.temporadas.set(temporadas);
    this.temporadaActualId.set(actual.id);
    this.registros.set(registros);

    if (!this.inicializado) {
      this.inicializado = true;
      this.filtroTemporada.set(actual.id);
    } else if (
      this.filtroTemporada() !== '' &&
      !temporadas.some((t) => t.id === this.filtroTemporada())
    ) {
      this.filtroTemporada.set(actual.id);
    }
    this.cargando.set(false);
  }

  protected alCambiarVista(valor: string): void {
    const nuevaVista = (valor as VistaSanciones) || 'sanciones';
    this.vista.set(nuevaVista);
    // Por defecto: lo más nuevo arriba, o los que más sanciones tienen.
    this.orden.set({
      clave:
        nuevaVista === 'sanciones'
          ? 'fecha'
          : nuevaVista === 'equipos'
            ? 'suspensiones'
            : 'sanciones',
      desc: true,
    });
    this.mostrar.set(POR_PAGINA);
    this.sincronizarMasFiltros();
  }

  protected verEquipo(equipoClave: string): void {
    this.vista.set('sanciones');
    this.filtroEquipo.set(equipoClave);
    this.orden.set({ clave: 'fecha', desc: true });
    this.mostrar.set(POR_PAGINA);
    this.sincronizarMasFiltros();
  }

  protected alOrdenar(clave: string): void {
    // Al elegir otra columna: textos de la A a la Z, estado con las vigentes primero, números y fechas de mayor a menor.
    const ascendente = ['sancionado', 'equipo', 'jugador', 'estado'].includes(clave);
    this.orden.update((actual) => ({
      clave,
      desc: actual.clave === clave ? !actual.desc : !ascendente,
    }));
  }

  protected mostrarMas(): void {
    this.mostrar.update((n) => n + POR_PAGINA);
  }

  protected alBuscar(texto: string): void {
    this.filtroTexto.set(texto);
    this.mostrar.set(POR_PAGINA);
  }

  protected alCambiarFiltro(
    campo: 'equipo' | 'temporada' | 'tipo' | 'estado',
    evento: Event,
  ): void {
    const valor = (evento.target as HTMLSelectElement).value;
    if (campo === 'equipo') this.filtroEquipo.set(valor);
    else if (campo === 'temporada') this.filtroTemporada.set(valor);
    else if (campo === 'tipo') this.filtroTipo.set(valor);
    else if (campo === 'estado') this.filtroEstado.set(valor);
    this.mostrar.set(POR_PAGINA);
  }

  protected alAlternarMasFiltros(evento: Event): void {
    this.masFiltrosAbierto.set((evento.target as HTMLDetailsElement).open);
  }

  private sincronizarMasFiltros(): void {
    if (
      this.filtroTipo() ||
      this.filtroEstado() ||
      this.filtroTemporada() !== this.temporadaActualId()
    ) {
      this.masFiltrosAbierto.set(true);
    }
  }

  protected registroDeFila(fila: FilaTabla): RegistroSancion {
    return fila.datos as RegistroSancion;
  }

  protected grupoEquipo(fila: FilaTabla): GrupoEquipo {
    return fila.datos as GrupoEquipo;
  }

  protected badgeDeRegistro(r: RegistroSancion): { tipo: TipoEstado; texto: string | undefined } {
    if (r.estado === 'anulada') return { tipo: 'anulada', texto: undefined };
    if (r.sancion.tipo === 'multa') {
      return r.estado === 'vigente'
        ? { tipo: 'deuda', texto: `Impaga · ${formatearMonto(r.saldo)}` }
        : { tipo: 'cumplida', texto: 'Pagada' };
    }
    if (r.estado === 'vigente') {
      return {
        tipo: 'vigente',
        texto:
          r.pendientes === 1
            ? 'Vigente · le queda 1 fecha'
            : `Vigente · le quedan ${r.pendientes} fechas`,
      };
    }
    return { tipo: 'cumplida', texto: undefined };
  }
}
