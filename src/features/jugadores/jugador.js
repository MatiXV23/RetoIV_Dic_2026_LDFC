/** Legajo del jugador: habilitación primero e historial de todas las temporadas. */
import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { contextoTemporada, habilitacionEnContexto, habilitacionVisible, proximoPartido } from "../../core/data/habilitaciones.js";
import { historialJugador } from "../../core/data/jugadores.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { saldoCargo } from "../../core/domain/deuda.js";
import { estadoSancion } from "../../core/domain/sanciones.js";
import { formatearCedula, formatearFecha, formatearMonto, hoyIso, parsearFecha } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { vacio } from "../../shared/ui/vacio.js";

const CUPOS = { primera: "Primera", oriundo: "Oriundo", juvenil: "Juvenil" };

/** @param {HTMLElement} contenedor @param {{ id: string }} params */
export async function render(contenedor, { id }) {
  pintar(contenedor, skeleton());
  const usuario = usuarioActual(), hoy = hoyIso();
  const historia = await historialJugador(id);
  const jugador = historia.jugador;
  if (!jugador) { pintar(contenedor, vacio({ icono: "usuario", titulo: "No encontramos ese jugador", texto: "Revisá el nombre o el número en el buscador." })); return; }
  const actual = await temporadaActual(hoy);
  const inscripciones = historia.inscripciones;
  const temporadas = [...historia.temporadas.values()].filter((t) => inscripciones.some((i) => historia.equiposTemporada.get(i.equipoTemporadaId)?.temporadaId === t.id)).sort((a, b) => b.anio - a.anio);
  let temporada = temporadas.find((t) => t.id === actual.id) ?? temporadas[0];
  if (!temporada) { pintar(contenedor, vacio({ icono: "usuario", titulo: `${jugador.nombre} ${jugador.apellido}`, texto: "Este jugador todavía no tiene inscripciones." })); return; }
  let ctx = await contextoTemporada(temporada.id);
  let fechaElegida = "", vista = "inscripciones", texto = "", mostrar = 25;
  let orden = { clave: "fecha", desc: true };
  const equipoDe = (etId) => historia.equipos.get(historia.equiposTemporada.get(etId)?.equipoId);
  const nombreEquipo = (etId) => equipoDe(etId)?.nombre ?? "Sin equipo anterior";
  const nombreTemporada = (etId) => historia.temporadas.get(historia.equiposTemporada.get(etId)?.temporadaId)?.nombre ?? "";
  const puedeVer = (etId, accion) => puede(usuario, accion, { equipoId: equipoDe(etId)?.id });
  const insDe = (id) => inscripciones.find((i) => i.id === id);
  function seleccion() {
    const dia = fechaElegida || hoy;
    return ctx.inscripciones.find((i) => i.jugadorId === id && !i.anulacion && i.fecha <= dia && !(i.baja && i.baja.fecha <= dia)) ?? ctx.inscripciones.filter((i) => i.jugadorId === id).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  }

  function pintarPagina() {
    const ins = seleccion(), equipo = ins && equipoDe(ins.equipoTemporadaId);
    const verDatos = ins && puedeVer(ins.equipoTemporadaId, "ver:datos-personales");
    const proximo = ins && proximoPartido(ctx, ins.equipoTemporadaId, hoy);
    const fecha = fechaElegida || proximo?.dia || hoy;
    const hab = ins && habilitacionVisible(habilitacionEnContexto(ctx, ins, fecha), usuario, equipo?.id ?? "");
    const partidos = historia.partidosJugados.filter((p) => p.partido.estado === "jugado");
    const eventos = partidos.flatMap((p) => p.eventos);
    pintar(contenedor, html`<section class="l-pagina f-jugadores">
      ${hab ? alerta({ tono: hab.habilitado ? "exito" : "peligro", titulo: `${hab.habilitado ? "Habilitado" : "No habilitado"} para el ${formatearFecha(fecha)}`, contenido: html`<ul class="f-jugadores__motivos">${hab.motivos.map((m) => html`<li>${m.texto}</li>`)}</ul>` }) : ""}
      <header class="f-jugadores__encabezado">${equipo ? escudo(equipo, { tamano: "md" }) : ""}<div class="l-pagina__titulos"><h1>${jugador.nombre} ${jugador.apellido}</h1><p class="l-pagina__subtitulo">${equipo?.nombre ?? ""}${ins ? ` · N° ${ins.numero}` : ""}</p></div></header>
      ${hab?.avisos.length ? alerta({ tono: "aviso", titulo: "A tener en cuenta", contenido: html`<ul class="f-jugadores__motivos">${hab.avisos.map((a) => html`<li>${a.texto}</li>`)}</ul>` }) : ""}
      <form class="f-jugadores__filtros" data-form="consulta">
        ${campo({ id: "jug-temporada", etiqueta: "Temporada de consulta", control: html`<select class="ui-campo__control" id="jug-temporada" name="temporada">${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.nombre}</option>`)}</select>` })}
        ${campo({ id: "jug-dia", etiqueta: "Día de consulta (opcional)", ayuda: "Vacío: próximo partido, o hoy si no tiene.", control: html`<input class="ui-campo__control" id="jug-dia" name="dia" placeholder="dd/mm/aaaa" value="${fechaElegida ? formatearFecha(fechaElegida) : ""}">` })}
        ${boton({ texto: "Consultar estado", tipo: "submit" })}
      </form>
      ${verDatos ? html`<dl class="f-jugadores__datos"><div><dt>Cédula</dt><dd>${formatearCedula(jugador.cedula)}</dd></div><div><dt>Nacimiento</dt><dd>${formatearFecha(jugador.fechaNacimiento)}</dd></div><div><dt>Cupo</dt><dd>${CUPOS[ins.cupo]}</dd></div></dl>` : html`<p class="l-pagina__subtitulo">Los datos personales y los motivos de habilitación los ven su equipo y el cuerpo neutral.</p>`}
      <dl class="f-jugadores__datos"><div><dt>Partidos jugados</dt><dd>${partidos.length}</dd></div>${["gol", "amarilla", "roja"].map((tipo) => html`<div><dt>${{ gol: "Goles", amarilla: "Amarillas", roja: "Rojas" }[tipo]}</dt><dd>${eventos.filter((e) => e.tipo === tipo).length}</dd></div>`)}</dl>
      <section class="l-pagina__seccion"><h2 class="l-pagina__seccion-titulo">Historial de todas las temporadas</h2>
        <div class="f-jugadores__filtros">${campo({ id: "jug-vista", etiqueta: "Ver historial de", control: html`<select class="ui-campo__control" id="jug-vista" name="vista">${[ ["inscripciones", "Inscripciones"], ["partidos", "Partidos jugados"], ["sanciones", "Sanciones"], ["pases", "Pases"], ...(inscripciones.some((i) => puedeVer(i.equipoTemporadaId, "ver:deuda")) ? [["cargos", "Cargos y deudas"]] : []) ].map(([valor, nombre]) => html`<option value="${valor}" ${valor === vista ? "selected" : ""}>${nombre}</option>`)}</select>` })}
        ${busquedaLista({ id: "jug-buscar", etiqueta: "Buscar en el historial", placeholder: "Buscá por equipo, temporada o concepto", valor: texto })}</div>
        <div data-lista></div>
      </section>
    </section>`);
    pintarLista();
  }

  function pintarLista() {
    let columnas, filas;
    if (vista === "partidos") {
      columnas = [{ clave: "detalle", titulo: "Partido", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true }, { clave: "fecha", titulo: "Día", ordenable: true }, { clave: "eventos", titulo: "Formulario arbitral" }];
      filas = historia.partidosJugados.map((p) => ({ id: p.partido.id, href: `#/partidos/${p.partido.id}`, fecha: p.partido.dia ?? "", detalle: `${nombreTemporada(p.equipoTemporadaId)} · ${p.torneo?.nombre ?? ""} · vs ${nombreEquipo(p.rivalId)}`, equipo: nombreEquipo(p.equipoTemporadaId), eventos: p.partido.estado !== "jugado" ? "Partido sin jugar: firmó la planilla" : p.conFormulario ? `${p.eventos.filter((e) => e.tipo === "gol").length} goles · ${p.eventos.filter((e) => e.tipo === "amarilla").length} amarillas · ${p.eventos.filter((e) => e.tipo === "roja").length} rojas` : "Sin formulario arbitral" }));
    } else if (vista === "sanciones") {
      columnas = [{ clave: "detalle", titulo: "Sanción", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true }, { clave: "fecha", titulo: "Desde", ordenable: true }, { clave: "estado", titulo: "Estado" }];
      filas = historia.sanciones.map((s) => ({ id: s.id, fecha: s.fecha, detalle: `${nombreTemporada(s.equipoTemporadaId)} · ${s.fechas} fechas · ${{ roja: "Roja", acumulacion: "Acumulación de amarillas", manual: "Manual" }[s.origen] ?? s.origen}`, equipo: nombreEquipo(s.equipoTemporadaId), estado: estado(estadoSancion(s, { fecha: hoy, partidosEquipo: historia.partidosDeEquipo(s.equipoTemporadaId) })), atenuada: !!s.anulacion }));
    } else if (vista === "pases") {
      columnas = [{ clave: "detalle", titulo: "Pase", principal: true, ordenable: true }, { clave: "fecha", titulo: "Día", ordenable: true }, { clave: "estado", titulo: "Estado" }];
      filas = historia.pases.map((p) => ({ id: p.id, fecha: p.fecha, detalle: `${nombreEquipo(insDe(p.inscripcionOrigenId)?.equipoTemporadaId)} → ${nombreEquipo(insDe(p.inscripcionDestinoId)?.equipoTemporadaId)}`, estado: estado(p.anulacion ? "anulada" : "cumplida", p.anulacion ? "Pase anulado" : "Pase registrado"), atenuada: !!p.anulacion }));
    } else if (vista === "cargos") {
      columnas = [{ clave: "detalle", titulo: "Cargo", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true }, { clave: "fecha", titulo: "Fecha", ordenable: true }, { clave: "monto", titulo: "Monto", numerica: true, ordenable: true }, { clave: "saldo", titulo: "Saldo", numerica: true, ordenable: true }, { clave: "estado", titulo: "Estado" }];
      filas = historia.cargos.filter((c) => puedeVer(c.equipoTemporadaId, "ver:deuda")).map((c) => ({ id: c.id, fecha: c.fecha, detalle: `${nombreTemporada(c.equipoTemporadaId)} · ${c.concepto}`, equipo: nombreEquipo(c.equipoTemporadaId), monto: c.monto, saldo: saldoCargo(c, historia.movimientosDe(c.id), hoy), estado: estado(c.anulacion ? "anulada" : saldoCargo(c, historia.movimientosDe(c.id), hoy) > 0 ? "deuda" : "cumplida", c.anulacion ? "Cargo anulado" : saldoCargo(c, historia.movimientosDe(c.id), hoy) > 0 ? "Pendiente" : "Pagado"), atenuada: !!c.anulacion }));
    } else {
      columnas = [{ clave: "detalle", titulo: "Inscripción", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true }, { clave: "numero", titulo: "Número", numerica: true, ordenable: true }, { clave: "fecha", titulo: "Fecha", ordenable: true }, { clave: "estado", titulo: "Estado" }];
      filas = inscripciones.map((i) => ({ id: i.id, fecha: i.fecha, detalle: nombreTemporada(i.equipoTemporadaId), equipo: nombreEquipo(i.equipoTemporadaId), numero: i.numero, estado: estado(i.anulacion ? "anulada" : i.baja ? "cumplida" : "habilitado", i.anulacion ? "Inscripción anulada" : i.baja ? `Baja por ${i.baja.motivo} · ${formatearFecha(i.baja.fecha)}` : "Inscripción activa"), atenuada: !!i.anulacion || !!i.baja }));
    }
    filas = filas.filter((f) => !texto || normalizarBusqueda(`${f.detalle} ${f.equipo ?? ""}`).includes(normalizarBusqueda(texto)));
    filas = ordenarPor(filas, (f) => f[orden.clave] ?? "", orden.desc);
    pintar(contenedor.querySelector("[data-lista]"), listaTabla({ etiqueta: "Historial del jugador", columnas, orden, total: filas.length, filas: filas.slice(0, mostrar).map((f) => ({ id: f.id, href: f.href, atenuada: f.atenuada, celdas: { ...f, fecha: formatearFecha(f.fecha), ...(vista === "cargos" ? { monto: formatearMonto(f.monto), saldo: formatearMonto(f.saldo) } : {}) } })), vacio: vacio({ icono: "reloj", titulo: "No hay registros para esta consulta", texto: "Cambiá la búsqueda o elegí otra parte del historial." }) }));
  }
  contenedor.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const d = new FormData(evento.target), textoDia = String(d.get("dia") ?? "").trim();
    const fecha = textoDia ? parsearFecha(textoDia) : "";
    const input = evento.target.elements.namedItem("dia");
    if (textoDia && !fecha) { input.setCustomValidity("Revisá la fecha. Usá por ejemplo 1/12/2026."); input.reportValidity(); return; }
    fechaElegida = fecha;
    temporada = temporadas.find((t) => t.id === d.get("temporada"));
    ctx = await contextoTemporada(temporada.id);
    pintarPagina();
  });
  contenedor.addEventListener("change", (evento) => { if (evento.target.name === "vista") { vista = evento.target.value; mostrar = 25; orden = { clave: "fecha", desc: true }; pintarLista(); } });
  contenedor.addEventListener("input", (evento) => {
    evento.target.setCustomValidity?.("");
    if (evento.target.id === "jug-buscar") { texto = evento.target.value; mostrar = 25; pintarLista(); }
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
