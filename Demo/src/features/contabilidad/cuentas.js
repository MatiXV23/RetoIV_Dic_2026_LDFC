/**
 * Cuentas (solo delegados): lo que debe y lo que pagó su equipo (PAG-06), y el resumen de la caja de la liga por
 * rubro (PAG-07). Se entra desde "Mi equipo", así el menú del delegado no crece.
 * El delegado ve los totales de la liga, no el detalle de cada asiento ni qué pagó cada equipo. TODO(C-21)
 */

import { equipoDelUsuario } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { cuentasDeEquipo, resumenDeLaLiga } from "../../core/data/contabilidad.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { deudaTotal, montoCancelado, saldoCargo, saldoEnPesos } from "../../core/domain/deuda.js";
import { formatearFecha, formatearImporte, formatearMonto, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { campo } from "../../shared/ui/campo.js";
import { chips, marcarChip } from "../../shared/ui/chips.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { listaTabla } from "../../shared/ui/lista-tabla.js";
import { segmentos } from "../../shared/ui/segmentos.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Cargo} Cargo */

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** @param {HTMLElement} contenedor @param {Record<string, string>} _params */
export async function render(contenedor, _params) {
  pintar(contenedor, skeleton());
  const usuario = usuarioActual();
  if (!usuario) return;
  const hoy = hoyIso();
  const temporada = await temporadaActual(hoy);
  const ctx = await contextoTemporada(temporada.id);
  const equipoId = equipoDelUsuario(usuario);
  const et = [...ctx.equiposTemporada.values()].find((e) => e.temporada_id === temporada.id && e.equipo_id === equipoId);
  const equipo = et ? ctx.equipos.get(et.equipo_id) : null;
  if (!et || !equipo) {
    pintar(contenedor, vacio({ icono: "dinero", titulo: "Tu equipo no juega esta temporada", texto: "Cuando el cuerpo neutral lo inscriba, vas a ver sus cuentas acá." }));
    return;
  }

  const { cargos, pagos } = await cuentasDeEquipo(et.id);
  const periodos = periodosDe(temporada.inicio, hoy < temporada.fin ? hoy : temporada.fin);
  const vista = { seccion: "equipo", estado: "pendientes", periodo: periodos[0].valor };

  /** El concepto del cargo y, si es de un jugador, de quién. @param {Cargo} cargo */
  function detalleCargo(cargo) {
    const ins = cargo.inscripcion_id ? ctx.inscripciones.find((i) => i.id === cargo.inscripcion_id) : null;
    const j = ins ? ctx.jugadores.get(ins.jugador_id) : null;
    return ins && j ? `${cargo.concepto} de ${j.nombre} ${j.apellido} (N° ${ins.numero_lbf})` : cargo.concepto;
  }

  const filas = cargos
    .filter((c) => !c.anulacion && c.fecha <= hoy)
    .map((cargo) => {
      const pagosDelCargo = pagos.filter((m) => m.cargo_id === cargo.id && !m.anulacion);
      const saldo = saldoCargo({ ...cargo, fecha: "0000-01-01" }, pagosDelCargo, "9999-12-31");
      const ultimoPago = pagosDelCargo.map((m) => m.fecha).sort().at(-1) ?? null;
      return { cargo, saldo, pagosDelCargo, ultimoPago, detalle: detalleCargo(cargo), situacion: saldo > 0 ? "pendientes" : "pagados" };
    })
    .sort((a, b) => b.cargo.fecha.localeCompare(a.cargo.fecha));

  const debeHoy = deudaTotal(cargos.filter((c) => !c.anulacion), pagos, hoy, ctx.cotizaciones);
  const pagado = pagos.filter((m) => !m.anulacion).reduce((s, m) => s + m.monto, 0);
  const pendientes = filas.filter((f) => f.situacion === "pendientes");

  function pintarPagina() {
    pintar(
      contenedor,
      html`<section class="l-pagina f-cuentas">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Cuentas</h1>
            <p class="l-pagina__subtitulo f-cuentas__equipo">${escudo(equipo, { tamano: "sm" })} ${equipo.nombre} · ${temporada.nombre}</p>
          </div>
        </header>

        ${segmentos({
          etiqueta: "Qué cuentas ver",
          accion: "seccion",
          elegido: vista.seccion,
          opciones: [{ valor: "equipo", texto: "Mi equipo" }, { valor: "liga", texto: "La liga" }],
        })}

        <div data-region="seccion"></div>
      </section>`,
    );
    pintarSeccion();
  }

  function pintarSeccion() {
    const region = contenedor.querySelector('[data-region="seccion"]');
    if (!region) return;
    if (vista.seccion === "liga") return void pintarLiga(/** @type {HTMLElement} */ (region));
    pintar(
      region,
      html`<div class="f-cuentas__seccion">
        <dl class="f-cuentas__balance">
          <div><dt>Debe hoy</dt><dd class="${debeHoy > 0 ? "f-cuentas__monto--deuda" : ""}">${formatearMonto(debeHoy)}</dd></div>
          <div><dt>Ya pagó</dt><dd>${formatearMonto(pagado)}</dd></div>
          <div><dt>Cargos pendientes</dt><dd>${pendientes.length}</dd></div>
        </dl>
        ${debeHoy > 0
          ? alerta({ tono: "aviso", titulo: "Lo pendiente cuenta para la habilitación", contenido: "La deuda del equipo frena al equipo, y la de un jugador, a ese jugador. Se paga al cuerpo neutral." })
          : alerta({ tono: "exito", titulo: "Tu equipo no debe nada", contenido: "Ninguna deuda frena la habilitación del equipo ni de sus jugadores." })}
        ${chips({
          etiqueta: "Qué cargos mostrar",
          accion: "estado",
          elegido: vista.estado,
          opciones: [["pendientes", "Pendientes"], ["pagados", "Pagados"], ["todos", "Todos"]].map(([valor, texto]) => ({ valor, texto })),
        })}
        <div data-region="cargos"></div>
      </div>`,
    );
    pintarCargos();
  }

  function pintarCargos() {
    const region = contenedor.querySelector('[data-region="cargos"]');
    if (!region) return;
    const lista = filas.filter((f) => vista.estado === "todos" || f.situacion === vista.estado);
    pintar(
      region,
      listaTabla({
        etiqueta: "Cargos del equipo y de sus jugadores",
        columnas: [
          { clave: "concepto", titulo: "Concepto", principal: true },
          { clave: "fecha", titulo: "Desde", soloDesktop: true },
          { clave: "monto", titulo: "Monto", numerica: true, soloDesktop: true },
          { clave: "pago", titulo: "Pagos" },
          { clave: "estado", titulo: "Debe", numerica: true, fin: true },
        ],
        filas: lista.map((f) => ({
          id: f.cargo.id,
          celdas: {
            concepto: f.detalle,
            fecha: formatearFecha(f.cargo.fecha),
            monto: formatearImporte(f.cargo.monto, f.cargo.unidad),
            pago: f.pagosDelCargo.length
              ? `${formatearMonto(f.pagosDelCargo.reduce((s, m) => s + m.monto, 0))}${f.cargo.unidad !== "UYU" ? ` (${formatearImporte(f.pagosDelCargo.reduce((s, m) => s + montoCancelado(m), 0), f.cargo.unidad)})` : ""} · último ${formatearFecha(/** @type {string} */ (f.ultimoPago))}`
              : "Sin pagos",
            estado: f.saldo > 0
              ? html`<span class="f-cuentas__debe">${estado("deuda", formatearImporte(f.saldo, f.cargo.unidad))}${f.cargo.unidad !== "UYU" ? html`<span class="f-cuentas__hoy">${formatearMonto(saldoEnPesos(f.cargo, f.saldo, ctx.cotizaciones, hoy))} hoy</span>` : ""}</span>`
              : estado("cumplida", "Pagado"),
          },
        })),
        vacio: vacio({
          icono: "dinero",
          titulo: vista.estado === "pendientes" ? "No hay cargos pendientes" : "No hay cargos para mostrar",
          texto: vista.estado === "pendientes" ? "Todo lo que se le cobró al equipo y a sus jugadores está pago." : "Probá con otro filtro.",
        }),
      }),
    );
  }

  /** @param {HTMLElement} region */
  async function pintarLiga(region) {
    const periodo = periodos.find((p) => p.valor === vista.periodo) ?? periodos[0];
    const r = await resumenDeLaLiga(periodo);
    const maximo = Math.max(1, ...r.ingresos.map((x) => x.total), ...r.egresos.map((x) => x.total));
    const grupo = (/** @type {string} */ titulo, /** @type {'ingreso' | 'egreso'} */ tipo, /** @type {{ rubro: string, total: number }[]} */ rubros, /** @type {number} */ total) =>
      html`<section class="f-cuentas__rubros" aria-label="${titulo} por rubro">
        <h2 class="f-cuentas__rubros-titulo">${titulo} <span class="f-cuentas__rubros-total f-cuentas__monto--${tipo}">${formatearMonto(total)}</span></h2>
        ${rubros.length
          ? html`<ul class="f-cuentas__lista-rubros" role="list">
              ${rubros.map(
                (x) => html`<li class="f-cuentas__rubro">
                  <span class="f-cuentas__rubro-nombre">${x.rubro}</span>
                  <span class="f-cuentas__rubro-monto">${formatearMonto(x.total)}</span>
                  <progress class="f-cuentas__barra f-cuentas__barra--${tipo}" max="${maximo}" value="${x.total}" aria-label="${x.rubro}: ${formatearMonto(x.total)}"></progress>
                </li>`,
              )}
            </ul>`
          : html`<p class="f-cuentas__sin-datos">No hubo ${tipo === "ingreso" ? "cobros" : "pagos"} en este período.</p>`}
      </section>`;

    pintar(
      region,
      html`<div class="f-cuentas__seccion">
        <div class="f-cuentas__periodo">
          ${campo({
            id: "cuentas-periodo",
            etiqueta: "Período",
            control: html`<select class="ui-campo__control" id="cuentas-periodo" data-control="periodo">
              ${periodos.map((p) => html`<option value="${p.valor}" ${p.valor === periodo.valor ? "selected" : ""}>${p.texto}</option>`)}
            </select>`,
          })}
        </div>
        <dl class="f-cuentas__balance">
          <div><dt>Cobros</dt><dd class="f-cuentas__monto--ingreso">${formatearMonto(r.totalIngresos)}</dd></div>
          <div><dt>Pagos</dt><dd class="f-cuentas__monto--egreso">${formatearMonto(r.totalEgresos)}</dd></div>
          <div><dt>Saldo</dt><dd>${formatearMonto(r.saldo)}</dd></div>
        </dl>
        <div class="f-cuentas__grupos">
          ${grupo("Cobros", "ingreso", r.ingresos, r.totalIngresos)}
          ${grupo("Pagos", "egreso", r.egresos, r.totalEgresos)}
        </div>
        <p class="f-cuentas__nota">Son los totales de la caja de la liga. El detalle de cada cobro y de cada pago lo lleva el cuerpo neutral.</p>
      </div>`,
    );
  }

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo || !contenedor.contains(objetivo)) return;
    const accion = objetivo.getAttribute("data-accion");
    const valor = objetivo.getAttribute("data-valor") ?? "";
    if (accion === "seccion" && valor !== vista.seccion) {
      vista.seccion = valor;
      pintarPagina();
    }
    if (accion === "estado") {
      vista.estado = valor;
      marcarChip(contenedor, valor);
      pintarCargos();
    }
  });

  contenedor.addEventListener("change", (evento) => {
    const control = /** @type {HTMLSelectElement} */ (evento.target);
    if (control.getAttribute("data-control") !== "periodo") return;
    vista.periodo = control.value;
    const region = contenedor.querySelector('[data-region="seccion"]');
    if (region) pintarLiga(/** @type {HTMLElement} */ (region));
  });

  pintarPagina();
}

/**
 * Los períodos para el resumen: toda la temporada y cada mes, del más nuevo al más viejo.
 * @param {string} inicio  ISO
 * @param {string} hasta  ISO
 * @returns {{ valor: string, texto: string, desde: string, hasta: string }[]}
 */
function periodosDe(inicio, hasta) {
  const periodos = [{ valor: "temporada", texto: "Toda la temporada", desde: inicio, hasta }];
  const meses = [];
  for (let [anio, mes] = [Number(inicio.slice(0, 4)), Number(inicio.slice(5, 7))]; `${anio}-${String(mes).padStart(2, "0")}` <= hasta.slice(0, 7); mes === 12 ? ((mes = 1), anio++) : mes++) {
    const clave = `${anio}-${String(mes).padStart(2, "0")}`;
    meses.push({ valor: clave, texto: `${MESES[mes - 1][0].toUpperCase()}${MESES[mes - 1].slice(1)} ${anio}`, desde: `${clave}-01`, hasta: `${clave}-31` });
  }
  return [...periodos, ...meses.reverse()];
}
