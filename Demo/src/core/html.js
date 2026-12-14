/**
 * Template tag para armar HTML de forma segura.
 *
 * Todo lo interpolado se ESCAPA, salvo:
 * - otro resultado de `html` (se anida tal cual),
 * - arrays (se escapa cada elemento y se unen sin separador),
 * - lo marcado explícitamente con `sinEscapar` (solo para constantes de confianza, como íconos SVG).
 * `null`, `undefined` y `false` no pintan nada, así funciona `${condicion && html`...`}`.
 *
 * Nunca se arma innerHTML concatenando strings con datos: siempre con `html` y `pintar`.
 */

/** Fragmento de HTML ya seguro. */
export class HtmlSeguro {
  /** @param {string} texto */
  constructor(texto) {
    this.texto = texto;
  }

  toString() {
    return this.texto;
  }
}

const REEMPLAZOS = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "`": "&#96;",
};

/**
 * Escapa un texto para usarlo en contenido o en atributos entre comillas.
 * @param {string} texto
 * @returns {string}
 */
export function escapar(texto) {
  return texto.replace(/[&<>"'`]/g, (c) => REEMPLAZOS[c]);
}

/** @param {unknown} valor @returns {string} */
function convertir(valor) {
  if (valor === null || valor === undefined || valor === false) return "";
  if (valor instanceof HtmlSeguro) return valor.texto;
  if (Array.isArray(valor)) return valor.map(convertir).join("");
  return escapar(String(valor));
}

/**
 * @param {TemplateStringsArray} partes
 * @param {...unknown} valores
 * @returns {HtmlSeguro}
 */
export function html(partes, ...valores) {
  let salida = partes[0];
  for (let i = 0; i < valores.length; i++) {
    salida += convertir(valores[i]) + partes[i + 1];
  }
  return new HtmlSeguro(salida);
}

/**
 * Marca un string como HTML de confianza. Solo para constantes del código (íconos, logos),
 * nunca para datos del usuario ni del almacenamiento.
 * @param {string} texto
 * @returns {HtmlSeguro}
 */
export function sinEscapar(texto) {
  return new HtmlSeguro(texto);
}

/**
 * Reemplaza el contenido de un elemento.
 * @param {Element} contenedor
 * @param {HtmlSeguro} contenido
 */
export function pintar(contenedor, contenido) {
  if (!(contenido instanceof HtmlSeguro)) {
    throw new TypeError("pintar() solo acepta HTML armado con html``.");
  }
  contenedor.innerHTML = contenido.texto;
}
