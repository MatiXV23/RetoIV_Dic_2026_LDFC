/**
 * Usuarios (solo cuerpo neutral): los crea la liga.
 * Cuerpo neutral (presidente, tesorero, secretario, vocales) y delegados (pueden ser varios por equipo).
 * No hay borrado.
 */

import { agruparPorRol, puede, ROL_CUERPO_NEUTRAL, ROL_DELEGADO } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { listarEquipos } from "../../core/data/equipos.js";
import { actualizarUsuario, crearUsuario, listarUsuarios } from "../../core/data/usuarios.js";
import { html, pintar } from "../../core/html.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { listaTabla } from "../../shared/ui/lista-tabla.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Usuario} Usuario */

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const actual = usuarioActual();
  if (!actual) return;
  const puedeGestionar = puede(actual, "gestionar:usuarios");

  let datos = await cargar();

  async function cargar() {
    const [usuarios, equipos] = await Promise.all([listarUsuarios(), listarEquipos()]);
    return { usuarios, equipos, equipoPorId: new Map(equipos.map((e) => [e.id, e])) };
  }

  function pintarPantalla() {
    const { usuarios, equipoPorId } = datos;
    const { cuerpoNeutral, delegados } = agruparPorRol(usuarios);
    const nombreEquipo = (/** @type {Usuario} */ u) => equipoPorId.get(u.equipo_id ?? "")?.nombre ?? "";
    delegados.sort((a, b) => nombreEquipo(a).localeCompare(nombreEquipo(b), "es") || a.nombre.localeCompare(b.nombre, "es"));
    cuerpoNeutral.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    const acciones = puedeGestionar ? [{ clave: "acciones", titulo: "Acciones", fin: true }] : [];
    const editar = (/** @type {Usuario} */ u) => boton({ texto: "Editar", variante: "fantasma", accion: "editar", valor: u.id });

    pintar(
      contenedor,
      html`<section class="l-pagina f-usuarios">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Usuarios</h1>
            <p class="l-pagina__subtitulo">${cuerpoNeutral.length} del cuerpo neutral · ${delegados.length} delegados</p>
          </div>
          ${puedeGestionar ? html`<div class="l-pagina__acciones">${boton({ texto: "Crear usuario", variante: "primario", accion: "crear" })}</div>` : ""}
        </header>

        <section class="l-pagina__seccion" aria-labelledby="usuarios-cn">
          <h2 class="l-pagina__seccion-titulo" id="usuarios-cn">Cuerpo neutral</h2>
          ${listaTabla({
            etiqueta: "Usuarios del cuerpo neutral",
            columnas: [{ clave: "nombre", titulo: "Nombre", principal: true }, { clave: "cargo", titulo: "Cargo", sinEtiqueta: true }, ...acciones],
            filas: cuerpoNeutral.map((u) => ({ id: u.id, celdas: { nombre: u.nombre, cargo: u.cargo ?? "—", acciones: editar(u) } })),
            vacio: vacio({ icono: "usuarios", titulo: "No hay usuarios del cuerpo neutral" }),
          })}
        </section>

        <section class="l-pagina__seccion" aria-labelledby="usuarios-del">
          <h2 class="l-pagina__seccion-titulo" id="usuarios-del">Delegados</h2>
          ${listaTabla({
            etiqueta: "Delegados de los equipos",
            columnas: [{ clave: "nombre", titulo: "Nombre", principal: true }, { clave: "equipo", titulo: "Equipo", sinEtiqueta: true }, ...acciones],
            filas: delegados.map((u) => {
              const equipo = equipoPorId.get(u.equipo_id ?? "");
              return {
                id: u.id,
                celdas: {
                  nombre: u.nombre,
                  equipo: equipo ? html`<span class="f-usuarios__equipo">${escudo(equipo)}<span>${equipo.nombre}</span></span>` : "Sin equipo",
                  acciones: editar(u),
                },
              };
            }),
            vacio: vacio({ icono: "usuarios", titulo: "No hay delegados" }),
          })}
        </section>
      </section>`,
    );
  }

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo || !puedeGestionar) return;
    const accion = objetivo.getAttribute("data-accion");
    if (accion === "crear") abrirUsuario(null);
    if (accion === "editar") abrirUsuario(datos.usuarios.find((u) => u.id === objetivo.getAttribute("data-valor")) ?? null);
  });

  /** @param {Usuario | null} usuario  null para crear uno nuevo */
  function abrirUsuario(usuario) {
    const rol = usuario?.rol ?? ROL_DELEGADO;
    const formulario = html`<form class="ui-dialogo__form">
      ${campo({
        id: "usr-nombre",
        etiqueta: "Nombre y apellido",
        control: html`<input class="ui-campo__control" id="usr-nombre" name="nombre" value="${usuario?.nombre ?? ""}" required autocomplete="off">`,
      })}
      ${campo({
        id: "usr-rol",
        etiqueta: "Rol",
        control: html`<select class="ui-campo__control" id="usr-rol" name="rol">
          <option value="${ROL_DELEGADO}" ${rol === ROL_DELEGADO ? "selected" : ""}>Delegado de un equipo</option>
          <option value="${ROL_CUERPO_NEUTRAL}" ${rol === ROL_CUERPO_NEUTRAL ? "selected" : ""}>Cuerpo neutral (acceso total)</option>
        </select>`,
      })}
      <div data-solo="${ROL_DELEGADO}">
        ${campo({
          id: "usr-equipo",
          etiqueta: "Equipo",
          control: html`<select class="ui-campo__control" id="usr-equipo" name="equipo_id" required>
            ${datos.equipos.map((e) => html`<option value="${e.id}" ${usuario?.equipo_id === e.id ? "selected" : ""}>${e.nombre}</option>`)}
          </select>`,
          ayuda: "Un equipo puede tener varios delegados.",
        })}
      </div>
      <div data-solo="${ROL_CUERPO_NEUTRAL}">
        ${campo({
          id: "usr-cargo",
          etiqueta: "Cargo",
          control: html`<input class="ui-campo__control" id="usr-cargo" name="cargo" value="${usuario?.cargo ?? ""}" list="usr-cargos" autocomplete="off">
            <datalist id="usr-cargos">
              ${["Presidente", "Vicepresidente", "Tesorero", "Secretario", "Vocal"].map((c) => html`<option value="${c}"></option>`)}
            </datalist>`,
        })}
      </div>
      <div class="f-usuarios__form-acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: usuario ? "Guardar usuario" : "Crear usuario", variante: "primario", tipo: "submit" })}
      </div>
    </form>`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: usuario ? `Editar a ${usuario.nombre}` : "Crear usuario", contenido: formulario });

    /** Muestra solo los campos del rol elegido; los ocultos se deshabilitan y no se validan. */
    const aplicarRol = (/** @type {string} */ valor) => {
      dialogo.querySelectorAll("[data-solo]").forEach((bloque) => {
        const visible = bloque.getAttribute("data-solo") === valor;
        /** @type {HTMLElement} */ (bloque).hidden = !visible;
        bloque.querySelectorAll("input, select").forEach((c) => (/** @type {HTMLInputElement} */ (c).disabled = !visible));
      });
    };
    aplicarRol(rol);

    dialogo.addEventListener("change", (evento) => {
      const objetivo = /** @type {HTMLSelectElement} */ (evento.target);
      if (objetivo.id === "usr-rol") aplicarRol(objetivo.value);
    });

    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const fd = new FormData(/** @type {HTMLFormElement} */ (evento.target));
      const esDelegado = fd.get("rol") === ROL_DELEGADO;
      const cambios = {
        nombre: String(fd.get("nombre") ?? "").trim(),
        rol: /** @type {import('../../core/domain/modelos.js').Rol} */ (String(fd.get("rol"))),
        cargo: esDelegado ? null : String(fd.get("cargo") ?? "").trim() || null,
        equipo_id: esDelegado ? String(fd.get("equipo_id")) : null,
      };
      if (usuario) await actualizarUsuario(usuario.id, cambios);
      else await crearUsuario(cambios);
      cerrar();
      mostrarToast(usuario ? `Guardaste los cambios de ${cambios.nombre}.` : `Creaste el usuario de ${cambios.nombre}. Ya puede entrar desde el login de la demo.`);
      datos = await cargar();
      pintarPantalla();
    });
  }

  pintarPantalla();
}
