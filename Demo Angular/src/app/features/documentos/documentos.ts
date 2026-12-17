/**
 * Documentos de la liga: el estatuto y el reglamento, en PDF. Los ven todos los usuarios.
 * Cada uno se abre en otra pestaña, con el lector del navegador o del teléfono, o se descarga.
 */

import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  signal,
} from '@angular/core';
import { type Documento, listarDocumentos } from '../../core/data/documentos';
import { UiBoton, UiEstado } from '../../shared/ui';

@Component({
  selector: 'app-documentos',
  imports: [UiBoton, UiEstado],
  styleUrl: './documentos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    <section class="l-pagina f-documentos">
      <header class="l-pagina__encabezado">
        <div class="l-pagina__titulos">
          <h1>Documentos</h1>
          <p class="l-pagina__subtitulo">El estatuto y el reglamento de la liga.</p>
        </div>
      </header>

      <ul class="f-documentos__lista" role="list">
        @for (d of documentos(); track d.id) {
          <li class="f-documentos__ficha">
            <div class="f-documentos__datos">
              <h2 class="f-documentos__titulo">{{ d.titulo }}</h2>
              <p>{{ d.descripcion }}</p>
              @if (d.vigencia) {
                <p class="l-pagina__subtitulo">{{ d.vigencia }}</p>
              }
            </div>
            @if (d.archivo; as archivo) {
              <div class="f-documentos__acciones">
                <ui-boton texto="Abrir PDF" icono="documento" [href]="archivo" [nuevaPestana]="true" />
                <ui-boton
                  texto="Descargar"
                  icono="flecha-abajo"
                  variante="fantasma"
                  [href]="archivo"
                  [descargar]="true"
                />
              </div>
            } @else {
              <ui-estado tipo="pendiente" texto="Todavía no está disponible" />
            }
          </li>
        }
      </ul>
    </section>
  `,
})
export class DocumentosComponent {
  protected readonly documentos = signal<Documento[]>([]);

  constructor() {
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    this.documentos.set(await listarDocumentos());
  }
}
