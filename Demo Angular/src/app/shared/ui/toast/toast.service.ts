import { Injectable, signal } from '@angular/core';

export type TonoToast = 'exito' | 'peligro' | 'info';

export interface ToastItem {
  id: number;
  texto: string;
  tono: TonoToast;
  saliendo: boolean;
}

const DURACION_VISIBLE_MS = 4000;
const FALLBACK_SALIDA_MS = 350;

/**
 * Servicio de toasts de confirmación. Se anuncian con aria-live en `<ui-toast-region>`.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private siguienteId = 1;
  private readonly temporizadoresSalida = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly _toasts = signal<ToastItem[]>([]);

  readonly toasts = this._toasts.asReadonly();

  mostrar(texto: string, opciones: { tono?: TonoToast } = {}): void {
    const id = this.siguienteId++;
    const tono: TonoToast = opciones.tono ?? 'exito';
    this._toasts.update((lista) => [...lista, { id, texto, tono, saliendo: false }]);

    setTimeout(() => {
      this._toasts.update((lista) => lista.map((t) => (t.id === id ? { ...t, saliendo: true } : t)));
      const fallback = setTimeout(() => this.quitar(id), FALLBACK_SALIDA_MS);
      this.temporizadoresSalida.set(id, fallback);
    }, DURACION_VISIBLE_MS);
  }

  quitar(id: number): void {
    const fallback = this.temporizadoresSalida.get(id);
    if (fallback !== undefined) {
      clearTimeout(fallback);
      this.temporizadoresSalida.delete(id);
    }
    this._toasts.update((lista) => lista.filter((t) => t.id !== id));
  }
}
