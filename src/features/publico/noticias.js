/**
 * Noticias (fuera del MVP, PUB-03). Lista y detalle. La misma pantalla se ve:
 * - en el sitio público (`#/publico/noticias`), sin sesión;
 * - en la app (`#/noticias`), para todos los que entran. El cuerpo neutral además publica noticias nuevas,
 *   que se ven también en el sitio público.
 */

import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { listarNoticias, obtenerNoticia, publicarNoticia } from "../../core/data/noticias.js";
import { CATEGORIAS_NOTICIA, LARGO_MAXIMO_RESUMEN, LARGO_MAXIMO_TITULO, validarNoticia } from "../../core/domain/noticias.js";
import { formatearFecha } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo } from "../../shared/ui/dialogo.js";
import { tarjeta } from "../../shared/ui/tarjeta.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Noticia} Noticia */

/** En el sitio público los enlaces van a `#/publico/noticias`; en la app, a `#/noticias`. */
const enSitioPublico = () => location.hash.startsWith("#/publico");
const enlaceNoticias = (/** @type {string[]} */ ...partes) => (enSitioPublico() ? enlace("publico", "noticias", ...partes) : enlace("noticias", ...partes));

/** @param {boolean} puedePublicar */
const avisoLista = (puedePublicar) =>
  alerta({
    tono: "info",
    titulo: "Fuera de la primera versión",
    contenido: puedePublicar
      ? "Las noticias que vienen con la demo son de ejemplo, con textos inventados. Las que publiques se ven acá y en el sitio público."
      : "Las noticias que vienen con la demo son de ejemplo: los textos son inventados y las imágenes son ilustraciones, para mostrar cómo quedaría la sección.",
  });

const avisoEjemplo = () => alerta({ tono: "info", titulo: "Noticia de ejemplo", contenido: "El texto es inventado y la imagen es una ilustración de ejemplo." });

/**
 * La imagen de la noticia, si tiene (es opcional y de ejemplo).
 * @param {Noticia} n
 * @param {"tarjeta" | "articulo"} lugar
 */
const imagen = (n, lugar) =>
  n.imagen ? html`<img class="f-publico__noticia-imagen f-publico__noticia-imagen--${lugar}" src="${n.imagen.src}" alt="${n.imagen.alt}" loading="lazy" width="1600" height="900">` : "";

/** @param {Noticia} n */
const datos = (n) => html`<p class="f-publico__noticia-datos">${n.categoria} · ${formatearFecha(n.fecha)}</p>`;

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} params  con `id`, el detalle
 */
export async function render(contenedor, { id }) {
  const usuario = enSitioPublico() ? null : usuarioActual();
  const puedePublicar = puede(usuario, "publicar:noticias");
  const lista = enlaceNoticias();

  if (id) {
    const noticia = await obtenerNoticia(id);
    pintar(
      contenedor,
      noticia
        ? html`<article class="l-pagina f-publico f-publico__articulo">
            <header class="l-pagina__titulos">${datos(noticia)}<h1>${noticia.titulo}</h1><p class="f-publico__bajada">${noticia.resumen}</p></header>
            ${imagen(noticia, "articulo")}
            ${noticia.ejemplo ? avisoEjemplo() : ""}
            ${noticia.parrafos.map((p) => html`<p>${p}</p>`)}
            <div>${boton({ texto: "Ver todas las noticias", href: lista })}</div>
          </article>`
        : vacio({ icono: "documento", titulo: "No encontramos esa noticia", accion: boton({ texto: "Ver todas las noticias", href: lista }) }),
    );
    return;
  }

  async function pintarLista() {
    const noticias = await listarNoticias();
    pintar(
      contenedor,
      html`<section class="l-pagina f-publico f-publico__lista">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos"><h1>Noticias</h1></div>
          ${puedePublicar ? html`<div class="l-pagina__acciones">${boton({ texto: "Publicar noticia", variante: "primario", icono: "noticia", accion: "publicar" })}</div>` : ""}
        </header>
        ${avisoLista(puedePublicar)}
        <ul class="f-publico__noticias" role="list">
          ${noticias.map((n) => html`<li>${tarjeta({ href: enlaceNoticias(n.id), contenido: html`${imagen(n, "tarjeta")}${datos(n)}<h2 class="f-publico__noticia-titulo">${n.titulo}</h2><p>${n.resumen}</p>` })}</li>`)}
        </ul>
      </section>`,
    );
  }

  function abrirPublicar() {
    const contenido = html`<form class="ui-dialogo__form" novalidate>
      ${campo({
        id: "not-titulo",
        etiqueta: "Título",
        control: html`<input class="ui-campo__control" id="not-titulo" name="titulo" required maxlength="${LARGO_MAXIMO_TITULO}" autocomplete="off"
          placeholder="Por ejemplo: Se juega la final del Clausura">`,
      })}
      ${campo({
        id: "not-categoria",
        etiqueta: "Categoría",
        control: html`<select class="ui-campo__control" id="not-categoria" name="categoria" required>
          <option value="">Elegí la categoría</option>
          ${CATEGORIAS_NOTICIA.map((c) => html`<option value="${c}">${c}</option>`)}
        </select>`,
      })}
      ${campo({
        id: "not-resumen",
        etiqueta: "Resumen",
        ayuda: "Una o dos líneas. Es lo que se ve en la lista.",
        control: html`<textarea class="ui-campo__control" id="not-resumen" name="resumen" rows="2" required maxlength="${LARGO_MAXIMO_RESUMEN}" aria-describedby="not-resumen-ayuda"></textarea>`,
      })}
      ${campo({
        id: "not-texto",
        etiqueta: "Texto",
        ayuda: "Dejá una línea en blanco para empezar otro párrafo.",
        control: html`<textarea class="ui-campo__control" id="not-texto" name="texto" rows="6" required aria-describedby="not-texto-ayuda"></textarea>`,
      })}
      <p class="f-publico__error" data-error role="alert"></p>
      <div class="ui-dialogo__acciones">
        ${boton({ texto: "Cancelar", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Publicar noticia", tipo: "submit", variante: "primario" })}
      </div>
    </form>`;
    const { dialogo, cerrar } = abrirDialogo({ titulo: "Publicar noticia", contenido });
    const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
    const error = /** @type {HTMLElement} */ (form.querySelector("[data-error]"));
    let guardando = false;
    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (guardando || !usuario) return;
      const d = new FormData(form);
      const valor = (/** @type {string} */ n) => String(d.get(n) ?? "");
      const borrador = { titulo: valor("titulo"), categoria: valor("categoria"), resumen: valor("resumen"), texto: valor("texto") };
      const [primero] = validarNoticia(borrador);
      if (primero) {
        error.textContent = primero.texto;
        /** @type {HTMLElement | null} */ (form.querySelector(`[name="${primero.campo}"]`))?.focus();
        return;
      }
      guardando = true;
      try {
        const noticia = await publicarNoticia(borrador, usuario.id);
        cerrar();
        await pintarLista();
        mostrarToast(`Publicaste «${noticia.titulo}». Ya se ve en el sitio público.`);
      } catch (e) {
        error.textContent = /** @type {Error} */ (e).message;
      } finally {
        guardando = false;
      }
    });
  }

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target);
    if (puedePublicar && objetivo.closest('[data-accion="publicar"]')) abrirPublicar();
  });

  await pintarLista();
}
