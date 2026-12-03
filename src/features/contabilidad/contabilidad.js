/** Cargos y movimientos del tesorero; el delegado consulta exclusivamente su deuda. */
import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { cargosDeTemporada, listarMovimientos, crearCargo, registrarMovimiento, anularCargo, anularMovimiento } from "../../core/data/contabilidad.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { listarTemporadas, temporadaActual } from "../../core/data/temporadas.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { resumenMovimientos } from "../../core/domain/contabilidad.js";
import { deudaTotal, saldoCargo } from "../../core/domain/deuda.js";
import { formatearFecha, formatearMonto, hoyIso, parsearMonto, parsearFecha } from "../../core/formato.js";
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
  const usuario = usuarioActual();
  const gestionar = puede(usuario, "gestionar:contabilidad");
  const hoy = hoyIso();
  const temporadas = await listarTemporadas();
  let temporada = await temporadaActual(hoy);
  const usuarios = new Map((await listarUsuarios()).map((u) => [u.id, u.nombre]));
  let ctx, cargos, movimientos;
  let vista = "cargos", equipoId = "", texto = "", filtro = "pendientes", mostrar = 25;
  let orden = { clave: "fecha", desc: true };
  const nombreEquipo = (id) => ctx.equipos.get(ctx.equiposTemporada.get(id)?.equipoId)?.nombre ?? "";
  const nombreJugador = (id) => {
    const i = ctx.inscripciones.find((i) => i.id === id);
    const j = i && ctx.jugadores.get(i.jugadorId);
    return j ? `N° ${i.numero} · ${j.nombre} ${j.apellido}` : "Equipo";
  };
  const equipos = () => [...ctx.equiposTemporada.values()].filter((et) => et.temporadaId === temporada.id && puede(usuario, "ver:deuda", { equipoId: et.equipoId })).sort((a, b) => nombreEquipo(a.id).localeCompare(nombreEquipo(b.id), "es"));
  const cargosVisibles = () => cargos.filter((c) => equipos().some((et) => et.id === c.equipoTemporadaId) && (!equipoId || c.equipoTemporadaId === equipoId));
  const campoTexto = (id, etiqueta, valor = "", requerido = true) => campo({ id, etiqueta, control: html`<input class="ui-campo__control" id="${id}" name="${id}" value="${valor}" ${requerido ? "required" : ""}>` });

  async function cargar() {
    [ctx, cargos, movimientos] = await Promise.all([contextoTemporada(temporada.id), cargosDeTemporada(temporada.id), listarMovimientos()]);
  }

  function pintarPagina() {
    pintar(contenedor, html`<section class="l-pagina f-contabilidad">
      <header class="l-pagina__encabezado"><div class="l-pagina__titulos"><h1>${gestionar ? "Contabilidad" : "Deuda de mi equipo"}</h1><p class="l-pagina__subtitulo">${gestionar ? "Cargos, pagos parciales e ingresos y egresos del tesorero." : "Consultá los cargos del equipo y de sus jugadores, con el saldo pendiente."}</p></div>
      ${gestionar ? html`<div class="f-contabilidad__acciones"><div class="f-contabilidad__principal">${boton({ texto: "Registrar movimiento", variante: "primario", accion: "nuevo-movimiento", bloque: true })}</div><details><summary>Más</summary>${boton({ texto: "Crear cargo", accion: "nuevo-cargo" })}</details></div>` : ""}</header>
      <div class="f-contabilidad__filtros">
        ${campo({ id: "cont-temporada", etiqueta: "Temporada de los cargos", control: html`<select class="ui-campo__control" id="cont-temporada" name="temporada">${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.nombre}</option>`)}</select>` })}
        ${gestionar ? campo({ id: "cont-equipo", etiqueta: "Equipo de los cargos", control: html`<select class="ui-campo__control" id="cont-equipo" name="equipo"><option value="">Todos los equipos</option>${equipos().map((et) => html`<option value="${et.id}">${nombreEquipo(et.id)}</option>`)}</select>` }) : ""}
      </div>
      <div data-resumen></div>
      ${gestionar ? html`<div class="f-contabilidad__acciones" aria-label="Vista de contabilidad">${boton({ texto: "Cargos y deudas", accion: "vista", valor: "cargos" })}${boton({ texto: "Movimientos", accion: "vista", valor: "movimientos" })}</div>` : ""}
      <div class="f-contabilidad__filtros">${busquedaLista({ id: "cont-buscar", etiqueta: "Buscar en contabilidad", placeholder: "Buscá por concepto, equipo o jugador" })}
      ${campo({ id: "cont-estado", etiqueta: "Mostrar", control: html`<select class="ui-campo__control" id="cont-estado" name="estado"><option value="pendientes">Cargos pendientes</option><option value="todos">Todo el historial</option><option value="anulados">Anulados</option></select>` })}</div>
      <h2 class="l-pagina__seccion-titulo" data-titulo-lista></h2><div data-lista></div>
    </section>`);
    pintarLista();
  }

  function pintarLista() {
    const visibles = cargosVisibles();
    const deuda = deudaTotal(visibles, movimientos, hoy);
    const balance = resumenMovimientos(movimientos, hoy);
    pintar(contenedor.querySelector("[data-resumen]"), html`${alerta({ tono: deuda > 0 ? "aviso" : "exito", titulo: `Deuda al ${formatearFecha(hoy)}: ${formatearMonto(deuda)}`, contenido: "Incluye cargos del equipo y de sus jugadores. Los pagos actualizan la habilitación desde su fecha." })}
      ${gestionar ? html`<dl class="f-contabilidad__balance"><div><dt>Ingresos</dt><dd>${formatearMonto(balance.ingresos)}</dd></div><div><dt>Egresos</dt><dd>${formatearMonto(balance.egresos)}</dd></div><div><dt>Saldo de caja (todas las temporadas)</dt><dd>${formatearMonto(balance.saldo)}</dd></div></dl>` : ""}`);
    contenedor.querySelector('#cont-estado option[value="pendientes"]').textContent = vista === "cargos" ? "Cargos pendientes" : "Movimientos vigentes";
    contenedor.querySelector("[data-titulo-lista]").textContent = vista === "cargos" ? "Cargos y deudas" : "Movimientos de todas las temporadas";
    let filas = (vista === "cargos" ? visibles : movimientos).map((r) => {
      const saldo = vista === "cargos" ? saldoCargo(r, movimientos, hoy) : 0;
      return { ...r, registro: r, saldo, equipo: vista === "cargos" ? nombreEquipo(r.equipoTemporadaId) : "", jugador: vista === "cargos" ? nombreJugador(r.inscripcionId) : "", estado: r.anulacion ? "Anulado" : vista === "cargos" ? (saldo > 0 ? "Pendiente" : r.fecha > hoy ? "Futuro" : "Pagado") : "Registrado" };
    }).filter((r) => (filtro === "todos" || (filtro === "anulados" ? !!r.anulacion : vista === "cargos" ? r.saldo > 0 : !r.anulacion)) && (!texto || normalizarBusqueda(`${r.concepto} ${r.equipo} ${r.jugador} ${r.rubro ?? ""} ${r.comprobante ?? ""}`).includes(normalizarBusqueda(texto))));
    filas = ordenarPor(filas, (r) => r[orden.clave] ?? "", orden.desc);
    const columnas = vista === "cargos"
      ? [{ clave: "concepto", titulo: "Cargo", principal: true, ordenable: true }, { clave: "equipo", titulo: "Equipo", ordenable: true }, { clave: "jugador", titulo: "Corresponde a", ordenable: true }, { clave: "fecha", titulo: "Fecha", ordenable: true }, { clave: "monto", titulo: "Monto", numerica: true, ordenable: true }, { clave: "saldo", titulo: "Saldo", numerica: true, ordenable: true }, { clave: "estado", titulo: "Estado", ordenable: true }, { clave: "acciones", titulo: "Detalle" }]
      : [{ clave: "concepto", titulo: "Concepto", principal: true, ordenable: true }, { clave: "tipo", titulo: "Tipo", ordenable: true }, { clave: "fecha", titulo: "Fecha", ordenable: true }, { clave: "rubro", titulo: "Rubro", ordenable: true }, { clave: "monto", titulo: "Monto", numerica: true, ordenable: true }, { clave: "estado", titulo: "Estado", ordenable: true }, { clave: "acciones", titulo: "Detalle" }];
    pintar(contenedor.querySelector("[data-lista]"), listaTabla({ etiqueta: vista === "cargos" ? "Cargos" : "Movimientos", columnas, orden, total: filas.length, filas: filas.slice(0, mostrar).map((r) => ({ id: r.id, atenuada: !!r.anulacion, celdas: { ...r, fecha: formatearFecha(r.fecha), monto: formatearMonto(r.monto), saldo: formatearMonto(r.saldo), tipo: r.tipo === "egreso" ? "Egreso" : "Ingreso", estado: estado(r.anulacion ? "anulada" : r.saldo > 0 ? "deuda" : "cumplida", r.estado), acciones: boton({ texto: "Ver detalle", accion: "detalle", valor: r.id }) } })), vacio: vacio({ icono: "dinero", titulo: "No hay registros para estos filtros", texto: "Probá con todo el historial o cambiá la búsqueda." }) }));
  }

  function abrirRegistro(tipo, cargo = null) {
    if (!gestionar) return;
    const esCargo = tipo === "cargo";
    const contenido = html`<section class="f-contabilidad"><form class="ui-dialogo__form">
      ${cargo ? alerta({ tono: "info", titulo: `${cargo.concepto} · ${nombreEquipo(cargo.equipoTemporadaId)}`, contenido: `Saldo: ${formatearMonto(saldoCargo(cargo, movimientos, hoy))}. Podés registrar un pago parcial.` }) : ""}
      <fieldset class="f-contabilidad__grupo"><legend>Datos del ${esCargo ? "cargo" : "movimiento"}</legend>
      ${!esCargo ? campo({ id: "tipo", etiqueta: "Tipo", control: html`<select class="ui-campo__control" id="tipo" name="tipo" ${cargo ? "disabled" : ""}><option value="ingreso">Ingreso</option><option value="egreso">Egreso</option></select>` }) : ""}
      ${campoTexto("concepto", "Concepto", cargo ? `Pago de ${cargo.concepto}` : "")}
      ${campo({ id: "monto", etiqueta: "Monto en pesos", control: inputMonto({ id: "monto", valor: cargo ? String(saldoCargo(cargo, movimientos, hoy)).replace(".", ",") : "" }) })}
      ${campoTexto("fecha", "Fecha", formatearFecha(hoy))}
      </fieldset>
      ${esCargo ? html`<fieldset class="f-contabilidad__grupo"><legend>A quién corresponde</legend>
        ${campo({ id: "equipo", etiqueta: "Equipo", control: html`<select class="ui-campo__control" id="equipo" name="equipo" required><option value="">Elegí un equipo</option>${equipos().map((et) => html`<option value="${et.id}">${nombreEquipo(et.id)}</option>`)}</select>` })}
        ${campo({ id: "inscripcion", etiqueta: "Jugador (opcional)", control: html`<select class="ui-campo__control" id="inscripcion" name="inscripcion"><option value="">Cargo del equipo</option></select>` })}
      </fieldset>` : html`<fieldset class="f-contabilidad__grupo"><legend>Clasificación y comprobante</legend>
        ${campoTexto("rubro", "Rubro", cargo ? "Cobros de cargos" : "")}${campoTexto("subrubro", "Subrubro (opcional)", "", false)}${campoTexto("comprobante", "Número de comprobante (opcional)", "", false)}
        ${campo({ id: "observaciones", etiqueta: "Observaciones (opcional)", control: html`<textarea class="ui-campo__control" id="observaciones" name="observaciones" rows="2"></textarea>` })}
      </fieldset>`}
      <p data-error role="alert"></p><div class="ui-dialogo__acciones">${boton({ texto: "Cancelar", accion: "cerrar-dialogo" })}${boton({ texto: esCargo ? "Guardar cargo" : "Guardar movimiento", tipo: "submit", variante: "primario" })}</div>
    </form></section>`;
    const { dialogo, cerrar } = abrirDialogo({ titulo: esCargo ? "Crear cargo" : cargo ? "Registrar pago del cargo" : "Registrar movimiento", contenido });
    const form = dialogo.querySelector("form");
    form.addEventListener("change", (evento) => {
      if (evento.target.name !== "equipo") return;
      pintar(form.elements.namedItem("inscripcion"), html`<option value="">Cargo del equipo</option>${ctx.inscripciones.filter((i) => i.equipoTemporadaId === evento.target.value && !i.anulacion && !i.baja).map((i) => html`<option value="${i.id}">${nombreJugador(i.id)}</option>`)}`);
    });
    let guardando = false;
    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (guardando) return;
      const d = new FormData(form), valor = (n) => String(d.get(n) ?? "").trim();
      const monto = parsearMonto(valor("monto")), fecha = parsearFecha(valor("fecha"));
      const error = form.querySelector("[data-error]");
      if (!monto || monto <= 0 || !fecha) { error.textContent = "Revisá el monto y la fecha. Usá por ejemplo $ 1.500 y 1/12/2026."; return; }
      guardando = true;
      form.querySelector('[type="submit"]').disabled = true;
      try {
        if (esCargo) await crearCargo({ temporadaId: temporada.id, concepto: valor("concepto"), monto, equipoTemporadaId: valor("equipo"), inscripcionId: valor("inscripcion") || null, origen: "manual", origenId: null, fecha });
        else await registrarMovimiento({ tipo: cargo ? "ingreso" : valor("tipo"), fecha, monto, concepto: valor("concepto"), rubro: valor("rubro"), subrubro: valor("subrubro"), comprobante: valor("comprobante"), observaciones: valor("observaciones"), responsable: usuario.id, cargoId: cargo?.id ?? null });
        cerrar(); await cargar(); pintarLista(); mostrarToast(esCargo ? "Cargo guardado." : "Movimiento guardado. La habilitación ya está actualizada.");
      } catch (e) { error.textContent = e.message; }
      finally { guardando = false; form.querySelector('[type="submit"]').disabled = false; }
    });
  }

  function abrirDetalle(id) {
    const esCargo = vista === "cargos";
    const r = (esCargo ? cargosVisibles() : movimientos).find((r) => r.id === id);
    if (!r || (!gestionar && !esCargo)) return;
    const relacionados = esCargo ? movimientos.filter((m) => m.cargoId === r.id) : [];
    const dato = (titulo, valor) => html`<div><dt>${titulo}</dt><dd>${valor || "—"}</dd></div>`;
    const { dialogo, cerrar } = abrirDialogo({ titulo: r.concepto, contenido: html`<section class="f-contabilidad">
      <dl class="f-contabilidad__datos">${dato("Fecha", formatearFecha(r.fecha))}${dato("Monto", formatearMonto(r.monto))}
      ${esCargo ? html`${dato("Equipo", nombreEquipo(r.equipoTemporadaId))}${dato("Corresponde a", nombreJugador(r.inscripcionId))}${dato("Saldo", formatearMonto(saldoCargo(r, movimientos, hoy)))}` : html`${dato("Tipo", r.tipo === "ingreso" ? "Ingreso" : "Egreso")}${dato("Responsable", usuarios.get(r.responsable))}${dato("Rubro", r.rubro)}${dato("Subrubro", r.subrubro)}${dato("Comprobante", r.comprobante)}${dato("Observaciones", r.observaciones)}`}</dl>
      ${r.anulacion ? alerta({ tono: "info", titulo: "Registro anulado", contenido: `${r.anulacion.motivo} · ${formatearFecha(r.anulacion.fecha)} · ${usuarios.get(r.anulacion.responsable) ?? r.anulacion.responsable}` }) : ""}
      ${gestionar && esCargo && !r.anulacion && saldoCargo(r, movimientos, hoy) > 0 ? boton({ texto: "Registrar pago", accion: "pagar" }) : ""}
      ${esCargo && relacionados.length ? html`<h3>Historial de pagos</h3><ul class="f-contabilidad__historial">${relacionados.map((m) => html`<li>${formatearFecha(m.fecha)} · ${formatearMonto(m.monto)} ${m.anulacion ? estado("anulada", "Pago anulado") : estado("cumplida", "Pago registrado")}${gestionar ? html` · Comprobante: ${m.comprobante || "Sin comprobante"}` : ""}</li>`)}</ul>` : ""}
      ${gestionar && !r.anulacion ? html`<details><summary>Anular ${esCargo ? "cargo" : "movimiento"}</summary><form class="ui-dialogo__form">${campo({ id: "anular-motivo", etiqueta: "Motivo de la anulación", control: html`<textarea class="ui-campo__control" id="anular-motivo" name="motivo" required></textarea>` })}${boton({ texto: "Anular registro", tipo: "submit", variante: "peligro" })}<p data-error role="alert"></p></form></details>` : ""}
    </section>` });
    dialogo.addEventListener("click", (evento) => { if (evento.target.closest('[data-accion="pagar"]')) { cerrar(); abrirRegistro("movimiento", r); } });
    let anulando = false;
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const motivo = String(new FormData(evento.target).get("motivo") ?? "").trim();
      if (!motivo || anulando) return;
      anulando = true;
      try {
        if (!await confirmar({ titulo: "¿Anular este registro?", texto: "Se conserva con motivo, responsable y fecha. Si anulás un pago, su cargo vuelve a tener saldo.", textoConfirmar: "Anular registro", peligro: true })) return;
        await (esCargo ? anularCargo : anularMovimiento)(r.id, { motivo, responsable: usuario.id });
        cerrar(); await cargar(); pintarLista(); mostrarToast("El registro quedó anulado y se conserva en el historial.");
      } catch (e) { dialogo.querySelector("[data-error]").textContent = e.message; }
      finally { anulando = false; }
    });
  }

  contenedor.addEventListener("click", (evento) => {
    const b = evento.target.closest("[data-accion]");
    if (!b) return;
    if (b.dataset.accion === "nuevo-movimiento") return abrirRegistro("movimiento");
    if (b.dataset.accion === "nuevo-cargo") return abrirRegistro("cargo");
    if (b.dataset.accion === "detalle") return abrirDetalle(b.dataset.valor);
    if (b.dataset.accion === "vista" && gestionar) { vista = b.dataset.valor; mostrar = 25; }
    else if (b.dataset.accion === "mostrar-mas") mostrar += 25;
    else if (b.dataset.accion === "ordenar") orden = { clave: b.dataset.valor, desc: orden.clave === b.dataset.valor && !orden.desc };
    else return;
    pintarLista();
  });
  contenedor.addEventListener("input", (evento) => { if (evento.target.id === "cont-buscar") { texto = evento.target.value; mostrar = 25; pintarLista(); } });
  contenedor.addEventListener("change", async (evento) => {
    const el = evento.target;
    if (el.name === "temporada") { temporada = temporadas.find((t) => t.id === el.value); equipoId = ""; texto = ""; filtro = "pendientes"; mostrar = 25; await cargar(); pintarPagina(); }
    else if (el.name === "equipo") { equipoId = el.value; mostrar = 25; pintarLista(); }
    else if (el.name === "estado") { filtro = el.value; mostrar = 25; pintarLista(); }
  });
  await cargar();
  pintarPagina();
}
