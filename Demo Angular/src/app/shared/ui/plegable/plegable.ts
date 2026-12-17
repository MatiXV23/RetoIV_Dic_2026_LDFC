import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { UiIcono } from '../icono/icono';

/**
 * Tarjeta plegable sobre `<details>` nativo: un resumen que se toca para ver el contenido.
 * La flecha de la derecha dice que se abre; gira cuando está abierta.
 */
@Component({
  selector: 'ui-plegable',
  imports: [UiIcono],
  template: `
    <details
      class="ui-plegable"
      [class.ui-plegable--destacado]="destacado()"
      [attr.data-plegable]="clave() ?? null"
      [open]="abierto()"
      (toggle)="onToggle($event)"
    >
      <summary class="ui-plegable__resumen">
        <span class="ui-plegable__titulo">{{ titulo() }}<ng-content select="[plegable-titulo]" /></span>
        <span #detalleEl class="ui-plegable__detalle" [style.display]="mostrarDetalle() ? null : 'none'">
          @if (detalle()) {
            {{ detalle() }}
          }
          <ng-content select="[plegable-detalle]" />
        </span>
        <span class="ui-plegable__fin">
          <ng-content select="[plegable-fin]" />
          <span class="ui-plegable__flecha"><ui-icono nombre="derecha" /></span>
        </span>
      </summary>
      <div class="ui-plegable__contenido" [class.ui-plegable__contenido--aire]="conAire()">
        <ng-content />
      </div>
    </details>
  `,
  styleUrl: './plegable.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiPlegable {
  readonly titulo = input<string>('');
  readonly detalle = input<string | undefined>(undefined);
  readonly abierto = input(false);
  readonly destacado = input(false);
  readonly conAire = input(false);
  readonly clave = input<string | undefined>(undefined);

  readonly toggleAbierto = output<boolean>();

  private readonly detalleEl = viewChild<ElementRef<HTMLSpanElement>>('detalleEl');
  private readonly tieneDetalleProyectado = signal(false);

  protected readonly mostrarDetalle = computed(() => Boolean(this.detalle()) || this.tieneDetalleProyectado());

  constructor() {
    afterRenderEffect(() => {
      const el = this.detalleEl()?.nativeElement;
      if (!el) return;
      const tieneNodos = Array.from(el.childNodes).some(
        (n) =>
          n.nodeType === Node.ELEMENT_NODE ||
          (n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 0),
      );
      if (tieneNodos !== this.tieneDetalleProyectado()) {
        this.tieneDetalleProyectado.set(tieneNodos);
      }
    });
  }

  protected onToggle(evento: Event): void {
    const details = evento.target as HTMLDetailsElement;
    if (details.open !== this.abierto()) {
      this.toggleAbierto.emit(details.open);
    }
  }
}
