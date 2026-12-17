import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UiConfirmarHost, UiToastRegion } from './shared/ui';
import { BotonesFlotantesComponent } from './layout/botones-flotantes/botones-flotantes';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, UiConfirmarHost, UiToastRegion, BotonesFlotantesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <router-outlet />
    <ui-confirmar-host />
    <ui-toast-region />
    <app-botones-flotantes />
  `,
})
export class App {}
