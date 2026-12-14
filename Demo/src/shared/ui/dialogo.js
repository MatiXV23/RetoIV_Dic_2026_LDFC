/**
 * Diálogos sobre <dialog> nativo. Las acciones destructivas siempre piden confirmación.
 */

import { html, pintar } from "../../core/html.js";
import { boton } from "./boton.js";

/**
 * Cierra el diálogo con la animación de salida y lo saca del DOM.
 * @param {HTMLDialogElement} dialogo
 */
function cerrarConAnimacion(dialogo) {
  dialogo.classList.add("ui-dialogo--saliendo");
  const animaciones = dialogo.getAnimations({ subtree: true });
  Promise.all(animaciones.map((a) => a.finished.catch(() => {}))).then(() => {
    dialogo.close();
    dialogo.remove();
  });
}

/**
 * Pide confirmación. Devuelve true si el usuario confirmó.
 * @param {Object} props
 * @param {string} props.titulo
 * @param {string} props.texto
 * @param {string} props.textoConfirmar  dice qué hace: "Reiniciar demo", nunca "Aceptar"
 * @param {string} [props.textoCancelar]
 * @param {boolean} [props.peligro]
 * @returns {Promise<boolean>}
 */
export function confirmar({ titulo, texto, textoConfirmar, textoCancelar = "Cancelar", peligro = false }) {
  const dialogo = document.createElement("dialog");
  dialogo.className = "ui-dialogo";
  dialogo.setAttribute("aria-labelledby", "ui-dialogo-titulo");
  pintar(
    dialogo,
    html`<h2 class="ui-dialogo__titulo" id="ui-dialogo-titulo">${titulo}</h2>
      <p class="ui-dialogo__texto">${texto}</p>
      <div class="ui-dialogo__acciones">
        ${boton({ texto: textoCancelar, variante: "secundario", accion: "cancelar" })}
        ${boton({ texto: textoConfirmar, variante: peligro ? "peligro" : "primario", accion: "confirmar" })}
      </div>`,
  );
  document.body.append(dialogo);

  return new Promise((resolver) => {
    /** @param {boolean} respuesta */
    const responder = (respuesta) => {
      resolver(respuesta);
      cerrarConAnimacion(dialogo);
    };
    dialogo.addEventListener("click", (evento) => {
      const objetivo = /** @type {HTMLElement} */ (evento.target);
      const accion = objetivo.closest("[data-accion]")?.getAttribute("data-accion");
      if (accion === "confirmar") responder(true);
      else if (accion === "cancelar" || objetivo === dialogo) responder(false); // click en el fondo
    });
    dialogo.addEventListener("cancel", (evento) => {
      evento.preventDefault(); // Esc: cerramos nosotros para animar la salida
      responder(false);
    });
    dialogo.showModal();
  });
}

/**
 * Abre un diálogo con título, botón de cerrar y el contenido que le pases (por ejemplo un formulario).
 * La pantalla escucha los eventos en `dialogo` y lo cierra con `cerrar()`.
 * @param {Object} props
 * @param {string} props.titulo
 * @param {import('../../core/html.js').HtmlSeguro} props.contenido
 * @param {boolean} [props.ancho]  para contenido más ancho (por ejemplo una planilla)
 * @param {boolean} [props.completo]  ocupa casi toda la pantalla y el contenido maneja su scroll (por ejemplo una página)
 * @returns {{ dialogo: HTMLDialogElement, cerrar: () => void }}
 */
export function abrirDialogo({ titulo, contenido, ancho = false, completo = false }) {
  const dialogo = document.createElement("dialog");
  dialogo.className = `ui-dialogo${ancho ? " ui-dialogo--ancho" : ""}${completo ? " ui-dialogo--completo" : ""}`;
  dialogo.setAttribute("aria-labelledby", "ui-dialogo-titulo");
  pintar(
    dialogo,
    html`<div class="ui-dialogo__encabezado">
        <h2 class="ui-dialogo__titulo" id="ui-dialogo-titulo">${titulo}</h2>
        ${boton({ texto: "Cerrar", variante: "fantasma", icono: "cerrar", soloIcono: true, accion: "cerrar-dialogo" })}
      </div>
      <div class="ui-dialogo__cuerpo">${contenido}</div>`,
  );
  document.body.append(dialogo);

  let cerrado = false;
  const cerrar = () => {
    if (cerrado) return;
    cerrado = true;
    cerrarConAnimacion(dialogo);
  };
  dialogo.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target);
    if (objetivo === dialogo || objetivo.closest('[data-accion="cerrar-dialogo"]')) cerrar();
  });
  dialogo.addEventListener("cancel", (evento) => {
    evento.preventDefault();
    cerrar();
  });
  dialogo.showModal();
  return { dialogo, cerrar };
}
