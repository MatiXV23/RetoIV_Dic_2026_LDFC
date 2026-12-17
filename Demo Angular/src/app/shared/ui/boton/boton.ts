import { ChangeDetectionStrategy, Component, computed, input, output, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NombreIcono, UiIcono } from '../icono/icono';

/**
 * Botón o link con aspecto de botón. Un solo `primario` por pantalla.
 */
@Component({
  selector: 'ui-boton',
  imports: [RouterLink, UiIcono],
  template: `
    @if (routerLink() !== undefined) {
      <a
        [class]="clases()"
        [routerLink]="routerLink()"
        [attr.target]="nuevaPestana() ? '_blank' : null"
        [attr.rel]="nuevaPestana() ? 'noopener' : null"
        [attr.download]="descargar() ? '' : null"
        [attr.aria-label]="soloIcono() ? texto() : null"
        (click)="pulsar.emit($event)"
      >
        @if (icono(); as ic) {
          <ui-icono [nombre]="ic" />
        }
        @if (!soloIcono()) {
          <span>{{ texto() }}</span>
        }
      </a>
    } @else if (href() !== undefined) {
      <a
        [class]="clases()"
        [href]="href()"
        [attr.target]="nuevaPestana() ? '_blank' : null"
        [attr.rel]="nuevaPestana() ? 'noopener' : null"
        [attr.download]="descargar() ? '' : null"
        [attr.aria-label]="soloIcono() ? texto() : null"
        (click)="pulsar.emit($event)"
      >
        @if (icono(); as ic) {
          <ui-icono [nombre]="ic" />
        }
        @if (!soloIcono()) {
          <span>{{ texto() }}</span>
        }
      </a>
    } @else {
      <button
        [class]="clases()"
        [type]="tipo()"
        [disabled]="deshabilitado()"
        [attr.data-accion]="accionAttr() ?? null"
        [attr.data-valor]="valorAttr() ?? null"
        [attr.popovertarget]="popovertarget() ?? null"
        [attr.aria-label]="soloIcono() ? texto() : null"
        (click)="pulsar.emit($event)"
      >
        @if (icono(); as ic) {
          <ui-icono [nombre]="ic" />
        }
        @if (!soloIcono()) {
          <span>{{ texto() }}</span>
        }
      </button>
    }
  `,
  styleUrl: './boton.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiBoton {
  readonly texto = input.required<string>();
  readonly variante = input<'primario' | 'secundario' | 'fantasma' | 'peligro'>('secundario');
  readonly tipo = input<'button' | 'submit'>('button');
  readonly icono = input<NombreIcono | undefined>(undefined);
  readonly href = input<string | undefined>(undefined);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly routerLink = input<string | any[] | undefined>(undefined);
  readonly nuevaPestana = input(false);
  readonly descargar = input(false);
  readonly bloque = input(false);
  readonly grande = input(false);
  readonly soloIcono = input(false);
  readonly deshabilitado = input(false);
  readonly accionAttr = input<string | undefined>(undefined);
  readonly valorAttr = input<string | undefined>(undefined);
  readonly popovertarget = input<string | undefined>(undefined);

  readonly pulsar = output<MouseEvent>();

  protected readonly clases = computed(() =>
    [
      'ui-boton',
      `ui-boton--${this.variante()}`,
      this.bloque() ? 'ui-boton--bloque' : '',
      this.grande() ? 'ui-boton--grande' : '',
      this.soloIcono() ? 'ui-boton--icono' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
