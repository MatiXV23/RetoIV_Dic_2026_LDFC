import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { EquipoEscudo, UiEscudo } from '../escudo/escudo';

/**
 * Fila de un partido: local, centro (la hora o el resultado) y visitante, con un detalle debajo.
 * Los nombres van pegados al centro, cada uno con su escudo, para leer el cruce de un vistazo.
 */
@Component({
  selector: 'ui-partido',
  imports: [NgTemplateOutlet, RouterLink, UiEscudo],
  template: `
    <ng-template #cuerpoTpl>
      <span class="ui-partido__equipo ui-partido__equipo--local">
        <span class="ui-partido__nombre">{{ local().nombre }}</span>
        <ui-escudo [equipo]="local()" />
      </span>
      <span class="ui-partido__centro" [class.ui-partido__centro--resultado]="esResultado()">{{ centro() }}</span>
      <span class="ui-partido__equipo ui-partido__equipo--visitante">
        <ui-escudo [equipo]="visitante()" />
        <span class="ui-partido__nombre">{{ visitante().nombre }}</span>
      </span>
      <span #detalleEl class="ui-partido__detalle" [style.display]="mostrarDetalle() ? null : 'none'">
        @if (marca()) {
          <span class="ui-partido__marca">{{ marca() }}</span>
        }
        @if (detalle()) {
          {{ detalle() }}
        }
        <ng-content select="[partido-detalle]" />
      </span>
    </ng-template>

    <li
      class="ui-partido"
      [class.ui-partido--destacado]="!!marca()"
      [class.ui-partido--con-accion]="conAccion()"
    >
      @if (routerLink() !== undefined) {
        <a
          class="ui-partido__cuerpo ui-partido__cuerpo--link"
          [routerLink]="routerLink()"
          [attr.aria-label]="etiqueta() ?? null"
        >
          <ng-container *ngTemplateOutlet="cuerpoTpl" />
        </a>
      } @else if (href() !== undefined) {
        <a
          class="ui-partido__cuerpo ui-partido__cuerpo--link"
          [href]="href()"
          [attr.aria-label]="etiqueta() ?? null"
        >
          <ng-container *ngTemplateOutlet="cuerpoTpl" />
        </a>
      } @else {
        <div class="ui-partido__cuerpo">
          <ng-container *ngTemplateOutlet="cuerpoTpl" />
        </div>
      }
      @if (conAccion()) {
        <div class="ui-partido__accion">
          <ng-content select="[partido-accion]" />
        </div>
      }
    </li>
  `,
  styleUrl: './partido.css',
  styles: [
    'ui-partido + ui-partido > .ui-partido { border-top: var(--border-width) solid var(--color-border); }',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiPartido {
  readonly local = input.required<EquipoEscudo>();
  readonly visitante = input.required<EquipoEscudo>();
  readonly centro = input.required<string>();
  readonly esResultado = input(false);
  readonly detalle = input<string | undefined>(undefined);
  readonly href = input<string | undefined>(undefined);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly routerLink = input<string | any[] | undefined>(undefined);
  readonly etiqueta = input<string | undefined>(undefined);
  readonly marca = input<string | undefined>(undefined);
  readonly conAccion = input(false);

  private readonly detalleEl = viewChild<ElementRef<HTMLSpanElement>>('detalleEl');
  private readonly tieneDetalleProyectado = signal(false);

  protected readonly mostrarDetalle = computed(
    () => Boolean(this.detalle() || this.marca()) || this.tieneDetalleProyectado(),
  );

  constructor() {
    afterRenderEffect(() => {
      const el = this.detalleEl()?.nativeElement;
      if (!el) return;
      const tiene = Array.from(el.childNodes).some(
        (n) =>
          n.nodeType === Node.ELEMENT_NODE ||
          (n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 0),
      );
      if (tiene !== this.tieneDetalleProyectado()) {
        this.tieneDetalleProyectado.set(tiene);
      }
    });
  }
}

/**
 * Lista de filas `<ui-partido>`.
 */
@Component({
  selector: 'ui-lista-partidos',
  template: `<ul class="ui-partidos" role="list"><ng-content /></ul>`,
  styleUrl: './partido.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiListaPartidos {}
