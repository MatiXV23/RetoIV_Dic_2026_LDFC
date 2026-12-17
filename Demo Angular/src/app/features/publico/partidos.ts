/**
 * Sitio público: fixture y resultados, sin sesión. Los partidos no llevan al legajo.
 * Arriba, la próxima fecha y los últimos resultados; abajo, todas las fechas por rueda.
 */

import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  effect,
  signal,
} from '@angular/core';
import { versionDatosSignal } from '../../core/data/almacen';
import { fixturePublico } from '../../core/data/publico';
import { listarTemporadas, temporadaActual } from '../../core/data/temporadas';
import type {
  FechaPublica,
  FixturePublico,
  PartidoPublico,
} from '../../core/domain/fixture-publico';
import type { Temporada } from '../../core/domain/modelos';
import { formatearFechaCorta, hoyIso } from '../../core/formato';
import {
  OpcionSegmento,
  UiCampo,
  UiEstado,
  UiListaPartidos,
  UiPartido,
  UiPlegable,
  UiSegmentos,
  UiVacio,
} from '../../shared/ui';

@Component({
  selector: 'app-publico-partidos',
  imports: [
    NgTemplateOutlet,
    UiCampo,
    UiEstado,
    UiListaPartidos,
    UiPartido,
    UiPlegable,
    UiSegmentos,
    UiVacio,
  ],
  styleUrl: './publico.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    <ng-template #listaPartidosTpl let-fecha="fecha">
      <ui-lista-partidos>
        @for (p of fecha.partidos; track $index) {
          <ui-partido
            [local]="p.local"
            [visitante]="p.visitante"
            [centro]="centroPartido(p)"
            [esResultado]="!!p.resultado"
            [detalle]="detalleTexto(p, fecha)"
          >
            @if (p.estado === 'suspendido') {
              <ui-estado partido-detalle tipo="anulada" texto="Suspendido" />
            }
          </ui-partido>
        }
      </ui-lista-partidos>
    </ng-template>

    <ng-template #destacadaTpl let-titulo="titulo" let-fecha="fecha">
      <section class="l-pagina__seccion">
        <h2 class="l-pagina__seccion-titulo">{{ titulo }}</h2>
        <div class="f-publico__fecha">
          <p class="f-publico__resumen">
            <strong>{{ fecha.rueda }} · Fecha {{ fecha.numero }}</strong>
            @if (fecha.dia) {
              <span class="f-publico__dia">{{ formatearFechaCorta(fecha.dia) }}</span>
            }
          </p>
          <ng-container *ngTemplateOutlet="listaPartidosTpl; context: { fecha }" />
        </div>
      </section>
    </ng-template>

    @if (fixture(); as fix) {
      <section class="l-pagina f-publico">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Fixture y resultados</h1>
            <p class="l-pagina__subtitulo">Liga Salteña de Fútbol Comercial</p>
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

        @if (ruedaActiva(); as rueda) {
          <div class="f-publico__destacadas">
            @if (fix.proxima; as proxima) {
              <ng-container
                *ngTemplateOutlet="destacadaTpl; context: { titulo: 'Próxima fecha', fecha: proxima }"
              />
            }
            @if (fix.ultima; as ultima) {
              <ng-container
                *ngTemplateOutlet="
                  destacadaTpl;
                  context: { titulo: 'Últimos resultados', fecha: ultima }
                "
              />
            }
          </div>

          <section class="l-pagina__seccion">
            <h2 class="l-pagina__seccion-titulo">Todas las fechas</h2>
            <ui-segmentos
              etiqueta="Rueda"
              accionAttr="rueda"
              [elegido]="rueda.id"
              [opciones]="opcionesRueda()"
              (elegidoChange)="elegirRueda($event)"
            />
            <div class="f-publico__fechas">
              @for (f of rueda.fechas; track f.id) {
                <ui-plegable
                  [titulo]="'Fecha ' + f.numero"
                  [detalle]="f.dia ? formatearFechaCorta(f.dia) : 'Día a confirmar'"
                >
                  @if (resumenFecha(f); as resumen) {
                    <span plegable-fin>{{ resumen }}</span>
                  }
                  <ng-container *ngTemplateOutlet="listaPartidosTpl; context: { fecha: f }" />
                </ui-plegable>
              }
            </div>
          </section>
        } @else {
          <ui-vacio
            icono="calendario"
            titulo="Todavía no hay partidos"
            texto="Cuando se arme el fixture de la temporada, lo vas a ver acá."
          />
        }
      </section>
    }
  `,
})
export class PublicoPartidosComponent {
  protected readonly formatearFechaCorta = formatearFechaCorta;

  protected readonly temporadas = signal<Temporada[]>([]);
  protected readonly temporadaId = signal('');
  protected readonly fixture = signal<FixturePublico | null>(null);
  private readonly ruedaElegidaId = signal('');

  protected readonly ruedaActiva = computed(() => {
    const fix = this.fixture();
    if (!fix) return null;
    const { ruedas, proxima, ultima } = fix;
    const elegida = this.ruedaElegidaId();
    const referencia = proxima ?? ultima;
    return (
      ruedas.find((r) => r.id === elegida) ??
      (referencia ? ruedas.find((r) => r.fechas.includes(referencia)) : undefined) ??
      ruedas[0] ??
      null
    );
  });

  protected readonly opcionesRueda = computed<OpcionSegmento[]>(() =>
    (this.fixture()?.ruedas ?? []).map((r) => ({ valor: r.id, texto: r.nombre })),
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
    this.fixture.set(await fixturePublico(temporada.id));
  }

  protected async cambiarTemporada(evento: Event): Promise<void> {
    const valor = (evento.target as HTMLSelectElement).value;
    const encontrada = this.temporadas().find((t) => t.id === valor);
    if (!encontrada) return;
    this.temporadaId.set(encontrada.id);
    this.ruedaElegidaId.set('');
    this.fixture.set(await fixturePublico(encontrada.id));
  }

  protected elegirRueda(ruedaId: string): void {
    this.ruedaElegidaId.set(ruedaId);
  }

  protected centroPartido(p: PartidoPublico): string {
    return p.resultado ? `${p.resultado.local} – ${p.resultado.visitante}` : (p.hora ?? 'vs');
  }

  /** El día solo se repite si el partido se juega otro día que su fecha. */
  protected detalleTexto(p: PartidoPublico, f: FechaPublica): string | undefined {
    if (p.estado === 'suspendido') return undefined;
    if (p.estado === 'sin-programar') return 'Día, hora y cancha a confirmar';
    const texto = [p.dia && p.dia !== f.dia ? formatearFechaCorta(p.dia) : '', p.cancha]
      .filter(Boolean)
      .join(' · ');
    return texto || undefined;
  }

  protected resumenFecha(f: FechaPublica): string {
    const jugados = f.partidos.filter((p) => p.resultado).length;
    if (!jugados) return '';
    return jugados === f.partidos.length ? 'Jugada' : `${jugados} de ${f.partidos.length} jugados`;
  }
}
