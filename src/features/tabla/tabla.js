/**
 * Tabla de posiciones y goleadores, calculadas con los resultados (core/domain/tabla-posiciones.js).
 * Mismo orden de columnas que las piezas de la liga: posición, escudo, equipo, PJ, DIF, PTS.
 */

import { equipoDelUsuario } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { calcularGoleadores, calcularTabla } from "../../core/domain/tabla-posiciones.js";
import { equiposDeTemporada } from "../../core/data/equipos.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { listarFechas, partidosDeFechas } from "../../core/data/partidos.js";
import { listarTorneos, temporadaActual } from "../../core/data/temporadas.js";
import { hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { escudo } from "../../shared/ui/escudo.js";
import { listaTabla } from "../../shared/ui/lista-tabla.js";
import { vacio } from "../../shared/ui/vacio.js";

/** TODO(C-01): suponemos que la temporada suma Apertura y Clausura; la Liguilla va aparte. */
const FILTROS = [
  { valor: "todo", texto: "Temporada", tipos: ["rueda1", "rueda2"] },
  { valor: "rueda1", texto: "Apertura", tipos: ["rueda1"] },
  { valor: "rueda2", texto: "Clausura", tipos: ["rueda2"] },
  { valor: "liguilla", texto: "Liguilla", tipos: ["liguilla"] },
];

const GOLEADORES_POR_PAGINA = 20;

/** @param {number} n */
function conSigno(n) {
  return n > 0 ? `+${n}` : String(n);
}

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const usuario = usuarioActual();
  const miEquipoId = equipoDelUsuario(usuario);
  const temporada = await temporadaActual(hoyIso());
  const [equipos, torneos, ctx] = await Promise.all([
    equiposDeTemporada(temporada.id),
    listarTorneos(temporada.id),
    contextoTemporada(temporada.id),
  ]);
  const fechas = await listarFechas(torneos.map((t) => t.id));
  const partidos = await partidosDeFechas(fechas.map((f) => f.id));

  const tipoDeTorneo = new Map(torneos.map((t) => [t.id, t.tipo]));
  const tipoDeFecha = new Map(fechas.map((f) => [f.id, tipoDeTorneo.get(f.torneoId)]));
  const equipoPorEt = new Map(equipos.map((et) => [et.id, et.equipo]));

  let filtro = "todo";
  let goleadoresVisibles = GOLEADORES_POR_PAGINA;

  const pintarTodo = () => {
    const tipos = FILTROS.find((f) => f.valor === filtro)?.tipos ?? [];
    const delFiltro = partidos.filter((p) => tipos.includes(/** @type {string} */ (tipoDeFecha.get(p.fechaId))));
    // En la Liguilla solo aparecen los equipos que la juegan.
    const participan = new Set(delFiltro.flatMap((p) => [p.localId, p.visitanteId]));
    const tabla = calcularTabla(
      equipos.map((et) => et.id).filter((id) => filtro !== "liguilla" || participan.has(id)),
      delFiltro,
      temporada.parametros,
    );

    // Goles de los formularios de los partidos jugados del filtro (los eventos tienen el día del partido).
    const dias = new Set(delFiltro.filter((p) => p.estado === "jugado").map((p) => p.dia));
    const eventos = [...ctx.eventosPorJugador.values()].flat().filter((e) => dias.has(e.dia));
    const goleadores = calcularGoleadores(eventos);
    const jugados = delFiltro.filter((p) => p.estado === "jugado").length;

    pintar(
      contenedor,
      html`<section class="l-pagina f-tabla">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Tabla y goleadores</h1>
            <p class="l-pagina__subtitulo">${temporada.nombre} · ${jugados === 1 ? "1 partido jugado" : `${jugados} partidos jugados`}</p>
          </div>
        </header>

        <div class="f-tabla__filtros" role="group" aria-label="Qué partidos contar">
          ${FILTROS.map(
            (f) => html`<button class="f-tabla__filtro" type="button" data-accion="filtrar" data-valor="${f.valor}" aria-pressed="${f.valor === filtro ? "true" : "false"}">${f.texto}</button>`,
          )}
        </div>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Posiciones</h2>
          ${listaTabla({
            etiqueta: "Tabla de posiciones",
            columnas: [
              { clave: "pos", titulo: "Pos.", numerica: true, soloDesktop: true },
              { clave: "equipo", titulo: "Equipo", principal: true },
              { clave: "pj", titulo: "PJ", numerica: true },
              { clave: "pg", titulo: "PG", numerica: true, soloDesktop: true },
              { clave: "pe", titulo: "PE", numerica: true, soloDesktop: true },
              { clave: "pp", titulo: "PP", numerica: true, soloDesktop: true },
              { clave: "gf", titulo: "GF", numerica: true, soloDesktop: true },
              { clave: "gc", titulo: "GC", numerica: true, soloDesktop: true },
              { clave: "dif", titulo: "DIF", numerica: true },
              { clave: "pts", titulo: "PTS", numerica: true },
            ],
            filas: tabla.map((fila) => {
              const equipo = equipoPorEt.get(fila.equipoTemporadaId);
              const esMio = !!equipo && equipo.id === miEquipoId;
              return {
                id: fila.equipoTemporadaId,
                celdas: {
                  pos: fila.posicion,
                  equipo: html`<span class="f-tabla__equipo${esMio ? " f-tabla__equipo--mio" : ""}">
                    <span class="f-tabla__pos-movil">${fila.posicion}.</span>
                    ${equipo ? escudo(equipo) : ""}
                    <span>${equipo?.nombre ?? "—"}</span>
                    ${esMio ? html`<span class="f-tabla__tu-equipo">Tu equipo</span>` : ""}
                  </span>`,
                  pj: fila.pj,
                  pg: fila.pg,
                  pe: fila.pe,
                  pp: fila.pp,
                  gf: fila.gf,
                  gc: fila.gc,
                  dif: conSigno(fila.dif),
                  pts: html`<strong>${fila.pts}</strong>`,
                },
              };
            }),
          })}
          <p class="f-tabla__nota">Desempate supuesto: puntos, diferencia de gol y goles a favor. Falta confirmarlo con el reglamento (C-27).</p>
        </section>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Goleadores</h2>
          ${listaTabla({
            etiqueta: "Goleadores",
            columnas: [
              { clave: "pos", titulo: "Pos.", numerica: true, soloDesktop: true },
              { clave: "jugador", titulo: "Jugador", principal: true },
              { clave: "equipo", titulo: "Equipo" },
              { clave: "goles", titulo: "Goles", numerica: true },
            ],
            filas: goleadores.slice(0, goleadoresVisibles).map((g, i) => {
              const jugador = ctx.jugadores.get(g.jugadorId);
              const equipo = equipoPorEt.get(g.equipoTemporadaId);
              const esMio = !!equipo && equipo.id === miEquipoId;
              return {
                id: g.jugadorId,
                href: enlace("jugadores", g.jugadorId),
                celdas: {
                  pos: i + 1,
                  jugador: html`<span class="f-tabla__pos-movil">${i + 1}.</span> ${jugador ? `${jugador.nombre} ${jugador.apellido}` : "—"}`,
                  equipo: html`<span class="f-tabla__equipo${esMio ? " f-tabla__equipo--mio" : ""}">${equipo ? escudo(equipo) : ""}<span>${equipo?.nombre ?? "—"}</span></span>`,
                  goles: html`<strong>${g.goles}</strong>`,
                },
              };
            }),
            total: goleadores.length,
            vacio: vacio({ icono: "tabla", titulo: "Todavía no hay goles", texto: "Aparecen cuando se cargan los formularios arbitrales." }),
          })}
        </section>
      </section>`,
    );
  };

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    const accion = objetivo?.getAttribute("data-accion");
    if (accion === "filtrar") {
      filtro = objetivo?.getAttribute("data-valor") ?? "todo";
      goleadoresVisibles = GOLEADORES_POR_PAGINA;
      pintarTodo();
    }
    if (accion === "mostrar-mas") {
      goleadoresVisibles += GOLEADORES_POR_PAGINA;
      pintarTodo();
    }
  });

  pintarTodo();
}
