/**
 * Formato de salida (fechas, montos, cédula, teléfono) y lectura tolerante de entradas (Postel).
 * Los modelos guardan fechas ISO y montos como number en UYU; se formatean solo en la vista.
 */

import { normalizarCedula } from "./domain/cedula.js";

const LOCALE = "es-UY";

const formatoMonto = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "UYU",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const formatoDiaSemana = new Intl.DateTimeFormat(LOCALE, { weekday: "short", timeZone: "UTC" });

/**
 * Fecha de hoy como `aaaa-mm-dd`, en la hora local.
 * @returns {string}
 */
export function hoyIso() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * `2026-12-05` → `05/12/2026`.
 * @param {string | null | undefined} iso
 * @returns {string}
 */
export function formatearFecha(iso) {
  if (!iso) return "—";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

/**
 * `2026-12-05` → `sáb 05/12`.
 * @param {string | null | undefined} iso
 * @returns {string}
 */
export function formatearFechaCorta(iso) {
  if (!iso) return "—";
  const [a, m, d] = iso.slice(0, 10).split("-");
  const dia = formatoDiaSemana.format(new Date(Date.UTC(Number(a), Number(m) - 1, Number(d))));
  return `${dia.replace(".", "")} ${d}/${m}`;
}

/**
 * `1800` → `$ 1.800`.
 * @param {number} monto en UYU
 * @returns {string}
 */
export function formatearMonto(monto) {
  return formatoMonto.format(monto);
}

/**
 * Un monto en su unidad: `1800, 'UYU'` → `$ 1.800`; `2, 'UM'` → `2 UM`.
 * @param {number} cantidad
 * @param {import('./domain/modelos.js').Unidad} [unidad]  UYU si falta
 * @returns {string}
 */
export function formatearImporte(cantidad, unidad = "UYU") {
  return unidad === "UYU" ? formatoMonto.format(cantidad) : `${formatearNumero(cantidad)} ${unidad}`;
}

/**
 * `12345678` → `1.234.567-8`.
 * @param {string} cedula
 * @returns {string}
 */
export function formatearCedula(cedula) {
  const digitos = normalizarCedula(cedula);
  if (digitos.length < 2) return digitos;
  const base = digitos.slice(0, -1);
  const dv = digitos.slice(-1);
  return `${base.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
}

/**
 * `099123456` → `099 123 456`.
 * @param {string} telefono
 * @returns {string}
 */
export function formatearTelefono(telefono) {
  const d = telefono.replace(/\D/g, "");
  if (d.length === 9) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  if (d.length === 8) return `${d.slice(0, 4)} ${d.slice(4)}`;
  return telefono;
}

/**
 * Número con el formato de Uruguay: `0,5`, `1.500`. Para cantidades como las UM de una multa.
 * @param {number} n
 * @returns {string}
 */
export function formatearNumero(n) {
  return new Intl.NumberFormat("es-UY", { maximumFractionDigits: 2 }).format(n);
}

/**
 * Lee un monto escrito de cualquier forma razonable: `1500`, `1.500`, `$ 1500`, `1.500,50`.
 * @param {string} texto
 * @returns {number | null} null si no se puede leer
 */
export function parsearMonto(texto) {
  const limpio = String(texto).replace(/[^\d.,-]/g, "");
  if (!limpio) return null;
  // En es-UY el punto separa miles y la coma, decimales.
  const normalizado = limpio.replace(/\./g, "").replace(",", ".");
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : null;
}

/**
 * Lee una fecha `d/m/aaaa`, `dd-mm-aaaa` o ISO y la devuelve como `aaaa-mm-dd`.
 * @param {string} texto
 * @returns {string | null} null si no es una fecha válida
 */
export function parsearFecha(texto) {
  const t = String(texto).trim();
  let a, m, d;
  const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const local = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (iso) [, a, m, d] = iso.map(Number);
  else if (local) [, d, m, a] = local.map(Number);
  else return null;

  const fecha = new Date(Date.UTC(a, m - 1, d));
  if (fecha.getUTCFullYear() !== a || fecha.getUTCMonth() !== m - 1 || fecha.getUTCDate() !== d) return null;
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
