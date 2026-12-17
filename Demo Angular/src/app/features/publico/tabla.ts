/**
 * Sitio público: tabla de posiciones y goleadores de la temporada, sin sesión (PUB-02).
 * Mismo orden de columnas que las piezas de la liga: posición, escudo, equipo, PJ, DIF y PTS.
 */

import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  effect,
  signal,
} from '@angular/core';
import { versionDatosSignal } from '../../core/data/almacen';
import {
  type FilaTablaPublica,
  type GoleadorPublico,
  type TablaPublica,
  tablaPublica,
} from '../../core/data/publico';
import { listarTemporadas, temporadaActual } from '../../core/data/temporadas';
import type { Temporada } from '../../core/domain/modelos';
import { hoyIso } from '../../core/formato';
import {
  type ColumnaTabla,
  type FilaTabla,
  UiCampo,
  UiCeldaDirective,
  UiEscudo,
  UiListaTabla,
  UiSkeleton,
  UiVacio,
} from '../../shared/ui';

function conSigno(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

@Component({
  selector: 'app-publico-tabla',
  imports: [UiCampo, UiCeldaDirective, UiEscudo, UiListaTabla, UiSkeleton, UiVacio],
  styleUrl: './publico.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (datos(); as d) {
      <section class="l-pagina f-publico f-publico__tabla">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Tabla y goleadores</h1>
            <p class="l-pagina__subtitulo">
              {{ d.jugados === 1 ? '1 partido jugado' : d.jugados + ' partidos jugados' }} · Todas
              las ruedas, sin la Liguilla
            </p>
          </div>
          <ui-campo id="publico-temporada" etiqueta="Temporada">
            <select
              class="ui-campo__control"
              id="publico-temporada"
              name="temporada"
              [value]="temporadaId()"
              (change)="cambiarTemporada($event)"
            >
              @for (t of temporadas(); track t.id) {
                <option [value]="t.id" [selected]="t.id === temporadaId()">{{ t.anio }}</option>
              }
            </select>
          </ui-campo>
        </header>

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
              @let pos = posicionDe(fila);
              <span class="f-publico__equipo">
                @if (pos.equipo; as eq) {
                  <ui-escudo [equipo]="eq" />
                }
                <span>{{ pos.equipo?.nombre ?? '—' }}</span>
              </span>
            </ng-template>
            <ng-template uiCelda="pts" let-fila>
              <strong>{{ fila.celdas['pts'] }}</strong>
            </ng-template>
            <ui-vacio tabla-vacio icono="tabla" titulo="Todavía no hay partidos jugados" />
          </ui-lista-tabla>
        </section>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Goleadores</h2>
          <ui-lista-tabla
            etiqueta="Goleadores"
            [compacta]="true"
            [columnas]="columnasGoleadores"
            [filas]="filasGoleadores()"
            [tieneVacio]="true"
          >
            <ng-template uiCelda="jugador" let-fila>
              @let gol = goleadorDe(fila);
              <span class="f-publico__equipo">
                @if (gol.equipo; as eq) {
                  <ui-escudo [equipo]="eq" />
                }
                <span>
                  {{ gol.nombre }}
                  <span class="f-publico__goleador-equipo">{{ gol.equipo?.nombre ?? '' }}</span>
                </span>
              </span>
            </ng-template>
            <ng-template uiCelda="goles" let-fila>
              <strong>{{ fila.celdas['goles'] }}</strong>
            </ng-template>
            <ui-vacio tabla-vacio icono="tabla" titulo="Todavía no hay goles" />
          </ui-lista-tabla>
        </section>
      </section>
    } @else {
      <ui-skeleton />
    }
  `,
})
export class PublicoTablaComponent {
  protected readonly temporadas = signal<Temporada[]>([]);
  protected readonly temporadaId = signal('');
  protected readonly datos = signal<TablaPublica | null>(null);

  protected readonly columnasPosiciones: ColumnaTabla[] = [
    { clave: 'pos', titulo: '#', numerica: true },
    { clave: 'equipo', titulo: 'Equipo', principal: true },
    { clave: 'pj', titulo: 'PJ', numerica: true },
    { clave: 'dif', titulo: 'DIF', numerica: true },
    { clave: 'pts', titulo: 'PTS', numerica: true },
  ];

  protected readonly columnasGoleadores: ColumnaTabla[] = [
    { clave: 'pos', titulo: '#', numerica: true },
    { clave: 'jugador', titulo: 'Jugador', principal: true },
    { clave: 'goles', titulo: 'Goles', numerica: true },
  ];

  protected readonly filasPosiciones = computed<FilaTabla[]>(() =>
    (this.datos()?.posiciones ?? []).map((f) => ({
      id: f.equipo_temporada_id,
      celdas: {
        pos: f.posicion,
        equipo: f.equipo?.nombre ?? '—',
        pj: f.pj,
        dif: conSigno(f.dif),
        pts: f.pts,
      },
      datos: f,
    })),
  );

  protected readonly filasGoleadores = computed<FilaTabla[]>(() =>
    (this.datos()?.goleadores ?? []).map((g, i) => ({
      id: String(i),
      celdas: {
        pos: i + 1,
        jugador: g.nombre,
        goles: g.goles,
      },
      datos: g,
    })),
  );

  constructor() {
    effect(() => {
      versionDatosSignal();
      void this.cargarInicial();
    });
  }

  private async cargarInicial(): Promise<void> {
    const [temporadas, actual] = await Promise.all([listarTemporadas(), temporadaActual(hoyIso())]);
    this.temporadas.set(temporadas);
    const idActual = this.temporadaId();
    const temporada = temporadas.find((t) => t.id === idActual) ?? actual;
    this.temporadaId.set(temporada.id);
    this.datos.set(await tablaPublica(temporada.id));
  }

  protected async cambiarTemporada(evento: Event): Promise<void> {
    const valor = (evento.target as HTMLSelectElement).value;
    const encontrada = this.temporadas().find((t) => t.id === valor);
    if (!encontrada) return;
    this.temporadaId.set(encontrada.id);
    this.datos.set(await tablaPublica(encontrada.id));
  }

  protected posicionDe(fila: FilaTabla): FilaTablaPublica {
    return fila.datos as FilaTablaPublica;
  }

  protected goleadorDe(fila: FilaTabla): GoleadorPublico {
    return fila.datos as GoleadorPublico;
  }
}
