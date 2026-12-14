/** Consulta de habilitaciones para el próximo partido o una fecha histórica explícita. */
import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { contextoTemporada, habilitacionEnContexto, habilitacionDeEquipoEnContexto, habilitacionVisible, proximoPartido } from "../../core/data/habilitaciones.js";
import { listarTemporadas, temporadaActual } from "../../core/data/temporadas.js";
import { formatearFecha, hoyIso, parsearFecha } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { estado } from "../../shared/ui/estado.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @param {HTMLElement} contenedor @param {Record<string, string>} _params */
export async function render(contenedor, _params) {
  pintar(contenedor, skeleton());
  const usuario = usuarioActual();
  const hoy = hoyIso();
  const temporadas = await listarTemporadas();
  let temporada = await temporadaActual(hoy);
  let ctx = await contextoTemporada(temporada.id);
  let equipoId = [...ctx.equiposTemporada.values()].find((et) => et.temporada_id === temporada.id && et.equipo_id === equipoDelUsuario(usuario))?.id ?? "";
  let fechaElegida = "";
  let texto = "";
  let filtro = "todos";
  let mostrar = 25;
  let orden = { clave: "jugador", desc: false };
  const nombreEquipo = (id) => ctx.equipos.get(ctx.equiposTemporada.get(id)?.equipo_id)?.nombre ?? "";
  const equipos = () => [...ctx.equiposTemporada.values()].filter((et) => et.temporada_id === temporada.id).sort((a, b) => nombreEquipo(a.id).localeCompare(nombreEquipo(b.id), "es"));
  const fechaPara = (id) => fechaElegida || proximoPartido(ctx, id, hoy)?.dia || hoy;

  function pintarPagina() {
    pintar(contenedor, html`<section class="l-pagina f-habilitaciones">
      <header class="l-pagina__encabezado"><div class="l-pagina__titulos"><h1>Habilitaciones</h1><p class="l-pagina__subtitulo">Consultá quién puede jugar y revisá el estado para una fecha anterior.</p></div></header>
      <form class="f-habilitaciones__consulta" data-form="consulta">
        ${campo({ id: "hab-temporada", etiqueta: "Temporada", control: html`<select class="ui-campo__control" id="hab-temporada" name="temporada">${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.nombre}</option>`)}</select>` })}
        ${campo({ id: "hab-equipo", etiqueta: "Equipo", control: html`<select class="ui-campo__control" id="hab-equipo" name="equipo"><option value="">Todos los equipos</option>${equipos().map((et) => html`<option value="${et.id}" ${et.id === equipoId ? "selected" : ""}>${nombreEquipo(et.id)}</option>`)}</select>` })}
        ${campo({ id: "hab-dia", etiqueta: "Día de consulta (opcional)", control: html`<input class="ui-campo__control" id="hab-dia" name="dia" placeholder="dd/mm/aaaa" aria-describedby="hab-dia-ayuda" value="${fechaElegida ? formatearFecha(fechaElegida) : ""}">` })}
        <div class="f-habilitaciones__consultar">${boton({ texto: "Consultar habilitaciones", tipo: "submit", variante: "secundario" })}</div>
        <p class="f-habilitaciones__ayuda" id="hab-dia-ayuda">Sin fecha: se consulta el próximo partido de cada equipo, o hoy si no tiene.</p>
      </form>
      <div data-alertas></div>
      <div class="f-habilitaciones__filtros">
        ${busquedaLista({ id: "hab-buscar", etiqueta: "Buscar jugador", placeholder: "Buscá por nombre o número" })}
        ${campo({ id: "hab-estado", etiqueta: "Estado", control: html`<select class="ui-campo__control" id="hab-estado" name="estado"><option value="todos">Todos</option><option value="no">No habilitados</option><option value="si">Habilitados</option></select>` })}
      </div><p data-resumen role="status" class="l-pagina__subtitulo"></p><div data-lista></div>
    </section>`);
    pintarLista();
  }

  function pintarLista() {
    let filas = ctx.inscripciones.filter((i) => (!equipoId || i.equipo_temporada_id === equipoId) && !i.anulacion && i.fecha <= fechaPara(i.equipo_temporada_id) && !(i.baja && i.baja.fecha <= fechaPara(i.equipo_temporada_id))).map((i) => {
      const j = ctx.jugadores.get(i.jugador_id);
      const equipo = ctx.equiposTemporada.get(i.equipo_temporada_id)?.equipo_id ?? "";
      const fecha = fechaPara(i.equipo_temporada_id);
      const hab = habilitacionVisible(habilitacionEnContexto(ctx, i, fecha), usuario, equipo);
      return { i, j, fecha, hab, jugador: `${j?.nombre ?? ""} ${j?.apellido ?? ""}`, equipo: nombreEquipo(i.equipo_temporada_id), numero: i.numero_lbf, estado: Number(hab.habilitado) };
    });
    const total = filas.length;
    const no = filas.filter((f) => !f.hab.habilitado).length;
    contenedor.querySelector("[data-resumen]").textContent = `${total} jugadores · ${total - no} habilitados · ${no} no habilitados`;
    filas = filas.filter((f) => (!texto || normalizarBusqueda(`${f.jugador} ${f.numero}`).includes(normalizarBusqueda(texto))) && (filtro === "todos" || f.hab.habilitado === (filtro === "si")));
    filas = ordenarPor(filas, (f) => f[orden.clave], orden.desc);
    const listaMotivos = (items) => items.length ? html`<ul class="f-habilitaciones__motivos">${items.map((m) => html`<li>${m.texto}</li>`)}</ul>` : "";
    pintar(contenedor.querySelector("[data-lista]"), listaTabla({ etiqueta: "Habilitaciones", orden, total: filas.length,
      columnas: [{ clave: "jugador", titulo: "Jugador", principal: true, ordenable: true }, { clave: "numero", titulo: "Número", numerica: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true, sinEtiqueta: true }, { clave: "fecha", titulo: "Para el día", ordenable: true }, { clave: "estado", titulo: "Estado", ordenable: true, fin: true }, { clave: "motivos", titulo: "Motivos y avisos", sinEtiqueta: true }],
      filas: filas.slice(0, mostrar).map((f) => ({ id: f.i.id, href: `#/jugadores/${f.i.jugador_id}`, celdas: { jugador: f.jugador, numero: f.numero, equipo: f.equipo, fecha: formatearFecha(f.fecha), estado: estado(f.hab.habilitado ? "habilitado" : "no-habilitado"), motivos: html`${listaMotivos(f.hab.motivos)}${listaMotivos(f.hab.avisos)}` } })),
      vacio: vacio({ icono: "buscar", titulo: "No hay jugadores para esta consulta", texto: "Revisá el equipo, la fecha o los filtros." }),
    }));
    const bloqueados = equipos().filter((et) => (!equipoId || et.id === equipoId) && !habilitacionDeEquipoEnContexto(ctx, et.id, fechaPara(et.id)).habilitado);
    pintar(contenedor.querySelector("[data-alertas]"), html`${bloqueados.map((et) => alerta({ tono: "peligro", titulo: `${nombreEquipo(et.id)}: equipo no habilitado · ${formatearFecha(fechaPara(et.id))}`, contenido: puede(usuario, "ver:deuda", { equipo_id: et.equipo_id }) ? listaMotivos(habilitacionDeEquipoEnContexto(ctx, et.id, fechaPara(et.id)).motivos) : "Los motivos los ven su equipo y el cuerpo neutral." }))}`);
  }

  contenedor.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const form = evento.target;
    const datos = new FormData(form);
    const dia = String(datos.get("dia") ?? "").trim();
    fechaElegida = dia ? parsearFecha(dia) : "";
    const input = form.elements.namedItem("dia");
    if (dia && !fechaElegida) { input.setCustomValidity("Escribí una fecha válida, por ejemplo 1/12/2026."); input.reportValidity(); return; }
    temporada = temporadas.find((t) => t.id === datos.get("temporada"));
    ctx = await contextoTemporada(temporada.id);
    equipoId = String(datos.get("equipo") ?? "");
    if (!equipos().some((et) => et.id === equipoId)) equipoId = "";
    mostrar = 25;
    pintarLista();
  });
  contenedor.addEventListener("change", async (evento) => {
    if (evento.target.name === "temporada") {
      temporada = temporadas.find((t) => t.id === evento.target.value);
      ctx = await contextoTemporada(temporada.id);
      equipoId = ""; texto = ""; filtro = "todos";
      pintarPagina();
    } else if (evento.target.name === "estado") { filtro = evento.target.value; mostrar = 25; pintarLista(); }
  });
  contenedor.addEventListener("input", (evento) => {
    evento.target.setCustomValidity?.("");
    if (evento.target.id === "hab-buscar") { texto = evento.target.value; mostrar = 25; pintarLista(); }
  });
  contenedor.addEventListener("click", (evento) => {
    const b = evento.target.closest("[data-accion]");
    if (b?.dataset.accion === "mostrar-mas") mostrar += 25;
    else if (b?.dataset.accion === "ordenar") orden = { clave: b.dataset.valor, desc: orden.clave === b.dataset.valor && !orden.desc };
    else return;
    pintarLista();
  });
  pintarPagina();
}
