/**
 * Inicio: el fixture de la temporada.
 * - Próxima fecha arriba. La habilitación de cada equipo se ve al entrar al legajo del partido.
 *   El delegado ve primero el partido de su equipo.
 * - Las ruedas de la temporada que se está viendo: abre la fecha próxima y pliega el resto.
 * - El cuerpo neutral programa cada partido (cancha, día y hora) y lo puede suspender. Las ruedas, las fechas y los
 *   partidos se cargan en Temporada.
 */

import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { equipoDelUsuario, puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { listarCanchas } from '../../core/data/canchas';
import { type EquipoEnTemporada, equiposDeTemporada } from '../../core/data/equipos';
import { programarPartido, suspenderPartido } from '../../core/data/fixture';
import { listarFechas, partidosDeFechas } from '../../core/data/partidos';
import { listarTorneos, temporadaEnVista, temporadaVistaSignal } from '../../core/data/temporadas';
import type { Cancha, Equipo, Fecha, Motivo, Partido, Torneo } from '../../core/domain/modelos';
import { HORARIO_DESDE, HORARIO_HASTA } from '../../core/domain/programacion';
import { formatearFechaCorta, hoyIso } from '../../core/formato';
import {
  DialogoService,
  type OpcionSegmento,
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
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

interface PartidoVista {
  partido: Partido;
  local: Equipo;
  visitante: Equipo;
  jugado: boolean;
  esPropio: boolean;
  centro: string;
  detalleTexto: string | undefined;
}

interface BloqueFechaVista {
  fecha: Fecha;
  esProxima: boolean;
  resumenFecha: string;
  partidos: PartidoVista[];
}

interface EstadoProgramacion {
  partidoId: string;
  local: string;
  visitante: string;
  estado: Partido['estado'];
  canchaId: string;
  dia: string;
  horaInicio: string;
}

@Component({
  selector: 'app-inicio',
  imports: [
    NgTemplateOutlet,
    UiAlerta,
    UiBoton,
    UiCampo,
    UiDialogo,
    UiEstado,
    UiListaPartidos,
    UiPartido,
    UiPlegable,
    UiSegmentos,
    UiSkeleton,
    UiVacio,
  ],
  styleUrl: './inicio.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    <ng-template #bloqueFechaTpl let-bloque="bloque">
      <ui-plegable
        [clave]="bloque.fecha.id"
        [titulo]="'Fecha ' + bloque.fecha.numero"
        [detalle]="bloque.fecha.dia ? formatearFechaCorta(bloque.fecha.dia) : 'Día a definir'"
        [abierto]="estaAbierta(bloque.fecha.id, bloque.esProxima)"
        [destacado]="bloque.esProxima"
        (toggleAbierto)="alToggleFecha(bloque.fecha.id, $event)"
      >
        @if (bloque.esProxima) {
          <ui-estado plegable-fin tipo="pendiente" texto="Próxima" />
        } @else if (bloque.resumenFecha) {
          <span plegable-fin>{{ bloque.resumenFecha }}</span>
        }
        <ui-lista-partidos>
          @for (item of bloque.partidos; track item.partido.id) {
            <ui-partido
              [local]="item.local"
              [visitante]="item.visitante"
              [centro]="item.centro"
              [esResultado]="item.jugado"
              [detalle]="item.detalleTexto"
              [routerLink]="['/partidos', item.partido.id]"
              [etiqueta]="
                item.local.nombre + ' contra ' + item.visitante.nombre + ': ver legajo del partido'
              "
              [marca]="item.esPropio ? 'Tu equipo' : undefined"
              [conAccion]="puedeGestionar() && !item.jugado"
            >
              @if (item.partido.estado === 'suspendido') {
                <ui-estado partido-detalle tipo="anulada" texto="Suspendido" />
              } @else if (item.partido.estado === 'sin-programar') {
                <ui-estado partido-detalle tipo="pendiente" texto="Sin programar" />
              }

              @if (puedeGestionar() && !item.jugado) {
                <ui-boton
                  partido-accion
                  [texto]="'Programar ' + item.local.nombre + ' vs ' + item.visitante.nombre"
                  variante="fantasma"
                  icono="mas"
                  [soloIcono]="true"
                  accionAttr="programar"
                  [valorAttr]="item.partido.id"
                  (pulsar)="abrirProgramacion(item.partido.id)"
                />
              }
            </ui-partido>
          }
        </ui-lista-partidos>
      </ui-plegable>
    </ng-template>

    @if (!cargado()) {
      <ui-skeleton />
    } @else {
      <section class="l-pagina f-inicio">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Fixture</h1>
            <p class="l-pagina__subtitulo">
              {{ temporadaNombre()
              }}{{
                fechaProxima()?.dia
                  ? ' · Próxima fecha: ' + formatearFechaCorta(fechaProxima()!.dia)
                  : ''
              }}. Tocá un partido para ver su legajo.
            </p>
          </div>
        </header>

        <section class="f-inicio__fixture" aria-label="Fixture">
          <div class="f-inicio__controles">
            <ui-segmentos
              etiqueta="Rueda"
              accionAttr="torneo"
              [elegido]="torneoIdActivo()"
              [opciones]="opcionesTorneo()"
              (elegidoChange)="elegirTorneo($event)"
            />

            @if (miEquipoTemporadaId()) {
              <label class="f-inicio__filtro">
                <input
                  class="f-inicio__filtro-check"
                  type="checkbox"
                  data-filtro="mi-equipo"
                  [checked]="soloMiEquipo()"
                  (change)="cambiarSoloMiEquipo($event)"
                />
                <span>Solo partidos de mi equipo</span>
              </label>
            }
          </div>

          @if (fechasDelTorneo().length === 0) {
            <ui-vacio
              icono="calendario"
              titulo="Todavía no hay partidos"
              [texto]="
                puedeGestionar()
                  ? 'Cargá las ruedas, las fechas y los partidos en Temporada.'
                  : 'Cuando se arme el fixture, los partidos aparecen acá.'
              "
            >
              @if (puedeGestionar()) {
                <ui-boton texto="Ir a Temporada" routerLink="/temporada" />
              }
            </ui-vacio>
          } @else {
            <div class="f-inicio__fechas">
              @if (bloqueProximo(); as prox) {
                <ng-container *ngTemplateOutlet="bloqueFechaTpl; context: { bloque: prox }" />
              }
              @if (bloquesResto().length > 0 && bloqueProximo()) {
                <h3 class="f-inicio__fechas-titulo">Todas las fechas</h3>
              }
              @for (bloque of bloquesResto(); track bloque.fecha.id) {
                <ng-container *ngTemplateOutlet="bloqueFechaTpl; context: { bloque }" />
              }
            </div>
          }
        </section>
      </section>

      @if (programacion(); as prog) {
        <ui-dialogo
          [titulo]="'Programar ' + prog.local + ' vs ' + prog.visitante"
          [abierto]="dialogoProgramarAbierto()"
          (cerrar)="cerrarProgramacion()"
        >
          <form #formProgramar class="ui-dialogo__form" novalidate (submit)="guardarProgramacion($event)">
            <div #erroresZona class="f-inicio__errores" aria-live="assertive">
              @if (erroresProgramacion().length > 0) {
                <ui-alerta
                  tono="peligro"
                  [titulo]="
                    erroresProgramacion().length === 1 ? 'Revisá este dato' : 'Revisá estos datos'
                  "
                >
                  <ul class="f-inicio__lista-errores">
                    @for (e of erroresProgramacion(); track e.codigo + e.texto) {
                      <li>{{ e.texto }}</li>
                    }
                  </ul>
                </ui-alerta>
              }
            </div>

            <ui-campo id="prog-cancha" etiqueta="Cancha">
              <select
                class="ui-campo__control"
                id="prog-cancha"
                name="cancha_id"
                [value]="progCanchaId()"
                (change)="progCanchaId.set($any($event.target).value)"
                required
              >
                <option value="">Elegí una cancha</option>
                @for (c of canchas(); track c.id) {
                  <option [value]="c.id" [selected]="c.id === progCanchaId()">{{ c.nombre }}</option>
                }
              </select>
            </ui-campo>

            <ui-campo id="prog-dia" etiqueta="Día">
              <input
                class="ui-campo__control"
                id="prog-dia"
                name="dia"
                type="date"
                [value]="progDia()"
                (input)="progDia.set($any($event.target).value)"
                required
              />
            </ui-campo>

            <ui-campo id="prog-inicio" etiqueta="Hora">
              <input
                class="ui-campo__control"
                id="prog-inicio"
                name="hora_inicio"
                type="time"
                [attr.min]="HORARIO_DESDE"
                [attr.max]="HORARIO_HASTA"
                step="900"
                [value]="progHoraInicio()"
                (input)="progHoraInicio.set($any($event.target).value)"
                required
              />
            </ui-campo>

            <p class="l-pagina__subtitulo">
              Los partidos se juegan entre las {{ HORARIO_DESDE }} y las {{ HORARIO_HASTA }}.
            </p>

            <div class="ui-dialogo__acciones">
              <ui-boton
                texto="Cancelar"
                variante="secundario"
                accionAttr="cerrar-dialogo"
                (pulsar)="cerrarProgramacion()"
              />
              <ui-boton texto="Guardar programación" variante="primario" tipo="submit" />
            </div>

            @if (prog.estado !== 'suspendido') {
              <div class="f-inicio__suspender">
                <ui-boton
                  texto="Suspender partido"
                  variante="peligro"
                  accionAttr="suspender"
                  [valorAttr]="prog.partidoId"
                  (pulsar)="solicitarSuspender(prog.partidoId)"
                />
              </div>
            }
          </form>
        </ui-dialogo>
      }
    }
  `,
})
export class InicioComponent {
  private readonly sesion = inject(SesionService);
  private readonly dialogo = inject(DialogoService);
  private readonly toast = inject(ToastService);

  protected readonly formatearFechaCorta = formatearFechaCorta;
  protected readonly HORARIO_DESDE = HORARIO_DESDE;
  protected readonly HORARIO_HASTA = HORARIO_HASTA;

  private readonly formProgramarRef = viewChild<ElementRef<HTMLFormElement>>('formProgramar');
  private readonly erroresZonaRef = viewChild<ElementRef<HTMLElement>>('erroresZona');

  protected readonly cargado = signal(false);
  protected readonly puedeGestionar = signal(false);
  protected readonly temporadaNombre = signal('');
  protected readonly torneos = signal<Torneo[]>([]);
  protected readonly fechas = signal<Fecha[]>([]);
  protected readonly partidos = signal<Partido[]>([]);
  protected readonly equipos = signal<Map<string, EquipoEnTemporada>>(new Map());
  protected readonly canchas = signal<Cancha[]>([]);
  protected readonly miEquipoTemporadaId = signal('');

  private readonly torneoElegidoId = signal('');
  protected readonly soloMiEquipo = signal(false);
  /** Fechas que el usuario abrió o cerró a mano (para no perderlas al volver a pintar). */
  private readonly plegado = signal<Map<string, boolean>>(new Map());

  protected readonly programacion = signal<EstadoProgramacion | null>(null);
  protected readonly progCanchaId = signal('');
  protected readonly progDia = signal('');
  protected readonly progHoraInicio = signal('');
  protected readonly dialogoProgramarAbierto = signal(false);
  protected readonly erroresProgramacion = signal<Motivo[]>([]);

  private consultaId = 0;

  /** La primera fecha (en orden de torneo y número) con partidos por jugar. */
  protected readonly fechaProxima = computed<Fecha | null>(() => {
    const torneosLista = this.torneos();
    const fechasLista = this.fechas();
    const partidosLista = this.partidos();
    const orden = new Map(torneosLista.map((t) => [t.id, t.orden]));
    return (
      [...fechasLista]
        .sort(
          (a, b) =>
            (orden.get(a.torneo_id) ?? 0) - (orden.get(b.torneo_id) ?? 0) || a.numero - b.numero,
        )
        .find((f) =>
          partidosLista.some(
            (p) => p.fecha_id === f.id && (p.estado === 'programado' || p.estado === 'sin-programar'),
          ),
        ) ?? null
    );
  });

  protected readonly torneoIdActivo = computed(() => {
    const torneosLista = this.torneos();
    const elegido = this.torneoElegidoId();
    if (elegido && torneosLista.some((t) => t.id === elegido)) return elegido;
    const proxima = this.fechaProxima();
    return (
      proxima?.torneo_id ??
      torneosLista.find((t) => t.tipo !== 'liguilla')?.id ??
      torneosLista[0]?.id ??
      ''
    );
  });

  protected readonly opcionesTorneo = computed<OpcionSegmento[]>(() =>
    this.torneos().map((t) => ({ valor: t.id, texto: t.nombre })),
  );

  /** Una fecha sin partidos cargados todavía no dice nada: no se muestra. */
  protected readonly fechasDelTorneo = computed(() => {
    const tId = this.torneoIdActivo();
    const partidosLista = this.partidos();
    return this.fechas().filter(
      (f) => f.torneo_id === tId && partidosLista.some((p) => p.fecha_id === f.id),
    );
  });

  protected readonly bloqueProximo = computed<BloqueFechaVista | null>(() => {
    const proximaId = this.fechaProxima()?.id ?? null;
    if (!proximaId) return null;
    const fecha = this.fechasDelTorneo().find((f) => f.id === proximaId);
    return fecha ? this.armarBloqueFecha(fecha, proximaId) : null;
  });

  protected readonly bloquesResto = computed<BloqueFechaVista[]>(() => {
    const proximaId = this.fechaProxima()?.id ?? null;
    return this.fechasDelTorneo()
      .filter((f) => f.id !== proximaId)
      .map((f) => this.armarBloqueFecha(f, proximaId))
      .filter((b): b is BloqueFechaVista => b !== null);
  });

  constructor() {
    effect(() => {
      const usuario = this.sesion.usuario();
      temporadaVistaSignal();
      versionDatosSignal();
      if (!usuario) return;
      void this.cargar(usuario);
    });
  }

  private async cargar(usuario: NonNullable<ReturnType<SesionService['usuario']>>): Promise<void> {
    const esta = ++this.consultaId;
    const miEquipoId = equipoDelUsuario(usuario);
    const { temporada, soloConsulta } = await temporadaEnVista(hoyIso());
    const torneos = await listarTorneos(temporada.id);
    const fechas = (await listarFechas(torneos.map((t) => t.id))).sort(
      (a, b) => a.numero - b.numero,
    );
    const [listaPartidos, listaEquipos, listaCanchas] = await Promise.all([
      partidosDeFechas(fechas.map((f) => f.id)),
      equiposDeTemporada(temporada.id),
      listarCanchas(),
    ]);
    if (esta !== this.consultaId) return;

    this.puedeGestionar.set(puede(usuario, 'gestionar:fixture') && !soloConsulta);
    this.temporadaNombre.set(temporada.nombre);
    this.torneos.set(torneos);
    this.fechas.set(fechas);
    this.partidos.set(listaPartidos.sort((a, b) => a.id.localeCompare(b.id)));
    this.equipos.set(new Map(listaEquipos.map((et) => [et.id, et])));
    this.canchas.set(listaCanchas);
    this.miEquipoTemporadaId.set(listaEquipos.find((et) => et.equipo_id === miEquipoId)?.id ?? '');
    this.cargado.set(true);
  }

  private esPropio(p: Partido): boolean {
    const miEt = this.miEquipoTemporadaId();
    return !!miEt && (p.local_id === miEt || p.visitante_id === miEt);
  }

  private nombreCancha(id: string | null): string {
    return this.canchas().find((c) => c.id === id)?.nombre ?? '';
  }

  private armarBloqueFecha(f: Fecha, proximaId: string | null): BloqueFechaVista | null {
    const esProxima = f.id === proximaId;
    const soloPropio = this.soloMiEquipo();
    const mapaEquipos = this.equipos();

    const delaFecha = this.partidos()
      .filter((p) => p.fecha_id === f.id && (!soloPropio || this.esPropio(p)))
      // En la fecha próxima, el delegado ve primero el partido de su equipo.
      .sort((a, b) => (esProxima ? Number(this.esPropio(b)) - Number(this.esPropio(a)) : 0));

    if (delaFecha.length === 0) return null;

    const jugados = delaFecha.filter((p) => p.estado === 'jugado').length;
    const resumenFecha =
      jugados === delaFecha.length
        ? 'Jugada'
        : jugados
          ? `${jugados} de ${delaFecha.length} jugados`
          : '';

    const partidosVista: PartidoVista[] = [];
    for (const p of delaFecha) {
      const local = mapaEquipos.get(p.local_id)?.equipo;
      const visitante = mapaEquipos.get(p.visitante_id)?.equipo;
      if (!local || !visitante) continue;
      const jugado = p.estado === 'jugado';
      const otroDia = p.dia && p.dia !== f.dia ? formatearFechaCorta(p.dia) : '';
      const detalleTexto =
        p.estado === 'suspendido' || p.estado === 'sin-programar'
          ? undefined
          : [otroDia, this.nombreCancha(p.cancha_id)].filter(Boolean).join(' · ') || undefined;

      partidosVista.push({
        partido: p,
        local,
        visitante,
        jugado,
        esPropio: this.esPropio(p),
        centro: jugado
          ? `${p.goles_local} – ${p.goles_visitante}`
          : p.estado === 'programado'
            ? (p.hora_inicio ?? 'vs')
            : 'vs',
        detalleTexto,
      });
    }

    return { fecha: f, esProxima, resumenFecha, partidos: partidosVista };
  }

  protected estaAbierta(fechaId: string, esProxima: boolean): boolean {
    const mapa = this.plegado();
    return mapa.has(fechaId) ? mapa.get(fechaId)! : esProxima;
  }

  protected alToggleFecha(fechaId: string, abierto: boolean): void {
    this.plegado.update((prev) => {
      const next = new Map(prev);
      next.set(fechaId, abierto);
      return next;
    });
  }

  protected elegirTorneo(torneoId: string): void {
    this.torneoElegidoId.set(torneoId);
  }

  protected cambiarSoloMiEquipo(evento: Event): void {
    this.soloMiEquipo.set((evento.target as HTMLInputElement).checked);
  }

  protected abrirProgramacion(partidoId: string): void {
    if (!this.puedeGestionar()) return;
    const p = this.partidos().find((x) => x.id === partidoId);
    if (!p) return;
    const fecha = this.fechas().find((f) => f.id === p.fecha_id);
    const local = this.equipos().get(p.local_id)?.equipo.nombre ?? '';
    const visitante = this.equipos().get(p.visitante_id)?.equipo.nombre ?? '';

    this.erroresProgramacion.set([]);
    const canchaId = p.cancha_id ?? '';
    const dia = p.dia ?? fecha?.dia ?? '';
    const horaInicio = p.hora_inicio ?? HORARIO_DESDE;
    this.progCanchaId.set(canchaId);
    this.progDia.set(dia);
    this.progHoraInicio.set(horaInicio);
    this.programacion.set({
      partidoId: p.id,
      local,
      visitante,
      estado: p.estado,
      canchaId,
      dia,
      horaInicio,
    });
    this.dialogoProgramarAbierto.set(true);
  }

  protected cerrarProgramacion(): void {
    this.dialogoProgramarAbierto.set(false);
  }

  protected async guardarProgramacion(evento: Event): Promise<void> {
    evento.preventDefault();
    const prog = this.programacion();
    const form = this.formProgramarRef()?.nativeElement;
    if (!prog || !form) return;

    const datos = new FormData(form);
    const resultado = await programarPartido(prog.partidoId, {
      cancha_id: String(datos.get('cancha_id') ?? ''),
      dia: String(datos.get('dia') ?? ''),
      hora_inicio: String(datos.get('hora_inicio') ?? ''),
    });

    if (!resultado.ok) {
      this.erroresProgramacion.set(resultado.errores);
      const zona = this.erroresZonaRef()?.nativeElement;
      if (zona) {
        zona.classList.remove('m-shake');
        void zona.offsetWidth;
        zona.classList.add('m-shake');
      }
      return;
    }

    this.erroresProgramacion.set([]);
    this.dialogoProgramarAbierto.set(false);
    this.toast.mostrar(`Programaste ${prog.local} vs ${prog.visitante}.`);
  }

  protected solicitarSuspender(partidoId: string): void {
    this.dialogoProgramarAbierto.set(false);
    void this.suspender(partidoId);
  }

  private async suspender(partidoId: string): Promise<void> {
    const p = this.partidos().find((x) => x.id === partidoId);
    if (!p) return;
    const local = this.equipos().get(p.local_id)?.equipo.nombre ?? '';
    const visitante = this.equipos().get(p.visitante_id)?.equipo.nombre ?? '';
    const ok = await this.dialogo.confirmar({
      titulo: '¿Suspender el partido?',
      texto: `${local} vs ${visitante} queda como suspendido. No cuenta como fecha cumplida de sanciones y lo podés reprogramar después.`,
      textoConfirmar: 'Suspender partido',
      peligro: true,
    });
    if (!ok) return;

    const resultado = await suspenderPartido(partidoId);
    if (!resultado.ok) {
      this.toast.mostrar(resultado.error, { tono: 'peligro' });
      return;
    }
    this.toast.mostrar(`Suspendiste ${local} vs ${visitante}.`);
  }
}
