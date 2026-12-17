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
import { type ContextoTemporada, contextoTemporada } from '../../core/data/habilitaciones';
import { obtenerInscripcion } from '../../core/data/inscripciones';
import { anularPase, hacerPase, listarPases } from '../../core/data/pases';
import { listarTemporadas, temporadaActual } from '../../core/data/temporadas';
import type {
  Cupo,
  EquipoTemporada,
  Inscripcion,
  Jugador,
  Pase,
  Temporada,
  TipoPase,
} from '../../core/domain/modelos';
import { cargosDePase, periodoDePases, tipoDePase } from '../../core/domain/pases';
import {
  formatearFecha,
  formatearMonto,
  hoyIso,
  parsearFecha,
  parsearMonto,
} from '../../core/formato';
import {
  type ColumnaTabla,
  DialogoService,
  type FilaTabla,
  normalizarBusqueda,
  ordenarPor,
  type OrdenTabla,
  ToastService,
  UiAlerta,
  UiBoton,
  UiBusquedaLista,
  UiCampo,
  UiCeldaDirective,
  UiDialogo,
  UiEstado,
  UiInputMonto,
  UiListaTabla,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

const POR_PAGINA = 25;

interface FilaPase {
  p: Pase;
  jugador: string;
  origen: string;
  destino: string;
  fecha: string;
}

/**
 * Pases firmes en el período habilitado; conservan inscripciones y cargos de origen.
 */
@Component({
  selector: 'app-pases',
  imports: [
    UiAlerta,
    UiBoton,
    UiBusquedaLista,
    UiCampo,
    UiCeldaDirective,
    UiDialogo,
    UiEstado,
    UiInputMonto,
    UiListaTabla,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './pases.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (cargando()) {
      <ui-skeleton />
    } @else if (temporada(); as temp) {
      <section class="l-pagina f-pases">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Pases</h1>
            <p class="l-pagina__subtitulo">
              Cambios de equipo y su historial. La nueva inscripción requiere firma y pago del pase.
            </p>
          </div>
          @if (destinos().length > 0) {
            <div class="f-pases__principal">
              <ui-boton
                [texto]="gestionar() ? 'Registrar pase' : 'Solicitar pase'"
                variante="primario"
                accionAttr="nuevo"
                [deshabilitado]="!gestionar() && !periodo().abierto"
                [bloque]="true"
                (pulsar)="abrirNuevo()"
              />
            </div>
          }
        </header>

        <ui-campo id="pases-temporada" etiqueta="Temporada de destino">
          <select
            class="ui-campo__control"
            id="pases-temporada"
            name="temporada"
            [value]="temp.id"
            (change)="alCambiarTemporada($event)"
          >
            @for (t of temporadas(); track t.id) {
              <option [value]="t.id" [selected]="t.id === temp.id">{{ t.nombre }}</option>
            }
          </select>
        </ui-campo>

        <ui-alerta
          [tono]="periodo().abierto ? 'exito' : 'info'"
          [titulo]="periodo().abierto ? 'Período de pases abierto' : 'Período de pases cerrado'"
        >
          {{ textoPeriodoAlerta() }}
        </ui-alerta>

        <ui-busqueda-lista
          id="pases-buscar"
          etiqueta="Buscar pases"
          placeholder="Buscá por jugador o equipo"
          [valor]="texto()"
          (valorChange)="alBuscar($event)"
        />

        <div data-lista>
          <ui-lista-tabla
            etiqueta="Historial de pases"
            [orden]="orden()"
            [total]="filasFiltradas().length"
            [columnas]="columnas()"
            [filas]="filasVisibles()"
            [tieneVacio]="true"
            (ordenar)="alOrdenar($event)"
            (mostrarMas)="mostrarMas()"
          >
            <ng-template uiCelda="estado" let-fila>
              @let f = filaPase(fila);
              <ui-estado
                [tipo]="f.p.anulacion ? 'anulada' : 'cumplida'"
                [texto]="f.p.anulacion ? 'Pase anulado' : 'Pase registrado'"
              />
            </ng-template>
            <ng-template uiCelda="acciones" let-fila>
              @let f = filaPase(fila);
              <ui-boton
                texto="Ver detalle"
                variante="fantasma"
                accionAttr="detalle"
                [valorAttr]="f.p.id"
                (pulsar)="abrirDetalle(f.p.id)"
              />
            </ng-template>
            <ui-vacio
              tabla-vacio
              icono="pase"
              titulo="No hay pases para esta consulta"
              texto="Los pases de tu equipo aparecen acá, incluidos los anulados."
            />
          </ui-lista-tabla>
        </div>
      </section>

      <ui-dialogo
        [abierto]="modalNuevoAbierto()"
        [titulo]="gestionar() ? 'Registrar pase' : 'Solicitar pase'"
        (cerrar)="cerrarNuevo()"
      >
        @if (modalNuevoAbierto()) {
          <section class="f-pases">
            <form class="ui-dialogo__form" (submit)="enviarNuevo($event)">
              @if (gestionar()) {
                <ui-campo
                  id="pase-fecha"
                  etiqueta="Fecha del pase"
                  ayuda="Debe ser anterior al inicio de la temporada o coincidir con el día de pases."
                >
                  <input
                    class="ui-campo__control"
                    id="pase-fecha"
                    name="fecha"
                    [value]="nuevoFecha()"
                    (input)="alCambiarFechaNuevo($event)"
                    required
                  />
                </ui-campo>
              } @else {
                <p>Fecha: {{ fechaHoyFormateada }}</p>
              }

              <ui-campo id="pase-busqueda" etiqueta="Buscar jugador por nombre o número">
                <input
                  class="ui-campo__control"
                  id="pase-busqueda"
                  type="search"
                  autocomplete="off"
                  [value]="nuevoBusqueda()"
                  (input)="alCambiarBusquedaNuevo($event)"
                />
              </ui-campo>

              <ui-campo
                id="pase-jugador"
                etiqueta="Jugador"
                ayuda="Escribí para buscar. Se muestran hasta 25 coincidencias."
              >
                <select
                  class="ui-campo__control"
                  id="pase-jugador"
                  name="jugador"
                  required
                  [value]="nuevoJugadorId()"
                  (change)="nuevoJugadorId.set(valorDeEvento($event))"
                >
                  @if (!nuevoBusquedaNormalizada()) {
                    <option value="">Buscá un jugador arriba</option>
                  } @else {
                    <option value="">
                      {{
                        coincidenciasJugadores().length > 0
                          ? 'Elegí un jugador'
                          : 'No hay coincidencias'
                      }}
                    </option>
                    @for (j of coincidenciasJugadores(); track j.id) {
                      <option [value]="j.id">{{ j.nombre }} {{ j.apellido }}</option>
                    }
                  }
                </select>
              </ui-campo>

              <ui-campo id="pase-destino" etiqueta="Equipo de destino">
                <select
                  class="ui-campo__control"
                  id="pase-destino"
                  name="destino"
                  required
                  [value]="nuevoDestinoId()"
                  (change)="nuevoDestinoId.set(valorDeEvento($event))"
                >
                  @for (et of destinos(); track et.id) {
                    <option [value]="et.id" [selected]="et.id === nuevoDestinoId()">
                      {{ nombreEquipo(et.id) }}
                    </option>
                  }
                </select>
              </ui-campo>

              <div data-periodo>
                <ui-alerta tono="info" [titulo]="tituloAlertaNuevo()">
                  Al guardarlo, el jugador pasa al destino y deja de estar activo en el origen. Se
                  mantienen la cédula y la foto ya validadas; la firma se pide de nuevo.
                </ui-alerta>

                @if (gestionar() && tipoFechaNuevo() === 'entre-temporadas') {
                  <ui-campo
                    id="pase-monto-inscripcion"
                    etiqueta="Monto de la inscripción"
                    ayuda="Se genera un cargo al equipo de destino. Poné 0 si no se cobra."
                  >
                    <ui-input-monto
                      id="pase-monto-inscripcion"
                      nombre="monto_inscripcion"
                      [(valor)]="nuevoMontoInscripcion"
                    />
                  </ui-campo>
                }

                @if (gestionar() && tipoFechaNuevo()) {
                  <ui-campo
                    id="pase-monto-pase"
                    etiqueta="Monto del pase"
                    ayuda="Se genera un cargo al equipo de destino. Poné 0 si no se cobra."
                  >
                    <ui-input-monto
                      id="pase-monto-pase"
                      nombre="monto_pase"
                      [(valor)]="nuevoMontoPase"
                    />
                  </ui-campo>
                }

                @if (tipoFechaNuevo() === 'entre-temporadas') {
                  <ui-campo id="pase-cupo" etiqueta="Cupo en el destino">
                    <select
                      class="ui-campo__control"
                      id="pase-cupo"
                      name="cupo"
                      [value]="nuevoCupo()"
                      (change)="nuevoCupo.set(valorDeEvento($event))"
                    >
                      <option value="">Libre</option>
                      <option value="primera">Primera</option>
                      <option value="oriundo">Oriundo</option>
                      <option value="juvenil">Juvenil</option>
                    </select>
                  </ui-campo>
                }
              </div>

              <p data-error role="alert">{{ nuevoError() }}</p>
              <div class="ui-dialogo__acciones">
                <ui-boton texto="Cancelar" accionAttr="cerrar-dialogo" (pulsar)="cerrarNuevo()" />
                <ui-boton
                  [texto]="gestionar() ? 'Registrar pase' : 'Solicitar pase'"
                  variante="primario"
                  tipo="submit"
                  [deshabilitado]="guardandoNuevo()"
                />
              </div>
            </form>
          </section>
        }
      </ui-dialogo>

      <ui-dialogo
        [abierto]="paseDetalle() !== null"
        titulo="Detalle del pase"
        (cerrar)="cerrarDetalle()"
      >
        @if (paseDetalle(); as p) {
          <section class="f-pases">
            <p>
              {{ nombreEquipoDeInscripcion(p.inscripcion_origen_id) }} →
              {{ nombreEquipoDeInscripcion(p.inscripcion_destino_id) }} ·
              {{ formatearFecha(p.fecha) }}
            </p>
            @if (p.anulacion; as an) {
              <ui-alerta tono="info" titulo="Pase anulado">
                {{ an.motivo }} · {{ formatearFecha(an.fecha) }} · Responsable: {{ an.responsable }}
              </ui-alerta>
            } @else {
              <details>
                <summary>Anular pase</summary>
                <form class="ui-dialogo__form" (submit)="anularDetalle($event, p.id)">
                  <ui-campo id="pase-motivo" etiqueta="Motivo">
                    <textarea
                      class="ui-campo__control"
                      id="pase-motivo"
                      name="motivo"
                      required
                      [value]="motivoAnulacion()"
                      (input)="motivoAnulacion.set(valorDeEvento($event))"
                    ></textarea>
                  </ui-campo>
                  <ui-boton
                    texto="Anular pase"
                    tipo="submit"
                    variante="peligro"
                    [deshabilitado]="anulando()"
                  />
                  <p data-error role="alert">{{ detalleError() }}</p>
                </form>
              </details>
            }
          </section>
        }
      </ui-dialogo>
    }
  `,
})
export class PasesComponent {
  private readonly sesion = inject(SesionService);
  private readonly dialogo = inject(DialogoService);
  private readonly toast = inject(ToastService);

  private readonly hoy = hoyIso();
  protected readonly fechaHoyFormateada = formatearFecha(this.hoy);
  protected readonly formatearFecha = formatearFecha;

  protected readonly cargando = signal(true);
  protected readonly temporadas = signal<Temporada[]>([]);
  private readonly temporadaSeleccionadaId = signal<string | null>(null);
  private readonly contexto = signal<ContextoTemporada | null>(null);
  private readonly pases = signal<Pase[]>([]);
  private readonly referencias = signal<Map<string, Inscripcion | null>>(new Map());

  protected readonly texto = signal('');
  private readonly mostrar = signal(POR_PAGINA);
  protected readonly orden = signal<OrdenTabla>({ clave: 'fecha', desc: true });

  // Estado del modal de registrar / solicitar pase
  protected readonly modalNuevoAbierto = signal(false);
  protected readonly nuevoFecha = signal(formatearFecha(this.hoy));
  protected readonly nuevoBusqueda = signal('');
  protected readonly nuevoJugadorId = signal('');
  protected readonly nuevoDestinoId = signal('');
  protected readonly nuevoCupo = signal('');
  protected readonly nuevoMontoInscripcion = signal('0');
  protected readonly nuevoMontoPase = signal('0');
  protected readonly nuevoError = signal('');
  protected readonly guardandoNuevo = signal(false);

  // Estado del modal de detalle / anulación
  private readonly paseDetalleId = signal<string | null>(null);
  protected readonly motivoAnulacion = signal('');
  protected readonly detalleError = signal('');
  protected readonly anulando = signal(false);

  private cargaId = 0;

  protected readonly gestionar = computed(() => puede(this.sesion.usuario(), 'gestionar:pases'));

  protected readonly temporada = computed<Temporada | null>(() => {
    const id = this.temporadaSeleccionadaId();
    const lista = this.temporadas();
    return lista.find((t) => t.id === id) ?? lista[0] ?? null;
  });

  protected readonly destinos = computed<EquipoTemporada[]>(() => {
    const temp = this.temporada();
    const ctx = this.contexto();
    const usr = this.sesion.usuario();
    if (!temp || !ctx || !usr) return [];
    const puedeGestionar = this.gestionar();
    return [...ctx.equiposTemporada.values()]
      .filter(
        (et) =>
          et.temporada_id === temp.id &&
          !et.baja &&
          (puedeGestionar || puede(usr, 'solicitar:pase', { equipo_id: et.equipo_id })),
      )
      .sort((a, b) => this.nombreEquipo(a.id).localeCompare(this.nombreEquipo(b.id), 'es'));
  });

  protected readonly periodo = computed(() => {
    const temp = this.temporada();
    return temp
      ? periodoDePases(temp, this.hoy)
      : { abierto: false, tipo: null as TipoPase | null, texto: '' };
  });

  protected readonly textoPeriodoAlerta = computed(() => {
    const temp = this.temporada();
    if (!temp) return '';
    const p = this.periodo();
    return `${p.texto} Entre temporadas: ${this.costo(temp, 'entre-temporadas')}. Día de pases: ${this.costo(temp, 'dia-de-pases')}, hasta ${temp.parametros.pases_especiales_por_equipo} por equipo y solo jugadores libres.${this.gestionar() ? ' Podés registrar un pase de una fecha anterior dentro de un período habilitado.' : ''}`;
  });

  protected readonly columnas = computed<ColumnaTabla[]>(() => [
    { clave: 'jugador', titulo: 'Jugador', principal: true, ordenable: true },
    { clave: 'origen', titulo: 'Origen', ordenable: true },
    { clave: 'destino', titulo: 'Destino', ordenable: true },
    { clave: 'fecha', titulo: 'Fecha', ordenable: true, sinEtiqueta: true },
    { clave: 'tipo', titulo: 'Período', sinEtiqueta: true },
    { clave: 'estado', titulo: 'Estado', fin: true },
    ...(this.gestionar() ? [{ clave: 'acciones', titulo: 'Detalle', sinEtiqueta: true }] : []),
  ]);

  protected readonly filasFiltradas = computed<FilaPase[]>(() => {
    const temp = this.temporada();
    const ctx = this.contexto();
    const usr = this.sesion.usuario();
    if (!temp || !ctx || !usr) return [];
    const puedeGestionar = this.gestionar();
    const miEquipo = equipoDelUsuario(usr);
    const refs = this.referencias();
    const query = normalizarBusqueda(this.texto());

    const filas = this.pases()
      .filter((p) => {
        const destino = refs.get(p.inscripcion_destino_id);
        const origen = p.inscripcion_origen_id ? refs.get(p.inscripcion_origen_id) : null;
        return (
          !!destino &&
          ctx.equiposTemporada.get(destino.equipo_temporada_id)?.temporada_id === temp.id &&
          (puedeGestionar ||
            [destino, origen].some(
              (i) => i && ctx.equiposTemporada.get(i.equipo_temporada_id)?.equipo_id === miEquipo,
            ))
        );
      })
      .map((p): FilaPase => {
        const j = ctx.jugadores.get(p.jugador_id);
        const origenIns = p.inscripcion_origen_id ? refs.get(p.inscripcion_origen_id) : null;
        const destinoIns = refs.get(p.inscripcion_destino_id);
        return {
          p,
          jugador: `${j?.nombre ?? ''} ${j?.apellido ?? ''}`,
          origen: this.nombreEquipo(origenIns?.equipo_temporada_id),
          destino: this.nombreEquipo(destinoIns?.equipo_temporada_id),
          fecha: p.fecha,
        };
      })
      .filter(
        (f) => !query || normalizarBusqueda(`${f.jugador} ${f.origen} ${f.destino}`).includes(query),
      );

    const { clave, desc } = this.orden();
    const valores: Record<string, (f: FilaPase) => string> = {
      jugador: (f) => f.jugador,
      origen: (f) => f.origen,
      destino: (f) => f.destino,
      fecha: (f) => f.fecha,
    };
    return ordenarPor(filas, valores[clave] ?? valores['fecha'], desc);
  });

  protected readonly filasVisibles = computed<FilaTabla[]>(() =>
    this.filasFiltradas()
      .slice(0, this.mostrar())
      .map((f) => ({
        id: f.p.id,
        routerLink: ['/jugadores', f.p.jugador_id],
        atenuada: !!f.p.anulacion,
        datos: f,
        celdas: {
          jugador: f.jugador,
          origen: f.origen,
          destino: f.destino,
          fecha: formatearFecha(f.fecha),
          tipo: f.p.tipo === 'dia-de-pases' ? 'Día de pases' : 'Entre temporadas',
          estado: f.p.anulacion ? 'Pase anulado' : 'Pase registrado',
          acciones: '',
        },
      })),
  );

  protected readonly nuevoBusquedaNormalizada = computed(() =>
    normalizarBusqueda(this.nuevoBusqueda()),
  );

  protected readonly coincidenciasJugadores = computed<Jugador[]>(() => {
    const q = this.nuevoBusquedaNormalizada();
    const ctx = this.contexto();
    if (!q || !ctx) return [];
    return [...ctx.jugadores.values()]
      .filter(
        (j) =>
          normalizarBusqueda(`${j.nombre} ${j.apellido}`).includes(q) ||
          ctx.inscripciones.some((i) => i.jugador_id === j.id && String(i.numero_lbf) === q),
      )
      .slice(0, 25);
  });

  protected readonly fechaParseadaNuevo = computed<string | null>(() =>
    this.gestionar() ? parsearFecha(this.nuevoFecha()) : this.hoy,
  );

  protected readonly tipoFechaNuevo = computed<TipoPase | null>(() => {
    const temp = this.temporada();
    const fecha = this.fechaParseadaNuevo();
    return temp && fecha ? tipoDePase(temp, fecha) : null;
  });

  protected readonly tituloAlertaNuevo = computed(() => {
    const temp = this.temporada();
    const tipo = this.tipoFechaNuevo();
    if (!tipo || !temp) return 'La fecha no está en un período de pases';
    if (this.gestionar()) {
      return tipo === 'dia-de-pases'
        ? 'Pase del día de pases'
        : 'Pase entre temporadas: inscripción más pase';
    }
    return `Se cobra ${this.costo(temp, tipo)}`;
  });

  protected readonly paseDetalle = computed<Pase | null>(() => {
    const id = this.paseDetalleId();
    if (!id || !this.gestionar()) return null;
    return this.pases().find((p) => p.id === id) ?? null;
  });

  constructor() {
    effect(() => {
      versionDatosSignal();
      this.sesion.usuario();
      const tempElegida = this.temporadaSeleccionadaId();
      void this.cargar(tempElegida);
    });
  }

  private async cargar(tempElegidaId: string | null): Promise<void> {
    const esta = ++this.cargaId;
    const temporadas = await listarTemporadas();
    const temp =
      (tempElegidaId ? temporadas.find((t) => t.id === tempElegidaId) : null) ??
      (await temporadaActual(this.hoy));
    const [ctx, pases] = await Promise.all([contextoTemporada(temp.id), listarPases()]);
    const ids = [
      ...new Set(
        pases
          .flatMap((p) => [p.inscripcion_origen_id, p.inscripcion_destino_id])
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const entradas = await Promise.all(
      ids.map(async (id): Promise<[string, Inscripcion | null]> => [id, await obtenerInscripcion(id)]),
    );
    if (esta !== this.cargaId) return;

    this.temporadas.set(temporadas);
    if (this.temporadaSeleccionadaId() !== temp.id) {
      this.temporadaSeleccionadaId.set(temp.id);
    }
    this.contexto.set(ctx);
    this.pases.set(pases);
    this.referencias.set(new Map(entradas));
    this.cargando.set(false);
  }

  protected nombreEquipo(etId: string | null | undefined): string {
    const ctx = this.contexto();
    if (!etId || !ctx) return 'Sin equipo anterior';
    const equipoId = ctx.equiposTemporada.get(etId)?.equipo_id;
    return (equipoId ? ctx.equipos.get(equipoId)?.nombre : undefined) ?? 'Sin equipo anterior';
  }

  protected nombreEquipoDeInscripcion(inscripcionId: string | null): string {
    if (!inscripcionId) return 'Sin equipo anterior';
    return this.nombreEquipo(this.referencias().get(inscripcionId)?.equipo_temporada_id);
  }

  private costo(temp: Temporada, tipo: TipoPase): string {
    const cargos = cargosDePase(tipo, temp.parametros);
    const total = formatearMonto(cargos.reduce((suma, c) => suma + c.monto, 0));
    return cargos.length > 1
      ? `${total} (${cargos.map((c) => `${c.concepto.toLowerCase()} ${formatearMonto(c.monto)}`).join(' + ')})`
      : total;
  }

  private sincronizarMontosSugeridos(fecha: string | null): void {
    const temp = this.temporada();
    const tipo = temp && fecha ? tipoDePase(temp, fecha) : null;
    const montos = this.gestionar() && temp && tipo ? cargosDePase(tipo, temp.parametros) : [];
    const sugerido = (origen: 'inscripcion' | 'pase') =>
      montos.find((c) => c.origen === origen)?.monto ?? 0;
    this.nuevoMontoInscripcion.set(String(sugerido('inscripcion')));
    this.nuevoMontoPase.set(String(sugerido('pase')));
    if (tipo !== 'entre-temporadas') {
      this.nuevoCupo.set('');
    }
  }

  protected alCambiarTemporada(evento: Event): void {
    const id = (evento.target as HTMLSelectElement).value;
    this.mostrar.set(POR_PAGINA);
    this.temporadaSeleccionadaId.set(id);
  }

  protected alBuscar(valor: string): void {
    this.texto.set(valor);
    this.mostrar.set(POR_PAGINA);
  }

  protected alOrdenar(clave: string): void {
    this.orden.update((actual) => ({ clave, desc: actual.clave === clave && !actual.desc }));
  }

  protected mostrarMas(): void {
    this.mostrar.update((n) => n + POR_PAGINA);
  }

  protected abrirNuevo(): void {
    const listaDestinos = this.destinos();
    if (!listaDestinos.length || (!this.gestionar() && !this.periodo().abierto)) return;
    this.nuevoFecha.set(formatearFecha(this.hoy));
    this.nuevoBusqueda.set('');
    this.nuevoJugadorId.set('');
    this.nuevoDestinoId.set(listaDestinos[0]?.id ?? '');
    this.nuevoCupo.set('');
    this.nuevoError.set('');
    this.guardandoNuevo.set(false);
    this.sincronizarMontosSugeridos(this.hoy);
    this.modalNuevoAbierto.set(true);
  }

  protected cerrarNuevo(): void {
    this.modalNuevoAbierto.set(false);
  }

  protected alCambiarFechaNuevo(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.nuevoFecha.set(valor);
    this.sincronizarMontosSugeridos(parsearFecha(valor));
  }

  protected alCambiarBusquedaNuevo(evento: Event): void {
    this.nuevoBusqueda.set((evento.target as HTMLInputElement).value);
    this.nuevoJugadorId.set('');
  }

  protected async enviarNuevo(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.guardandoNuevo()) return;
    const usr = this.sesion.usuario();
    const temp = this.temporada();
    if (!usr || !temp) return;

    const puedeGestionar = this.gestionar();
    const fecha = puedeGestionar ? parsearFecha(this.nuevoFecha()) : this.hoy;
    if (!fecha) {
      this.nuevoError.set('Revisá la fecha. Usá por ejemplo 1/8/2026.');
      return;
    }
    const destino = this.destinos().find((et) => et.id === this.nuevoDestinoId());
    if (!destino) return;

    this.guardandoNuevo.set(true);
    this.nuevoError.set('');
    try {
      const tipo = tipoDePase(temp, fecha);
      const montos = puedeGestionar
        ? {
            inscripcion:
              tipo === 'entre-temporadas'
                ? (parsearMonto(this.nuevoMontoInscripcion()) ?? Number.NaN)
                : undefined,
            pase: tipo ? (parsearMonto(this.nuevoMontoPase()) ?? Number.NaN) : undefined,
          }
        : undefined;
      const cupo =
        tipo === 'entre-temporadas' ? ((this.nuevoCupo() || null) as Cupo | null) : null;
      const resultado = await hacerPase({
        jugador_id: this.nuevoJugadorId(),
        equipoDestinoId: destino.id,
        cupo,
        fecha,
        usuarioId: usr.id,
        montos,
      });
      if (!resultado.ok) {
        this.nuevoError.set(resultado.errores.map((e) => e.texto).join(' '));
        return;
      }
      this.cerrarNuevo();
      await this.cargar(temp.id);
      this.toast.mostrar(
        'Pase registrado. Se generó lo que hay que pagar; falta la firma en el nuevo equipo.',
      );
    } catch (e) {
      this.nuevoError.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.guardandoNuevo.set(false);
    }
  }

  protected abrirDetalle(id: string): void {
    if (!this.gestionar()) return;
    this.motivoAnulacion.set('');
    this.detalleError.set('');
    this.anulando.set(false);
    this.paseDetalleId.set(id);
  }

  protected cerrarDetalle(): void {
    this.paseDetalleId.set(null);
  }

  protected async anularDetalle(evento: Event, id: string): Promise<void> {
    evento.preventDefault();
    const motivo = this.motivoAnulacion().trim();
    const usr = this.sesion.usuario();
    const temp = this.temporada();
    if (!motivo || this.anulando() || !usr || !temp) return;

    this.anulando.set(true);
    this.detalleError.set('');
    try {
      const ok = await this.dialogo.confirmar({
        titulo: '¿Anular el pase?',
        texto:
          'Se anulan el pase, la inscripción de destino y sus cargos. Se restaura la inscripción de origen y se conserva el historial.',
        textoConfirmar: 'Anular pase',
        peligro: true,
      });
      if (!ok) return;
      await anularPase(id, { motivo, responsable: usr.id });
      this.cerrarDetalle();
      await this.cargar(temp.id);
      this.toast.mostrar('El pase quedó anulado.');
    } catch (e) {
      this.detalleError.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.anulando.set(false);
    }
  }

  protected filaPase(fila: FilaTabla): FilaPase {
    return fila.datos as FilaPase;
  }

  protected valorDeEvento(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }
}
