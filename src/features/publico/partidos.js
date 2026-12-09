/**
 * Sitio público: fixture y resultados, sin sesión. Los partidos no llevan al legajo.
 * Arriba, la próxima fecha y los últimos resultados; abajo, todas las fechas por rueda.
 */

import { fixturePublico } from "../../core/data/publico.js";
import { listarTemporadas, temporadaActual } from "../../core/data/temporadas.js";
import { formatearFechaCorta, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { campo } from "../../shared/ui/campo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/fixture-publico.js').FechaPublica} FechaPublica */
/** @typedef {import('../../core/domain/fixture-publico.js').PartidoPublico} PartidoPublico */

/** @param {PartidoPublico} p */
function filaPartido(p) {
  const centro = p.resultado ? `${p.resultado.local} – ${p.resultado.visitante}` : (p.hora ?? "vs");
  const detalle =
    p.estado === "suspendido"
      ? estado("anulada", "Suspendido")
      : p.estado === "sin-programar"
        ? "Día, hora y cancha a confirmar"
        : [formatearFechaCorta(p.dia), p.cancha].filter(Boolean).join(" · ");
  return html`<li class="f-publico__partido">
    <span class="f-publico__equipo">${escudo(p.local)}<span class="f-publico__nombre">${p.local.nombre}</span></span>
    <span class="f-publico__centro${p.resultado ? " f-publico__centro--resultado" : ""}">${centro}</span>
    <span class="f-publico__equipo f-publico__equipo--visitante"><span class="f-publico__nombre">${p.visitante.nombre}</span>${escudo(p.visitante)}</span>
    <span class="f-publico__detalle">${detalle}</span>
  </li>`;
}

/** @param {FechaPublica} f */
const listaPartidos = (f) => html`<ul class="f-publico__partidos" role="list">${f.partidos.map(filaPartido)}</ul>`;

/** @param {string} titulo @param {FechaPublica | null} f */
function destacada(titulo, f) {
  if (!f) return "";
  return html`<section class="l-pagina__seccion">
    <h2 class="l-pagina__seccion-titulo">${titulo}</h2>
    <div class="f-publico__fecha">
      <p class="f-publico__resumen"><strong>${f.rueda} · Fecha ${f.numero}</strong>${f.dia ? html`<span class="f-publico__dia">${formatearFechaCorta(f.dia)}</span>` : ""}</p>
      ${listaPartidos(f)}
    </div>
  </section>`;
}

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const temporadas = await listarTemporadas();
  let temporada = await temporadaActual(hoyIso());
  let fixture = await fixturePublico(temporada.id);
  let ruedaId = "";

  function pintarTodo() {
    const { ruedas, proxima, ultima } = fixture;
    const rueda = ruedas.find((r) => r.id === ruedaId) ?? ruedas.find((r) => r.fechas.includes(proxima ?? ultima)) ?? ruedas[0];
    pintar(
      contenedor,
      html`<section class="l-pagina f-publico">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Fixture y resultados</h1>
            <p class="l-pagina__subtitulo">Liga Salteña de Fútbol Comercial</p>
          </div>
          ${campo({
            id: "publico-temporada",
            etiqueta: "Temporada",
            control: html`<select class="ui-campo__control" id="publico-temporada" name="temporada">
              ${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.anio}</option>`)}
            </select>`,
          })}
        </header>
        ${rueda
          ? html`<div class="f-publico__destacadas">${destacada("Próxima fecha", proxima)}${destacada("Últimos resultados", ultima)}</div>
              <section class="l-pagina__seccion">
                <h2 class="l-pagina__seccion-titulo">Todas las fechas</h2>
                <div class="f-publico__ruedas" role="group" aria-label="Rueda">
                  ${ruedas.map((r) => html`<button class="f-publico__rueda" type="button" data-accion="rueda" data-valor="${r.id}" aria-pressed="${String(r === rueda)}">${r.nombre}</button>`)}
                </div>
                ${rueda.fechas.map(
                  (f) => html`<details class="f-publico__fecha">
                    <summary class="f-publico__resumen"><strong>Fecha ${f.numero}</strong><span class="f-publico__dia">${f.dia ? formatearFechaCorta(f.dia) : "Día a confirmar"}</span></summary>
                    ${listaPartidos(f)}
                  </details>`,
                )}
              </section>`
          : vacio({ icono: "calendario", titulo: "Todavía no hay partidos", texto: "Cuando se arme el fixture de la temporada, lo vas a ver acá." })}
      </section>`,
    );
  }

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest('[data-accion="rueda"]');
    if (!objetivo) return;
    ruedaId = objetivo.getAttribute("data-valor") ?? "";
    pintarTodo();
    /** @type {HTMLElement | null} */ (contenedor.querySelector('[data-accion="rueda"][aria-pressed="true"]'))?.focus({ preventScroll: true });
  });
  contenedor.addEventListener("change", async (evento) => {
    const control = /** @type {HTMLSelectElement} */ (evento.target);
    if (control.name !== "temporada") return;
    temporada = temporadas.find((t) => t.id === control.value) ?? temporada;
    fixture = await fixturePublico(temporada.id);
    ruedaId = "";
    pintarTodo();
  });

  pintarTodo();
}
