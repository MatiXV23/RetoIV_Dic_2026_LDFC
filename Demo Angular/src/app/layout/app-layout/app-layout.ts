import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { nombreRol, puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { reiniciarDemo, versionDatosSignal } from '../../core/data/almacen';
import { obtenerEquipo } from '../../core/data/equipos';
import { buscarJugadores } from '../../core/data/jugadores';
import {
  temporadaActual,
  temporadaEnVista,
  temporadaVistaSignal,
  verTemporada,
} from '../../core/data/temporadas';
import type { Equipo, Temporada } from '../../core/domain/modelos';
import { formatearCedula, formatearFechaCorta, hoyIso } from '../../core/formato';
import {
  DialogoService,
  ItemMenu,
  ResultadoBuscadorUi,
  ToastService,
  UiAlerta,
  UiBoton,
  UiBuscador,
  UiEscudo,
  UiIcono,
  UiMenu,
  UiVacio,
} from '../../shared/ui';
import {
  RUTAS_APP,
  buscarMetaRutaApp,
  tituloCortoDeRuta,
  tituloDeRuta,
} from '../rutas-meta';

const ITEMS_EN_BARRA = 4;
const ESPERA_BUSQUEDA_MS = 120;

@Component({
  selector: 'app-layout',
  imports: [
    RouterLink,
    RouterOutlet,
    UiBuscador,
    UiEscudo,
    UiIcono,
    UiMenu,
    UiAlerta,
    UiBoton,
    UiVacio,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (usuario(); as usr) {
      <div class="l-app">
        <header class="l-header">
          <a
            class="l-header__marca"
            routerLink="/inicio"
            aria-label="Fútbol Comercial: ir al inicio"
          >
            <img class="l-header__logo" src="assets/isotipo-circular.svg" alt="" />
            <span class="l-header__nombre">Fútbol Comercial</span>
          </a>

          <div class="l-header__buscador">
            <ui-buscador
              id="buscador-jugador"
              etiqueta="Buscar jugador por nombre, cédula o número"
              placeholder="Buscar jugador"
              [resultados]="resultadosBusqueda()"
              [mensaje]="mensajeBusqueda()"
              [pie]="pieBusqueda()"
              [(abierto)]="buscadorAbierto"
              (buscar)="alBuscar($event)"
            />
          </div>

          <button
            class="l-header__usuario"
            type="button"
            popovertarget="menu-usuario"
            [attr.aria-label]="'Menú de ' + usr.nombre"
          >
            @if (equipo(); as eq) {
              <ui-escudo [equipo]="eq" tamano="md" />
            } @else {
              <ui-icono nombre="usuario" tamano="lg" />
            }
            <span class="l-header__usuario-texto">
              <span class="l-header__usuario-nombre">{{ usr.nombre }}</span>
              <span class="l-header__usuario-rol">{{ rolTexto() }}</span>
            </span>
          </button>
        </header>

        <ui-menu
          id="menu-usuario"
          posicion="arriba"
          [tieneEncabezado]="true"
          [items]="itemsMenuUsuario"
          (seleccionar)="alAccionMenuUsuario($event)"
        >
          <ng-container menu-encabezado>
            <strong>{{ usr.nombre }}</strong><br />
            <span class="l-pagina__subtitulo">{{ rolTexto() }} · {{ detalleUsuario() }}</span>
          </ng-container>
        </ui-menu>

        <nav class="l-nav" aria-label="Secciones">
          <ul class="l-nav__lista" role="list">
            @for (r of enMenu(); track r.patron) {
              <li>
                <a
                  class="l-nav__link"
                  [routerLink]="'/' + r.patron"
                  [attr.data-seccion]="r.patron"
                  [attr.aria-current]="seccionActiva() === r.patron ? 'page' : null"
                >
                  <ui-icono [nombre]="r.icono ?? 'info'" />
                  <span>{{ tituloRuta(r) }}</span>
                </a>
              </li>
            }
          </ul>
        </nav>

        <main class="l-main" id="contenido" tabindex="-1">
          @if (!tienePermisoActual()) {
            <ui-vacio
              icono="alerta"
              titulo="No tenés acceso a esta sección"
              texto="Esta parte la gestiona el cuerpo neutral."
            >
              <ui-boton texto="Ir al inicio" routerLink="/inicio" />
            </ui-vacio>
          } @else {
            @if (avisoTemporada(); as av) {
              <div class="l-aviso">
                <ui-alerta tono="info" [titulo]="'Estás viendo la ' + av.temporada.nombre">
                  @if (av.soloConsulta) {
                    <p>Es una temporada anterior: solo se puede consultar.</p>
                  }
                  <div class="l-aviso__accion">
                    <ui-boton
                      texto="Volver a la actual"
                      accionAttr="temporada-actual"
                      (pulsar)="volverATemporadaActual()"
                    />
                  </div>
                </ui-alerta>
              </div>
            }
            <router-outlet />
          }
        </main>

        <nav class="l-barra" aria-label="Secciones">
          @for (r of enBarra(); track r.patron) {
            <a
              class="l-barra__item"
              [routerLink]="'/' + r.patron"
              [attr.data-seccion]="r.patron"
              [attr.aria-current]="seccionActiva() === r.patron ? 'page' : null"
            >
              <ui-icono [nombre]="r.icono ?? 'info'" tamano="lg" />
              <span class="l-barra__texto">{{ tituloCortoRuta(r) }}</span>
            </a>
          }
          @if (enMas().length > 0) {
            <button
              class="l-barra__item"
              type="button"
              popovertarget="menu-mas"
              data-seccion-mas
              [attr.aria-current]="activaEnMas() ? 'page' : null"
            >
              <ui-icono nombre="mas" tamano="lg" />
              <span class="l-barra__texto">Más</span>
            </button>
          }
        </nav>

        @if (enMas().length > 0) {
          <ui-menu id="menu-mas" posicion="abajo" [items]="itemsMenuMas()" />
        }
      </div>
    }
  `,
})
export class AppLayoutComponent {
  private readonly router = inject(Router);
  private readonly sesion = inject(SesionService);
  private readonly dialogo = inject(DialogoService);
  private readonly toast = inject(ToastService);

  protected readonly usuario = this.sesion.usuario;
  protected readonly equipo = signal<Equipo | null>(null);
  protected readonly temporadaId = signal<string | null>(null);
  protected readonly avisoTemporada = signal<{
    temporada: Temporada;
    soloConsulta: boolean;
  } | null>(null);

  protected readonly resultadosBusqueda = signal<ResultadoBuscadorUi[]>([]);
  protected readonly mensajeBusqueda = signal<string | undefined>(undefined);
  protected readonly pieBusqueda = signal<string | undefined>(undefined);
  protected readonly buscadorAbierto = signal(false);

  private esperaBusqueda: ReturnType<typeof setTimeout> | undefined;
  private consultaId = 0;

  private readonly urlActual = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly rutaActualMeta = computed(() => buscarMetaRutaApp(this.urlActual()));

  protected readonly seccionActiva = computed(() => {
    const meta = this.rutaActualMeta();
    return meta ? (meta.seccion ?? meta.patron) : 'inicio';
  });

  protected readonly tienePermisoActual = computed(() => {
    const usr = this.usuario();
    const meta = this.rutaActualMeta();
    if (!usr || !meta) return true;
    return puede(usr, meta.permiso);
  });

  protected readonly enMenu = computed(() => {
    const usr = this.usuario();
    if (!usr) return [];
    return RUTAS_APP.filter(
      (r) => r.menu && puede(usr, r.permiso) && (!r.permisoMenu || puede(usr, r.permisoMenu)),
    );
  });

  protected readonly enBarra = computed(() => {
    const lista = this.enMenu();
    return lista.length <= ITEMS_EN_BARRA + 1 ? lista : lista.slice(0, ITEMS_EN_BARRA);
  });

  protected readonly enMas = computed(() => {
    const lista = this.enMenu();
    return lista.length <= ITEMS_EN_BARRA + 1 ? [] : lista.slice(ITEMS_EN_BARRA);
  });

  protected readonly activaEnMas = computed(() => {
    const sec = this.seccionActiva();
    return this.enMas().some((r) => r.patron === sec);
  });

  protected readonly itemsMenuMas = computed<ItemMenu[]>(() => {
    const usr = this.usuario();
    const sec = this.seccionActiva();
    return this.enMas().map((r) => ({
      texto: tituloDeRuta(r, usr),
      icono: r.icono,
      routerLink: '/' + r.patron,
      actual: r.patron === sec,
    }));
  });

  protected readonly itemsMenuUsuario: ItemMenu[] = [
    { texto: 'Cerrar sesión', icono: 'salir', accion: 'cerrar-sesion' },
    { texto: 'Reiniciar demo', icono: 'reiniciar', accion: 'reiniciar-demo', separado: true },
  ];

  protected readonly rolTexto = computed(() => {
    const usr = this.usuario();
    return usr ? nombreRol(usr) : '';
  });

  protected readonly detalleUsuario = computed(() => {
    const usr = this.usuario();
    if (!usr) return '';
    return usr.cargo ?? this.equipo()?.nombre ?? nombreRol(usr);
  });

  constructor() {
    // Cargar equipo del delegado y temporada actual cuando cambia usuario o datos
    effect(() => {
      const usr = this.usuario();
      versionDatosSignal();
      if (!usr) return;
      void this.cargarContexto(usr.equipo_id);
    });

    // Cerrar buscador al navegar y actualizar aviso de temporada vista
    effect(() => {
      const meta = this.rutaActualMeta();
      temporadaVistaSignal();
      versionDatosSignal();
      this.buscadorAbierto.set(false);
      if (meta?.porTemporada) {
        void this.actualizarAvisoTemporada();
      } else {
        this.avisoTemporada.set(null);
      }
    });
  }

  private async cargarContexto(equipoId: string | null): Promise<void> {
    const [temp, eq] = await Promise.all([
      temporadaActual(hoyIso()),
      equipoId ? obtenerEquipo(equipoId) : Promise.resolve(null),
    ]);
    this.temporadaId.set(temp.id);
    this.equipo.set(eq);
  }

  private async actualizarAvisoTemporada(): Promise<void> {
    const { temporada, esActual, soloConsulta } = await temporadaEnVista(hoyIso());
    this.avisoTemporada.set(esActual ? null : { temporada, soloConsulta });
  }

  protected tituloRuta(ruta: (typeof RUTAS_APP)[number]): string {
    return tituloDeRuta(ruta, this.usuario());
  }

  protected tituloCortoRuta(ruta: (typeof RUTAS_APP)[number]): string {
    return tituloCortoDeRuta(ruta, this.usuario());
  }

  protected volverATemporadaActual(): void {
    verTemporada(null);
  }

  protected async alAccionMenuUsuario(item: ItemMenu): Promise<void> {
    if (item.accion === 'cerrar-sesion') {
      this.sesion.cerrarSesion();
      verTemporada(null);
      await this.router.navigateByUrl('/publico', { replaceUrl: true });
    } else if (item.accion === 'reiniciar-demo') {
      const ok = await this.dialogo.confirmar({
        titulo: '¿Reiniciar la demo?',
        texto:
          'Se pierden los cambios que hiciste en este navegador y vuelven los datos ficticios originales.',
        textoConfirmar: 'Reiniciar demo',
        peligro: true,
      });
      if (!ok) return;
      await reiniciarDemo();
      verTemporada(null);
      await this.sesion.restaurarSesion();
      this.toast.mostrar('Listo: la demo volvió a los datos originales.');
    }
  }

  protected alBuscar(textoCrudo: string): void {
    clearTimeout(this.esperaBusqueda);
    const texto = textoCrudo.trim();
    if (!texto) {
      this.consultaId++;
      this.buscadorAbierto.set(false);
      return;
    }
    this.esperaBusqueda = setTimeout(() => void this.ejecutarBusqueda(texto), ESPERA_BUSQUEDA_MS);
  }

  private async ejecutarBusqueda(texto: string): Promise<void> {
    const usr = this.usuario();
    const tempId = this.temporadaId();
    if (!usr || !tempId) return;
    const esta = ++this.consultaId;

    const { resultados, total } = await buscarJugadores(texto, {
      usuario: usr,
      temporada_id: tempId,
      hoy: hoyIso(),
    });
    if (esta !== this.consultaId) return;

    this.mensajeBusqueda.set(
      total === 0
        ? `No encontramos jugadores con "${texto}". Probá con el apellido o el número.`
        : undefined,
    );
    this.pieBusqueda.set(
      total > resultados.length
        ? `Mostrando ${resultados.length} de ${total}. Escribí más para afinar.`
        : undefined,
    );
    this.resultadosBusqueda.set(
      resultados.map((r) => {
        const { habilitado, motivos } = r.habilitacion;
        const cuando = r.esProximoPartido ? `para el ${formatearFechaCorta(r.fecha)}` : 'hoy';
        return {
          id: r.inscripcion.id,
          routerLink: ['/jugadores', r.jugador.id],
          titulo: `${r.jugador.nombre} ${r.jugador.apellido}`,
          detalle: `N° ${r.inscripcion.numero_lbf} · ${r.equipo.nombre}${
            r.verDatosPersonales ? ` · CI ${formatearCedula(r.jugador.cedula)}` : ''
          }`,
          equipo: r.equipo,
          estadoTipo: habilitado ? 'habilitado' : 'no-habilitado',
          nota: habilitado
            ? `Habilitado ${cuando}`
            : `${motivos[0]?.texto ?? ''}${
                motivos.length > 1 ? ` (y ${motivos.length - 1} más)` : ''
              }`,
        };
      }),
    );
    this.buscadorAbierto.set(true);
  }
}
