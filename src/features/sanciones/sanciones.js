/**
 * Sanciones de la temporada: suspensiones y multas, automáticas y manuales, con su seguimiento.
 * Todo se calcula para hoy. Nada se borra: las sanciones se anulan con motivo.
 */

import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { cargosDeTemporada } from "../../core/data/contabilidad.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { listarFechas } from "../../core/data/partidos.js";
import { anularSancion, cambiarFechasSancion, crearSancion, sancionesDeTemporada } from "../../core/data/sanciones.js";
import { listarTorneos, temporadaActual } from "../../core/data/temporadas.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { saldoCargo, umAPesos } from "../../core/domain/deuda.js";
import { estadoSancion, fechasPendientes } from "../../core/domain/sanciones.js";
import { seguimientoSuspension } from "../../core/domain/seguimiento-sanciones.js";
import { formatearFecha, formatearFechaCorta, formatearMonto, hoyIso, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Sancion} Sancion */
/** @typedef {import('../../core/domain/modelos.js').Partido} Partido */
/** @typedef {import('../../core/domain/modelos.js').EstadoSancion} EstadoSancion */

const POR_PAGINA = 25;

const DESCRIPCION = {
  "suspension:roja": "Suspensión por roja",
  "suspension:acumulacion": "Suspensión por acumulación de amarillas",
  "suspension:manual": "Suspensión manual",
  "multa:multa-rojas": "Multa por rojas",
  "multa:manual": "Multa manual",
};

const ORDEN_ESTADO = { vigente: 0, cumplida: 1, anulada: 2 };

const RUEDAS = { rueda1: "1.ª rueda", rueda2: "2.ª rueda", liguilla: "Liguilla" };

/**
 * Una sanción con todo lo que hace falta para mostrarla.
 * @typedef {Object} Vista
 * @property {Sancion} sancion
 * @property {string} sujeto  jugador o equipo
 * @property {import('../../core/domain/modelos.js').Equipo | undefined} equipo
 * @property {boolean} esMiEquipo
 * @property {boolean} verDeuda  si el usuario puede ver monto y pago (multas)
 * @property {EstadoSancion} estado
 * @property {number} saldo  saldo del cargo (multas)
 * @property {number} pendientes  fechas que le quedan (suspensiones)
 * @property {string} descripcion
 */

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const puedeGestionar = puede(usuario, "gestionar:sanciones");
  const miEquipoId = equipoDelUsuario(usuario);

  /** Estado de los filtros: sobrevive a cada repintado. */
  const filtros = { vista: "vigentes", equipo: "", texto: "", orden: { clave: "fecha", desc: true }, mostrar: POR_PAGINA };

  /** @type {Awaited<ReturnType<typeof cargarDatos>>} */
  let datos;

  async function cargarDatos() {
    const hoy = hoyIso();
    const temporada = await temporadaActual(hoy);
    const [ctx, sanciones, cargos, torneos, usuarios] = await Promise.all([
      contextoTemporada(temporada.id),
      sancionesDeTemporada(temporada.id),
      cargosDeTemporada(temporada.id),
      listarTorneos(temporada.id),
      listarUsuarios(),
    ]);
    const fechas = await listarFechas(torneos.map((t) => t.id));

    /** @type {Map<string, Partido>} */
    const partidos = new Map();
    for (const lista of ctx.partidosPorEquipo.values()) for (const p of lista) partidos.set(p.id, p);
    const fechaPorId = new Map(fechas.map((f) => [f.id, f]));
    const torneoPorId = new Map(torneos.map((t) => [t.id, t]));
    const cargoPorId = new Map(cargos.map((c) => [c.id, c]));
    const nombreUsuario = new Map(usuarios.map((u) => [u.id, u.nombre]));

    const equipoDeEt = (/** @type {string} */ etId) => {
      const et = ctx.equiposTemporada.get(etId);
      return et ? ctx.equipos.get(et.equipoId) : undefined;
    };

    /** @type {Vista[]} */
    const vistas = sanciones.map((s) => {
      const equipo = equipoDeEt(s.equipoTemporadaId);
      const partidosEquipo = ctx.partidosPorEquipo.get(s.equipoTemporadaId) ?? [];
      const cargo = s.cargoId ? cargoPorId.get(s.cargoId) : undefined;
      const saldo = cargo ? saldoCargo(cargo, ctx.movimientosPorCargo.get(cargo.id) ?? [], hoy) : 0;
      const jugador = s.jugadorId ? ctx.jugadores.get(s.jugadorId) : undefined;
      return {
        sancion: s,
        sujeto: jugador ? `${jugador.nombre} ${jugador.apellido}` : (equipo?.nombre ?? "Equipo"),
        equipo,
        esMiEquipo: !!miEquipoId && equipo?.id === miEquipoId,
        // TODO(C-21): el delegado no ve montos ni pagos de multas de otros equipos.
        verDeuda: puede(usuario, "ver:deuda", { equipoId: equipo?.id ?? null }),
        estado: estadoSancion(s, { partidosEquipo, fecha: hoy, saldoMulta: saldo }),
        saldo,
        pendientes: s.tipo === "suspension" ? (s.fecha >= hoy ? s.fechas : fechasPendientes(s, partidosEquipo, hoy)) : 0,
        descripcion: DESCRIPCION[`${s.tipo}:${s.origen}`] ?? (s.tipo === "multa" ? "Multa" : "Suspensión"),
      };
    });

    /** "2.ª rueda · Fecha 8". */
    const nombreFecha = (/** @type {Partido} */ p) => {
      const f = fechaPorId.get(p.fechaId);
      const t = f ? torneoPorId.get(f.torneoId) : undefined;
      return f && t ? `${RUEDAS[t.tipo] ?? t.nombre} · Fecha ${f.numero}` : "Partido";
    };

    /** "sáb 07/11 · 2.ª rueda · Fecha 8 · Delta FC vs Seven 24 FC". */
    const nombrePartido = (/** @type {Partido} */ p) =>
      `${formatearFechaCorta(p.dia)} · ${nombreFecha(p)} · ${equipoDeEt(p.localId)?.nombre ?? ""} vs ${equipoDeEt(p.visitanteId)?.nombre ?? ""}`;

    /** "vs Seven 24 FC" desde el punto de vista de un equipo. */
    const rivalDe = (/** @type {Partido} */ p, /** @type {string} */ etId) =>
      equipoDeEt(p.localId === etId ? p.visitanteId : p.localId)?.nombre ?? "";

    return { hoy, temporada, ctx, vistas, partidos, nombreFecha, nombrePartido, rivalDe, nombreUsuario, equipoDeEt };
  }

  // ---------- Pintado ----------

  function pintarPagina() {
    const { vistas, ctx } = datos;
    const visibles = vistas.filter((v) => v.sancion.tipo === "suspension" || v.verDeuda);
    const suspensionesVigentes = vistas.filter((v) => v.sancion.tipo === "suspension" && v.estado === "vigente").length;
    const multasImpagas = visibles.filter((v) => v.sancion.tipo === "multa" && v.estado === "vigente");
    const totalImpago = multasImpagas.reduce((t, v) => t + v.saldo, 0);

    const equipos = [...ctx.equiposTemporada.values()]
      .filter((et) => et.temporadaId === datos.temporada.id)
      .map((et) => ({ et, equipo: ctx.equipos.get(et.equipoId) }))
      .sort((a, b) => (a.equipo?.nombre ?? "").localeCompare(b.equipo?.nombre ?? "", "es"));
    const miEt = equipos.find((e) => e.equipo?.id === miEquipoId);

    pintar(
      contenedor,
      html`<section class="l-pagina f-sanciones">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Sanciones</h1>
            <p class="l-pagina__subtitulo">${datos.temporada.nombre}: suspensiones y multas, con su seguimiento fecha a fecha.</p>
          </div>
          ${puedeGestionar ? boton({ texto: "Nueva sanción", variante: "primario", icono: "tarjeta", accion: "nueva-sancion" }) : ""}
        </header>

        <div class="f-sanciones__resumen">
          <div class="f-sanciones__dato">
            <span class="f-sanciones__dato-numero">${suspensionesVigentes}</span>
            <span class="f-sanciones__dato-texto">${suspensionesVigentes === 1 ? "suspensión vigente" : "suspensiones vigentes"}</span>
          </div>
          ${puedeGestionar || miEt
            ? html`<div class="f-sanciones__dato">
                <span class="f-sanciones__dato-numero">${multasImpagas.length}</span>
                <span class="f-sanciones__dato-texto">
                  ${multasImpagas.length === 1 ? "multa impaga" : "multas impagas"}${miEt && !puedeGestionar ? " de tu equipo" : ""}
                  ${totalImpago > 0 ? html`<br>${formatearMonto(totalImpago)}` : ""}
                </span>
              </div>`
            : ""}
        </div>

        <div class="f-sanciones__filtros">
          <fieldset class="f-sanciones__vistas">
            <legend class="u-oculto-visual">Qué sanciones mostrar</legend>
            ${[
              ["vigentes", "Vigentes"],
              ["todas", "Todas"],
              ["anuladas", "Anuladas"],
            ].map(
              ([valor, texto]) => html`<label class="f-sanciones__vista">
                <input class="f-sanciones__vista-input" type="radio" name="vista" value="${valor}" ${filtros.vista === valor ? "checked" : ""}>
                <span class="f-sanciones__vista-texto">${texto}</span>
              </label>`,
            )}
          </fieldset>
          <div class="f-sanciones__filtro-equipo">
            <label class="u-oculto-visual" for="sanciones-equipo">Equipo</label>
            <select class="ui-campo__control" id="sanciones-equipo" name="equipo">
              <option value="">Todos los equipos</option>
              ${miEt ? html`<option value="${miEt.et.id}" ${filtros.equipo === miEt.et.id ? "selected" : ""}>Mi equipo (${miEt.equipo?.nombre})</option>` : ""}
              ${equipos.map(
                (e) => html`<option value="${e.et.id}" ${filtros.equipo === e.et.id && e !== miEt ? "selected" : ""}>${e.equipo?.nombre}</option>`,
              )}
            </select>
          </div>
          ${busquedaLista({ id: "sanciones-buscar", etiqueta: "Buscar por jugador o equipo", placeholder: "Buscar jugador o equipo", valor: filtros.texto })}
        </div>

        <div class="f-sanciones__lista" data-lista></div>
      </section>`,
    );
    pintarLista();
  }

  function pintarLista() {
    const lugar = contenedor.querySelector("[data-lista]");
    if (!lugar) return;
    const texto = normalizarBusqueda(filtros.texto);

    let lista = datos.vistas.filter((v) => {
      // Las multas de otros equipos no muestran su pago: van solo en "Todas", así el filtro no lo revela.
      const visibleEstado = v.sancion.tipo === "suspension" || v.verDeuda;
      if (filtros.vista === "vigentes" && !(visibleEstado && v.estado === "vigente")) return false;
      if (filtros.vista === "anuladas" && v.estado !== "anulada") return false;
      if (filtros.vista === "todas" && v.estado === "anulada") return false;
      if (filtros.equipo && v.sancion.equipoTemporadaId !== filtros.equipo) return false;
      if (texto && !normalizarBusqueda(`${v.sujeto} ${v.equipo?.nombre ?? ""}`).includes(texto)) return false;
      return true;
    });

    const { clave, desc } = filtros.orden;
    /** @type {Record<string, (v: Vista) => string | number>} */
    const valores = {
      sujeto: (v) => v.sujeto,
      tipo: (v) => v.descripcion,
      fecha: (v) => v.sancion.fecha,
      estado: (v) => ORDEN_ESTADO[v.estado],
    };
    lista = ordenarPor(lista, valores[clave] ?? valores.fecha, desc);

    const mensajeVacio =
      filtros.vista === "vigentes" && !texto && !filtros.equipo
        ? "No hay sanciones vigentes."
        : "No hay sanciones con esos filtros.";

    pintar(
      lugar,
      listaTabla({
        etiqueta: "Sanciones de la temporada",
        orden: filtros.orden,
        total: lista.length,
        vacio: vacio({ icono: "tarjeta", titulo: mensajeVacio, texto: "Probá con otra vista, otro equipo o borrá la búsqueda." }),
        columnas: [
          { clave: "sujeto", titulo: "Jugador o equipo", principal: true, ordenable: true },
          { clave: "tipo", titulo: "Tipo", ordenable: true },
          { clave: "seguimiento", titulo: "Seguimiento" },
          { clave: "partido", titulo: "Partido", soloDesktop: true },
          { clave: "fecha", titulo: "Desde", ordenable: true, numerica: true },
          { clave: "estado", titulo: "Estado", ordenable: true },
        ],
        filas: lista.slice(0, filtros.mostrar).map((v) => {
          const partido = v.sancion.partidoId ? datos.partidos.get(v.sancion.partidoId) : undefined;
          return {
            id: v.sancion.id,
            atenuada: v.estado === "anulada",
            celdas: {
              sujeto: html`<button class="f-sanciones__sujeto" type="button" data-accion="detalle" data-valor="${v.sancion.id}">
                ${v.equipo ? escudo(v.equipo) : ""}
                <span class="f-sanciones__sujeto-textos">
                  <span class="f-sanciones__sujeto-nombre">${v.sujeto}</span>
                  ${v.sancion.jugadorId && v.equipo ? html`<span class="f-sanciones__sujeto-equipo">${v.equipo.nombre}</span>` : ""}
                </span>
                ${v.esMiEquipo ? html`<span class="f-sanciones__mi-equipo">Mi equipo</span>` : ""}
              </button>`,
              tipo: v.descripcion,
              seguimiento: textoSeguimiento(v),
              partido: partido ? html`<a href="${enlace("partidos", partido.id)}">${datos.nombreFecha(partido)}</a>` : "Sin partido",
              fecha: formatearFecha(v.sancion.fecha),
              estado: celdaEstado(v),
            },
          };
        }),
      }),
    );
  }

  /** @param {Vista} v */
  function textoSeguimiento(v) {
    const s = v.sancion;
    if (v.estado === "anulada") return "Anulada";
    if (s.tipo === "multa") {
      if (!v.verDeuda) return "Multa al equipo";
      return v.saldo > 0 ? `${formatearMonto(s.monto)} · debe ${formatearMonto(v.saldo)}` : `${formatearMonto(s.monto)} · pagada`;
    }
    const fechas = (/** @type {number} */ n) => (n === 1 ? "1 fecha" : `${n} fechas`);
    if (v.pendientes === 0) return `Cumplió ${fechas(s.fechas)}`;
    if (v.pendientes === s.fechas) return `Le ${v.pendientes === 1 ? "queda" : "quedan"} ${fechas(v.pendientes)}`;
    return `Cumplió ${s.fechas - v.pendientes} de ${s.fechas} · le ${v.pendientes === 1 ? "queda 1" : `quedan ${v.pendientes}`}`;
  }

  /** @param {Vista} v */
  function celdaEstado(v) {
    if (v.estado === "anulada") return estado("anulada");
    if (v.sancion.tipo === "multa") {
      if (!v.verDeuda) return html`<span class="f-sanciones__reservado">Solo la ve su equipo</span>`;
      return v.estado === "vigente" ? estado("deuda", "Impaga") : estado("cumplida", "Pagada");
    }
    return estado(v.estado === "vigente" ? "vigente" : "cumplida");
  }

  // ---------- Detalle y seguimiento ----------

  /** @param {string} id */
  function abrirDetalle(id) {
    const v = datos.vistas.find((x) => x.sancion.id === id);
    if (!v) return;
    const s = v.sancion;
    const origen = s.partidoId ? datos.partidos.get(s.partidoId) : undefined;
    const partidosEquipo = datos.ctx.partidosPorEquipo.get(s.equipoTemporadaId) ?? [];
    const seg = s.tipo === "suspension" ? seguimientoSuspension(s, partidosEquipo, datos.hoy) : null;
    const editable = puedeGestionar && v.estado !== "anulada";

    const filaPartido = (/** @type {Partido} */ p, /** @type {import('../../core/html.js').HtmlSeguro} */ marca) =>
      html`<li class="f-sanciones__partido">
        ${marca}
        <a class="f-sanciones__partido-link" href="${enlace("partidos", p.id)}">
          ${formatearFechaCorta(p.dia)} · ${datos.nombreFecha(p)} · vs ${datos.rivalDe(p, s.equipoTemporadaId)}
        </a>
      </li>`;

    const contenido = html`
      ${v.estado === "anulada" && s.anulacion
        ? alerta({
            tono: "info",
            titulo: "Sanción anulada",
            contenido: html`El ${formatearFecha(s.anulacion.fecha)}, por ${datos.nombreUsuario.get(s.anulacion.responsable) ?? "el cuerpo neutral"}. Motivo: ${s.anulacion.motivo}`,
          })
        : ""}

      <div class="f-sanciones__cabecera">
        ${v.equipo ? escudo(v.equipo, { tamano: "md" }) : ""}
        <div class="f-sanciones__cabecera-textos">
          <strong>${v.sujeto}</strong>
          <span class="l-pagina__subtitulo">${v.descripcion}${s.jugadorId && v.equipo ? ` · ${v.equipo.nombre}` : ""}</span>
        </div>
        ${celdaEstado(v)}
      </div>

      <dl class="f-sanciones__datos">
        <div><dt>Partido que la originó</dt><dd>${origen ? html`<a href="${enlace("partidos", origen.id)}">${datos.nombrePartido(origen)}</a>` : "Sin partido (sanción manual)"}</dd></div>
        <div><dt>Corre desde</dt><dd>${formatearFecha(s.fecha)}</dd></div>
        ${s.tipo === "suspension"
          ? html`<div><dt>Fechas de suspensión</dt><dd>${s.fechas}</dd></div>`
          : v.verDeuda
            ? html`<div><dt>Monto</dt><dd>${formatearMonto(s.monto)}</dd></div>
                <div><dt>Saldo</dt><dd>${v.saldo > 0 ? formatearMonto(v.saldo) : "Pagada"}</dd></div>`
            : ""}
        ${s.observaciones ? html`<div class="f-sanciones__dato-ancho"><dt>Observaciones</dt><dd>${s.observaciones}</dd></div>` : ""}
      </dl>

      ${seg && v.estado !== "anulada"
        ? html`<section class="f-sanciones__seguimiento" aria-labelledby="seguimiento-titulo">
            <h3 class="f-sanciones__subtitulo" id="seguimiento-titulo">Seguimiento</h3>
            <p class="f-sanciones__texto">${textoSeguimiento(v)}. Se descuenta una fecha por cada partido jugado por su equipo; una fecha libre o un partido suspendido no cuentan.</p>
            <ul class="f-sanciones__partidos" role="list">
              ${seg.cumplidos.map((p) => filaPartido(p, estado("cumplida", "Fecha cumplida")))}
              ${seg.noCuentan.map((p) => filaPartido(p, estado("aviso", "Suspendido: no cuenta")))}
              ${seg.proximos.map((p) => filaPartido(p, estado("vigente", "No puede jugar")))}
            </ul>
            ${seg.sinDia > 0
              ? html`<p class="f-sanciones__texto">${seg.sinDia === 1 ? "Queda 1 fecha" : `Quedan ${seg.sinDia} fechas`} en partidos que todavía no tienen día.</p>`
              : ""}
          </section>`
        : ""}

      ${s.tipo === "multa" && v.verDeuda && v.estado === "vigente"
        ? html`<p class="f-sanciones__texto">El pago se registra en Contabilidad. Mientras esté impaga, el equipo no está habilitado.</p>`
        : ""}

      ${editable && s.tipo === "suspension"
        ? html`<details class="f-sanciones__plegable">
            <summary class="f-sanciones__plegable-titulo">Cambiar fechas</summary>
            <form class="ui-dialogo__form" data-form="cambiar-fechas" novalidate>
              ${campo({
                id: "cambiar-fechas-n",
                etiqueta: "Fechas de suspensión",
                control: html`<input class="ui-campo__control" id="cambiar-fechas-n" name="fechas" type="number" min="1" max="99" value="${s.fechas}" required>`,
              })}
              ${campo({
                id: "cambiar-fechas-obs",
                etiqueta: "Por qué cambia",
                ayuda: "Queda en las observaciones de la sanción.",
                control: html`<textarea class="ui-campo__control" id="cambiar-fechas-obs" name="observacion" rows="2" required></textarea>`,
              })}
              <div class="ui-dialogo__acciones">${boton({ texto: "Guardar fechas", variante: "primario", tipo: "submit" })}</div>
            </form>
          </details>`
        : ""}

      ${editable
        ? html`<details class="f-sanciones__plegable f-sanciones__plegable--peligro">
            <summary class="f-sanciones__plegable-titulo">Anular sanción</summary>
            <form class="ui-dialogo__form" data-form="anular" novalidate>
              <p class="f-sanciones__texto">La sanción no se borra: queda en el historial como anulada, con el motivo.${s.tipo === "multa" ? " También se anula el cargo de la multa." : ""}</p>
              ${campo({
                id: "anular-motivo",
                etiqueta: "Motivo",
                control: html`<textarea class="ui-campo__control" id="anular-motivo" name="motivo" rows="2" required></textarea>`,
              })}
              <div class="ui-dialogo__acciones">${boton({ texto: "Anular sanción", variante: "peligro", tipo: "submit" })}</div>
            </form>
          </details>`
        : ""}`;

    const { dialogo, cerrar } = abrirDialogo({
      titulo: s.tipo === "suspension" ? "Suspensión" : "Multa",
      contenido,
    });

    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const form = /** @type {HTMLFormElement} */ (evento.target);
      const valores = new FormData(form);

      if (form.dataset.form === "cambiar-fechas") {
        const inputFechas = /** @type {HTMLInputElement} */ (form.elements.namedItem("fechas"));
        const inputObs = /** @type {HTMLTextAreaElement} */ (form.elements.namedItem("observacion"));
        const fechas = Number(valores.get("fechas"));
        const observacion = String(valores.get("observacion") ?? "").trim();
        if (!Number.isInteger(fechas) || fechas < 1) return marcarError(inputFechas, "Escribí cuántas fechas, por ejemplo 3.");
        if (fechas === s.fechas) return marcarError(inputFechas, `Ya tiene ${s.fechas} ${s.fechas === 1 ? "fecha" : "fechas"}. Escribí otro número.`);
        if (!observacion) return marcarError(inputObs, "Contá por qué cambian las fechas.");
        const nota = `Fechas cambiadas de ${s.fechas} a ${fechas} el ${formatearFecha(datos.hoy)}: ${observacion}`;
        await cambiarFechasSancion(s.id, fechas, s.observaciones ? `${s.observaciones} ${nota}` : nota);
        cerrar();
        await refrescar();
        mostrarToast(`Listo: la suspensión ahora es de ${fechas} ${fechas === 1 ? "fecha" : "fechas"}.`);
      }

      if (form.dataset.form === "anular") {
        const inputMotivo = /** @type {HTMLTextAreaElement} */ (form.elements.namedItem("motivo"));
        const motivo = String(valores.get("motivo") ?? "").trim();
        if (!motivo) return marcarError(inputMotivo, "Escribí el motivo de la anulación.");
        const ok = await confirmar({
          titulo: "¿Anular la sanción?",
          texto: `${v.descripcion} de ${v.sujeto}. Queda en el historial como anulada y deja de contar para la habilitación.`,
          textoConfirmar: "Anular sanción",
          peligro: true,
        });
        if (!ok) return;
        await anularSancion(s.id, { motivo, responsable: usuario.id });
        cerrar();
        await refrescar();
        mostrarToast("La sanción quedó anulada.");
      }
    });
  }

  // ---------- Nueva sanción ----------

  function abrirNuevaSancion() {
    const { ctx, temporada, hoy } = datos;
    const equipos = [...ctx.equiposTemporada.values()]
      .filter((et) => et.temporadaId === temporada.id)
      .map((et) => ({ et, equipo: ctx.equipos.get(et.equipoId) }))
      .sort((a, b) => (a.equipo?.nombre ?? "").localeCompare(b.equipo?.nombre ?? "", "es"));
    const valorUm = temporada.parametros.valorUm;

    const contenido = html`<form class="ui-dialogo__form f-sanciones__form" data-form="nueva" novalidate>
      <fieldset class="f-sanciones__vistas">
        <legend class="f-sanciones__leyenda">Tipo de sanción</legend>
        <label class="f-sanciones__vista">
          <input class="f-sanciones__vista-input" type="radio" name="tipo" value="suspension" checked>
          <span class="f-sanciones__vista-texto">Suspensión a un jugador</span>
        </label>
        <label class="f-sanciones__vista">
          <input class="f-sanciones__vista-input" type="radio" name="tipo" value="multa">
          <span class="f-sanciones__vista-texto">Multa a un equipo</span>
        </label>
      </fieldset>

      ${campo({
        id: "nueva-equipo",
        etiqueta: "Equipo",
        control: html`<select class="ui-campo__control" id="nueva-equipo" name="equipo" required>
          <option value="">Elegí un equipo</option>
          ${equipos.map((e) => html`<option value="${e.et.id}">${e.equipo?.nombre}</option>`)}
        </select>`,
      })}

      <fieldset class="f-sanciones__grupo" data-tipo="suspension">
        <legend class="u-oculto-visual">Suspensión</legend>
        ${campo({
          id: "nueva-jugador",
          etiqueta: "Jugador",
          ayuda: "Primero elegí el equipo.",
          control: html`<select class="ui-campo__control" id="nueva-jugador" name="inscripcion" required disabled>
            <option value="">Elegí un jugador</option>
          </select>`,
        })}
        ${campo({
          id: "nueva-fechas",
          etiqueta: "Fechas de suspensión",
          control: html`<input class="ui-campo__control" id="nueva-fechas" name="fechas" type="number" min="1" max="99" value="1" required>`,
        })}
        ${campo({
          id: "nueva-partido",
          etiqueta: "Partido que la originó (opcional)",
          control: html`<select class="ui-campo__control" id="nueva-partido" name="partido" disabled>
            <option value="">Sin partido</option>
          </select>`,
        })}
      </fieldset>

      <fieldset class="f-sanciones__grupo" data-tipo="multa" hidden disabled>
        <legend class="u-oculto-visual">Multa</legend>
        ${campo({
          id: "nueva-monto",
          etiqueta: "Monto",
          ayuda: "Por ejemplo 3.600. Si preferís, escribí las UM abajo.",
          control: inputMonto({ id: "nueva-monto", requerido: false }),
        })}
        ${campo({
          id: "nueva-um",
          etiqueta: `O en UM (1 UM = ${formatearMonto(valorUm)})`,
          control: html`<input class="ui-campo__control" id="nueva-um" name="um" type="number" min="0" step="0.5" inputmode="decimal">`,
        })}
      </fieldset>

      ${campo({
        id: "nueva-desde",
        etiqueta: "Corre desde",
        ayuda: "Cuentan los partidos del equipo posteriores a este día.",
        control: html`<input class="ui-campo__control" id="nueva-desde" name="desde" type="date" value="${hoy}" required>`,
      })}
      ${campo({
        id: "nueva-obs",
        etiqueta: "Observaciones",
        control: html`<textarea class="ui-campo__control" id="nueva-obs" name="observaciones" rows="2"></textarea>`,
      })}

      <div class="ui-dialogo__acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Guardar sanción", variante: "primario", tipo: "submit" })}
      </div>
    </form>`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: "Nueva sanción", contenido });
    const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
    const el = (/** @type {string} */ nombre) => /** @type {HTMLInputElement & HTMLSelectElement} */ (form.elements.namedItem(nombre));

    const tipoActual = () => String(new FormData(form).get("tipo"));

    const actualizarTipo = () => {
      const tipo = tipoActual();
      form.querySelectorAll("[data-tipo]").forEach((grupo) => {
        const activo = grupo.getAttribute("data-tipo") === tipo;
        /** @type {HTMLFieldSetElement} */ (grupo).hidden = !activo;
        /** @type {HTMLFieldSetElement} */ (grupo).disabled = !activo;
      });
      if (tipo === "suspension") actualizarEquipo();
    };

    const actualizarEquipo = () => {
      const etId = el("equipo").value;
      const jugador = el("inscripcion");
      const partido = el("partido");
      if (!etId) {
        pintar(jugador, html`<option value="">Elegí un jugador</option>`);
        pintar(partido, html`<option value="">Sin partido</option>`);
        jugador.disabled = true;
        partido.disabled = true;
        return;
      }
      const inscripciones = ctx.inscripciones
        .filter((i) => i.equipoTemporadaId === etId && !i.anulacion && !(i.baja && i.baja.fecha <= hoy))
        .sort((a, b) => a.numero - b.numero);
      pintar(
        jugador,
        html`<option value="">Elegí un jugador</option>
          ${inscripciones.map((i) => {
            const j = ctx.jugadores.get(i.jugadorId);
            return html`<option value="${i.id}">N° ${i.numero} · ${j ? `${j.nombre} ${j.apellido}` : ""}</option>`;
          })}`,
      );
      const jugados = (ctx.partidosPorEquipo.get(etId) ?? [])
        .filter((p) => p.estado === "jugado" && p.dia)
        .sort((a, b) => (b.dia ?? "").localeCompare(a.dia ?? ""));
      pintar(
        partido,
        html`<option value="">Sin partido</option>
          ${jugados.map(
            (p) => html`<option value="${p.id}">${formatearFechaCorta(p.dia)} · ${datos.nombreFecha(p)} · vs ${datos.rivalDe(p, etId)}</option>`,
          )}`,
      );
      jugador.disabled = false;
      partido.disabled = false;
    };

    form.addEventListener("change", (evento) => {
      const objetivo = /** @type {HTMLInputElement} */ (evento.target);
      if (objetivo.name === "tipo") actualizarTipo();
      if (objetivo.name === "equipo" && tipoActual() === "suspension") actualizarEquipo();
      if (objetivo.name === "partido" && objetivo.value) {
        const p = datos.partidos.get(objetivo.value);
        if (p?.dia) el("desde").value = p.dia;
      }
    });

    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const tipo = tipoActual();
      const valores = new FormData(form);
      const etId = String(valores.get("equipo") ?? "");
      const desde = String(valores.get("desde") ?? "");
      const observaciones = String(valores.get("observaciones") ?? "").trim();

      if (!etId) return marcarError(el("equipo"), "Elegí el equipo.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(desde)) return marcarError(el("desde"), "Elegí desde qué día corre la sanción.");

      /** @type {Omit<Sancion, 'id' | 'cargoId'>} */
      const base = {
        temporadaId: temporada.id,
        tipo: "suspension",
        origen: "manual",
        jugadorId: null,
        inscripcionId: null,
        equipoTemporadaId: etId,
        fechas: 0,
        monto: 0,
        partidoId: null,
        fecha: desde,
        observaciones,
        anulacion: null,
      };

      if (tipo === "suspension") {
        const inscripcionId = String(valores.get("inscripcion") ?? "");
        const inscripcion = ctx.inscripciones.find((i) => i.id === inscripcionId);
        const fechas = Number(valores.get("fechas"));
        if (!inscripcion) return marcarError(el("inscripcion"), "Elegí el jugador.");
        if (!Number.isInteger(fechas) || fechas < 1) return marcarError(el("fechas"), "Escribí cuántas fechas, por ejemplo 2.");
        await crearSancion({
          ...base,
          jugadorId: inscripcion.jugadorId,
          inscripcionId: inscripcion.id,
          fechas,
          partidoId: String(valores.get("partido") ?? "") || null,
        });
        cerrar();
        await refrescar();
        mostrarToast(`Sanción guardada: ${fechas} ${fechas === 1 ? "fecha" : "fechas"} de suspensión.`);
        return;
      }

      const um = Number(String(valores.get("um") ?? "").replace(",", "."));
      const monto = um > 0 ? umAPesos(um, temporada.parametros) : parsearMonto(String(valores.get("monto") ?? ""));
      if (!monto || monto <= 0) return marcarError(el("monto"), "Escribí un monto, por ejemplo 3.600, o la cantidad de UM.");
      await crearSancion({ ...base, tipo: "multa", monto });
      cerrar();
      await refrescar();
      mostrarToast(`Multa guardada: se generó el cargo de ${formatearMonto(monto)} al equipo.`);
    });
  }

  /**
   * Marca un campo con error: mensaje nativo y un shake corto.
   * @param {HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement} control
   * @param {string} mensaje
   */
  function marcarError(control, mensaje) {
    control.setCustomValidity(mensaje);
    control.reportValidity();
    control.addEventListener("input", () => control.setCustomValidity(""), { once: true });
    control.addEventListener("change", () => control.setCustomValidity(""), { once: true });
    const caja = control.closest(".ui-campo");
    if (caja) {
      caja.classList.remove("m-shake");
      void (/** @type {HTMLElement} */ (caja).offsetWidth);
      caja.classList.add("m-shake");
    }
  }

  async function refrescar() {
    datos = await cargarDatos();
    pintarPagina();
  }

  // ---------- Eventos (delegación) ----------

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo) return;
    const accion = objetivo.getAttribute("data-accion");
    const valor = objetivo.getAttribute("data-valor") ?? "";

    if (accion === "ordenar") {
      filtros.orden = filtros.orden.clave === valor ? { clave: valor, desc: !filtros.orden.desc } : { clave: valor, desc: valor === "fecha" };
      pintarLista();
    } else if (accion === "mostrar-mas") {
      filtros.mostrar += POR_PAGINA;
      pintarLista();
    } else if (accion === "detalle") {
      abrirDetalle(valor);
    } else if (accion === "nueva-sancion" && puedeGestionar) {
      abrirNuevaSancion();
    }
  });

  contenedor.addEventListener("change", (evento) => {
    const objetivo = /** @type {HTMLInputElement} */ (evento.target);
    if (objetivo.name === "vista") filtros.vista = objetivo.value;
    else if (objetivo.name === "equipo") filtros.equipo = objetivo.value;
    else return;
    filtros.mostrar = POR_PAGINA;
    pintarLista();
  });

  contenedor.addEventListener("input", (evento) => {
    const objetivo = /** @type {HTMLInputElement} */ (evento.target);
    if (!objetivo.classList.contains("ui-lista-tabla__input")) return;
    filtros.texto = objetivo.value;
    filtros.mostrar = POR_PAGINA;
    pintarLista();
  });

  await refrescar();
}
