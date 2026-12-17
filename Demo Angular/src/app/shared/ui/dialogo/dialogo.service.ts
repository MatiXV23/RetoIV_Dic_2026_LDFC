import { Injectable, signal } from '@angular/core';

export interface OpcionesConfirmar {
  titulo: string;
  texto: string;
  /** Dice qué hace: "Reiniciar demo", nunca "Aceptar". */
  textoConfirmar: string;
  textoCancelar?: string;
  peligro?: boolean;
}

export interface EstadoConfirmacion {
  titulo: string;
  texto: string;
  textoConfirmar: string;
  textoCancelar: string;
  peligro: boolean;
  resolver: (respuesta: boolean) => void;
}

/**
 * Servicio de confirmación sobre `<dialog>` nativo, renderizado por `<ui-confirmar-host>`.
 */
@Injectable({ providedIn: 'root' })
export class DialogoService {
  readonly confirmacion = signal<EstadoConfirmacion | null>(null);

  confirmar(opts: OpcionesConfirmar): Promise<boolean> {
    const anterior = this.confirmacion();
    if (anterior) {
      anterior.resolver(false);
    }
    return new Promise<boolean>((resolver) => {
      this.confirmacion.set({
        titulo: opts.titulo,
        texto: opts.texto,
        textoConfirmar: opts.textoConfirmar,
        textoCancelar: opts.textoCancelar ?? 'Cancelar',
        peligro: opts.peligro ?? false,
        resolver,
      });
    });
  }

  limpiarSiActual(estado: EstadoConfirmacion): void {
    if (this.confirmacion() === estado) {
      this.confirmacion.set(null);
    }
  }
}
