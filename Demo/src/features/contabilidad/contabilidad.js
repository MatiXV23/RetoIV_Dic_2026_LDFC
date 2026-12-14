/**
 * Pagos (solo cuerpo neutral): los cobros y pagos de la liga, y lo que deben los equipos.
 * - Cobro (ingreso): flecha verde hacia arriba. Si corresponde a algo que un equipo debe (inscripción,
 *   multa…), se elige y queda asociado: así se actualiza la habilitación.
 * - Pago (egreso): flecha roja hacia abajo.
 * - Cargos: lo que se debe. Casi todos se generan al guardar una inscripción, un pase o un formulario arbitral; el cuerpo
 *   neutral puede cargar uno a mano para un equipo. Desde un cargo pendiente se registra su cobro.
 * Nada se borra: se anula.
 */

import { usuarioActual } from "../../core/auth/sesion.js";
import { anularCargo, anularMovimiento, cargosDeTemporada, crearCargoManual, listarMovimientos, registrarMovimiento } from "../../core/data/contabilidad.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { RUBROS_DE_PAGO, resumenMovimientos, rubroDeCobro } from "../../core/domain/contabilidad.js";
import { montoCancelado, saldoCargo, saldoEnPesos } from "../../core/domain/deuda.js";
import { formatearFecha, formatearImporte, formatearMonto, hoyIso, parsearFecha, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { estado } from "../../shared/ui/estado.js";
import { chips, marcarChip } from "../../shared/ui/chips.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { icono } from "../../shared/ui/icono.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { segmentos } from "../../shared/ui/segmentos.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Movimiento} Movimiento */
/** @typedef {import('../../core/domain/modelos.js').Cargo} Cargo */

const POR_PAGINA = 25;
const TIPOS = { ingreso: "Cobro", egreso: "Pago" };
/** @type {Record<import('../../core/domain/modelos.js').OrigenCargo, string>} */
const ORIGENES = { inscripcion: "Inscripción", pase: "Pase", confirmacion: "Confirmación del equipo", multa: "Multa", manual: "Cargado a mano" };
const UNIDADES = { UYU: "Pesos", UM: "UM", UR: "UR" };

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
  const filtros = { vista: "movimientos", tipo: "todos", estado: "pendientes", texto: "", orden: { clave: "fecha", desc: true }, mostrar: POR_PAGINA };

  async function cargar() {
    [ctx, cargos, movimientos] = await Promise.all([contextoTemporada(temporada.id), cargosDeTemporada(temporada.id), listarMovimientos()]);
  }

  const nombreEquipo = (/** @type {string} */ etId) => ctx.equipos.get(ctx.equiposTemporada.get(etId)?.equipo_id ?? "")?.nombre ?? "";
  const equiposOrdenados = () =>
    [...ctx.equiposTemporada.values()]
      .filter((et) => et.temporada_id === temporada.id)
      .sort((a, b) => nombreEquipo(a.id).localeCompare(nombreEquipo(b.id), "es"));

  /** Lo que se le puede cobrar a un equipo: lo que deben el equipo y sus jugadores. */
  function pendientesDe(/** @type {string} */ etId) {
    return cargos
      .filter((c) => c.equipo_temporada_id === etId && !c.anulacion && c.fecha <= hoy)
      .map((cargo) => ({ cargo, saldo: saldoCargo(cargo, movimientos, "9999-12-31") }))
      .filter((x) => x.saldo > 0)
      // Un cargo en UM o UR se cobra al valor de hoy. TODO(C-14)
      .map((x) => ({ ...x, saldoPesos: saldoEnPesos(x.cargo, x.saldo, ctx.cotizaciones, hoy) }))
      .map((x) => ({ ...x, detalle: detalleCargo(x.cargo) }));
  }

  /** El concepto del cargo y, si es de un jugador, de quién. @param {Cargo} cargo */
  function detalleCargo(cargo) {
    const ins = cargo.inscripcion_id ? ctx.inscripciones.find((i) => i.id === cargo.inscripcion_id) : null;
    const j = ins ? ctx.jugadores.get(ins.jugador_id) : null;
    return ins && j ? `${cargo.concepto} de ${j.nombre} ${j.apellido} (N° ${ins.numero_lbf})` : cargo.concepto;
  }

  /** Lo que queda por pagar de cada cargo (en su unidad) y su estado. */
  function filasCargos() {
    return cargos.map((cargo) => {
      const saldo = cargo.anulacion ? 0 : saldoCargo({ ...cargo, fecha: "0000-01-01" }, movimientos, "9999-12-31");
      const situacion = cargo.anulacion ? "anulados" : saldo > 0 ? "pendientes" : "pagados";
      return { cargo, saldo, situacion, detalle: detalleCargo(cargo), equipo: nombreEquipo(cargo.equipo_temporada_id) };
    });
  }

  /** @param {ReturnType<typeof filasCargos>[number]} x */
  const celdaEstadoCargo = (x) =>
    x.situacion === "anulados" ? estado("anulada", "Anulado") : x.situacion === "pagados" ? estado("cumplida", "Pagado") : estado("deuda", "Pendiente");

  /** @param {Movimiento} m */
  const celdaTipo = (m) =>
    html`<span class="f-contabilidad__tipo f-contabilidad__tipo--${m.tipo}">${icono(m.tipo === "ingreso" ? "flecha-arriba" : "flecha-abajo")}<span>${TIPOS[m.tipo]}</span></span>`;

  /** @param {Movimiento} m */
  const celdaMonto = (m) =>
    html`<span class="f-contabilidad__monto f-contabilidad__monto--${m.tipo}">${m.tipo === "ingreso" ? "+" : "−"} ${formatearMonto(m.monto)}</span>`;

  function pintarPagina() {
    const enCargos = filtros.vista === "cargos";
    pintar(
      contenedor,
      html`<section class="l-pagina f-contabilidad">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Pagos</h1>
            <p class="l-pagina__subtitulo">${enCargos ? "Lo que deben los equipos y sus jugadores." : "Cobros y pagos de la liga."}</p>
          </div>
          <div class="l-pagina__acciones">
            ${enCargos
              ? boton({ texto: "Nuevo cargo", variante: "primario", icono: "dinero", accion: "nuevo-cargo" })
              : html`${boton({ texto: "Registrar pago", icono: "flecha-abajo", accion: "nuevo", valor: "egreso" })}
                ${boton({ texto: "Registrar cobro", variante: "primario", icono: "flecha-arriba", accion: "nuevo", valor: "ingreso" })}`}
          </div>
        </header>

        ${segmentos({
          etiqueta: "Qué ver",
          accion: "vista",
          elegido: filtros.vista,
          opciones: [{ valor: "movimientos", texto: "Movimientos" }, { valor: "cargos", texto: "Cargos" }],
        })}

        ${enCargos ? balanceCargos() : balanceCaja()}

        <div class="f-contabilidad__filtros">
          ${busquedaLista({
            id: "cont-buscar",
            etiqueta: "Buscar",
            placeholder: enCargos ? "Buscá por concepto o equipo" : "Buscá por concepto o rubro",
            valor: filtros.texto,
          })}
          ${enCargos
            ? chips({
                etiqueta: "Qué cargos mostrar",
                accion: "filtrar",
                elegido: filtros.estado,
                opciones: [["pendientes", "Pendientes"], ["pagados", "Pagados"], ["anulados", "Anulados"], ["todos", "Todos"]].map(([valor, texto]) => ({ valor, texto })),
              })
            : chips({
                etiqueta: "Qué mostrar",
                accion: "filtrar",
                elegido: filtros.tipo,
                opciones: [["todos", "Todos"], ["ingreso", "Cobros"], ["egreso", "Pagos"], ["anulados", "Anulados"]].map(([valor, texto]) => ({ valor, texto })),
              })}
        </div>

        <div data-lista></div>
      </section>`,
    );
    pintarLista();
  }

  function balanceCaja() {
    const balance = resumenMovimientos(movimientos, hoy);
    return html`<dl class="f-contabilidad__balance">
      <div><dt>Cobros</dt><dd class="f-contabilidad__monto--ingreso">${formatearMonto(balance.ingresos)}</dd></div>
      <div><dt>Pagos</dt><dd class="f-contabilidad__monto--egreso">${formatearMonto(balance.egresos)}</dd></div>
      <div><dt>Saldo de caja</dt><dd>${formatearMonto(balance.saldo)}</dd></div>
    </dl>`;
  }

  function balanceCargos() {
    const pendientes = filasCargos().filter((x) => x.situacion === "pendientes");
    // Un cargo en UM o UR se suma al valor de hoy. TODO(C-14)
    const porCobrar = pendientes.reduce((total, x) => total + saldoEnPesos(x.cargo, x.saldo, ctx.cotizaciones, hoy), 0);
    const equipos = new Set(pendientes.map((x) => x.cargo.equipo_temporada_id)).size;
    return html`<dl class="f-contabilidad__balance">
      <div><dt>Por cobrar hoy</dt><dd>${formatearMonto(porCobrar)}</dd></div>
      <div><dt>Cargos pendientes</dt><dd>${pendientes.length}</dd></div>
      <div><dt>Equipos con deuda</dt><dd>${equipos}</dd></div>
    </dl>`;
  }

  function pintarLista() {
    if (filtros.vista === "cargos") return pintarCargos();
    const lugar = contenedor.querySelector("[data-lista]");
    if (!lugar) return;
    const texto = normalizarBusqueda(filtros.texto);
    let lista = movimientos.filter((m) => {
      if (filtros.tipo === "anulados" ? !m.anulacion : !!m.anulacion) return false;
      if ((filtros.tipo === "ingreso" || filtros.tipo === "egreso") && m.tipo !== filtros.tipo) return false;
      return !texto || normalizarBusqueda(`${m.concepto} ${m.rubro}`).includes(texto);
    });
    /** @type {Record<string, (m: Movimiento) => string | number>} */
    const valores = {
      fecha: (m) => m.fecha,
      concepto: (m) => m.concepto,
      monto: (m) => (m.tipo === "ingreso" ? m.monto : -m.monto),
      tipo: (m) => m.tipo,
      rubro: (m) => m.rubro,
    };
    lista = ordenarPor(lista, valores[filtros.orden.clave] ?? valores.fecha, filtros.orden.desc);

    pintar(
      lugar,
      listaTabla({
        etiqueta: "Movimientos",
        orden: filtros.orden,
        total: lista.length,
        columnas: [
          { clave: "tipo", titulo: "Tipo", ordenable: true, sinEtiqueta: true },
          { clave: "concepto", titulo: "Concepto", principal: true, ordenable: true },
          { clave: "rubro", titulo: "Rubro", ordenable: true, soloDesktop: true },
          { clave: "fecha", titulo: "Fecha", ordenable: true, sinEtiqueta: true },
          { clave: "monto", titulo: "Monto", numerica: true, ordenable: true, fin: true },
        ],
        filas: lista.slice(0, filtros.mostrar).map((m) => ({
          id: m.id,
          accion: "detalle",
          atenuada: !!m.anulacion,
          celdas: {
            tipo: celdaTipo(m),
            concepto: m.concepto,
            rubro: m.rubro,
            fecha: formatearFecha(m.fecha),
            monto: celdaMonto(m),
          },
        })),
        vacio: vacio({ icono: "dinero", titulo: "No hay movimientos con esos filtros", texto: "Probá con otro filtro o borrá la búsqueda." }),
      }),
    );
  }

  function pintarCargos() {
    const lugar = contenedor.querySelector("[data-lista]");
    if (!lugar) return;
    const texto = normalizarBusqueda(filtros.texto);
    let lista = filasCargos().filter(
      (x) => (filtros.estado === "todos" || x.situacion === filtros.estado) && (!texto || normalizarBusqueda(`${x.detalle} ${x.equipo}`).includes(texto)),
    );
    /** @type {Record<string, (x: ReturnType<typeof filasCargos>[number]) => string | number>} */
    const valores = {
      fecha: (x) => x.cargo.fecha,
      concepto: (x) => x.detalle,
      equipo: (x) => x.equipo,
      saldo: (x) => saldoEnPesos(x.cargo, x.situacion === "pendientes" ? x.saldo : x.cargo.monto, ctx.cotizaciones, hoy),
    };
    lista = ordenarPor(lista, valores[filtros.orden.clave] ?? valores.fecha, filtros.orden.desc);

    pintar(
      lugar,
      listaTabla({
        etiqueta: "Cargos",
        orden: filtros.orden,
        total: lista.length,
        columnas: [
          { clave: "concepto", titulo: "Concepto", principal: true, ordenable: true },
          { clave: "equipo", titulo: "Equipo", ordenable: true },
          { clave: "fecha", titulo: "Fecha", ordenable: true },
          { clave: "estado", titulo: "Estado", sinEtiqueta: true },
          { clave: "saldo", titulo: "Debe", numerica: true, ordenable: true, fin: true },
        ],
        filas: lista.slice(0, filtros.mostrar).map((x) => ({
          id: x.cargo.id,
          accion: "detalle-cargo",
          atenuada: x.situacion === "anulados",
          celdas: {
            concepto: x.detalle,
            equipo: x.equipo,
            fecha: formatearFecha(x.cargo.fecha),
            estado: celdaEstadoCargo(x),
            saldo: html`<span class="f-contabilidad__monto">${x.situacion === "pendientes" ? formatearImporte(x.saldo, x.cargo.unidad) : "—"}</span>`,
          },
        })),
        vacio: vacio({
          icono: "dinero",
          titulo: filtros.estado === "pendientes" && !texto ? "Nadie debe nada" : "No hay cargos con esos filtros",
          texto: filtros.estado === "pendientes" && !texto ? "Cuando un equipo deba algo, aparece acá." : "Probá con otro filtro o borrá la búsqueda.",
        }),
      }),
    );
  }

  function abrirNuevoCargo() {
    const contenido = html`<form class="ui-dialogo__form" novalidate>
      ${campo({
        id: "car-equipo",
        etiqueta: "Equipo",
        control: html`<select class="ui-campo__control" id="car-equipo" name="equipo" required>
          <option value="">Elegí el equipo</option>
          ${equiposOrdenados().map((et) => html`<option value="${et.id}">${nombreEquipo(et.id)}</option>`)}
        </select>`,
      })}
      ${campo({
        id: "car-concepto",
        etiqueta: "Concepto",
        control: html`<input class="ui-campo__control" id="car-concepto" name="concepto" required maxlength="160" autocomplete="off"
          placeholder="Por ejemplo: Arbitraje adeudado de la fecha 5">`,
      })}
      ${campo({
        id: "car-unidad",
        etiqueta: "Unidad",
        ayuda: "En UM o UR se cobra al valor del día del pago.",
        control: html`<select class="ui-campo__control" id="car-unidad" name="unidad" aria-describedby="car-unidad-ayuda">
          ${Object.entries(UNIDADES).map(([valor, texto]) => html`<option value="${valor}">${texto}</option>`)}
        </select>`,
      })}
      ${campo({
        id: "car-monto",
        etiqueta: "Monto",
        control: html`<input class="ui-campo__control" id="car-monto" name="monto" required inputmode="decimal" autocomplete="off" placeholder="Por ejemplo: 1.500">`,
      })}
      ${campo({
        id: "car-fecha",
        etiqueta: "Fecha",
        control: html`<input class="ui-campo__control" id="car-fecha" name="fecha" value="${formatearFecha(hoy)}" required inputmode="numeric">`,
      })}
      <p class="f-contabilidad__error" data-error role="alert"></p>
      <div class="ui-dialogo__acciones">
        ${boton({ texto: "Cancelar", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Guardar cargo", tipo: "submit", variante: "primario" })}
      </div>
    </form>`;
    const { dialogo, cerrar } = abrirDialogo({ titulo: "Nuevo cargo", contenido });
    const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
    const error = /** @type {HTMLElement} */ (form.querySelector("[data-error]"));
    let guardando = false;
    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (guardando) return;
      const d = new FormData(form);
      const valor = (/** @type {string} */ n) => String(d.get(n) ?? "").trim();
      const monto = parsearMonto(valor("monto"));
      const fecha = parsearFecha(valor("fecha"));
      const unidad = /** @type {import('../../core/domain/modelos.js').Unidad} */ (valor("unidad") || "UYU");
      if (!valor("equipo")) return void (error.textContent = "Elegí el equipo que debe.");
      if (!valor("concepto")) return void (error.textContent = "Escribí el concepto.");
      if (!monto || monto <= 0) return void (error.textContent = unidad === "UYU" ? "Escribí un monto, por ejemplo 1.500." : "Escribí un monto, por ejemplo 0,5.");
      if (!fecha) return void (error.textContent = "Revisá la fecha. Usá por ejemplo 1/12/2026.");
      guardando = true;
      try {
        await crearCargoManual({ temporada_id: temporada.id, equipo_temporada_id: valor("equipo"), concepto: valor("concepto"), unidad, monto, fecha });
        cerrar();
        filtros.estado = "pendientes";
        await cargar();
        pintarPagina();
        mostrarToast(`Cargo guardado: ${nombreEquipo(valor("equipo"))} debe ${formatearImporte(monto, unidad)}.`);
      } catch (e) {
        error.textContent = /** @type {Error} */ (e).message;
      } finally {
        guardando = false;
      }
    });
  }

  /** @param {string} id */
  function abrirDetalleCargo(id) {
    const x = filasCargos().find((f) => f.cargo.id === id);
    if (!x) return;
    const { cargo } = x;
    const pagos = movimientos.filter((m) => m.cargo_id === cargo.id && m.tipo === "ingreso" && !m.anulacion);
    // Solo se anulan acá los cargos a mano y sin cobros: los demás se anulan desde su origen (la multa, el pase…).
    const anulable = !cargo.anulacion && cargo.origen === "manual" && !pagos.length;
    const { dialogo, cerrar } = abrirDialogo({
      titulo: x.detalle,
      contenido: html`<div class="ui-dialogo__form">
        <dl class="f-contabilidad__datos">
          <div><dt>Equipo</dt><dd>${x.equipo}</dd></div>
          <div><dt>Estado</dt><dd>${celdaEstadoCargo(x)}</dd></div>
          <div><dt>Monto</dt><dd class="f-contabilidad__monto">${formatearImporte(cargo.monto, cargo.unidad)}</dd></div>
          <div><dt>Debe</dt><dd class="f-contabilidad__monto">${formatearImporte(x.saldo, cargo.unidad)}${cargo.unidad !== "UYU" && x.saldo > 0 ? ` (${formatearMonto(saldoEnPesos(cargo, x.saldo, ctx.cotizaciones, hoy))} hoy)` : ""}</dd></div>
          <div><dt>Fecha</dt><dd>${formatearFecha(cargo.fecha)}</dd></div>
          <div><dt>Origen</dt><dd>${ORIGENES[cargo.origen] ?? "—"}</dd></div>
        </dl>
        ${pagos.length
          ? html`<section aria-label="Cobros de este cargo">
              <h3 class="f-contabilidad__subtitulo">Cobros</h3>
              <ul class="f-contabilidad__cobros" role="list">
                ${pagos.map((m) => html`<li class="f-contabilidad__cobro">
                  <span>${formatearFecha(m.fecha)}</span>
                  <span class="f-contabilidad__monto f-contabilidad__monto--ingreso">+ ${formatearMonto(m.monto)}${cargo.unidad !== "UYU" ? ` (${formatearImporte(montoCancelado(m), cargo.unidad)})` : ""}</span>
                </li>`)}
              </ul>
            </section>`
          : ""}
        ${cargo.anulacion
          ? alerta({ tono: "info", titulo: "Anulado", contenido: `${cargo.anulacion.motivo} · ${formatearFecha(cargo.anulacion.fecha)} · ${usuarios.get(cargo.anulacion.responsable) ?? ""}` })
          : ""}
        ${x.situacion === "pendientes" && cargo.fecha <= hoy
          ? html`<div class="ui-dialogo__acciones">${boton({ texto: "Registrar cobro", variante: "primario", icono: "flecha-arriba", accion: "cobrar-cargo" })}</div>`
          : ""}
        ${anulable
          ? html`<details class="f-contabilidad__anular">
              <summary>Anular cargo</summary>
              <form class="ui-dialogo__form" novalidate>
                <p class="l-pagina__subtitulo">No se borra: queda en el historial como anulado y deja de contar como deuda.</p>
                ${campo({ id: "anular-cargo-motivo", etiqueta: "Motivo", control: html`<textarea class="ui-campo__control" id="anular-cargo-motivo" name="motivo" rows="2" required></textarea>` })}
                <div class="ui-dialogo__acciones">${boton({ texto: "Anular cargo", tipo: "submit", variante: "peligro" })}</div>
              </form>
            </details>`
          : ""}
      </div>`,
    });
    dialogo.addEventListener("click", (evento) => {
      if (!(/** @type {HTMLElement} */ (evento.target).closest('[data-accion="cobrar-cargo"]'))) return;
      cerrar();
      abrirRegistro("ingreso", cargo);
    });
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const motivo = String(new FormData(/** @type {HTMLFormElement} */ (evento.target)).get("motivo") ?? "").trim();
      if (!motivo) return;
      const ok = await confirmar({ titulo: "¿Anular este cargo?", texto: "El equipo deja de deberlo. Se conserva con el motivo, quién lo anuló y la fecha.", textoConfirmar: "Anular cargo", peligro: true });
      if (!ok) return;
      await anularCargo(cargo.id, { motivo, responsable: usuario.id });
      cerrar();
      await cargar();
      pintarPagina();
      mostrarToast("El cargo quedó anulado.");
    });
  }

  /**
   * @param {'ingreso' | 'egreso'} tipo
   * @param {Cargo} [cargoElegido]  para cobrar un cargo desde su detalle
   */
  function abrirRegistro(tipo, cargoElegido) {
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
      ${esCobro
        ? ""
        : campo({
            id: "mov-rubro",
            etiqueta: "Rubro",
            ayuda: "Los delegados ven el total de cada rubro, no el detalle.",
            control: html`<select class="ui-campo__control" id="mov-rubro" name="rubro" required>
              ${RUBROS_DE_PAGO.map((r) => html`<option value="${r}">${r}</option>`)}
            </select>`,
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
      el("monto").value = formatearMonto(elegido.saldoPesos).replace(/^\$\s*/, "");
    };

    form.addEventListener("change", (evento) => {
      const objetivo = /** @type {HTMLSelectElement} */ (evento.target);
      if (objetivo.name === "equipo") {
        pendientes = objetivo.value ? pendientesDe(objetivo.value) : [];
        /** @type {HTMLElement} */ (form.querySelector('[data-region="cargo"]')).hidden = !objetivo.value;
        pintar(
          el("cargo"),
          html`${pendientes.map((p) => html`<option value="${p.cargo.id}">${p.detalle}: debe ${formatearImporte(p.saldo, p.cargo.unidad)}${p.cargo.unidad !== "UYU" ? ` (${formatearMonto(p.saldoPesos)} hoy)` : ""}</option>`)}
            <option value="">Otro concepto</option>`,
        );
        elegirCargo();
      }
      if (objetivo.name === "cargo") elegirCargo();
    });

    if (cargoElegido) {
      el("equipo").value = cargoElegido.equipo_temporada_id;
      el("equipo").dispatchEvent(new Event("change", { bubbles: true }));
      el("cargo").value = cargoElegido.id;
      el("cargo").dispatchEvent(new Event("change", { bubbles: true }));
    }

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
          // Un cobro con cargo toma el rubro del cargo al guardarse.
          rubro: esCobro ? rubroDeCobro(null) : valor("rubro"),
          comprobante: "",
          observaciones: "",
          responsable: usuario.id,
          cargo_id: (esCobro && valor("cargo")) || null,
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
          <div><dt>Rubro</dt><dd>${m.rubro}</dd></div>
          <div><dt>Fecha</dt><dd>${formatearFecha(m.fecha)}</dd></div>
          <div><dt>Registró</dt><dd>${usuarios.get(m.responsable) ?? "—"}</dd></div>
        </dl>
        ${m.anulacion
          ? alerta({ tono: "info", titulo: "Anulado", contenido: `${m.anulacion.motivo} · ${formatearFecha(m.anulacion.fecha)} · ${usuarios.get(m.anulacion.responsable) ?? ""}` })
          : html`<details class="f-contabilidad__anular">
              <summary>Anular</summary>
              <form class="ui-dialogo__form" novalidate>
                <p class="l-pagina__subtitulo">No se borra: queda en el historial como anulado.${m.cargo_id ? " Lo que se había pagado vuelve a quedar como deuda." : ""}</p>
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
    if (accion === "nuevo-cargo") return abrirNuevoCargo();
    if (accion === "detalle-cargo") return abrirDetalleCargo(valor);
    if (accion === "vista") {
      if (valor === filtros.vista) return;
      Object.assign(filtros, { vista: valor, texto: "", orden: { clave: "fecha", desc: true }, mostrar: POR_PAGINA });
      return pintarPagina();
    }
    if (accion === "filtrar") {
      if (filtros.vista === "cargos") filtros.estado = valor;
      else filtros.tipo = valor;
      marcarChip(contenedor, valor);
    } else if (accion === "mostrar-mas") filtros.mostrar += POR_PAGINA;
    else if (accion === "ordenar") filtros.orden = { clave: valor, desc: filtros.orden.clave === valor ? !filtros.orden.desc : valor === "fecha" || valor === "saldo" };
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
