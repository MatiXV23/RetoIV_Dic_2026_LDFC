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
import { cuentasDeEquipo, resumenDeLaLiga } from '../../core/data/contabilidad';
import { contextoTemporada, type ContextoTemporada } from '../../core/data/habilitaciones';
import { temporadaActual } from '../../core/data/temporadas';
import type { ResumenPorRubro } from '../../core/domain/contabilidad';
import { deudaTotal, montoCancelado, saldoCargo, saldoEnPesos } from '../../core/domain/deuda';
import type { Cargo, Equipo, Movimiento, Temporada } from '../../core/domain/modelos';
import { formatearFecha, formatearImporte, formatearMonto, hoyIso } from '../../core/formato';
import {
  UiAlerta,
  UiCampo,
  UiCeldaDirective,
  UiChips,
  UiEscudo,
  UiEstado,
  UiListaTabla,
  UiSegmentos,
  UiSkeleton,
  UiVacio,
  type ColumnaTabla,
  type FilaTabla,
  type OpcionChip,
  type OpcionSegmento,
} from '../../shared/ui';

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

interface PeriodoOpcion {
  valor: string;
  texto: string;
  desde: string;
  hasta: string;
}

interface FilaCargoCuenta {
  cargo: Cargo;
  saldo: number;
  pagosDelCargo: Movimiento[];
  ultimoPago: string | null;
  detalle: string;
  situacion: 'pendientes' | 'pagados';
}

function periodosDe(inicio: string, hasta: string): PeriodoOpcion[] {
  const periodos: PeriodoOpcion[] = [
    { valor: 'temporada', texto: 'Toda la temporada', desde: inicio, hasta },
  ];
  const meses: PeriodoOpcion[] = [];
  for (
    let [anio, mes] = [Number(inicio.slice(0, 4)), Number(inicio.slice(5, 7))];
    `${anio}-${String(mes).padStart(2, '0')}` <= hasta.slice(0, 7);
    mes === 12 ? ((mes = 1), anio++) : mes++
  ) {
    const clave = `${anio}-${String(mes).padStart(2, '0')}`;
    const nombreMes = MESES[mes - 1];
    meses.push({
      valor: clave,
      texto: `${nombreMes[0].toUpperCase()}${nombreMes.slice(1)} ${anio}`,
      desde: `${clave}-01`,
      hasta: `${clave}-31`,
    });
  }
  return [...periodos, ...meses.reverse()];
}

/**
 * Cuentas (solo delegados): lo que debe y lo que pagó su equipo (PAG-06), y el resumen de la caja de la liga por
 * rubro (PAG-07).
 */
@Component({
  selector: 'app-cuentas',
  imports: [
    UiAlerta,
    UiCampo,
    UiCeldaDirective,
    UiChips,
    UiEscudo,
    UiEstado,
    UiListaTabla,
    UiSegmentos,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './cuentas.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else if (!equipo() || !temporada()) {
      <ui-vacio
        icono="dinero"
        titulo="Tu equipo no juega esta temporada"
        texto="Cuando el cuerpo neutral lo inscriba, vas a ver sus cuentas acá."
      />
    } @else {
      <section class="l-pagina f-cuentas">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Cuentas</h1>
            <p class="l-pagina__subtitulo f-cuentas__equipo">
              <ui-escudo [equipo]="equipo()!" tamano="sm" />
              {{ equipo()!.nombre }} · {{ temporada()!.nombre }}
            </p>
          </div>
        </header>

        <ui-segmentos
          etiqueta="Qué cuentas ver"
          accionAttr="seccion"
          [elegido]="seccion()"
          [opciones]="opcionesSeccion"
          (elegidoChange)="cambiarSeccion($event)"
        />

        <div data-region="seccion">
          @if (seccion() === 'equipo') {
            <div class="f-cuentas__seccion">
              <dl class="f-cuentas__balance">
                <div>
                  <dt>Debe hoy</dt>
                  <dd [class.f-cuentas__monto--deuda]="debeHoy() > 0">
                    {{ formatearMonto(debeHoy()) }}
                  </dd>
                </div>
                <div>
                  <dt>Ya pagó</dt>
                  <dd>{{ formatearMonto(pagado()) }}</dd>
                </div>
                <div>
                  <dt>Cargos pendientes</dt>
                  <dd>{{ cantidadPendientes() }}</dd>
                </div>
              </dl>

              @if (debeHoy() > 0) {
                <ui-alerta tono="aviso" titulo="Lo pendiente cuenta para la habilitación">
                  La deuda del equipo frena al equipo, y la de un jugador, a ese jugador. Se paga al
                  cuerpo neutral.
                </ui-alerta>
              } @else {
                <ui-alerta tono="exito" titulo="Tu equipo no debe nada">
                  Ninguna deuda frena la habilitación del equipo ni de sus jugadores.
                </ui-alerta>
              }

              <ui-chips
                etiqueta="Qué cargos mostrar"
                accionAttr="estado"
                [elegido]="estadoFiltro()"
                [opciones]="opcionesEstado"
                (elegidoChange)="estadoFiltro.set($event)"
              />

              <div data-region="cargos">
                <ui-lista-tabla
                  etiqueta="Cargos del equipo y de sus jugadores"
                  [columnas]="columnasCargos"
                  [filas]="filasCargosTabla()"
                  [tieneVacio]="true"
                >
                  <ng-template uiCelda="estado" let-fila>
                    @if (datosFila(fila); as f) {
                      @if (f.saldo > 0) {
                        <span class="f-cuentas__debe">
                          <ui-estado
                            tipo="deuda"
                            [texto]="formatearImporte(f.saldo, f.cargo.unidad)"
                          />
                          @if (f.cargo.unidad !== 'UYU') {
                            <span class="f-cuentas__hoy"
                              >{{ formatearMonto(saldoEnPesosHoy(f.cargo, f.saldo)) }} hoy</span
                            >
                          }
                        </span>
                      } @else {
                        <ui-estado tipo="cumplida" texto="Pagado" />
                      }
                    }
                  </ng-template>
                  <ui-vacio
                    tabla-vacio
                    icono="dinero"
                    [titulo]="
                      estadoFiltro() === 'pendientes'
                        ? 'No hay cargos pendientes'
                        : 'No hay cargos para mostrar'
                    "
                    [texto]="
                      estadoFiltro() === 'pendientes'
                        ? 'Todo lo que se le cobró al equipo y a sus jugadores está pago.'
                        : 'Probá con otro filtro.'
                    "
                  />
                </ui-lista-tabla>
              </div>
            </div>
          } @else {
            <div class="f-cuentas__seccion">
              <div class="f-cuentas__periodo">
                <ui-campo id="cuentas-periodo" etiqueta="Período">
                  <select
                    class="ui-campo__control"
                    id="cuentas-periodo"
                    data-control="periodo"
                    [value]="periodoValor()"
                    (change)="cambiarPeriodo($event)"
                  >
                    @for (p of periodos(); track p.valor) {
                      <option [value]="p.valor" [selected]="p.valor === periodoValor()">
                        {{ p.texto }}
                      </option>
                    }
                  </select>
                </ui-campo>
              </div>

              @if (resumenLiga(); as r) {
                <dl class="f-cuentas__balance">
                  <div>
                    <dt>Cobros</dt>
                    <dd class="f-cuentas__monto--ingreso">
                      {{ formatearMonto(r.totalIngresos) }}
                    </dd>
                  </div>
                  <div>
                    <dt>Pagos</dt>
                    <dd class="f-cuentas__monto--egreso">
                      {{ formatearMonto(r.totalEgresos) }}
                    </dd>
                  </div>
                  <div>
                    <dt>Saldo</dt>
                    <dd>{{ formatearMonto(r.saldo) }}</dd>
                  </div>
                </dl>

                <div class="f-cuentas__grupos">
                  <section class="f-cuentas__rubros" aria-label="Cobros por rubro">
                    <h2 class="f-cuentas__rubros-titulo">
                      Cobros
                      <span class="f-cuentas__rubros-total f-cuentas__monto--ingreso">{{
                        formatearMonto(r.totalIngresos)
                      }}</span>
                    </h2>
                    @if (r.ingresos.length > 0) {
                      <ul class="f-cuentas__lista-rubros" role="list">
                        @for (x of r.ingresos; track x.rubro) {
                          <li class="f-cuentas__rubro">
                            <span class="f-cuentas__rubro-nombre">{{ x.rubro }}</span>
                            <span class="f-cuentas__rubro-monto">{{
                              formatearMonto(x.total)
                            }}</span>
                            <progress
                              class="f-cuentas__barra f-cuentas__barra--ingreso"
                              [max]="maximoRubros()"
                              [value]="x.total"
                              [attr.aria-label]="x.rubro + ': ' + formatearMonto(x.total)"
                            ></progress>
                          </li>
                        }
                      </ul>
                    } @else {
                      <p class="f-cuentas__sin-datos">No hubo cobros en este período.</p>
                    }
                  </section>

                  <section class="f-cuentas__rubros" aria-label="Pagos por rubro">
                    <h2 class="f-cuentas__rubros-titulo">
                      Pagos
                      <span class="f-cuentas__rubros-total f-cuentas__monto--egreso">{{
                        formatearMonto(r.totalEgresos)
                      }}</span>
                    </h2>
                    @if (r.egresos.length > 0) {
                      <ul class="f-cuentas__lista-rubros" role="list">
                        @for (x of r.egresos; track x.rubro) {
                          <li class="f-cuentas__rubro">
                            <span class="f-cuentas__rubro-nombre">{{ x.rubro }}</span>
                            <span class="f-cuentas__rubro-monto">{{
                              formatearMonto(x.total)
                            }}</span>
                            <progress
                              class="f-cuentas__barra f-cuentas__barra--egreso"
                              [max]="maximoRubros()"
                              [value]="x.total"
                              [attr.aria-label]="x.rubro + ': ' + formatearMonto(x.total)"
                            ></progress>
                          </li>
                        }
                      </ul>
                    } @else {
                      <p class="f-cuentas__sin-datos">No hubo pagos en este período.</p>
                    }
                  </section>
                </div>

                <p class="f-cuentas__nota">
                  Son los totales de la caja de la liga. El detalle de cada cobro y de cada pago lo
                  lleva el cuerpo neutral.
                </p>
              }
            </div>
          }
        </div>
      </section>
    }
  `,
})
export class CuentasComponent {
  private readonly sesion = inject(SesionService);

  protected readonly formatearImporte = formatearImporte;
  protected readonly formatearMonto = formatearMonto;

  protected readonly opcionesSeccion: OpcionSegmento[] = [
    { valor: 'equipo', texto: 'Mi equipo' },
    { valor: 'liga', texto: 'La liga' },
  ];

  protected readonly opcionesEstado: OpcionChip[] = [
    { valor: 'pendientes', texto: 'Pendientes' },
    { valor: 'pagados', texto: 'Pagados' },
    { valor: 'todos', texto: 'Todos' },
  ];

  protected readonly columnasCargos: ColumnaTabla[] = [
    { clave: 'concepto', titulo: 'Concepto', principal: true },
    { clave: 'fecha', titulo: 'Desde', soloDesktop: true },
    { clave: 'monto', titulo: 'Monto', numerica: true, soloDesktop: true },
    { clave: 'pago', titulo: 'Pagos' },
    { clave: 'estado', titulo: 'Debe', numerica: true, fin: true },
  ];

  protected readonly cargando = signal(true);
  private readonly hoy = signal(hoyIso());
  protected readonly temporada = signal<Temporada | null>(null);
  private readonly ctx = signal<ContextoTemporada | null>(null);
  protected readonly equipo = signal<Equipo | null>(null);
  private readonly cargos = signal<Cargo[]>([]);
  private readonly pagos = signal<Movimiento[]>([]);

  protected readonly seccion = signal<'equipo' | 'liga'>('equipo');
  protected readonly estadoFiltro = signal<string>('pendientes');
  protected readonly periodos = signal<PeriodoOpcion[]>([]);
  protected readonly periodoValor = signal<string>('temporada');
  protected readonly resumenLiga = signal<ResumenPorRubro | null>(null);

  protected readonly filas = computed<FilaCargoCuenta[]>(() => {
    const hoy = this.hoy();
    const pagosLista = this.pagos();
    return this.cargos()
      .filter((c) => !c.anulacion && c.fecha <= hoy)
      .map((cargo) => {
        const pagosDelCargo = pagosLista.filter((m) => m.cargo_id === cargo.id && !m.anulacion);
        const saldo = saldoCargo({ ...cargo, fecha: '0000-01-01' }, pagosDelCargo, '9999-12-31');
        const ultimoPago =
          pagosDelCargo
            .map((m) => m.fecha)
            .sort()
            .at(-1) ?? null;
        return {
          cargo,
          saldo,
          pagosDelCargo,
          ultimoPago,
          detalle: this.detalleCargo(cargo),
          situacion: saldo > 0 ? ('pendientes' as const) : ('pagados' as const),
        };
      })
      .sort((a, b) => b.cargo.fecha.localeCompare(a.cargo.fecha));
  });

  protected readonly debeHoy = computed(() =>
    deudaTotal(
      this.cargos().filter((c) => !c.anulacion),
      this.pagos(),
      this.hoy(),
      this.ctx()?.cotizaciones ?? [],
    ),
  );

  protected readonly pagado = computed(() =>
    this.pagos()
      .filter((m) => !m.anulacion)
      .reduce((s, m) => s + m.monto, 0),
  );

  protected readonly cantidadPendientes = computed(
    () => this.filas().filter((f) => f.situacion === 'pendientes').length,
  );

  protected readonly filasCargosTabla = computed<FilaTabla[]>(() => {
    const estado = this.estadoFiltro();
    return this.filas()
      .filter((f) => estado === 'todos' || f.situacion === estado)
      .map((f) => ({
        id: f.cargo.id,
        datos: f,
        celdas: {
          concepto: f.detalle,
          fecha: formatearFecha(f.cargo.fecha),
          monto: formatearImporte(f.cargo.monto, f.cargo.unidad),
          pago: f.pagosDelCargo.length
            ? `${formatearMonto(f.pagosDelCargo.reduce((s, m) => s + m.monto, 0))}${
                f.cargo.unidad !== 'UYU'
                  ? ` (${formatearImporte(
                      f.pagosDelCargo.reduce((s, m) => s + montoCancelado(m), 0),
                      f.cargo.unidad,
                    )})`
                  : ''
              } · último ${formatearFecha(f.ultimoPago)}`
            : 'Sin pagos',
          estado: f.saldo,
        },
      }));
  });

  protected readonly maximoRubros = computed(() => {
    const r = this.resumenLiga();
    if (!r) return 1;
    return Math.max(
      1,
      ...r.ingresos.map((x) => x.total),
      ...r.egresos.map((x) => x.total),
    );
  });

  private cargaId = 0;
  private cargaLigaId = 0;

  constructor() {
    effect(() => {
      const usr = this.sesion.usuario();
      versionDatosSignal();
      if (!usr) return;
      void this.cargarTodo();
    });

    effect(() => {
      const sec = this.seccion();
      const val = this.periodoValor();
      const listaPeriodos = this.periodos();
      versionDatosSignal();
      if (sec !== 'liga' || listaPeriodos.length === 0) return;
      const periodo = listaPeriodos.find((p) => p.valor === val) ?? listaPeriodos[0];
      void this.cargarLiga(periodo);
    });
  }

  private async cargarTodo(): Promise<void> {
    const esta = ++this.cargaId;
    const usuario = this.sesion.usuario();
    if (!usuario) return;
    const hoy = hoyIso();
    this.hoy.set(hoy);
    const temp = await temporadaActual(hoy);
    if (esta !== this.cargaId) return;
    const contexto = await contextoTemporada(temp.id);
    if (esta !== this.cargaId) return;

    const equipoId = equipoDelUsuario(usuario);
    const et = [...contexto.equiposTemporada.values()].find(
      (e) => e.temporada_id === temp.id && e.equipo_id === equipoId,
    );
    const eq = et ? (contexto.equipos.get(et.equipo_id) ?? null) : null;

    this.temporada.set(temp);
    this.ctx.set(contexto);
    this.equipo.set(eq);

    if (!et || !eq) {
      this.cargos.set([]);
      this.pagos.set([]);
      this.cargando.set(false);
      return;
    }

    const { cargos, pagos } = await cuentasDeEquipo(et.id);
    if (esta !== this.cargaId) return;

    const listaPeriodos = periodosDe(temp.inicio, hoy < temp.fin ? hoy : temp.fin);
    this.cargos.set(cargos);
    this.pagos.set(pagos);
    this.periodos.set(listaPeriodos);
    if (!listaPeriodos.some((p) => p.valor === this.periodoValor())) {
      this.periodoValor.set(listaPeriodos[0]?.valor ?? 'temporada');
    }
    this.cargando.set(false);
  }

  private async cargarLiga(periodo: PeriodoOpcion): Promise<void> {
    const esta = ++this.cargaLigaId;
    const r = await resumenDeLaLiga(periodo);
    if (esta !== this.cargaLigaId) return;
    this.resumenLiga.set(r);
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

  protected datosFila(fila: FilaTabla): FilaCargoCuenta | null {
    return (fila.datos as FilaCargoCuenta | undefined) ?? null;
  }

  protected saldoEnPesosHoy(cargo: Cargo, saldo: number): number {
    return saldoEnPesos(cargo, saldo, this.ctx()?.cotizaciones ?? [], this.hoy());
  }

  protected cambiarSeccion(valor: string): void {
    const nueva = valor === 'liga' ? 'liga' : 'equipo';
    if (nueva !== this.seccion()) {
      this.seccion.set(nueva);
    }
  }

  protected cambiarPeriodo(evento: Event): void {
    this.periodoValor.set((evento.target as HTMLSelectElement).value);
  }
}
