/**
 * Formato de salida (fechas, montos, cédula) y lectura tolerante de entradas (Postel).
 * Los modelos guardan fechas ISO y montos como number en UYU; se formatean solo en la vista.
 */

import { normalizarCedula } from './domain/cedula';
import type { Unidad } from './domain/modelos';

const LOCALE = 'es-UY';

const formatoMonto = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'UYU',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const formatoDiaSemana = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', timeZone: 'UTC' });

export function hoyIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

export function formatearFechaCorta(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  const dia = formatoDiaSemana.format(new Date(Date.UTC(Number(a), Number(m) - 1, Number(d))));
  return `${dia.replace('.', '')} ${d}/${m}`;
}

export function formatearMonto(monto: number): string {
  return formatoMonto.format(monto);
}

export function formatearImporte(cantidad: number, unidad: Unidad = 'UYU'): string {
  return unidad === 'UYU' ? formatoMonto.format(cantidad) : `${formatearNumero(cantidad)} ${unidad}`;
}

export function formatearCedula(cedula: string): string {
  const digitos = normalizarCedula(cedula);
  if (digitos.length < 2) return digitos;
  const base = digitos.slice(0, -1);
  const dv = digitos.slice(-1);
  return `${base.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;
}

export function formatearNumero(n: number): string {
  return new Intl.NumberFormat('es-UY', { maximumFractionDigits: 2 }).format(n);
}

export function parsearMonto(texto: string): number | null {
  const limpio = String(texto).replace(/[^\d.,-]/g, '');
  if (!limpio) return null;
  const normalizado = limpio.replace(/\./g, '').replace(',', '.');
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}

export function parsearFecha(texto: string): string | null {
  const t = String(texto).trim();
  let a: number;
  let m: number;
  let d: number;
  const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const local = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (iso) {
    a = Number(iso[1]);
    m = Number(iso[2]);
    d = Number(iso[3]);
  } else if (local) {
    d = Number(local[1]);
    m = Number(local[2]);
    a = Number(local[3]);
  } else {
    return null;
  }

  const fecha = new Date(Date.UTC(a, m - 1, d));
  if (fecha.getUTCFullYear() !== a || fecha.getUTCMonth() !== m - 1 || fecha.getUTCDate() !== d) {
    return null;
  }
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
