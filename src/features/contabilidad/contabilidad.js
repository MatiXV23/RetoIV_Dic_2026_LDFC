/**
 * Pagos (solo cuerpo neutral): los cobros y pagos de la liga, nada más.
 * - Cobro (ingreso): flecha verde hacia arriba. Si corresponde a algo que un equipo debe (inscripción,
 *   multa…), se elige y queda asociado: así se actualiza la habilitación.
 * - Pago (egreso): flecha roja hacia abajo.
 * Lo que se debe (cargos) se genera solo: inscripciones, pases y multas. Nada se borra: se anula.
 */

import { usuarioActual } from "../../core/auth/sesion.js";
import { anularMovimiento, cargosDeTemporada, listarMovimientos, registrarMovimiento } from "../../core/data/contabilidad.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { resumenMovimientos } from "../../core/domain/contabilidad.js";
import { saldoCargo } from "../../core/domain/deuda.js";
import { formatearFecha, formatearMonto, hoyIso, parsearFecha, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { icono } from "../../shared/ui/icono.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Movimiento} Movimiento */
/** @typedef {import('../../core/domain/modelos.js').Cargo} Cargo */

const POR_PAGINA = 25;
const TIPOS = { ingreso: "Cobro", egreso: "Pago" };

/** @param {HTMLElement} contenedor @param {Record<string, string>} _params */
export async function render(contenedor, _params) {
  pintar(contenedor, skeleton());
  const usuario = usuarioActual();
  if (!usuario) return;
  const hoy = hoyIso();
  const temporada = await temporadaActual(hoy);
  const usuarios = new Map((await listarUsuarios()).map((u) => [u.id, u.nombre]));

  /** @type {Awaited<ReturnType<typeof contextoTemporada>>} */ let ctx;
  /** @type {Cargo[]} */ let cargos = [];
  /** @type {Movimiento[]} */ let movimientos = [];
  const filtros = { tipo: "todos", texto: "", orden: { clave: "fecha", desc: true }, mostrar: POR_PAGINA };

  async function cargar() {
    [ctx, cargos, movimientos] = await Promise.all([contextoTemporada(temporada.id), cargosDeTemporada(temporada.id), listarMovimientos()]);
  }

  const nombreEquipo = (/** @type {string} */ etId) => ctx.equipos.get(ctx.equiposTemporada.get(etId)?.equipoId ?? "")?.nombre ?? "";
  const equiposOrdenados = () =>
    [...ctx.equiposTemporada.values()]
      .filter((et) => et.temporadaId === temporada.id)
      .sort((a, b) => nombreEquipo(a.id).localeCompare(nombreEquipo(b.id), "es"));

  /** Lo que se le puede cobrar a un equipo: lo que deben el equipo y sus jugadores. */
  function pendientesDe(/** @type {string} */ etId) {
    return cargos
      .filter((c) => c.equipoTemporadaId === etId && !c.anulacion && c.fecha <= hoy)
      .map((cargo) => ({ cargo, saldo: saldoCargo(cargo, movimientos, "9999-12-31") }))
      .filter((x) => x.saldo > 0)
      .map((x) => {
        const ins = x.cargo.inscripcionId ? ctx.inscripciones.find((i) => i.id === x.cargo.inscripcionId) : null;
        const j = ins ? ctx.jugadores.get(ins.jugadorId) : null;
        return { ...x, detalle: ins && j ? `${x.cargo.concepto} de ${j.nombre} ${j.apellido} (N° ${ins.numero})` : x.cargo.concepto };
      });
  }

  /** @param {Movimiento} m */
  const celdaTipo = (m) =>
    html`<span class="f-contabilidad__tipo f-contabilidad__tipo--${m.tipo}">${icono(m.tipo === "ingreso" ? "flecha-arriba" : "flecha-abajo")}<span>${TIPOS[m.tipo]}</span></span>`;

  /** @param {Movimiento} m */
  const celdaMonto = (m) =>
    html`<span class="f-contabilidad__monto f-contabilidad__monto--${m.tipo}">${m.tipo === "ingreso" ? "+" : "−"} ${formatearMonto(m.monto)}</span>`;

  function pintarPagina() {
    const balance = resumenMovimientos(movimientos, hoy);
    pintar(
      contenedor,
      html`<section class="l-pagina f-contabilidad">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Pagos</h1>
            <p class="l-pagina__subtitulo">Cobros y pagos de la liga.</p>
          </div>
          <div class="f-contabilidad__acciones">
            ${boton({ texto: "Registrar pago", icono: "flecha-abajo", accion: "nuevo", valor: "egreso" })}
            ${boton({ texto: "Registrar cobro", variante: "primario", icono: "flecha-arriba", accion: "nuevo", valor: "ingreso" })}
          </div>
        </header>

        <dl class="f-contabilidad__balance">
          <div><dt>Cobros</dt><dd class="f-contabilidad__monto--ingreso">${formatearMonto(balance.ingresos)}</dd></div>
          <div><dt>Pagos</dt><dd class="f-contabilidad__monto--egreso">${formatearMonto(balance.egresos)}</dd></div>
          <div><dt>Saldo de caja</dt><dd>${formatearMonto(balance.saldo)}</dd></div>
        </dl>

        <div class="f-contabilidad__filtros">
          ${busquedaLista({ id: "cont-buscar", etiqueta: "Buscar", placeholder: "Buscá por concepto", valor: filtros.texto })}
          <div class="f-contabilidad__chips" role="group" aria-label="Qué mostrar">
            ${[["todos", "Todos"], ["ingreso", "Cobros"], ["egreso", "Pagos"], ["anulados", "Anulados"]].map(
              ([valor, texto]) => html`<button class="f-contabilidad__chip" type="button" data-accion="filtrar" data-valor="${valor}" aria-pressed="${String(filtros.tipo === valor)}">${texto}</button>`,
            )}
          </div>
        </div>

        <div data-lista></div>
      </section>`,
    );
    pintarLista();
  }

  function pintarLista() {
    const lugar = contenedor.querySelector("[data-lista]");
    if (!lugar) return;
    const texto = normalizarBusqueda(filtros.texto);
    let lista = movimientos.filter((m) => {
      if (filtros.tipo === "anulados" ? !m.anulacion : !!m.anulacion) return false;
      if ((filtros.tipo === "ingreso" || filtros.tipo === "egreso") && m.tipo !== filtros.tipo) return false;
      return !texto || normalizarBusqueda(m.concepto).includes(texto);
    });
    /** @type {Record<string, (m: Movimiento) => string | number>} */
    const valores = {
      fecha: (m) => m.fecha,
      concepto: (m) => m.concepto,
      monto: (m) => (m.tipo === "ingreso" ? m.monto : -m.monto),
      tipo: (m) => m.tipo,
    };
    lista = ordenarPor(lista, valores[filtros.orden.clave] ?? valores.fecha, filtros.orden.desc);

    pintar(
      lugar,
      listaTabla({
        etiqueta: "Cobros y pagos",
        orden: filtros.orden,
        total: lista.length,
        columnas: [
          { clave: "tipo", titulo: "Tipo", ordenable: true },
          { clave: "concepto", titulo: "Concepto", principal: true, ordenable: true },
          { clave: "fecha", titulo: "Fecha", ordenable: true },
          { clave: "monto", titulo: "Monto", numerica: true, ordenable: true },
        ],
        filas: lista.slice(0, filtros.mostrar).map((m) => ({
          id: m.id,
          atenuada: !!m.anulacion,
          celdas: {
            tipo: celdaTipo(m),
            concepto: html`<button class="f-contabilidad__concepto" type="button" data-accion="detalle" data-valor="${m.id}">${m.concepto}</button>`,
            fecha: formatearFecha(m.fecha),
            monto: celdaMonto(m),
          },
        })),
        vacio: vacio({ icono: "dinero", titulo: "No hay movimientos con esos filtros", texto: "Probá con otro filtro o borrá la búsqueda." }),
      }),
    );
  }

  /** @param {'ingreso' | 'egreso'} tipo */
  function abrirRegistro(tipo) {
    const esCobro = tipo === "ingreso";
    const contenido = html`<form class="ui-dialogo__form" novalidate>
      ${esCobro
        ? campo({
            id: "mov-equipo",
            etiqueta: "Equipo (opcional)",
            ayuda: "Si el equipo paga algo que debe, elegilo: así se actualiza la habilitación.",
            control: html`<select class="ui-campo__control" id="mov-equipo" name="equipo">
              <option value="">Ninguno</option>
              ${equiposOrdenados().map((et) => html`<option value="${et.id}">${nombreEquipo(et.id)}</option>`)}
            </select>`,
          })
        : ""}
      ${esCobro
        ? html`<div data-region="cargo" hidden>
            ${campo({
              id: "mov-cargo",
              etiqueta: "Qué paga",
              control: html`<select class="ui-campo__control" id="mov-cargo" name="cargo"></select>`,
            })}
          </div>`
        : ""}
      ${campo({
        id: "mov-concepto",
        etiqueta: "Concepto",
        control: html`<input class="ui-campo__control" id="mov-concepto" name="concepto" required autocomplete="off"
          placeholder="${esCobro ? "Por ejemplo: Entradas del sábado" : "Por ejemplo: Pago a los árbitros"}">`,
      })}
      ${campo({ id: "mov-monto", etiqueta: "Monto", control: inputMonto({ id: "mov-monto" }) })}
      ${campo({
        id: "mov-fecha",
        etiqueta: "Fecha",
        control: html`<input class="ui-campo__control" id="mov-fecha" name="fecha" value="${formatearFecha(hoy)}" required inputmode="numeric">`,
      })}
      <p class="f-contabilidad__error" data-error role="alert"></p>
      <div class="ui-dialogo__acciones">
        ${boton({ texto: "Cancelar", accion: "cerrar-dialogo" })}
        ${boton({ texto: esCobro ? "Guardar cobro" : "Guardar pago", tipo: "submit", variante: "primario" })}
      </div>
    </form>`;
    const { dialogo, cerrar } = abrirDialogo({ titulo: esCobro ? "Registrar cobro" : "Registrar pago", contenido });
    const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
    const el = (/** @type {string} */ n) => /** @type {HTMLInputElement & HTMLSelectElement} */ (form.elements.namedItem(n));
    /** @type {ReturnType<typeof pendientesDe>} */
    let pendientes = [];

    const elegirCargo = () => {
      const elegido = pendientes.find((p) => p.cargo.id === el("cargo").value);
      if (!elegido) return;
      el("concepto").value = elegido.detalle;
      el("monto").value = formatearMonto(elegido.saldo).replace(/^\$\s*/, "");
    };

    form.addEventListener("change", (evento) => {
      const objetivo = /** @type {HTMLSelectElement} */ (evento.target);
      if (objetivo.name === "equipo") {
        pendientes = objetivo.value ? pendientesDe(objetivo.value) : [];
        /** @type {HTMLElement} */ (form.querySelector('[data-region="cargo"]')).hidden = !objetivo.value;
        pintar(
          el("cargo"),
          html`${pendientes.map((p) => html`<option value="${p.cargo.id}">${p.detalle}: debe ${formatearMonto(p.saldo)}</option>`)}
            <option value="">Otro concepto</option>`,
        );
        elegirCargo();
      }
      if (objetivo.name === "cargo") elegirCargo();
    });

    let guardando = false;
    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (guardando) return;
      const d = new FormData(form);
      const valor = (/** @type {string} */ n) => String(d.get(n) ?? "").trim();
      const monto = parsearMonto(valor("monto"));
      const fecha = parsearFecha(valor("fecha"));
      const error = /** @type {HTMLElement} */ (form.querySelector("[data-error]"));
      if (!valor("concepto")) return void (error.textContent = "Escribí el concepto.");
      if (!monto || monto <= 0) return void (error.textContent = "Escribí un monto, por ejemplo 1.500.");
      if (!fecha) return void (error.textContent = "Revisá la fecha. Usá por ejemplo 1/12/2026.");
      guardando = true;
      try {
        await registrarMovimiento({
          tipo,
          fecha,
          monto,
          concepto: valor("concepto"),
          rubro: esCobro ? "Cobros" : "Pagos",
          subrubro: "",
          comprobante: "",
          observaciones: "",
          responsable: usuario.id,
          cargoId: (esCobro && valor("cargo")) || null,
        });
        cerrar();
        await cargar();
        pintarPagina();
        mostrarToast(`Registraste ${esCobro ? "un cobro" : "un pago"} de ${formatearMonto(monto)}.`);
      } catch (e) {
        error.textContent = /** @type {Error} */ (e).message;
      } finally {
        guardando = false;
      }
    });
  }

  /** @param {string} id */
  function abrirDetalle(id) {
    const m = movimientos.find((x) => x.id === id);
    if (!m) return;
    const { dialogo, cerrar } = abrirDialogo({
      titulo: m.concepto,
      contenido: html`<div class="ui-dialogo__form">
        <dl class="f-contabilidad__datos">
          <div><dt>Tipo</dt><dd>${celdaTipo(m)}</dd></div>
          <div><dt>Monto</dt><dd>${celdaMonto(m)}</dd></div>
          <div><dt>Fecha</dt><dd>${formatearFecha(m.fecha)}</dd></div>
          <div><dt>Registró</dt><dd>${usuarios.get(m.responsable) ?? "—"}</dd></div>
        </dl>
        ${m.anulacion
          ? alerta({ tono: "info", titulo: "Anulado", contenido: `${m.anulacion.motivo} · ${formatearFecha(m.anulacion.fecha)} · ${usuarios.get(m.anulacion.responsable) ?? ""}` })
          : html`<details class="f-contabilidad__anular">
              <summary>Anular</summary>
              <form class="ui-dialogo__form" novalidate>
                <p class="l-pagina__subtitulo">No se borra: queda en el historial como anulado.${m.cargoId ? " Lo que se había pagado vuelve a quedar como deuda." : ""}</p>
                ${campo({ id: "anular-motivo", etiqueta: "Motivo", control: html`<textarea class="ui-campo__control" id="anular-motivo" name="motivo" rows="2" required></textarea>` })}
                <div class="ui-dialogo__acciones">${boton({ texto: "Anular", tipo: "submit", variante: "peligro" })}</div>
              </form>
            </details>`}
      </div>`,
    });
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const motivo = String(new FormData(/** @type {HTMLFormElement} */ (evento.target)).get("motivo") ?? "").trim();
      if (!motivo) return;
      const ok = await confirmar({ titulo: "¿Anular este movimiento?", texto: "Se conserva con el motivo, quién lo anuló y la fecha.", textoConfirmar: "Anular", peligro: true });
      if (!ok) return;
      await anularMovimiento(m.id, { motivo, responsable: usuario.id });
      cerrar();
      await cargar();
      pintarPagina();
      mostrarToast("El movimiento quedó anulado.");
    });
  }

  contenedor.addEventListener("click", (evento) => {
    const b = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!b) return;
    const accion = b.getAttribute("data-accion");
    const valor = b.getAttribute("data-valor") ?? "";
    if (accion === "nuevo") return abrirRegistro(/** @type {'ingreso' | 'egreso'} */ (valor));
    if (accion === "detalle") return abrirDetalle(valor);
    if (accion === "filtrar") {
      filtros.tipo = valor;
      contenedor.querySelectorAll(".f-contabilidad__chip").forEach((c) => c.setAttribute("aria-pressed", String(c.getAttribute("data-valor") === valor)));
    } else if (accion === "mostrar-mas") filtros.mostrar += POR_PAGINA;
    else if (accion === "ordenar") filtros.orden = { clave: valor, desc: filtros.orden.clave === valor ? !filtros.orden.desc : valor === "fecha" };
    else return;
    if (accion !== "mostrar-mas") filtros.mostrar = POR_PAGINA;
    pintarLista();
  });

  contenedor.addEventListener("input", (evento) => {
    const objetivo = /** @type {HTMLInputElement} */ (evento.target);
    if (objetivo.id !== "cont-buscar") return;
    filtros.texto = objetivo.value;
    filtros.mostrar = POR_PAGINA;
    pintarLista();
  });

  await cargar();
  pintarPagina();
}
