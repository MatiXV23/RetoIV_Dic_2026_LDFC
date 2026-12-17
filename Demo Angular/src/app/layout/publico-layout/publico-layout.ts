import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { UiBoton } from '../../shared/ui';
import { RUTAS_PUBLICAS, buscarMetaRutaPublica } from '../rutas-meta';

@Component({
  selector: 'app-publico-layout',
  imports: [RouterLink, RouterOutlet, UiBoton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    <div class="l-publico">
      <header class="l-header">
        <a
          class="l-header__marca"
          routerLink="/publico"
          aria-label="Fútbol Comercial: ir al fixture"
        >
          <img class="l-header__logo" src="assets/isotipo-circular.svg" alt="" />
          <span class="l-header__nombre">Fútbol Comercial</span>
        </a>
        <nav class="l-publico__nav" aria-label="Secciones">
          @for (ruta of rutasMenu; track ruta.patron) {
            <a
              class="l-publico__link"
              [routerLink]="'/' + ruta.patron"
              [attr.data-seccion]="ruta.patron"
              [attr.aria-current]="seccionActiva() === ruta.patron ? 'page' : null"
            >
              {{ ruta.menu }}
            </a>
          }
        </nav>
        <div class="l-publico__entrar">
          <ui-boton texto="Entrar" routerLink="/entrar" />
        </div>
      </header>
      <main class="l-main" id="contenido" tabindex="-1">
        <router-outlet />
      </main>
    </div>
  `,
})
export class PublicoLayoutComponent {
  private readonly router = inject(Router);
  protected readonly rutasMenu = RUTAS_PUBLICAS.filter((r) => !!r.menu);

  private readonly urlActual = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly seccionActiva = computed(() => {
    const meta = buscarMetaRutaPublica(this.urlActual());
    return meta ? (meta.seccion ?? meta.patron) : 'publico';
  });
}
