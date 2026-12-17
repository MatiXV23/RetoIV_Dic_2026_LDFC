import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { UiBoton, UiVacio } from '../../shared/ui';

@Component({
  selector: 'app-sin-acceso',
  imports: [UiVacio, UiBoton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <ui-vacio
      icono="alerta"
      titulo="No tenés acceso a esta sección"
      texto="Esta parte la gestiona el cuerpo neutral."
    >
      <ui-boton texto="Ir al inicio" routerLink="/inicio" />
    </ui-vacio>
  `,
})
export class SinAccesoComponent {}
