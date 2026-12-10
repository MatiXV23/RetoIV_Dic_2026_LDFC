/**
 * Sitio público: fixture y resultados, sin sesión. Los partidos no llevan al legajo.
 * Arriba, la próxima fecha y los últimos resultados; abajo, todas las fechas por rueda.
 */

import { fixturePublico } from "../../core/data/publico.js";
import { listarTemporadas, temporadaActual } from "../../core/data/temporadas.js";
import { formatearFechaCorta, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { campo } from "../../shared/ui/campo.js";
import { estado } from "../../shared/ui/estado.js";
import { filaPartido, listaPartidos } from "../../shared/ui/partido.js";
import { plegable } from "../../shared/ui/plegable.js";
import { segmentos } from "../../shared/ui/segmentos.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/fixture-publico.js').FechaPublica} FechaPublica */
/** @typedef {import('../../core/domain/fixture-publico.js').PartidoPublico} PartidoPublico */

/**
 * El día solo se repite si el partido se juega otro día que su fecha.
 * @param {PartidoPublico} p
 * @param {FechaPublica} f
 */
function filaDePartido(p, f) {
  const detalle =
    p.estado === "suspendido"
      ? estado("anulada", "Suspendido")
      : p.estado === "sin-programar"
        ? "Día, hora y cancha a confirmar"
        : [p.dia && p.dia !== f.dia ? formatearFechaCorta(p.dia) : "", p.cancha].filter(Boolean).join(" · ");
  return filaPartido({
    local: p.local,
    visitante: p.visitante,
    centro: p.resultado ? `${p.resultado.local} – ${p.resultado.visitante}` : (p.hora ?? "vs"),
    esResultado: !!p.resultado,
    detalle,
  });
}

/** @param {FechaPublica} f */
function resumenFecha(f) {
  const jugados = f.partidos.filter((p) => p.resultado).length;
  if (!jugados) return "";
  return jugados === f.partidos.length ? "Jugada" : `${jugados} de ${f.partidos.length} jugados`;
}

/** @param {FechaPublica} f */
const partidosDeFecha = (f) => listaPartidos(f.partidos.map((p) => filaDePartido(p, f)));

/** @param {string} titulo @param {FechaPublica | null} f */
function destacada(titulo, f) {
  if (!f) return "";
  return html`<section class="l-pagina__seccion">
    <h2 class="l-pagina__seccion-titulo">${titulo}</h2>
    <div class="f-publico__fecha">
      <p class="f-publico__resumen"><strong>${f.rueda} · Fecha ${f.numero}</strong>${f.dia ? html`<span class="f-publico__dia">${formatearFechaCorta(f.dia)}</span>` : ""}</p>
      ${partidosDeFecha(f)}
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
                ${segmentos({ etiqueta: "Rueda", accion: "rueda", elegido: rueda.id, opciones: ruedas.map((r) => ({ valor: r.id, texto: r.nombre })) })}
                <div class="f-publico__fechas">
                  ${rueda.fechas.map((f) =>
                    plegable({
                      titulo: `Fecha ${f.numero}`,
                      detalle: f.dia ? formatearFechaCorta(f.dia) : "Día a confirmar",
                      fin: resumenFecha(f),
                      contenido: partidosDeFecha(f),
                    }),
                  )}
                </div>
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
