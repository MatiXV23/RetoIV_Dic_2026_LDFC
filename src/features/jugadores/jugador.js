/**
 * Legajo del jugador: habilitación primero e historial de todas las temporadas.
 * El cuerpo neutral también lo sanciona acá y registra el fallo del Tribunal de Penas (estatuto, art. 70 y 71).
 */
import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { contextoTemporada, habilitacionEnContexto, habilitacionVisible, proximoPartido } from "../../core/data/habilitaciones.js";
import { historialJugador } from "../../core/data/jugadores.js";
import { anularSancion, crearSancion, registrarFallo } from "../../core/data/sanciones.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { saldoCargo } from "../../core/domain/deuda.js";
import { MOTIVOS_FRECUENTES, estadoSancion, fechasPendientes } from "../../core/domain/sanciones.js";
import { formatearCedula, formatearFecha, formatearFechaCorta, formatearImporte, hoyIso, parsearFecha } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { chips, marcarChip } from "../../shared/ui/chips.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

const CUPOS = { primera: "Primera", oriundo: "Oriundo", juvenil: "Juvenil" };

/** @param {HTMLElement} contenedor @param {{ id: string }} params */
export async function render(contenedor, { id }) {
  pintar(contenedor, skeleton());
  const usuario = usuarioActual(), hoy = hoyIso();
  let historia = await historialJugador(id);
  const puedeSancionar = puede(usuario, "gestionar:sanciones");
  const jugador = historia.jugador;
  if (!jugador) { pintar(contenedor, vacio({ icono: "usuario", titulo: "No encontramos ese jugador", texto: "Revisá el nombre o el número en el buscador." })); return; }
  const actual = await temporadaActual(hoy);
  const inscripciones = historia.inscripciones;
  const temporadas = [...historia.temporadas.values()].filter((t) => inscripciones.some((i) => historia.equiposTemporada.get(i.equipo_temporada_id)?.temporada_id === t.id)).sort((a, b) => b.anio - a.anio);
  let temporada = temporadas.find((t) => t.id === actual.id) ?? temporadas[0];
  if (!temporada) { pintar(contenedor, vacio({ icono: "usuario", titulo: `${jugador.nombre} ${jugador.apellido}`, texto: "Este jugador todavía no tiene inscripciones." })); return; }
  let ctx = await contextoTemporada(temporada.id);
  let fechaElegida = "", vista = "inscripciones", texto = "", mostrar = 25;
  let orden = { clave: "fecha", desc: true };
  const equipoDe = (etId) => historia.equipos.get(historia.equiposTemporada.get(etId)?.equipo_id);
  const nombreEquipo = (etId) => equipoDe(etId)?.nombre ?? "Sin equipo anterior";
  const nombreTemporada = (etId) => historia.temporadas.get(historia.equiposTemporada.get(etId)?.temporada_id)?.nombre ?? "";
  const puedeVer = (etId, accion) => puede(usuario, accion, { equipo_id: equipoDe(etId)?.id });
  const insDe = (id) => inscripciones.find((i) => i.id === id);
  function seleccion() {
    const dia = fechaElegida || hoy;
    return ctx.inscripciones.find((i) => i.jugador_id === id && !i.anulacion && i.fecha <= dia && !(i.baja && i.baja.fecha <= dia)) ?? ctx.inscripciones.filter((i) => i.jugador_id === id).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  }

  function pintarPagina() {
    const ins = seleccion(), equipo = ins && equipoDe(ins.equipo_temporada_id);
    const verDatos = ins && puedeVer(ins.equipo_temporada_id, "ver:datos-personales");
    const proximo = ins && proximoPartido(ctx, ins.equipo_temporada_id, hoy);
    const fecha = fechaElegida || proximo?.dia || hoy;
    const hab = ins && habilitacionVisible(habilitacionEnContexto(ctx, ins, fecha), usuario, equipo?.id ?? "");
    const partidos = historia.partidosJugados.filter((p) => p.partido.estado === "jugado");
    const eventos = partidos.flatMap((p) => p.eventos);
    pintar(contenedor, html`<section class="l-pagina f-jugadores">
      ${hab ? alerta({ tono: hab.habilitado ? "exito" : "peligro", titulo: `${hab.habilitado ? "Habilitado" : "No habilitado"} para el ${formatearFecha(fecha)}`, contenido: html`<ul class="f-jugadores__motivos">${hab.motivos.map((m) => html`<li>${m.texto}</li>`)}</ul>` }) : ""}
      <header class="f-jugadores__encabezado"><div class="f-jugadores__identidad">${equipo ? escudo(equipo, { tamano: "md" }) : ""}<div class="l-pagina__titulos"><h1>${jugador.nombre} ${jugador.apellido}</h1><p class="l-pagina__subtitulo">${equipo?.nombre ?? ""}${ins ? ` · N° ${ins.numero_lbf}` : ""}</p></div></div>
        ${puedeSancionar && ins && temporada.id === actual.id ? html`<div class="l-pagina__acciones">${boton({ texto: "Sancionar", icono: "tarjeta", accion: "sancionar" })}</div>` : ""}</header>
      ${hab?.avisos.length ? alerta({ tono: "aviso", titulo: "A tener en cuenta", contenido: html`<ul class="f-jugadores__motivos">${hab.avisos.map((a) => html`<li>${a.texto}</li>`)}</ul>` }) : ""}
      <details class="f-jugadores__consulta" ${fechaElegida || temporada.id !== actual.id ? "open" : ""}>
      <summary class="f-jugadores__consulta-titulo">Consultar otra fecha o temporada</summary>
      <form class="f-jugadores__filtros" data-form="consulta">
        ${campo({ id: "jug-temporada", etiqueta: "Temporada de consulta", control: html`<select class="ui-campo__control" id="jug-temporada" name="temporada">${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.nombre}</option>`)}</select>` })}
        ${campo({ id: "jug-dia", etiqueta: "Día de consulta (opcional)", control: html`<input class="ui-campo__control" id="jug-dia" name="dia" placeholder="dd/mm/aaaa" aria-describedby="jug-dia-ayuda" value="${fechaElegida ? formatearFecha(fechaElegida) : ""}">` })}
        ${boton({ texto: "Consultar estado", tipo: "submit" })}
        <p class="f-jugadores__ayuda" id="jug-dia-ayuda">Sin día, se consulta el próximo partido, o hoy si no tiene.</p>
      </form>
      </details>
      ${verDatos ? html`<dl class="f-jugadores__datos"><div><dt>Cédula</dt><dd>${formatearCedula(jugador.cedula)}</dd></div><div><dt>Nacimiento</dt><dd>${formatearFecha(jugador.fecha_nacimiento)}</dd></div><div><dt>Cupo</dt><dd>${ins.cupo ? CUPOS[ins.cupo] : "Libre"}</dd></div>${ins.procedencia ? html`<div><dt>Viene de</dt><dd>${ins.procedencia}</dd></div>` : ""}</dl>` : html`<p class="l-pagina__subtitulo">Los datos personales y los motivos de habilitación los ven su equipo y el cuerpo neutral.</p>`}
      <dl class="f-jugadores__numeros"><div><dt>Partidos jugados</dt><dd>${partidos.length}</dd></div>${["gol", "amarilla", "roja"].map((tipo) => html`<div><dt>${{ gol: "Goles", amarilla: "Amarillas", roja: "Rojas" }[tipo]}</dt><dd>${eventos.filter((e) => e.tipo === tipo).length}</dd></div>`)}</dl>
      <section class="l-pagina__seccion"><h2 class="l-pagina__seccion-titulo">Historial de todas las temporadas</h2>
        <div class="f-jugadores__historial">${chips({ etiqueta: "Ver historial de", accion: "vista", elegido: vista, opciones: [ ["inscripciones", "Inscripciones"], ["partidos", "Partidos jugados"], ["sanciones", "Sanciones"], ...(inscripciones.some((i) => puedeVer(i.equipo_temporada_id, "ver:deuda")) ? [["cargos", "Cargos y deudas"]] : []) ].map(([valor, texto]) => ({ valor, texto })) })}
        ${busquedaLista({ id: "jug-buscar", etiqueta: "Buscar en el historial", placeholder: "Equipo, temporada o concepto", valor: texto })}</div>
        <div data-lista></div>
      </section>
    </section>`);
    pintarLista();
  }

  function pintarLista() {
    let columnas, filas;
    if (vista === "partidos") {
      columnas = [{ clave: "detalle", titulo: "Partido", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true, sinEtiqueta: true }, { clave: "fecha", titulo: "Día", ordenable: true, sinEtiqueta: true }, { clave: "eventos", titulo: "Formulario arbitral", sinEtiqueta: true }];
      filas = historia.partidosJugados.map((p) => ({ id: p.partido.id, href: `#/partidos/${p.partido.id}`, fecha: p.partido.dia ?? "", detalle: `${nombreTemporada(p.equipo_temporada_id)} · ${p.torneo?.nombre ?? ""} · vs ${nombreEquipo(p.rivalId)}`, equipo: nombreEquipo(p.equipo_temporada_id), eventos: p.partido.estado !== "jugado" ? "Partido sin jugar: firmó la planilla" : p.conFormulario ? `${p.eventos.filter((e) => e.tipo === "gol").length} goles · ${p.eventos.filter((e) => e.tipo === "amarilla").length} amarillas · ${p.eventos.filter((e) => e.tipo === "roja").length} rojas` : "Sin formulario arbitral" }));
    } else if (vista === "sanciones") {
      columnas = [{ clave: "detalle", titulo: "Sanción", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true, sinEtiqueta: true }, { clave: "fecha", titulo: "Desde", ordenable: true }, { clave: "estado", titulo: "Estado", sinEtiqueta: true }, ...(puedeSancionar ? [{ clave: "acciones", titulo: "Acciones", fin: true }] : [])];
      filas = historia.sanciones.map((s) => ({ id: s.id, fecha: s.fecha, detalle: `${nombreTemporada(s.equipo_temporada_id)} · ${s.fechas} ${s.fechas === 1 ? "fecha" : "fechas"} · ${{ roja: "Roja", acumulacion: "Acumulación de amarillas", manual: "Manual" }[s.origen] ?? s.origen}${s.motivo ? ` · ${s.motivo}` : ""}${s.articulo ? ` (art. ${s.articulo})` : ""}${s.origen === "roja" && !s.fallo_el && !s.anulacion ? " · falta el fallo del Tribunal" : ""}`, equipo: nombreEquipo(s.equipo_temporada_id), estado: estado(estadoSancion(s, { fecha: hoy, partidosEquipo: historia.partidosDeEquipo(s.equipo_temporada_id) })), atenuada: !!s.anulacion, acciones: !s.anulacion && s.tipo === "suspension" ? boton({ texto: "Fallo del Tribunal o anular", variante: "fantasma", icono: "mas", soloIcono: true, accion: "sancion", valor: s.id }) : "" }));
    } else if (vista === "pases") {
      columnas = [{ clave: "detalle", titulo: "Pase", principal: true, ordenable: true }, { clave: "fecha", titulo: "Día", ordenable: true, sinEtiqueta: true }, { clave: "estado", titulo: "Estado", fin: true }];
      filas = historia.pases.map((p) => ({ id: p.id, fecha: p.fecha, detalle: `${nombreEquipo(insDe(p.inscripcion_origen_id)?.equipo_temporada_id)} → ${nombreEquipo(insDe(p.inscripcion_destino_id)?.equipo_temporada_id)}`, estado: estado(p.anulacion ? "anulada" : "cumplida", p.anulacion ? "Pase anulado" : "Pase registrado"), atenuada: !!p.anulacion }));
    } else if (vista === "cargos") {
      columnas = [{ clave: "detalle", titulo: "Cargo", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true, sinEtiqueta: true }, { clave: "fecha", titulo: "Fecha", ordenable: true, sinEtiqueta: true }, { clave: "monto", titulo: "Monto", numerica: true, ordenable: true }, { clave: "saldo", titulo: "Saldo", numerica: true, ordenable: true }, { clave: "estado", titulo: "Estado", fin: true }];
      filas = historia.cargos.filter((c) => puedeVer(c.equipo_temporada_id, "ver:deuda")).map((c) => ({ id: c.id, fecha: c.fecha, detalle: `${nombreTemporada(c.equipo_temporada_id)} · ${c.concepto}`, equipo: nombreEquipo(c.equipo_temporada_id), unidad: c.unidad, monto: c.monto, saldo: saldoCargo(c, historia.movimientosDe(c.id), hoy), estado: estado(c.anulacion ? "anulada" : saldoCargo(c, historia.movimientosDe(c.id), hoy) > 0 ? "deuda" : "cumplida", c.anulacion ? "Cargo anulado" : saldoCargo(c, historia.movimientosDe(c.id), hoy) > 0 ? "Pendiente" : "Pagado"), atenuada: !!c.anulacion }));
    } else {
      columnas = [{ clave: "detalle", titulo: "Inscripción", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true, sinEtiqueta: true }, { clave: "numero", titulo: "Número", numerica: true, ordenable: true }, { clave: "fecha", titulo: "Fecha", ordenable: true, sinEtiqueta: true }, { clave: "estado", titulo: "Estado", sinEtiqueta: true }];
      filas = inscripciones.map((i) => ({ id: i.id, fecha: i.fecha, detalle: nombreTemporada(i.equipo_temporada_id), equipo: nombreEquipo(i.equipo_temporada_id), numero: i.numero_lbf, estado: estado(i.anulacion ? "anulada" : i.baja ? "cumplida" : "habilitado", i.anulacion ? "Inscripción anulada" : i.baja ? `Baja por ${i.baja.motivo} · ${formatearFecha(i.baja.fecha)}` : "Inscripción activa"), atenuada: !!i.anulacion || !!i.baja }));
    }
    filas = filas.filter((f) => !texto || normalizarBusqueda(`${f.detalle} ${f.equipo ?? ""}`).includes(normalizarBusqueda(texto)));
    filas = ordenarPor(filas, (f) => f[orden.clave] ?? "", orden.desc);
    pintar(contenedor.querySelector("[data-lista]"), listaTabla({ etiqueta: "Historial del jugador", columnas, orden, total: filas.length, filas: filas.slice(0, mostrar).map((f) => ({ id: f.id, href: f.href, atenuada: f.atenuada, celdas: { ...f, fecha: formatearFecha(f.fecha), ...(vista === "cargos" ? { monto: formatearImporte(f.monto, f.unidad), saldo: formatearImporte(f.saldo, f.unidad) } : {}) } })), vacio: vacio({ icono: "reloj", titulo: "No hay registros para esta consulta", texto: "Cambiá la búsqueda o elegí otra parte del historial." }) }));
  }
  async function refrescar() {
    historia = await historialJugador(id);
    ctx = await contextoTemporada(temporada.id);
    pintarPagina();
  }

  /** Sugerencias de motivos (se puede escribir otro). */
  const listaMotivos = () => html`<datalist id="jug-motivos">${MOTIVOS_FRECUENTES.map((m) => html`<option value="${m}"></option>`)}</datalist>`;
  const sinArticulo = (/** @type {string} */ t) => t.trim().replace(/^art(ículo|\.)?\s*/i, "") || null;

  /** Nueva suspensión manual al jugador (cuerpo neutral). */
  function abrirSancionar() {
    const ins = seleccion();
    if (!ins) return;
    const jugados = (ctx.partidosPorEquipo.get(ins.equipo_temporada_id) ?? []).filter((p) => p.estado === "jugado" && p.dia).sort((a, b) => (b.dia ?? "").localeCompare(a.dia ?? ""));
    const rival = (p) => nombreEquipo(p.local_id === ins.equipo_temporada_id ? p.visitante_id : p.local_id);
    const { dialogo, cerrar } = abrirDialogo({
      titulo: `Sancionar a ${jugador.nombre} ${jugador.apellido}`,
      contenido: html`<form class="ui-dialogo__form" novalidate>
        ${campo({ id: "san-fechas", etiqueta: "Fechas de suspensión", control: html`<input class="ui-campo__control" id="san-fechas" name="fechas" type="number" min="1" max="99" value="1" required inputmode="numeric">` })}
        ${campo({ id: "san-motivo", etiqueta: "Motivo", control: html`<input class="ui-campo__control" id="san-motivo" name="motivo" list="jug-motivos" autocomplete="off">${listaMotivos()}` })}
        ${campo({ id: "san-articulo", etiqueta: "Artículo (opcional)", ayuda: "Del código de penas, por ejemplo 8 o 9.10.", control: html`<input class="ui-campo__control" id="san-articulo" name="articulo" autocomplete="off">` })}
        ${campo({ id: "san-partido", etiqueta: "Partido (opcional)", control: html`<select class="ui-campo__control" id="san-partido" name="partido"><option value="">Sin partido</option>${jugados.map((p) => html`<option value="${p.id}">${formatearFechaCorta(p.dia)} · vs ${rival(p)}</option>`)}</select>` })}
        <div class="ui-dialogo__acciones">${boton({ texto: "Cancelar", accion: "cerrar-dialogo" })}${boton({ texto: "Guardar sanción", variante: "primario", tipo: "submit" })}</div>
      </form>`,
    });
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const d = new FormData(/** @type {HTMLFormElement} */ (evento.target));
      const fechas = Number(d.get("fechas"));
      const inputFechas = /** @type {HTMLInputElement} */ (dialogo.querySelector("#san-fechas"));
      if (!Number.isInteger(fechas) || fechas < 1) { inputFechas.setCustomValidity("Escribí cuántas fechas, por ejemplo 2."); inputFechas.reportValidity(); return; }
      const partido = (ctx.partidosPorEquipo.get(ins.equipo_temporada_id) ?? []).find((p) => p.id === d.get("partido"));
      await crearSancion({
        temporada_id: temporada.id, tipo: "suspension", origen: "manual", jugador_id: jugador.id, persona: null, inscripcion_id: ins.id,
        equipo_temporada_id: ins.equipo_temporada_id, fechas, monto: 0, partido_id: partido?.id ?? null, fecha: partido?.dia ?? hoy,
        observaciones: "", motivo: String(d.get("motivo") ?? "").trim() || null, articulo: sinArticulo(String(d.get("articulo") ?? "")), fallo_el: null, anulacion: null,
      });
      cerrar();
      vista = "sanciones";
      await refrescar();
      mostrarToast(`Sanción guardada: ${fechas} ${fechas === 1 ? "fecha" : "fechas"} de suspensión.`);
    });
  }

  /** Fallo del Tribunal de Penas o anulación de una suspensión. @param {string} sancionId */
  function abrirSancion(sancionId) {
    const s = historia.sanciones.find((x) => x.id === sancionId);
    if (!s) return;
    const pendientes = fechasPendientes(s, historia.partidosDeEquipo(s.equipo_temporada_id), hoy);
    const { dialogo, cerrar } = abrirDialogo({
      titulo: s.origen === "roja" ? "Suspensión por roja" : s.origen === "acumulacion" ? "Suspensión por amarillas" : "Suspensión",
      contenido: html`<div class="ui-dialogo__form">
        <p class="l-pagina__subtitulo">Desde el ${formatearFecha(s.fecha)} · ${s.fechas} ${s.fechas === 1 ? "fecha" : "fechas"} · ${pendientes ? `le ${pendientes === 1 ? "queda 1" : `quedan ${pendientes}`}` : "cumplida"}${s.fallo_el ? ` · falló el Tribunal el ${formatearFecha(s.fallo_el)}` : ""}</p>
        <form class="ui-dialogo__form" data-form="fallo" novalidate>
          ${campo({ id: "fallo-fechas", etiqueta: "Fechas que fijó el Tribunal de Penas", control: html`<input class="ui-campo__control" id="fallo-fechas" name="fechas" type="number" min="1" max="99" value="${s.fechas}" required inputmode="numeric">` })}
          ${campo({ id: "fallo-motivo", etiqueta: "Motivo", control: html`<input class="ui-campo__control" id="fallo-motivo" name="motivo" list="jug-motivos" value="${s.motivo ?? ""}" autocomplete="off">${listaMotivos()}` })}
          ${campo({ id: "fallo-articulo", etiqueta: "Artículo (opcional)", control: html`<input class="ui-campo__control" id="fallo-articulo" name="articulo" value="${s.articulo ?? ""}" autocomplete="off">` })}
          <div class="ui-dialogo__acciones">${boton({ texto: "Guardar fallo", variante: "primario", tipo: "submit" })}</div>
        </form>
        <details class="f-jugadores__anular">
          <summary>Anular sanción</summary>
          <form class="ui-dialogo__form" data-form="anular" novalidate>
            <p class="l-pagina__subtitulo">No se borra: queda en el historial como anulada.</p>
            ${campo({ id: "anular-motivo", etiqueta: "Motivo", control: html`<textarea class="ui-campo__control" id="anular-motivo" name="motivo" rows="2" required></textarea>` })}
            <div class="ui-dialogo__acciones">${boton({ texto: "Anular sanción", variante: "peligro", tipo: "submit" })}</div>
          </form>
        </details>
      </div>`,
    });
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const form = /** @type {HTMLFormElement} */ (evento.target);
      const d = new FormData(form);
      if (form.dataset.form === "fallo") {
        const fechas = Number(d.get("fechas"));
        if (!Number.isInteger(fechas) || fechas < 1) return;
        const nota = `Fallo del Tribunal de Penas del ${formatearFecha(hoy)}${fechas !== s.fechas ? `: de ${s.fechas} a ${fechas} fechas` : ""}.`;
        await registrarFallo(s.id, { fechas, motivo: String(d.get("motivo") ?? "").trim() || null, articulo: sinArticulo(String(d.get("articulo") ?? "")), fallo_el: hoy, observaciones: s.observaciones ? `${s.observaciones} ${nota}` : nota });
        mostrarToast(`Guardaste el fallo: ${fechas} ${fechas === 1 ? "fecha" : "fechas"} de suspensión.`);
      } else {
        const motivo = String(d.get("motivo") ?? "").trim();
        if (!motivo) return;
        if (!(await confirmar({ titulo: "¿Anular la sanción?", texto: "Queda en el historial como anulada y deja de contar para la habilitación.", textoConfirmar: "Anular sanción", peligro: true }))) return;
        await anularSancion(s.id, { motivo, responsable: usuario.id });
        mostrarToast("La sanción quedó anulada.");
      }
      cerrar();
      await refrescar();
    });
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
  contenedor.addEventListener("input", (evento) => {
    evento.target.setCustomValidity?.("");
    if (evento.target.id === "jug-buscar") { texto = evento.target.value; mostrar = 25; pintarLista(); }
  });
  contenedor.addEventListener("click", (evento) => {
    const b = evento.target.closest("[data-accion]");
    if (b?.dataset.accion === "sancionar") return abrirSancionar();
    if (b?.dataset.accion === "sancion") return abrirSancion(b.dataset.valor);
    if (b?.dataset.accion === "vista") { vista = b.dataset.valor; mostrar = 25; orden = { clave: "fecha", desc: true }; marcarChip(contenedor, vista); }
    else if (b?.dataset.accion === "mostrar-mas") mostrar += 25;
    else if (b?.dataset.accion === "ordenar") orden = { clave: b.dataset.valor, desc: orden.clave === b.dataset.valor && !orden.desc };
    else return;
    pintarLista();
  });
  pintarPagina();
}
