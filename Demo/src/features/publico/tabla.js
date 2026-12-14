/**
 * Sitio público: tabla de posiciones y goleadores de la temporada, sin sesión (PUB-02).
 * Mismo orden de columnas que las piezas de la liga: posición, escudo, equipo, PJ, DIF y PTS.
 */

import { tablaPublica } from "../../core/data/publico.js";
import { listarTemporadas, temporadaActual } from "../../core/data/temporadas.js";
import { hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { campo } from "../../shared/ui/campo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { listaTabla } from "../../shared/ui/lista-tabla.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @param {number} n */
const conSigno = (n) => (n > 0 ? `+${n}` : String(n));

/** @param {HTMLElement} contenedor @param {Record<string, string>} _params */
export async function render(contenedor, _params) {
  pintar(contenedor, skeleton());
  const temporadas = await listarTemporadas();
  let temporada = await temporadaActual(hoyIso());
  let datos = await tablaPublica(temporada.id);

  function pintarTodo() {
    pintar(
      contenedor,
      html`<section class="l-pagina f-publico f-publico__tabla">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Tabla y goleadores</h1>
            <p class="l-pagina__subtitulo">${datos.jugados === 1 ? "1 partido jugado" : `${datos.jugados} partidos jugados`} · Todas las ruedas, sin la Liguilla</p>
          </div>
          ${campo({
            id: "publico-temporada",
            etiqueta: "Temporada",
            control: html`<select class="ui-campo__control" id="publico-temporada" name="temporada">
              ${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.anio}</option>`)}
            </select>`,
          })}
        </header>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Posiciones</h2>
          ${listaTabla({
            etiqueta: "Tabla de posiciones",
            compacta: true,
            columnas: [
              { clave: "pos", titulo: "#", numerica: true },
              { clave: "equipo", titulo: "Equipo", principal: true },
              { clave: "pj", titulo: "PJ", numerica: true },
              { clave: "dif", titulo: "DIF", numerica: true },
              { clave: "pts", titulo: "PTS", numerica: true },
            ],
            filas: datos.posiciones.map((f) => ({
              id: f.equipo_temporada_id,
              celdas: {
                pos: f.posicion,
                equipo: html`<span class="f-publico__equipo">${f.equipo ? escudo(f.equipo) : ""}<span>${f.equipo?.nombre ?? "—"}</span></span>`,
                pj: f.pj,
                dif: conSigno(f.dif),
                pts: html`<strong>${f.pts}</strong>`,
              },
            })),
            vacio: vacio({ icono: "tabla", titulo: "Todavía no hay partidos jugados" }),
          })}
        </section>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Goleadores</h2>
          ${listaTabla({
            etiqueta: "Goleadores",
            compacta: true,
            columnas: [
              { clave: "pos", titulo: "#", numerica: true },
              { clave: "jugador", titulo: "Jugador", principal: true },
              { clave: "goles", titulo: "Goles", numerica: true },
            ],
            filas: datos.goleadores.map((g, i) => ({
              id: String(i),
              celdas: {
                pos: i + 1,
                jugador: html`<span class="f-publico__equipo">${g.equipo ? escudo(g.equipo) : ""}<span>${g.nombre}<span class="f-publico__goleador-equipo">${g.equipo?.nombre ?? ""}</span></span></span>`,
                goles: html`<strong>${g.goles}</strong>`,
              },
            })),
            vacio: vacio({ icono: "tabla", titulo: "Todavía no hay goles" }),
          })}
        </section>
      </section>`,
    );
  }

  contenedor.addEventListener("change", async (evento) => {
    const control = /** @type {HTMLSelectElement} */ (evento.target);
    if (control.name !== "temporada") return;
    temporada = temporadas.find((t) => t.id === control.value) ?? temporada;
    datos = await tablaPublica(temporada.id);
    pintarTodo();
  });

  pintarTodo();
}
