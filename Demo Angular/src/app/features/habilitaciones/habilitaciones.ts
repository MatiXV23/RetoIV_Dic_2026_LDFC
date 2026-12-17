import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { equipoDelUsuario, puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import {
  type ContextoTemporada,
  contextoTemporada,
  habilitacionDeEquipoEnContexto,
  habilitacionEnContexto,
  habilitacionVisible,
  proximoPartido,
} from '../../core/data/habilitaciones';
import {
  listarTemporadas,
  temporadaActual,
  temporadaVistaSignal,
} from '../../core/data/temporadas';
import type {
  EquipoTemporada,
  Habilitacion,
  Inscripcion,
  Jugador,
  Motivo,
  Temporada,
} from '../../core/domain/modelos';
import { formatearFecha, hoyIso, parsearFecha } from '../../core/formato';
import {
  type ColumnaTabla,
  type FilaTabla,
  normalizarBusqueda,
  ordenarPor,
  type OrdenTabla,
  UiAlerta,
  UiBoton,
  UiBusquedaLista,
  UiCampo,
  UiCeldaDirective,
  UiEstado,
  UiListaTabla,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

const POR_PAGINA = 25;

interface FilaHabilitacion {
  i: Inscripcion;
  j: Jugador | undefined;
  fecha: string;
  hab: Habilitacion;
  jugador: string;
  equipo: string;
  numero: number;
  estado: number;
}

interface AlertaEquipoBloqueado {
  id: string;
  titulo: string;
  puedeVerDeuda: boolean;
  motivos: Motivo[];
}

const COLUMNAS: ColumnaTabla[] = [
  { clave: 'jugador', titulo: 'Jugador', principal: true, ordenable: true },
  { clave: 'numero', titulo: 'Número', numerica: true, ordenable: true },
  { clave: 'equipo', titulo: 'Equipo', ordenable: true, sinEtiqueta: true },
  { clave: 'fecha', titulo: 'Para el día', ordenable: true },
  { clave: 'estado', titulo: 'Estado', ordenable: true, fin: true },
  { clave: 'motivos', titulo: 'Motivos y avisos', sinEtiqueta: true },
];

/**
 * Consulta de habilitaciones para el próximo partido o una fecha histórica explícita.
 */
@Component({
  selector: 'app-habilitaciones',
  imports: [
    UiAlerta,
    UiBoton,
    UiBusquedaLista,
    UiCampo,
    UiCeldaDirective,
    UiEstado,
    UiListaTabla,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './habilitaciones.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else {
      <section class="l-pagina f-habilitaciones">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Habilitaciones</h1>
            <p class="l-pagina__subtitulo">
              Consultá quién puede jugar y revisá el estado para una fecha anterior.
            </p>
          </div>
        </header>

        <form class="f-habilitaciones__consulta" data-form="consulta" (submit)="consultar($event)">
          <ui-campo id="hab-temporada" etiqueta="Temporada">
            <select
              class="ui-campo__control"
              id="hab-temporada"
              name="temporada"
              [value]="temporadaId()"
              (change)="cambiarTemporada($event)"
            >
              @for (t of temporadas(); track t.id) {
                <option [value]="t.id" [selected]="t.id === temporadaId()">{{ t.nombre }}</option>
              }
            </select>
          </ui-campo>

          <ui-campo id="hab-equipo" etiqueta="Equipo">
            <select
              class="ui-campo__control"
              id="hab-equipo"
              name="equipo"
              [value]="equipoForm()"
              (change)="equipoForm.set(valorSelect($event))"
            >
              <option value="" [selected]="!equipoForm()">Todos los equipos</option>
              @for (et of equiposOrdenados(); track et.id) {
                <option [value]="et.id" [selected]="et.id === equipoForm()">
                  {{ nombreEquipo(et.id) }}
                </option>
              }
            </select>
          </ui-campo>

          <ui-campo id="hab-dia" etiqueta="Día de consulta (opcional)">
            <input
              class="ui-campo__control"
              id="hab-dia"
              name="dia"
              placeholder="dd/mm/aaaa"
              aria-describedby="hab-dia-ayuda"
              [value]="diaForm()"
              (input)="onDiaInput($event)"
            />
          </ui-campo>

          <div class="f-habilitaciones__consultar">
            <ui-boton texto="Consultar habilitaciones" tipo="submit" variante="secundario" />
          </div>

          <p class="f-habilitaciones__ayuda" id="hab-dia-ayuda">
            Sin fecha: se consulta el próximo partido de cada equipo, o hoy si no tiene.
          </p>
        </form>

        <div data-alertas>
          @for (alerta of alertasEquipos(); track alerta.id) {
            <ui-alerta tono="peligro" [titulo]="alerta.titulo">
              @if (alerta.puedeVerDeuda) {
                @if (alerta.motivos.length) {
                  <ul class="f-habilitaciones__motivos">
                    @for (m of alerta.motivos; track $index) {
                      <li>{{ m.texto }}</li>
                    }
                  </ul>
                }
              } @else {
                Los motivos los ven su equipo y el cuerpo neutral.
              }
            </ui-alerta>
          }
        </div>

        <div class="f-habilitaciones__filtros">
          <ui-busqueda-lista
            id="hab-buscar"
            etiqueta="Buscar jugador"
            placeholder="Buscá por nombre o número"
            [valor]="textoBusqueda()"
            (valorChange)="onBuscar($event)"
          />
          <ui-campo id="hab-estado" etiqueta="Estado">
            <select
              class="ui-campo__control"
              id="hab-estado"
              name="estado"
              [value]="filtroEstado()"
              (change)="cambiarEstado($event)"
            >
              <option value="todos" [selected]="filtroEstado() === 'todos'">Todos</option>
              <option value="no" [selected]="filtroEstado() === 'no'">No habilitados</option>
              <option value="si" [selected]="filtroEstado() === 'si'">Habilitados</option>
            </select>
          </ui-campo>
        </div>

        <p data-resumen role="status" class="l-pagina__subtitulo">{{ resumenTexto() }}</p>

        <div data-lista>
          <ui-lista-tabla
            etiqueta="Habilitaciones"
            [columnas]="columnas"
            [filas]="filasTabla()"
            [orden]="ordenTabla()"
            [total]="totalFiltradas()"
            [tieneVacio]="true"
            (ordenar)="onOrdenar($event)"
            (mostrarMas)="onMostrarMas()"
          >
            <ui-vacio
              tabla-vacio
              icono="buscar"
              titulo="No hay jugadores para esta consulta"
              texto="Revisá el equipo, la fecha o los filtros."
            />

            <ng-template uiCelda="estado" let-fila>
              @if (filaDatos(fila); as f) {
                <ui-estado [tipo]="f.hab.habilitado ? 'habilitado' : 'no-habilitado'" />
              }
            </ng-template>

            <ng-template uiCelda="motivos" let-fila>
              @if (filaDatos(fila); as f) {
                @if (f.hab.motivos.length) {
                  <ul class="f-habilitaciones__motivos">
                    @for (m of f.hab.motivos; track $index) {
                      <li>{{ m.texto }}</li>
                    }
                  </ul>
                }
                @if (f.hab.avisos.length) {
                  <ul class="f-habilitaciones__motivos">
                    @for (a of f.hab.avisos; track $index) {
                      <li>{{ a.texto }}</li>
                    }
                  </ul>
                }
              }
            </ng-template>
          </ui-lista-tabla>
        </div>
      </section>
    }
  `,
})
export class HabilitacionesComponent {
  private readonly sesion = inject(SesionService);

  protected readonly cargando = signal(true);
  protected readonly temporadas = signal<Temporada[]>([]);
  protected readonly temporadaId = signal('');
  protected readonly ctx = signal<ContextoTemporada | null>(null);
  protected readonly hoy = hoyIso();

  protected readonly equipoId = signal('');
  protected readonly equipoForm = signal('');
  protected readonly fechaElegida = signal('');
  protected readonly diaForm = signal('');
  protected readonly textoBusqueda = signal('');
  protected readonly filtroEstado = signal('todos');
  protected readonly cantidadMostrar = signal(POR_PAGINA);
  protected readonly ordenTabla = signal<OrdenTabla>({ clave: 'jugador', desc: false });

  protected readonly columnas = COLUMNAS;

  private cargaSeq = 0;
  private inicializadoPara = '';

  protected readonly equiposOrdenados = computed<EquipoTemporada[]>(() => {
    const contexto = this.ctx();
    const tId = this.temporadaId();
    if (!contexto || !tId) return [];
    return [...contexto.equiposTemporada.values()]
      .filter((et) => et.temporada_id === tId)
      .sort((a, b) => this.nombreEquipoEn(contexto, a.id).localeCompare(this.nombreEquipoEn(contexto, b.id), 'es'));
  });

  private readonly filasBase = computed<FilaHabilitacion[]>(() => {
    const contexto = this.ctx();
    const usuario = this.sesion.usuario();
    if (!contexto) return [];
    const eqId = this.equipoId();
    return contexto.inscripciones
      .filter((i) => {
        const fecha = this.fechaParaEn(contexto, i.equipo_temporada_id);
        return (
          (!eqId || i.equipo_temporada_id === eqId) &&
          !i.anulacion &&
          i.fecha <= fecha &&
          !(i.baja && i.baja.fecha <= fecha)
        );
      })
      .map((i) => {
        const j = contexto.jugadores.get(i.jugador_id);
        const equipo = contexto.equiposTemporada.get(i.equipo_temporada_id)?.equipo_id ?? '';
        const fecha = this.fechaParaEn(contexto, i.equipo_temporada_id);
        const hab = habilitacionVisible(habilitacionEnContexto(contexto, i, fecha), usuario, equipo);
        return {
          i,
          j,
          fecha,
          hab,
          jugador: `${j?.nombre ?? ''} ${j?.apellido ?? ''}`,
          equipo: this.nombreEquipoEn(contexto, i.equipo_temporada_id),
          numero: i.numero_lbf,
          estado: Number(hab.habilitado),
        };
      });
  });

  protected readonly resumenTexto = computed(() => {
    const filas = this.filasBase();
    const total = filas.length;
    const no = filas.filter((f) => !f.hab.habilitado).length;
    return `${total} jugadores · ${total - no} habilitados · ${no} no habilitados`;
  });

  private readonly filasFiltradasYOrdenadas = computed<FilaHabilitacion[]>(() => {
    const texto = this.textoBusqueda();
    const filtro = this.filtroEstado();
    const normalizado = normalizarBusqueda(texto);
    const filtradas = this.filasBase().filter(
      (f) =>
        (!texto || normalizarBusqueda(`${f.jugador} ${f.numero}`).includes(normalizado)) &&
        (filtro === 'todos' || f.hab.habilitado === (filtro === 'si')),
    );
    const ord = this.ordenTabla();
    const selector = (f: FilaHabilitacion): string | number => {
      switch (ord.clave) {
        case 'numero':
          return f.numero;
        case 'equipo':
          return f.equipo;
        case 'fecha':
          return f.fecha;
        case 'estado':
          return f.estado;
        case 'jugador':
        default:
          return f.jugador;
      }
    };
    return ordenarPor(filtradas, selector, ord.desc);
  });

  protected readonly totalFiltradas = computed(() => this.filasFiltradasYOrdenadas().length);

  protected readonly filasTabla = computed<FilaTabla[]>(() =>
    this.filasFiltradasYOrdenadas()
      .slice(0, this.cantidadMostrar())
      .map((f) => ({
        id: f.i.id,
        routerLink: ['/jugadores', f.i.jugador_id],
        datos: f,
        celdas: {
          jugador: f.jugador,
          numero: f.numero,
          equipo: f.equipo,
          fecha: formatearFecha(f.fecha),
          estado: '',
          motivos: '',
        },
      })),
  );

  protected readonly alertasEquipos = computed<AlertaEquipoBloqueado[]>(() => {
    const contexto = this.ctx();
    const usuario = this.sesion.usuario();
    if (!contexto) return [];
    const eqId = this.equipoId();
    return this.equiposOrdenados()
      .filter(
        (et) =>
          (!eqId || et.id === eqId) &&
          !habilitacionDeEquipoEnContexto(contexto, et.id, this.fechaParaEn(contexto, et.id))
            .habilitado,
      )
      .map((et) => {
        const fecha = this.fechaParaEn(contexto, et.id);
        const habEq = habilitacionDeEquipoEnContexto(contexto, et.id, fecha);
        return {
          id: et.id,
          titulo: `${this.nombreEquipoEn(contexto, et.id)}: equipo no habilitado · ${formatearFecha(fecha)}`,
          puedeVerDeuda: puede(usuario, 'ver:deuda', { equipo_id: et.equipo_id }),
          motivos: habEq.motivos,
        };
      });
  });

  constructor() {
    effect(() => {
      const usuario = this.sesion.usuario();
      versionDatosSignal();
      const vistaTemp = temporadaVistaSignal();
      void this.cargar(usuario?.id ?? '', vistaTemp);
    });
  }

  private async cargar(usuarioId: string, vistaTemp: string | null): Promise<void> {
    const seq = ++this.cargaSeq;
    const temporadas = await listarTemporadas();
    const actual = await temporadaActual(this.hoy);

    const claveInit = `${usuarioId}|${vistaTemp ?? ''}`;
    let tempId = this.temporadaId();
    const esInicial = claveInit !== this.inicializadoPara;

    if (esInicial || !temporadas.some((t) => t.id === tempId)) {
      this.inicializadoPara = claveInit;
      tempId = (vistaTemp && temporadas.find((t) => t.id === vistaTemp)?.id) || actual.id;
      this.temporadaId.set(tempId);
    }

    const contexto = await contextoTemporada(tempId);
    if (seq !== this.cargaSeq) return;

    this.temporadas.set(temporadas);
    this.ctx.set(contexto);

    if (esInicial) {
      const miEquipo = equipoDelUsuario(this.sesion.usuario());
      const etPropio =
        [...contexto.equiposTemporada.values()].find(
          (et) => et.temporada_id === tempId && et.equipo_id === miEquipo,
        )?.id ?? '';
      this.equipoId.set(etPropio);
      this.equipoForm.set(etPropio);
      this.fechaElegida.set('');
      this.diaForm.set('');
      this.textoBusqueda.set('');
      this.filtroEstado.set('todos');
      this.cantidadMostrar.set(POR_PAGINA);
    }

    this.cargando.set(false);
  }

  private nombreEquipoEn(contexto: ContextoTemporada, etId: string): string {
    const equipoId = contexto.equiposTemporada.get(etId)?.equipo_id;
    return equipoId ? (contexto.equipos.get(equipoId)?.nombre ?? '') : '';
  }

  protected nombreEquipo(etId: string): string {
    const contexto = this.ctx();
    return contexto ? this.nombreEquipoEn(contexto, etId) : '';
  }

  private fechaParaEn(contexto: ContextoTemporada, etId: string): string {
    return this.fechaElegida() || proximoPartido(contexto, etId, this.hoy)?.dia || this.hoy;
  }

  protected filaDatos(fila: FilaTabla): FilaHabilitacion | null {
    return (fila.datos as FilaHabilitacion | undefined) ?? null;
  }

  protected onDiaInput(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    input.setCustomValidity('');
    this.diaForm.set(input.value);
  }

  protected async consultar(evento: Event): Promise<void> {
    evento.preventDefault();
    const form = evento.target as HTMLFormElement;
    const dia = this.diaForm().trim();
    const parsed = dia ? parsearFecha(dia) : '';
    const input = form.elements.namedItem('dia') as HTMLInputElement | null;
    if (dia && !parsed) {
      input?.setCustomValidity('Escribí una fecha válida, por ejemplo 1/12/2026.');
      input?.reportValidity();
      return;
    }

    this.fechaElegida.set(parsed ?? '');
    this.diaForm.set(parsed ? formatearFecha(parsed) : '');

    const tempId = this.temporadaId();
    const contexto = await contextoTemporada(tempId);
    this.ctx.set(contexto);

    let eq = this.equipoForm();
    const existe = [...contexto.equiposTemporada.values()].some(
      (et) => et.temporada_id === tempId && et.id === eq,
    );
    if (!existe) eq = '';
    this.equipoId.set(eq);
    this.equipoForm.set(eq);
    this.cantidadMostrar.set(POR_PAGINA);
  }

  protected async cambiarTemporada(evento: Event): Promise<void> {
    const nuevoId = (evento.target as HTMLSelectElement).value;
    this.temporadaId.set(nuevoId);
    const contexto = await contextoTemporada(nuevoId);
    this.ctx.set(contexto);
    this.equipoId.set('');
    this.equipoForm.set('');
    this.textoBusqueda.set('');
    this.filtroEstado.set('todos');
    this.cantidadMostrar.set(POR_PAGINA);
  }

  protected cambiarEstado(evento: Event): void {
    this.filtroEstado.set((evento.target as HTMLSelectElement).value);
    this.cantidadMostrar.set(POR_PAGINA);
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

  protected valorSelect(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }
}
