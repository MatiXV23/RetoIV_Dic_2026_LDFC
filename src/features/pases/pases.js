/** Pases firmes en el período habilitado; conservan inscripciones y cargos de origen. */
import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { obtenerInscripcion } from "../../core/data/inscripciones.js";
import { hacerPase, listarPases, anularPase } from "../../core/data/pases.js";
import { listarTemporadas, temporadaActual } from "../../core/data/temporadas.js";
import { cargosDePase, periodoDePases, tipoDePase } from "../../core/domain/pases.js";
import { formatearFecha, formatearMonto, hoyIso, parsearFecha, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { estado } from "../../shared/ui/estado.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @param {HTMLElement} contenedor @param {Record<string, string>} _params */
export async function render(contenedor, _params) {
  pintar(contenedor, skeleton());
  const usuario = usuarioActual(), hoy = hoyIso();
  const gestionar = puede(usuario, "gestionar:pases");
  const temporadas = await listarTemporadas();
  let temporada = await temporadaActual(hoy);
  let ctx, pases;
  let referencias = new Map();
  let texto = "", mostrar = 25, orden = { clave: "fecha", desc: true };
  const nombreEquipo = (etId) => ctx.equipos.get(ctx.equiposTemporada.get(etId)?.equipo_id)?.nombre ?? "Sin equipo anterior";
  const inscripcion = (id) => referencias.get(id);
  const destinos = () => [...ctx.equiposTemporada.values()].filter((et) => et.temporada_id === temporada.id && !et.baja && (gestionar || puede(usuario, "solicitar:pase", { equipo_id: et.equipo_id }))).sort((a, b) => nombreEquipo(a.id).localeCompare(nombreEquipo(b.id), "es"));
  /** @param {import('../../core/domain/modelos.js').TipoPase} tipo */
  const costo = (tipo) => {
    const cargos = cargosDePase(tipo, temporada.parametros);
    const total = formatearMonto(cargos.reduce((suma, c) => suma + c.monto, 0));
    return cargos.length > 1 ? `${total} (${cargos.map((c) => `${c.concepto.toLowerCase()} ${formatearMonto(c.monto)}`).join(" + ")})` : total;
  };
  /** Costo y cupo según la fecha del pase: el día de pases solo pasan jugadores libres. @param {string | null} fecha */
  const segunPeriodo = (fecha) => {
    const tipo = fecha ? tipoDePase(temporada, fecha) : null;
    // El cuerpo neutral fija lo que se cobra; al delegado que lo solicita se le muestra lo de la temporada.
    const montos = gestionar && tipo ? cargosDePase(tipo, temporada.parametros) : [];
    const sugerido = (/** @type {'inscripcion' | 'pase'} */ origen) => montos.find((c) => c.origen === origen)?.monto ?? 0;
    const campoMonto = (/** @type {'inscripcion' | 'pase'} */ origen, etiqueta) =>
      campo({ id: `pase-monto-${origen}`, etiqueta, control: inputMonto({ id: `pase-monto-${origen}`, nombre: `monto_${origen}`, valor: sugerido(origen) }), ayuda: "Se genera un cargo al equipo de destino. Poné 0 si no se cobra." });
    return html`${alerta({ tono: "info", titulo: !tipo ? "La fecha no está en un período de pases" : gestionar ? (tipo === "dia-de-pases" ? "Pase del día de pases" : "Pase entre temporadas: inscripción más pase") : `Se cobra ${costo(tipo)}`, contenido: "Al guardarlo, el jugador pasa al destino y deja de estar activo en el origen. Se mantienen la cédula y la foto ya validadas; la firma se pide de nuevo." })}
      ${gestionar && tipo === "entre-temporadas" ? campoMonto("inscripcion", "Monto de la inscripción") : ""}
      ${gestionar && tipo ? campoMonto("pase", "Monto del pase") : ""}
      ${tipo === "entre-temporadas" ? campo({ id: "pase-cupo", etiqueta: "Cupo en el destino", control: html`<select class="ui-campo__control" id="pase-cupo" name="cupo"><option value="">Libre</option><option value="primera">Primera</option><option value="oriundo">Oriundo</option><option value="juvenil">Juvenil</option></select>` }) : ""}`;
  };
  async function cargar() {
    [ctx, pases] = await Promise.all([contextoTemporada(temporada.id), listarPases()]);
    const ids = [...new Set(pases.flatMap((p) => [p.inscripcion_origen_id, p.inscripcion_destino_id]).filter(Boolean))];
    referencias = new Map(await Promise.all(ids.map(async (id) => [id, await obtenerInscripcion(id)])));
  }

  function pintarPagina() {
    const periodo = periodoDePases(temporada, hoy);
    pintar(contenedor, html`<section class="l-pagina f-pases">
      <header class="l-pagina__encabezado"><div class="l-pagina__titulos"><h1>Pases</h1><p class="l-pagina__subtitulo">Cambios de equipo y su historial. La nueva inscripción requiere firma y pago del pase.</p></div>
      ${destinos().length ? html`<div class="f-pases__principal">${boton({ texto: gestionar ? "Registrar pase" : "Solicitar pase", variante: "primario", accion: "nuevo", deshabilitado: !gestionar && !periodo.abierto, bloque: true })}</div>` : ""}</header>
      ${campo({ id: "pases-temporada", etiqueta: "Temporada de destino", control: html`<select class="ui-campo__control" id="pases-temporada" name="temporada">${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.nombre}</option>`)}</select>` })}
      ${alerta({ tono: periodo.abierto ? "exito" : "info", titulo: periodo.abierto ? "Período de pases abierto" : "Período de pases cerrado", contenido: `${periodo.texto} Entre temporadas: ${costo("entre-temporadas")}. Día de pases: ${costo("dia-de-pases")}, hasta ${temporada.parametros.pases_especiales_por_equipo} por equipo y solo jugadores libres.${gestionar ? " Podés registrar un pase de una fecha anterior dentro de un período habilitado." : ""}` })}
      ${busquedaLista({ id: "pases-buscar", etiqueta: "Buscar pases", placeholder: "Buscá por jugador o equipo", valor: texto })}<div data-lista></div>
    </section>`);
    pintarLista();
  }

  function pintarLista() {
    let filas = pases.filter((p) => {
      const destino = inscripcion(p.inscripcion_destino_id);
      const origen = inscripcion(p.inscripcion_origen_id);
      return destino && ctx.equiposTemporada.get(destino.equipo_temporada_id)?.temporada_id === temporada.id && (gestionar || [destino, origen].some((i) => i && ctx.equiposTemporada.get(i.equipo_temporada_id)?.equipo_id === equipoDelUsuario(usuario)));
    }).map((p) => {
      const j = ctx.jugadores.get(p.jugador_id);
      return { p, jugador: `${j?.nombre ?? ""} ${j?.apellido ?? ""}`, origen: nombreEquipo(inscripcion(p.inscripcion_origen_id)?.equipo_temporada_id), destino: nombreEquipo(inscripcion(p.inscripcion_destino_id)?.equipo_temporada_id), fecha: p.fecha };
    }).filter((f) => !texto || normalizarBusqueda(`${f.jugador} ${f.origen} ${f.destino}`).includes(normalizarBusqueda(texto)));
    filas = ordenarPor(filas, (f) => f[orden.clave], orden.desc);
    pintar(contenedor.querySelector("[data-lista]"), listaTabla({ etiqueta: "Historial de pases", orden, total: filas.length,
      columnas: [{ clave: "jugador", titulo: "Jugador", principal: true, ordenable: true }, { clave: "origen", titulo: "Origen", ordenable: true }, { clave: "destino", titulo: "Destino", ordenable: true }, { clave: "fecha", titulo: "Fecha", ordenable: true, sinEtiqueta: true }, { clave: "tipo", titulo: "Período", sinEtiqueta: true }, { clave: "estado", titulo: "Estado", fin: true }, ...(gestionar ? [{ clave: "acciones", titulo: "Detalle", sinEtiqueta: true }] : [])],
      filas: filas.slice(0, mostrar).map((f) => ({ id: f.p.id, href: `#/jugadores/${f.p.jugador_id}`, atenuada: !!f.p.anulacion, celdas: { ...f, fecha: formatearFecha(f.fecha), tipo: f.p.tipo === "dia-de-pases" ? "Día de pases" : "Entre temporadas", estado: estado(f.p.anulacion ? "anulada" : "cumplida", f.p.anulacion ? "Pase anulado" : "Pase registrado"), acciones: boton({ texto: "Ver detalle", variante: "fantasma", accion: "detalle", valor: f.p.id }) } })),
      vacio: vacio({ icono: "pase", titulo: "No hay pases para esta consulta", texto: "Los pases de tu equipo aparecen acá, incluidos los anulados." }),
    }));
  }

  function abrirNuevo() {
    if (!destinos().length || (!gestionar && !periodoDePases(temporada, hoy).abierto)) return;
    const { dialogo, cerrar } = abrirDialogo({ titulo: gestionar ? "Registrar pase" : "Solicitar pase", contenido: html`<section class="f-pases"><form class="ui-dialogo__form">
      ${gestionar ? campo({ id: "pase-fecha", etiqueta: "Fecha del pase", ayuda: "Debe ser anterior al inicio de la temporada o coincidir con el día de pases.", control: html`<input class="ui-campo__control" id="pase-fecha" name="fecha" value="${formatearFecha(hoy)}" required>` }) : html`<p>Fecha: ${formatearFecha(hoy)}</p>`}
      ${campo({ id: "pase-busqueda", etiqueta: "Buscar jugador por nombre o número", control: html`<input class="ui-campo__control" id="pase-busqueda" type="search" autocomplete="off">` })}
      ${campo({ id: "pase-jugador", etiqueta: "Jugador", ayuda: "Escribí para buscar. Se muestran hasta 25 coincidencias.", control: html`<select class="ui-campo__control" id="pase-jugador" name="jugador" required><option value="">Buscá un jugador arriba</option></select>` })}
      ${campo({ id: "pase-destino", etiqueta: "Equipo de destino", control: html`<select class="ui-campo__control" id="pase-destino" name="destino" required>${destinos().map((et) => html`<option value="${et.id}">${nombreEquipo(et.id)}</option>`)}</select>` })}
      <div data-periodo>${segunPeriodo(hoy)}</div>
      <p data-error role="alert"></p><div class="ui-dialogo__acciones">${boton({ texto: "Cancelar", accion: "cerrar-dialogo" })}${boton({ texto: gestionar ? "Registrar pase" : "Solicitar pase", variante: "primario", tipo: "submit" })}</div>
    </form></section>` });
    const form = dialogo.querySelector("form");
    form.addEventListener("input", (evento) => {
      if (evento.target.id === "pase-fecha") pintar(form.querySelector("[data-periodo]"), segunPeriodo(parsearFecha(evento.target.value)));
      if (evento.target.id !== "pase-busqueda") return;
      const q = normalizarBusqueda(evento.target.value);
      const coincidencias = q ? [...ctx.jugadores.values()].filter((j) => normalizarBusqueda(`${j.nombre} ${j.apellido}`).includes(q) || ctx.inscripciones.some((i) => i.jugador_id === j.id && String(i.numero_lbf) === q)).slice(0, 25) : [];
      pintar(form.elements.namedItem("jugador"), html`<option value="">${coincidencias.length ? "Elegí un jugador" : "No hay coincidencias"}</option>${coincidencias.map((j) => html`<option value="${j.id}">${j.nombre} ${j.apellido}</option>`)}`);
    });
    let guardando = false;
    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (guardando) return;
      const d = new FormData(form), error = form.querySelector("[data-error]");
      const fecha = gestionar ? parsearFecha(String(d.get("fecha"))) : hoy;
      if (!fecha) { error.textContent = "Revisá la fecha. Usá por ejemplo 1/8/2026."; return; }
      const destino = destinos().find((et) => et.id === d.get("destino"));
      if (!destino) return;
      guardando = true;
      form.querySelector('[type="submit"]').disabled = true;
      try {
        const montoDe = (nombre) => (d.has(nombre) ? (parsearMonto(String(d.get(nombre))) ?? Number.NaN) : undefined);
        const montos = gestionar ? { inscripcion: montoDe("monto_inscripcion"), pase: montoDe("monto_pase") } : undefined;
        const resultado = await hacerPase({ jugador_id: String(d.get("jugador")), equipoDestinoId: destino.id, cupo: d.get("cupo") || null, fecha, usuarioId: usuario.id, montos });
        if (!resultado.ok) { error.textContent = resultado.errores.map((e) => e.texto).join(" "); return; }
        cerrar(); await cargar(); pintarLista(); mostrarToast("Pase registrado. Se generó lo que hay que pagar; falta la firma en el nuevo equipo.");
      } catch (e) { error.textContent = e.message; }
      finally { guardando = false; form.querySelector('[type="submit"]').disabled = false; }
    });
  }

  function abrirDetalle(id) {
    if (!gestionar) return;
    const p = pases.find((p) => p.id === id);
    if (!p) return;
    const { dialogo, cerrar } = abrirDialogo({ titulo: "Detalle del pase", contenido: html`<section class="f-pases"><p>${nombreEquipo(inscripcion(p.inscripcion_origen_id)?.equipo_temporada_id)} → ${nombreEquipo(inscripcion(p.inscripcion_destino_id)?.equipo_temporada_id)} · ${formatearFecha(p.fecha)}</p>
      ${p.anulacion ? alerta({ tono: "info", titulo: "Pase anulado", contenido: `${p.anulacion.motivo} · ${formatearFecha(p.anulacion.fecha)} · Responsable: ${p.anulacion.responsable}` }) : html`<details><summary>Anular pase</summary><form class="ui-dialogo__form">${campo({ id: "pase-motivo", etiqueta: "Motivo", control: html`<textarea class="ui-campo__control" id="pase-motivo" name="motivo" required></textarea>` })}${boton({ texto: "Anular pase", tipo: "submit", variante: "peligro" })}<p data-error role="alert"></p></form></details>`}
    </section>` });
    let anulando = false;
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const motivo = String(new FormData(evento.target).get("motivo") ?? "").trim();
      if (!motivo || anulando) return;
      anulando = true;
      try {
        if (!await confirmar({ titulo: "¿Anular el pase?", texto: "Se anulan el pase, la inscripción de destino y sus cargos. Se restaura la inscripción de origen y se conserva el historial.", textoConfirmar: "Anular pase", peligro: true })) return;
        await anularPase(id, { motivo, responsable: usuario.id });
        cerrar(); await cargar(); pintarLista(); mostrarToast("El pase quedó anulado.");
      } catch (e) { dialogo.querySelector("[data-error]").textContent = e.message; }
      finally { anulando = false; }
    });
  }
  contenedor.addEventListener("click", (evento) => {
    const b = evento.target.closest("[data-accion]");
    if (b?.dataset.accion === "nuevo") return abrirNuevo();
    if (b?.dataset.accion === "detalle") return abrirDetalle(b.dataset.valor);
    if (b?.dataset.accion === "mostrar-mas") mostrar += 25;
    else if (b?.dataset.accion === "ordenar") orden = { clave: b.dataset.valor, desc: orden.clave === b.dataset.valor && !orden.desc };
    else return;
    pintarLista();
  });
  contenedor.addEventListener("input", (evento) => { if (evento.target.id === "pases-buscar") { texto = evento.target.value; mostrar = 25; pintarLista(); } });
  contenedor.addEventListener("change", async (evento) => { if (evento.target.name === "temporada") { temporada = temporadas.find((t) => t.id === evento.target.value); mostrar = 25; await cargar(); pintarPagina(); } });
  await cargar(); pintarPagina();
}
