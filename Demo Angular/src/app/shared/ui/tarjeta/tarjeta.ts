import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Contenedor con elevación 1. Si tiene `href` o `routerLink`, toda la tarjeta es un link.
 */
@Component({
  selector: 'ui-tarjeta',
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    <ng-template #contenido><ng-content /></ng-template>
    @if (routerLink() !== undefined) {
      <a class="ui-tarjeta ui-tarjeta--link" [routerLink]="routerLink()" [attr.aria-label]="etiqueta() ?? null">
        <ng-container *ngTemplateOutlet="contenido" />
      </a>
    } @else if (href() !== undefined) {
      <a class="ui-tarjeta ui-tarjeta--link" [href]="href()" [attr.aria-label]="etiqueta() ?? null">
        <ng-container *ngTemplateOutlet="contenido" />
      </a>
    } @else {
      <div class="ui-tarjeta">
        <ng-container *ngTemplateOutlet="contenido" />
      </div>
    }
  `,
  styleUrl: './tarjeta.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiTarjeta {
  readonly href = input<string | undefined>(undefined);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly routerLink = input<string | any[] | undefined>(undefined);
  readonly etiqueta = input<string | undefined>(undefined);
}
