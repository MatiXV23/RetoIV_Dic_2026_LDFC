/** Sitio público: noticias DE EJEMPLO (la sección no entra en el MVP). Lista y detalle. */

import { listarNoticias, obtenerNoticia } from "../../core/data/noticias.js";
import { formatearFecha } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { tarjeta } from "../../shared/ui/tarjeta.js";
import { vacio } from "../../shared/ui/vacio.js";

const LISTA = enlace("publico", "noticias");
const avisoEjemplo = () => alerta({ tono: "info", titulo: "Noticias de ejemplo", contenido: "Los textos son inventados, para mostrar cómo quedaría la sección. No es parte de la primera versión." });

/** @param {import('../../core/data/noticias.js').Noticia} n */
const datos = (n) => html`<p class="f-publico__noticia-datos">${n.categoria} · ${formatearFecha(n.fecha)}</p>`;

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} params  con `id`, el detalle
 */
export async function render(contenedor, { id }) {
  if (!id) {
    const noticias = await listarNoticias();
    pintar(
      contenedor,
      html`<section class="l-pagina f-publico">
        <h1>Noticias</h1>
        ${avisoEjemplo()}
        <ul class="f-publico__noticias" role="list">
          ${noticias.map((n) => html`<li>${tarjeta({ href: enlace("publico", "noticias", n.id), contenido: html`${datos(n)}<h2 class="f-publico__noticia-titulo">${n.titulo}</h2><p>${n.resumen}</p>` })}</li>`)}
        </ul>
      </section>`,
    );
    return;
  }

  const noticia = await obtenerNoticia(id);
  pintar(
    contenedor,
    noticia
      ? html`<article class="l-pagina f-publico f-publico__articulo">
          <header class="l-pagina__titulos">${datos(noticia)}<h1>${noticia.titulo}</h1><p class="f-publico__bajada">${noticia.resumen}</p></header>
          ${avisoEjemplo()}
          ${noticia.parrafos.map((p) => html`<p>${p}</p>`)}
          <div>${boton({ texto: "Ver todas las noticias", href: LISTA })}</div>
        </article>`
      : vacio({ icono: "documento", titulo: "No encontramos esa noticia", accion: boton({ texto: "Ver todas las noticias", href: LISTA }) }),
  );
}
