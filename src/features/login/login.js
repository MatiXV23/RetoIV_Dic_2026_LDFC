/**
 * Login SIMULADO de la demo: sin contraseña, se elige con qué usuario entrar.
 * Arriba, dos accesos rápidos (cuerpo neutral y delegado); abajo, cualquier otro usuario.
 */

import { iniciarSesion } from "../../core/auth/sesion.js";
import { agruparPorRol, nombreRol } from "../../core/auth/permisos.js";
import { reiniciarDemo } from "../../core/data/almacen.js";
import { listarEquipos } from "../../core/data/equipos.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { boton } from "../../shared/ui/boton.js";
import { confirmar } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { icono } from "../../shared/ui/icono.js";
import { mostrarToast, regionToasts } from "../../shared/ui/toast.js";

/** Sitio público: fixture, resultados y noticias, sin entrar. */
const HASH_PUBLICO = enlace("publico");

/** Usuarios de los accesos rápidos: el presidente y el delegado del equipo del guion de la demo. */
const RAPIDO_CUERPO_NEUTRAL = "usr-cn-01";
const RAPIDO_DELEGADO = "usr-del-05";

/**
 * @param {HTMLElement} contenedor
 * @param {{ alEntrar: (usuario: import('../../core/domain/modelos.js').Usuario) => void }} params
 */
export async function render(contenedor, { alEntrar }) {
  const [usuarios, equipos] = await Promise.all([listarUsuarios(), listarEquipos()]);
  const equipoPorId = new Map(equipos.map((e) => [e.id, e]));
  const { cuerpoNeutral, delegados: sinOrden } = agruparPorRol(usuarios);
  const delegados = sinOrden.sort((a, b) => (equipoPorId.get(a.equipo_id)?.nombre ?? "").localeCompare(equipoPorId.get(b.equipo_id)?.nombre ?? "", "es"));

  const rapidoNeutral = usuarios.find((u) => u.id === RAPIDO_CUERPO_NEUTRAL) ?? cuerpoNeutral[0];
  const rapidoDelegado = usuarios.find((u) => u.id === RAPIDO_DELEGADO) ?? delegados[0];
  const equipoRapido = equipoPorId.get(rapidoDelegado?.equipo_id ?? "");

  /** @param {import('../../core/domain/modelos.js').Usuario} u */
  const detalleUsuario = (u) => (u.cargo ? u.cargo : equipoPorId.get(u.equipo_id ?? "")?.nombre ?? nombreRol(u));

  pintar(
    contenedor,
    html`<main class="f-login">
      <div class="f-login__marca">
        <img class="f-login__logo" src="src/assets/logo-blanco.svg" alt="Liga Salteña de Fútbol Comercial">
      </div>

      <section class="f-login__tarjeta" aria-labelledby="login-titulo">
        <div class="f-login__encabezado">
          <h1 id="login-titulo" class="f-login__titulo">Entrá a la demo</h1>
          <p class="f-login__texto">Los datos son ficticios. Elegí con qué rol querés ver la app.</p>
        </div>

        <div class="f-login__rapidos">
          ${rapidoNeutral
            ? html`<button class="f-login__rapido" type="button" data-accion="entrar" data-valor="${rapidoNeutral.id}">
                <span class="f-login__rapido-icono">${icono("escudo", { tamano: "lg" })}</span>
                <span class="f-login__rapido-textos">
                  <span class="f-login__rapido-titulo">Entrar como cuerpo neutral</span>
                  <span class="f-login__rapido-detalle">${rapidoNeutral.nombre}${rapidoNeutral.cargo ? ` · ${rapidoNeutral.cargo}` : ""} · acceso total</span>
                </span>
                ${icono("derecha")}
              </button>`
            : ""}
          ${rapidoDelegado
            ? html`<button class="f-login__rapido" type="button" data-accion="entrar" data-valor="${rapidoDelegado.id}">
                <span class="f-login__rapido-icono">${equipoRapido ? escudo(equipoRapido, { tamano: "md" }) : icono("usuario", { tamano: "lg" })}</span>
                <span class="f-login__rapido-textos">
                  <span class="f-login__rapido-titulo">Entrar como delegado</span>
                  <span class="f-login__rapido-detalle">${rapidoDelegado.nombre} · ${equipoRapido?.nombre ?? ""}</span>
                </span>
                ${icono("derecha")}
              </button>`
            : ""}
        </div>

        <details class="f-login__otros">
          <summary class="f-login__otros-resumen">Entrar con otro usuario</summary>
          <div class="f-login__grupos">
            ${[
              { titulo: "Cuerpo neutral", lista: cuerpoNeutral },
              { titulo: "Delegados", lista: delegados },
            ]
              .filter((grupo) => grupo.lista.length)
              .map(
                (grupo) => html`<div class="f-login__grupo">
                  <h2 class="f-login__grupo-titulo">${grupo.titulo}</h2>
                  <ul class="f-login__usuarios" role="list">
                    ${grupo.lista.map((u) => {
                      const equipo = equipoPorId.get(u.equipo_id ?? "");
                      return html`<li>
                        <button class="f-login__usuario" type="button" data-accion="entrar" data-valor="${u.id}">
                          ${equipo ? escudo(equipo) : icono("usuario")}
                          <span class="f-login__usuario-nombre">${u.nombre}</span>
                          <span class="f-login__usuario-detalle">${detalleUsuario(u)}</span>
                        </button>
                      </li>`;
                    })}
                  </ul>
                </div>`,
              )}
          </div>
        </details>

        <div class="f-login__pie">
          ${boton({ texto: "Ver partidos sin entrar", variante: "fantasma", icono: "sitio", href: HASH_PUBLICO })}
          ${boton({ texto: "Reiniciar demo", variante: "fantasma", icono: "reiniciar", accion: "reiniciar" })}
        </div>
      </section>
      ${regionToasts()}
    </main>`,
  );

  // El listener va en la pantalla y no en el contenedor: al entrar, el contenedor se reutiliza.
  contenedor.querySelector(".f-login")?.addEventListener("click", async (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo) return;
    const accion = objetivo.getAttribute("data-accion");

    if (accion === "entrar") {
      const usuario = await iniciarSesion(objetivo.getAttribute("data-valor") ?? "");
      if (usuario) alEntrar(usuario);
      else mostrarToast("No encontramos ese usuario. Reiniciá la demo y probá de nuevo.", { tono: "peligro" });
    }

    if (accion === "reiniciar") {
      const ok = await confirmar({
        titulo: "¿Reiniciar la demo?",
        texto: "Se pierden los cambios que hiciste en este navegador y vuelven los datos ficticios originales.",
        textoConfirmar: "Reiniciar demo",
        peligro: true,
      });
      if (ok) {
        await reiniciarDemo();
        mostrarToast("Listo: la demo volvió a los datos originales.");
      }
    }
  });
}
