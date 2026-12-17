import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { SesionService } from '../../core/auth/sesion.service';
import { NombreIcono, UiDialogo, UiIcono } from '../../shared/ui';
import {
  EstadoMvp,
  PANTALLAS,
  PublicoMvp,
  PuntoMvp,
  URL_HISTORIAS,
  clavePantalla,
} from '../mvp-datos';

const PAGINA_TUTORIAL = 'assets/tutorial/index.html';

const GUIA_DE_PANTALLA: Record<string, string> = {
  'lista-buena-fe': 'habilitacion',
  jugadores: 'habilitacion',
  habilitaciones: 'habilitacion',
  rivales: 'habilitacion',
  partidos: 'partido',
  contabilidad: 'caja',
  cuentas: 'cuentas',
  tabla: 'tabla',
  sanciones: 'sanciones',
  temporada: 'temporada',
  equipos: 'equipos',
  usuarios: 'usuarios',
  noticias: 'noticias',
  entrar: 'entrar',
};

const ESTADOS_META: Record<EstadoMvp, { titulo: string; corto: string; icono: NombreIcono }> = {
  mvp: { titulo: 'Entra en el MVP', corto: 'MVP', icono: 'check-circulo' },
  expansion: { titulo: 'Expansión recomendada', corto: 'Expansión', icono: 'mas' },
  fuera: { titulo: 'Fuera del MVP', corto: 'Fuera', icono: 'x-circulo' },
};

const ORDEN_ESTADOS: EstadoMvp[] = ['mvp', 'expansion', 'fuera'];
const CLASE_MARCA = 'l-mvp-marca';

interface PuntoUbicado {
  punto: PuntoMvp;
  elemento: HTMLElement | null;
  numero: number | null;
  indice: number;
}

@Component({
  selector: 'app-botones-flotantes',
  imports: [UiIcono, UiDialogo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    <div class="l-flotantes">
      <button
        #btnMvp
        class="l-flotantes__boton l-flotantes__boton--mvp"
        type="button"
        [attr.aria-expanded]="mvpAbierto() ? 'true' : 'false'"
        aria-label="Qué entra en el MVP en esta pantalla"
        (click)="alternarMvp()"
      >
        <ui-icono nombre="check-circulo" tamano="lg" />
        <span class="l-flotantes__texto-siempre">MVP</span>
      </button>

      <button
        class="l-flotantes__boton"
        type="button"
        aria-label="Ver tutorial"
        aria-haspopup="dialog"
        (click)="abrirTutorial()"
      >
        <ui-icono nombre="ayuda" tamano="lg" />
        <span class="l-flotantes__texto">Ver tutorial</span>
      </button>
    </div>

    @if (tutorialAbierto()) {
      <ui-dialogo
        [abierto]="tutorialAbierto()"
        titulo="Tutorial"
        [completo]="true"
        (cerrar)="tutorialAbierto.set(false)"
      >
        <iframe
          #iframeTutorial
          class="l-flotantes__pagina"
          name="tutorial-en-la-app"
          [src]="urlTutorial()"
          title="Tutorial de la app"
          (load)="conectarEscapeIframe()"
        ></iframe>
      </ui-dialogo>
    }

    @if (mvpAbierto()) {
      <dialog
        #panelMvp
        class="l-mvp-panel"
        aria-labelledby="l-mvp-titulo"
        (keydown)="alTeclaPanel($event)"
      >
        <header class="l-mvp-panel__encabezado">
          <div class="l-mvp-panel__titulos">
            <p class="l-mvp-panel__sobre">Qué entra en el MVP</p>
            <h2 class="l-mvp-panel__titulo" id="l-mvp-titulo">
              {{ pantallaMvp()?.titulo ?? 'Esta pantalla' }}
            </h2>
          </div>
          <button
            class="l-mvp-panel__cerrar"
            type="button"
            data-accion="cerrar-mvp"
            aria-label="Cerrar"
            (click)="cerrarMvp()"
          >
            <ui-icono nombre="cerrar" />
          </button>
        </header>

        <div class="l-mvp-panel__cuerpo">
          @if (pantallaMvp()?.resumen; as resumen) {
            <p class="l-mvp-panel__resumen">{{ resumen }}</p>
          }

          <ul class="l-mvp-panel__conteo" role="list" aria-label="Resumen de la pantalla">
            @for (e of ordenEstados; track e) {
              <li class="l-mvp-panel__cuenta l-mvp-panel__cuenta--{{ e }}">
                <ui-icono [nombre]="estadosMeta[e].icono" />
                <span>
                  <strong>{{ contarEstado(e) }}</strong> {{ estadosMeta[e].corto }}
                </span>
              </li>
            }
          </ul>

          <label class="l-mvp-panel__senalar">
            <input
              type="checkbox"
              data-accion="senalar"
              [checked]="senalar()"
              (change)="alCambiarSenalar($event)"
            />
            <span>Numerar en la pantalla</span>
          </label>

          @if (puntos().length > 0) {
            @for (estado of ordenEstados; track estado) {
              @let delEstado = puntosPorEstado(estado);
              @if (delEstado.length > 0) {
                <section
                  class="l-mvp-panel__grupo"
                  [attr.aria-labelledby]="'l-mvp-grupo-' + estado"
                >
                  <h3
                    class="l-mvp-panel__grupo-titulo l-mvp-panel__grupo-titulo--{{ estado }}"
                    [id]="'l-mvp-grupo-' + estado"
                  >
                    <ui-icono [nombre]="estadosMeta[estado].icono" />
                    {{ estadosMeta[estado].titulo }}
                  </h3>
                  <ol class="l-mvp-panel__puntos" role="list">
                    @for (x of delEstado; track x.indice) {
                      <li class="l-mvp-punto l-mvp-punto--{{ x.punto.estado }}">
                        @if (x.elemento) {
                          <button
                            class="l-mvp-punto__boton"
                            type="button"
                            data-accion="ir-a-punto"
                            [attr.data-valor]="x.indice"
                            [attr.aria-label]="
                              x.numero + '. ' + x.punto.titulo + ': mostrar en la pantalla'
                            "
                            (click)="irAPunto(x.indice)"
                          >
                            <span class="l-mvp-punto__indicador" aria-hidden="true">
                              {{ x.numero }}
                            </span>
                            <span class="l-mvp-punto__cuerpo">
                              <span class="l-mvp-punto__titulo">{{ x.punto.titulo }}</span>
                              <span class="l-mvp-punto__texto">{{ x.punto.texto }}</span>
                              <span class="l-mvp-punto__pie">
                                <span class="l-mvp-punto__historias">
                                  {{ x.punto.historias.join(' · ') }}
                                </span>
                              </span>
                            </span>
                          </button>
                        } @else {
                          <div class="l-mvp-punto__boton l-mvp-punto__boton--quieto">
                            <span class="l-mvp-punto__indicador" aria-hidden="true">
                              <ui-icono [nombre]="estadosMeta[x.punto.estado].icono" />
                            </span>
                            <span class="l-mvp-punto__cuerpo">
                              <span class="l-mvp-punto__titulo">{{ x.punto.titulo }}</span>
                              <span class="l-mvp-punto__texto">{{ x.punto.texto }}</span>
                              <span class="l-mvp-punto__pie">
                                <span class="l-mvp-punto__historias">
                                  {{ x.punto.historias.join(' · ') }}
                                </span>
                                @if (x.punto.selector && x.punto.pista) {
                                  <span class="l-mvp-punto__pista">{{ x.punto.pista }}</span>
                                }
                              </span>
                            </span>
                          </div>
                        }
                      </li>
                    }
                  </ol>
                </section>
              }
            }
          } @else {
            <p class="l-mvp-panel__resumen">Esta pantalla no tiene puntos propios del MVP.</p>
          }
        </div>

        <footer class="l-mvp-panel__pie">
          <a
            class="l-mvp-panel__link"
            [href]="urlHistorias"
            target="_blank"
            rel="noopener"
          >
            Ver todas las historias de usuario <ui-icono nombre="derecha" />
          </a>
        </footer>
      </dialog>
    }
  `,
})
export class BotonesFlotantesComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly sesion = inject(SesionService);

  private readonly panelRef = viewChild<ElementRef<HTMLDialogElement>>('panelMvp');
  private readonly btnMvpRef = viewChild<ElementRef<HTMLButtonElement>>('btnMvp');
  private readonly iframeRef = viewChild<ElementRef<HTMLIFrameElement>>('iframeTutorial');

  protected readonly ordenEstados = ORDEN_ESTADOS;
  protected readonly estadosMeta = ESTADOS_META;
  protected readonly urlHistorias = URL_HISTORIAS;

  protected readonly tutorialAbierto = signal(false);
  protected readonly urlTutorial = signal<SafeResourceUrl>(
    this.sanitizer.bypassSecurityTrustResourceUrl(`${PAGINA_TUTORIAL}#inicio`),
  );

  protected readonly mvpAbierto = signal(false);
  protected readonly senalar = signal(true);
  protected readonly claveActual = signal('inicio');
  protected readonly puntos = signal<PuntoUbicado[]>([]);

  protected readonly pantallaMvp = computed(() => PANTALLAS[this.claveActual()]);

  private observador: MutationObserver | null = null;
  private espera: ReturnType<typeof setTimeout> | undefined;
  private marcados: HTMLElement[] = [];

  private readonly urlActual = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  constructor() {
    effect(() => {
      this.urlActual();
      if (this.mvpAbierto()) {
        this.actualizarEnUnRato();
      }
    });

    effect(() => {
      const panel = this.panelRef()?.nativeElement;
      if (!panel || !this.mvpAbierto()) return;
      panel.classList.remove('l-mvp-panel--saliendo');
      if (!panel.open) panel.show();

      this.actualizarMvp();
      setTimeout(() => {
        (panel.querySelector('.l-mvp-panel__cerrar') as HTMLElement | null)?.focus();
      });

      this.observador?.disconnect();
      this.observador = new MutationObserver((cambios) => {
        if (cambios.some((c) => !panel.contains(c.target))) {
          this.actualizarEnUnRato();
        }
      });
      this.observador.observe(document.body, { childList: true, subtree: true });
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.espera);
    this.observador?.disconnect();
    this.limpiarMarcas();
    document.body.classList.remove('l-con-panel-mvp');
  }

  private guiaActual(): string {
    const [primero = '', segundo = ''] = this.urlActual().replace(/^\/?/, '').split('?')[0].split('/');
    if (primero === 'publico') {
      return segundo === 'tabla' ? 'tabla' : segundo === 'noticias' ? 'noticias' : 'entrar';
    }
    return GUIA_DE_PANTALLA[primero] ?? 'inicio';
  }

  protected abrirTutorial(): void {
    const url = `${PAGINA_TUTORIAL}#${this.guiaActual()}`;
    this.urlTutorial.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
    this.tutorialAbierto.set(true);
  }

  protected conectarEscapeIframe(): void {
    const pagina = this.iframeRef()?.nativeElement;
    if (!pagina) return;
    try {
      pagina.contentWindow?.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape' && !pagina.contentDocument?.querySelector('dialog[open]')) {
          this.tutorialAbierto.set(false);
        }
      });
    } catch {
      // Ignorar si no es accesible
    }
  }

  protected alternarMvp(): void {
    if (this.mvpAbierto()) {
      this.cerrarMvp();
    } else {
      this.abrirMvp();
    }
  }

  private abrirMvp(): void {
    this.mvpAbierto.set(true);
    document.body.classList.add('l-con-panel-mvp');
  }

  protected cerrarMvp(): void {
    const panel = this.panelRef()?.nativeElement;
    if (!this.mvpAbierto()) return;
    clearTimeout(this.espera);
    this.observador?.disconnect();
    this.observador = null;
    this.limpiarMarcas();
    document.body.classList.remove('l-con-panel-mvp');

    if (panel && panel.open) {
      panel.classList.add('l-mvp-panel--saliendo');
      const animaciones = panel.getAnimations();
      Promise.all(animaciones.map((a) => a.finished.catch(() => {}))).then(() => {
        panel.classList.remove('l-mvp-panel--saliendo');
        if (panel.open) panel.close();
        this.mvpAbierto.set(false);
      });
    } else {
      this.mvpAbierto.set(false);
    }
    this.btnMvpRef()?.nativeElement.focus();
  }

  protected alTeclaPanel(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      this.cerrarMvp();
    }
  }

  protected alCambiarSenalar(evento: Event): void {
    const checked = (evento.target as HTMLInputElement).checked;
    this.senalar.set(checked);
    this.marcar();
  }

  protected contarEstado(e: EstadoMvp): number {
    return this.puntos().filter((x) => x.punto.estado === e).length;
  }

  protected puntosPorEstado(e: EstadoMvp): PuntoUbicado[] {
    return this.puntos().filter((x) => x.punto.estado === e);
  }

  protected irAPunto(indice: number): void {
    const x = this.puntos()[indice];
    if (!x?.elemento) return;
    const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    x.elemento.scrollIntoView({ block: 'start', behavior: reducido ? 'auto' : 'smooth' });
    if (!this.senalar()) {
      this.senalar.set(true);
      this.marcar();
    }
    for (const el of this.marcados) el.classList.remove(`${CLASE_MARCA}--foco`);
    x.elemento.classList.add(`${CLASE_MARCA}--foco`);
  }

  private actualizarEnUnRato(): void {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.actualizarMvp(), 150);
  }

  private pantallaActual(): string {
    if (document.querySelector('.f-login')) return 'entrar';
    if (document.querySelector('.l-publico')) return 'publico';
    return clavePantalla(this.urlActual());
  }

  private publicoActual(): PublicoMvp {
    if (document.querySelector('.f-login, .l-publico')) return 'publico';
    return this.sesion.usuario()?.rol ?? 'publico';
  }

  private actualizarMvp(): void {
    if (!this.mvpAbierto()) return;
    const clave = this.pantallaActual();
    this.claveActual.set(clave);
    const pantalla = PANTALLAS[clave];
    const quien = this.publicoActual();
    const delPublico = (pantalla?.puntos ?? []).filter(
      (p) => !p.para || p.para.includes(quien),
    );
    const ordenados = ORDEN_ESTADOS.flatMap((estado) =>
      delPublico.filter((p) => p.estado === estado),
    );

    let numero = 0;
    const ubicados: PuntoUbicado[] = ordenados.map((punto, indice) => {
      const candidato = punto.selector
        ? (([...document.querySelectorAll(punto.selector)].find(
            (el) => el.getClientRects().length > 0,
          ) as HTMLElement | undefined) ?? null)
        : null;
      return { punto, elemento: candidato, numero: candidato ? ++numero : null, indice };
    });

    this.puntos.set(ubicados);
    this.marcar(ubicados);
  }

  private limpiarMarcas(): void {
    for (const el of this.marcados) {
      el.classList.remove(
        CLASE_MARCA,
        `${CLASE_MARCA}--mvp`,
        `${CLASE_MARCA}--fuera`,
        `${CLASE_MARCA}--expansion`,
        `${CLASE_MARCA}--relativa`,
        `${CLASE_MARCA}--sin-recorte`,
        `${CLASE_MARCA}--foco`,
      );
      delete el.dataset['mvpNumero'];
    }
    this.marcados = [];
  }

  private marcar(lista: PuntoUbicado[] = this.puntos()): void {
    this.limpiarMarcas();
    if (!this.senalar()) return;
    for (const { punto, elemento, numero } of lista) {
      if (!elemento || numero === null) continue;
      const yaMarcado = this.marcados.includes(elemento);
      elemento.classList.add(CLASE_MARCA, `${CLASE_MARCA}--${punto.estado}`);
      const estilo = getComputedStyle(elemento);
      if (estilo.position === 'static') elemento.classList.add(`${CLASE_MARCA}--relativa`);
      if (estilo.overflowX !== 'visible' || estilo.overflowY !== 'visible') {
        elemento.classList.add(`${CLASE_MARCA}--sin-recorte`);
      }
      elemento.dataset['mvpNumero'] = yaMarcado
        ? `${elemento.dataset['mvpNumero']} · ${numero}`
        : String(numero);
      if (!yaMarcado) this.marcados.push(elemento);
    }
  }
}
