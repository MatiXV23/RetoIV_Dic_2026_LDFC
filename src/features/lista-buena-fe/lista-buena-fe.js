/**
 * Listas de buena fe, por equipo, con la habilitación y las sanciones de cada jugador para el próximo partido.
 * - Cuerpo neutral: "Listas de buena fe", con todos los equipos.
 * - Delegado: "Mi equipo" (`#/lista-buena-fe`, solo el suyo) y "Rivales" (`#/rivales`, los demás equipos).
 * - El delegado inscribe jugadores y presenta documentación a la liga.
 * - El cuerpo neutral valida cédula, foto y firma, y marca a los descartados por la liga oficial.
 * - Con un equipo elegido, se descarga su planilla de jugadores en blanco, para firmar en un partido.
 * - De otros equipos, el delegado ve solo nombre, número y estado. TODO(C-18)
 */

import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { esCedulaValida } from "../../core/domain/cedula.js";
import { deudaTotal } from "../../core/domain/deuda.js";
import { documentosParaValidar, fechaDocumentoPresentado } from "../../core/domain/lista-buena-fe.js";
import { fechasPendientes } from "../../core/domain/sanciones.js";
import { equiposDeTemporada } from "../../core/data/equipos.js";
import { contextoTemporada, habilitacionEnContexto, habilitacionVisible, proximoPartido } from "../../core/data/habilitaciones.js";
import { buscarJugadorPorCedula, correspondePase, cuposDeEquipo, inscribirJugador, marcarDescartado, presentarDocumentacion, validarDocumento, validarListaBuenaFe } from "../../core/data/inscripciones.js";
import { listarFechas } from "../../core/data/partidos.js";
import { listarTorneos, temporadaEnVista } from "../../core/data/temporadas.js";
import { descargarPdf } from "../../core/descarga.js";
import { generarPlanillaJugadores } from "../../core/documentos/planilla-jugadores.js";
import { formatearCedula, formatearFecha, formatearFechaCorta, formatearMonto, hoyIso, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { chips, marcarChip } from "../../shared/ui/chips.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { icono } from "../../shared/ui/icono.js";
import { estado as estadoUi } from "../../shared/ui/estado.js";
import { conectarInputCedula, inputCedula } from "../../shared/ui/input-cedula.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('../../core/domain/modelos.js').Jugador} Jugador */
/** @typedef {import('../../core/domain/modelos.js').Habilitacion} Habilitacion */

const POR_PAGINA = 25;

/** Cupos con tope por equipo (reglamento, art. 13 a 23). La mayoría de los jugadores es Libre. */
const CUPOS = { primera: "Primera", oriundo: "Oriundo", juvenil: "Juvenil" };
const SIN_CUPO = "Libre";

/** @param {import('../../core/domain/modelos.js').Cupo | null} cupo */
const textoCupo = (cupo) => (cupo ? CUPOS[cupo] : SIN_CUPO);

const FILTROS = [
  ["todos", "Todos"],
  ["habilitados", "Habilitados"],
  ["no-habilitados", "No habilitados"],
  ["bajas", "Bajas"],
];

const DOCUMENTOS = /** @type {const} */ ([
  ["cedula", "Cédula vigente"],
  ["foto", "Foto (distinta a la de la cédula)"],
  ["firma", "Firma del jugador"],
]);

/**
 * @typedef {Object} FilaJugador
 * @property {Inscripcion} ins
 * @property {Jugador} jugador
 * @property {boolean} deBaja
 * @property {Habilitacion | null} hab  null si está de baja
 * @property {number} deuda
 * @property {string[]} faltan  documentos sin validar
 * @property {number} suspension  fechas de suspensión que le quedan para el día calculado
 * @property {boolean} enCapilla  una amarilla más y suspende (solo si el usuario puede ver los avisos)
 * @property {import('../../core/data/equipos.js').EquipoEnTemporada} et  equipo del jugador
 */

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const { temporada, soloConsulta } = await temporadaEnVista(hoyIso());
  // Una temporada anterior se ve como quedó el último día, y no se puede cambiar.
  const hoy = soloConsulta ? temporada.fin : hoyIso();
  const inscriptos = new Set((await contextoTemporada(temporada.id)).inscripciones.map((i) => i.equipo_temporada_id));
  // Un equipo de baja aparece solo si llegó a tener jugadores.
  const todos = (await equiposDeTemporada(temporada.id)).filter((et) => !et.baja || inscriptos.has(et.id));
  const miEquipo = equipoDelUsuario(usuario);
  const esRivales = location.hash.startsWith("#/rivales");
  // El delegado ve su equipo en "Mi equipo" y los demás en "Rivales"; el cuerpo neutral ve todos.
  const equipos = !miEquipo ? todos : todos.filter((e) => (e.equipo_id === miEquipo) !== esRivales);

  if (!equipos.length) {
    pintar(contenedor, todos.length
      ? vacio({ icono: "lista", titulo: `Tu equipo no participa en la ${temporada.nombre}`, texto: "Las listas de los demás equipos están en Rivales." })
      : vacio({ icono: "lista", titulo: "No hay equipos en la temporada", texto: "Cuando el cuerpo neutral cargue los equipos, vas a ver sus listas acá." }));
    return;
  }

  // En "Rivales" arranca por el rival del próximo partido.
  const ctxInicial = await contextoTemporada(temporada.id);
  const miEt = todos.find((e) => e.equipo_id === miEquipo);
  const proximoMio = miEt ? proximoPartido(ctxInicial, miEt.id, hoy) : null;
  const rivalProximo = proximoMio ? (proximoMio.local_id === miEt?.id ? proximoMio.visitante_id : proximoMio.local_id) : "";
  const vista = {
    // "" = todos los equipos (el cuerpo neutral arranca así).
    equipo_temporada_id: miEquipo ? (equipos.find((e) => e.id === rivalProximo) ?? equipos.find((e) => e.equipo_id === miEquipo) ?? equipos[0]).id : "",
    texto: "",
    filtro: "todos",
    orden: { clave: "numero", desc: false },
    mostrar: POR_PAGINA,
  };

  /** Datos del equipo elegido, ya calculados. */
  let datos = await cargar();

  async function cargar() {
    const ctx = await contextoTemporada(temporada.id);
    const elegidos = vista.equipo_temporada_id ? equipos.filter((e) => e.id === vista.equipo_temporada_id) : equipos;
    const et = vista.equipo_temporada_id ? elegidos[0] : null;
    // Cada equipo se calcula para su próximo partido.
    const proximo = et ? proximoPartido(ctx, et.id, hoy) : null;
    const fecha = proximo?.dia ?? hoy;
    let rival = "";
    if (et && proximo) {
      const rivalId = proximo.local_id === et.id ? proximo.visitante_id : proximo.local_id;
      const etRival = ctx.equiposTemporada.get(rivalId);
      rival = (etRival && ctx.equipos.get(etRival.equipo_id)?.nombre) ?? "";
    }

    /** @type {FilaJugador[]} */
    const filas = elegidos.flatMap((et) => {
      const fecha = proximoPartido(ctx, et.id, hoy)?.dia ?? hoy;
      return ctx.inscripciones
      .filter((i) => i.equipo_temporada_id === et.id && !i.anulacion)
      .flatMap((ins) => {
        const jugador = ctx.jugadores.get(ins.jugador_id);
        if (!jugador) return [];
        const deBaja = !!(ins.baja && ins.baja.fecha <= hoy);
        const cargos = ctx.cargosPorInscripcion.get(ins.id) ?? [];
        const movimientos = cargos.flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []);
        const hab = deBaja ? null : habilitacionVisible(habilitacionEnContexto(ctx, ins, fecha), usuario, et.equipo_id);
        const partidosEquipo = ctx.partidosPorEquipo.get(et.id) ?? [];
        // Las sanciones son públicas: se muestran también para los rivales.
        const suspension = (ctx.sancionesPorJugador.get(ins.jugador_id) ?? [])
          .filter((s) => s.equipo_temporada_id === et.id)
          .reduce((max, s) => Math.max(max, fechasPendientes(s, partidosEquipo, fecha)), 0);
        return [
          {
            ins,
            jugador,
            deBaja,
            hab,
            deuda: deudaTotal(cargos, movimientos, hoy, ctx.cotizaciones),
            faltan: DOCUMENTOS.filter(([clave]) => !ins[`${clave}_validada_el`]).map(([clave]) => clave === "cedula" ? "cédula" : clave),
            suspension: deBaja ? 0 : suspension,
            enCapilla: !!hab?.avisos.some((a) => a.codigo === "amarilla-mas"),
            et,
          },
        ];
      });
    });

    const todosPueden = (/** @type {string} */ accion) => elegidos.every((e) => puede(usuario, accion, { equipo_id: e.equipo_id }));
    // Lo que debe hoy el equipo del delegado, sumando la deuda del equipo y la de sus jugadores (PAG-06).
    const esMiEquipo = !esRivales && !!et && et.equipo_id === miEquipo;
    const cargosDelEquipo = esMiEquipo && et ? [...(ctx.cargosPorEquipo.get(et.id) ?? []), ...filas.flatMap((f) => ctx.cargosPorInscripcion.get(f.ins.id) ?? [])] : [];
    const deudaEquipo = esMiEquipo
      ? deudaTotal(cargosDelEquipo, cargosDelEquipo.flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []), hoy, ctx.cotizaciones)
      : null;
    return {
      deudaEquipo,
      et,
      fecha,
      esProximo: !!proximo,
      rival,
      filas,
      verDatos: todosPueden("ver:datos-personales"),
      verDeuda: todosPueden("ver:deuda"),
      // Inscribir y validar se hacen sobre la lista de un equipo, no sobre "Todos".
      puedeInscribir: !soloConsulta && !!et && !et.baja && puede(usuario, "inscribir:jugador", { equipo_id: et.equipo_id }),
      puedeValidar: !soloConsulta && puede(usuario, "validar:inscripcion"),
      puedeValidarLista: !soloConsulta && !!et && puede(usuario, "validar:inscripcion"),
      puedePresentar: !soloConsulta && !!et && puede(usuario, "presentar:documentacion", { equipo_id: et.equipo_id }),
      puedeDescargar: !soloConsulta && !!et && puede(usuario, "cargar:planilla", { equipo_id: et.equipo_id }),
    };
  }

  // ---------- Pintado ----------

  function pintarPantalla() {
    const { et, fecha, esProximo, rival, filas, verDatos, puedeInscribir, puedeDescargar, puedeValidarLista: puedeValidar, deudaEquipo } = datos;
    const activos = filas.filter((f) => !f.deBaja);
    const pendientes = documentosParaValidar(filas.map((f) => f.ins), hoy);
    const listaValidada = activos.length > 0 && activos.every((f) => !f.faltan.length);
    // «Validar lista» aparece solo si hay documentos presentados para validar; si no, la acción principal es inscribir.
    const titulo = esRivales ? "Rivales" : et?.equipo_id === miEquipo ? "Mi equipo" : "Listas de buena fe";
    const cuando = !et && !soloConsulta
      ? "para el próximo partido de cada equipo"
      : esProximo
        ? `para el ${formatearFechaCorta(fecha)}${rival ? ` contra ${rival}` : ""}`
        : soloConsulta
          ? "al final de la temporada"
          : "para hoy";

    pintar(
      contenedor,
      html`<section class="l-pagina f-lista-buena-fe">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>${titulo}</h1>
            <p class="l-pagina__subtitulo">${temporada.nombre} · Habilitación ${cuando}</p>
          </div>
          ${(puedeValidar && pendientes.length) || puedeInscribir
            ? html`<div class="l-pagina__acciones">
                ${puedeDescargar ? boton({ texto: "Descargar planilla para firmar", icono: "flecha-abajo", accion: "descargar-planilla" }) : ""}
                ${puedeInscribir && puedeValidar && pendientes.length ? boton({ texto: "Inscribir jugador", accion: "inscribir" }) : ""}
                <div class="f-lista-buena-fe__accion">
                  ${puedeValidar && pendientes.length
                    ? boton({ texto: `Validar lista (${pendientes.length})`, variante: "primario", accion: "validar-lista", bloque: true })
                    : boton({ texto: "Inscribir jugador", variante: "primario", accion: "inscribir", bloque: true })}
                </div>
              </div>`
            : ""}
        </header>

        ${equipos.length > 1
          ? html`<div class="f-lista-buena-fe__equipo">
              ${et ? escudo(et.equipo, { tamano: "md" }) : ""}
              <div class="f-lista-buena-fe__select">
                ${campo({
                  id: "lbf-equipo",
                  etiqueta: esRivales ? "Rival" : "Equipo",
                  control: html`<select class="ui-campo__control" id="lbf-equipo">
                    <option value="" ${!et ? "selected" : ""}>${esRivales ? "Todos los rivales" : "Todos los equipos"}</option>
                    ${equipos.map((e) => html`<option value="${e.id}" ${e.id === et?.id ? "selected" : ""}>${e.equipo.nombre}${e.id === rivalProximo ? " (próximo rival)" : ""}${e.baja ? " (de baja)" : ""}</option>`)}
                  </select>`,
                })}
              </div>
            </div>`
          : ""}

        ${deudaEquipo !== null && puede(usuario, "ver:cuentas")
          ? html`<a class="f-lista-buena-fe__cuentas" href="${enlace("cuentas")}">
              ${icono("dinero", { tamano: "lg" })}
              <span class="f-lista-buena-fe__cuentas-texto">
                <strong>Cuentas del equipo</strong>
                <span>${deudaEquipo > 0 ? `Debe ${formatearMonto(deudaEquipo)} hoy` : "No debe nada"} · lo pagado y los gastos de la liga</span>
              </span>
              ${icono("derecha")}
            </a>`
          : ""}

        ${verDatos && et
          ? html`<div class="f-lista-buena-fe__validacion">
              ${listaValidada
                ? estadoUi("cumplida", "Lista validada")
                : pendientes.length
                  ? estadoUi("pendiente", `${pendientes.length} ${pendientes.length === 1 ? "documento para validar" : "documentos para validar"}`)
                  : estadoUi("aviso", "Faltan documentos por presentar")}
            </div>`
          : ""}

        <div class="f-lista-buena-fe__filtros">
          ${busquedaLista({
            id: "lbf-buscar",
            etiqueta: verDatos ? "Buscar por nombre, número o cédula" : "Buscar por nombre o número",
            placeholder: verDatos ? "Nombre, N° o cédula" : "Nombre o N°",
            valor: vista.texto,
          })}
          ${chips({ etiqueta: "Filtrar por estado", accion: "filtrar", elegido: vista.filtro, opciones: FILTROS.map(([valor, texto]) => ({ valor, texto })) })}
        </div>

        <div class="f-lista-buena-fe__lista" data-region="lista"></div>
      </section>`,
    );
    pintarLista();
  }

  function pintarLista() {
    const region = contenedor.querySelector('[data-region="lista"]');
    if (!region) return;
    const { filas, verDatos, puedeValidar, puedePresentar } = datos;

    const consulta = normalizarBusqueda(vista.texto);
    const digitos = consulta.replace(/\D/g, "");
    const palabras = consulta.split(/\s+/).filter(Boolean);
    const esNumerica = /^[\d.\-\s]+$/.test(consulta) && digitos.length > 0;

    const visibles = filas.filter((f) => {
      if (vista.filtro === "bajas" ? !f.deBaja : f.deBaja) return false;
      if (vista.filtro === "habilitados" && !f.hab?.habilitado) return false;
      if (vista.filtro === "no-habilitados" && f.hab?.habilitado) return false;
      if (!consulta) return true;
      if (esNumerica) {
        return String(f.ins.numero_lbf) === digitos || (verDatos && digitos.length >= 4 && f.jugador.cedula.includes(digitos));
      }
      const nombre = normalizarBusqueda(`${f.jugador.nombre} ${f.jugador.apellido} ${datos.et ? "" : f.et.equipo.nombre}`);
      return palabras.every((p) => nombre.includes(p));
    });

    /** @type {Record<string, (f: FilaJugador) => string | number>} */
    const valores = {
      numero: (f) => f.ins.numero_lbf,
      jugador: (f) => `${f.jugador.apellido} ${f.jugador.nombre}`,
      equipo: (f) => f.et.equipo.nombre,
      estado: (f) => (f.hab?.habilitado ? 1 : 0),
      sancion: (f) => f.suspension * 2 + (f.enCapilla ? 1 : 0),
    };
    const ordenadas = ordenarPor(visibles, valores[vista.orden.clave] ?? valores.numero, vista.orden.desc);
    const mostradas = ordenadas.slice(0, vista.mostrar);

    // Pocas columnas: lo que falta (documentos, deudas) ya lo dice el motivo de la habilitación.
    // El cupo y los datos personales están en la ficha del jugador. TODO(C-18)
    const columnas = [
      { clave: "numero", titulo: "N°", ordenable: true, numerica: true, soloDesktop: true },
      { clave: "jugador", titulo: "Jugador", ordenable: true, principal: true },
      ...(!datos.et ? [{ clave: "equipo", titulo: "Equipo", ordenable: true, sinEtiqueta: true }] : []),
      { clave: "estado", titulo: "Habilitación", ordenable: true, sinEtiqueta: true },
      { clave: "sancion", titulo: "Sanción", ordenable: true, sinEtiqueta: true },
      ...(datos.et && (puedeValidar || puedePresentar) ? [{ clave: "acciones", titulo: "Acciones", fin: true }] : []),
    ];

    pintar(
      region,
      listaTabla({
        etiqueta: "Jugadores de la lista de buena fe",
        columnas,
        orden: vista.orden,
        total: ordenadas.length,
        vacio: vacio({
          icono: "lista",
          titulo: consulta || vista.filtro !== "todos" ? "Ningún jugador coincide" : "Todavía no hay jugadores",
          texto: consulta || vista.filtro !== "todos" ? "Probá con otro nombre o sacá el filtro." : soloConsulta ? "No hay listas cargadas de esta temporada." : "Inscribí al primer jugador de la lista.",
        }),
        filas: mostradas.map((f) => ({
          id: f.ins.id,
          href: enlace("jugadores", f.jugador.id),
          atenuada: f.deBaja,
          celdas: {
            numero: f.ins.numero_lbf,
            jugador: html`<span class="f-lista-buena-fe__jugador">
              <span>${f.jugador.nombre} ${f.jugador.apellido}</span>
              <span class="f-lista-buena-fe__ci"><span class="f-lista-buena-fe__num-movil">N° ${f.ins.numero_lbf}${verDatos ? " · " : ""}</span>${verDatos ? `CI ${formatearCedula(f.jugador.cedula)}` : ""}</span>
            </span>`,
            equipo: html`<span class="f-lista-buena-fe__equipo-celda">${escudo(f.et.equipo)}<span>${f.et.equipo.nombre}</span></span>`,
            estado: celdaEstado(f),
            sancion: f.suspension > 0
              ? estadoUi("vigente", `Suspendido: ${f.suspension === 1 ? "le queda 1 fecha" : `le quedan ${f.suspension} fechas`}`)
              : f.enCapilla
                ? estadoUi("aviso", "En capilla: una amarilla más")
                : "",
            // Un botón de tres puntos (ancho fijo) para que las filas no cambien de alto al reordenar.
            acciones: f.deBaja
              ? ""
              : boton({
                  texto: `Documentación de ${f.jugador.nombre} ${f.jugador.apellido}`,
                  variante: "fantasma",
                  icono: "mas",
                  soloIcono: true,
                  accion: "documentacion",
                  valor: f.ins.id,
                }),
          },
        })),
      }),
    );
  }

  /** @param {FilaJugador} f */
  function celdaEstado(f) {
    if (f.deBaja) return estadoUi("anulada", f.ins.baja?.motivo === "pase" ? "Baja por pase" : "Baja");
    const hab = /** @type {Habilitacion} */ (f.hab);
    if (hab.habilitado) return estadoUi("habilitado");
    // La suspensión ya está en la columna Sanción: acá van los otros motivos.
    const motivos = f.suspension > 0 ? hab.motivos.filter((m) => m.codigo !== "sancion") : hab.motivos;
    if (!motivos.length) return estadoUi("no-habilitado");
    const extra = motivos.length > 1 ? ` (y ${motivos.length - 1} más)` : "";
    return html`<span class="f-lista-buena-fe__estado">
      ${estadoUi("no-habilitado")}
      <span class="f-lista-buena-fe__motivo">${motivos[0].texto}${extra}</span>
    </span>`;
  }

  async function recargar() {
    datos = await cargar();
    pintarPantalla();
  }

  // ---------- Eventos (delegación) ----------

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo) return;
    const accion = objetivo.getAttribute("data-accion");
    const valor = objetivo.getAttribute("data-valor") ?? "";

    if (accion === "inscribir") abrirInscripcion();
    if (accion === "descargar-planilla") abrirDescarga();
    if (accion === "documentacion") abrirDocumentacion(valor);
    if (accion === "validar-lista") revisarLista();
    if (accion === "filtrar") {
      vista.filtro = valor;
      vista.mostrar = POR_PAGINA;
      marcarChip(contenedor, valor);
      pintarLista();
    }
    if (accion === "ordenar") {
      vista.orden = vista.orden.clave === valor ? { clave: valor, desc: !vista.orden.desc } : { clave: valor, desc: false };
      pintarLista();
    }
    if (accion === "mostrar-mas") {
      vista.mostrar += POR_PAGINA;
      pintarLista();
    }
  });

  contenedor.addEventListener("input", (evento) => {
    const objetivo = /** @type {HTMLInputElement} */ (evento.target);
    if (!objetivo.classList.contains("ui-lista-tabla__input")) return;
    vista.texto = objetivo.value;
    vista.mostrar = POR_PAGINA;
    pintarLista();
  });

  contenedor.addEventListener("change", async (evento) => {
    const objetivo = /** @type {HTMLSelectElement} */ (evento.target);
    if (objetivo.id !== "lbf-equipo") return;
    vista.equipo_temporada_id = objetivo.value;
    vista.texto = "";
    vista.filtro = "todos";
    vista.mostrar = POR_PAGINA;
    await recargar();
    /** @type {HTMLElement | null} */ (contenedor.querySelector("#lbf-equipo"))?.focus();
  });

  // ---------- Descargar la planilla para firmar ----------

  /** El próximo partido sin jugar del equipo, aunque todavía no esté programado. Sirve para sugerir la fecha y el lado. */
  async function partidoSugerido(/** @type {string} */ equipoTemporadaId) {
    const [ctx, torneos] = await Promise.all([contextoTemporada(temporada.id), listarTorneos(temporada.id)]);
    const fechas = new Map((await listarFechas(torneos.map((t) => t.id))).map((f) => [f.id, f]));
    const sinJugar = (ctx.partidosPorEquipo.get(equipoTemporadaId) ?? [])
      .filter((p) => p.estado === "programado" || p.estado === "sin-programar")
      .map((p) => ({ partido: p, numero: fechas.get(p.fecha_id)?.numero, dia: p.dia ?? fechas.get(p.fecha_id)?.dia ?? "" }))
      // Las fechas sin día van al final, por número.
      .filter((x) => !x.dia || x.dia >= hoy)
      .sort((a, b) => (a.dia || "9999").localeCompare(b.dia || "9999") || (a.numero ?? 0) - (b.numero ?? 0));
    if (!sinJugar.length) return null;

    const { partido, numero, dia } = sinJugar[0];
    const esLocal = partido.local_id === equipoTemporadaId;
    const rival = todos.find((e) => e.id === (esLocal ? partido.visitante_id : partido.local_id))?.equipo.nombre ?? "";
    return { numero, dia, esLocal, rival };
  }

  async function abrirDescarga() {
    if (!datos.puedeDescargar || !datos.et) return;
    const { et } = datos;
    // Los de la lista vigente, estén o no habilitados, sin importar la búsqueda ni el filtro de la pantalla.
    const jugadores = datos.filas
      .filter((f) => !f.deBaja)
      .map(({ ins, jugador }) => ({ numero: ins.numero_lbf, nombre: jugador.nombre, apellido: jugador.apellido }));
    const sugerido = await partidoSugerido(et.id);

    /** @param {string} valor @param {string} etiqueta @param {boolean} elegido */
    const opcion = (valor, etiqueta, elegido) => html`<label class="f-lista-buena-fe__check">
      <input class="f-lista-buena-fe__check-control" type="radio" name="lado" value="${valor}" required ${elegido ? "checked" : ""}>
      <span class="f-lista-buena-fe__check-texto">${etiqueta}</span>
    </label>`;

    const formulario = html`<form class="ui-dialogo__form" data-form="descargar-planilla">
      <p class="f-lista-buena-fe__ayuda">
        ${et.equipo.nombre} · ${jugadores.length === 1 ? "1 jugador" : `${jugadores.length} jugadores`} de la lista de buena fe.
        ${sugerido ? `Completamos los datos del próximo partido: ${sugerido.dia ? `${formatearFechaCorta(sugerido.dia)} ` : ""}contra ${sugerido.rival}.` : ""}
      </p>
      ${campo({
        id: "planilla-fecha",
        etiqueta: "Número de fecha",
        control: html`<input class="ui-campo__control" id="planilla-fecha" name="fecha" type="number" min="1" step="1" inputmode="numeric" required value="${sugerido?.numero ?? ""}">`,
      })}
      <fieldset class="f-lista-buena-fe__fieldset">
        <legend class="f-lista-buena-fe__legend">${et.equipo.nombre} juega de</legend>
        ${opcion("local", "Local", sugerido?.esLocal === true)}
        ${opcion("visitante", "Visitante", sugerido?.esLocal === false)}
      </fieldset>
      <div class="f-lista-buena-fe__form-acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Descargar planilla", variante: "primario", tipo: "submit" })}
      </div>
    </form>`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: "Planilla de jugadores para firmar", contenido: formulario });
    dialogo.addEventListener("submit", (evento) => {
      evento.preventDefault();
      const fd = new FormData(/** @type {HTMLFormElement} */ (evento.target));
      const numFecha = Number(fd.get("fecha"));
      const pdf = generarPlanillaJugadores(numFecha, et.equipo.nombre, fd.get("lado") === "local", jugadores);
      descargarPdf(pdf, ["planilla-fecha", numFecha, et.equipo.nombre]);
      cerrar();
      mostrarToast(`Descargaste la planilla de ${et.equipo.nombre}.`);
    });
  }

  // ---------- Inscribir jugador ----------

  async function abrirInscripcion() {
    if (!datos.puedeInscribir) return;
    const { et } = datos;
    const cupos = await cuposDeEquipo(et.id);
    // El cuerpo neutral fija lo que se cobra en cada inscripción; al delegado se le cobra lo de la temporada.
    const fijaMontos = puede(usuario, "gestionar:contabilidad");
    const { monto_inscripcion: sugeridoInscripcion, monto_pase: sugeridoPase } = temporada.parametros;

    /** @param {boolean} conPase */
    const campoPase = (conPase) =>
      conPase
        ? campo({
            id: "ins-monto-pase",
            etiqueta: "Monto del pase",
            control: inputMonto({ id: "ins-monto-pase", nombre: "monto_pase", valor: sugeridoPase }),
            ayuda: "La temporada pasada terminó en otro equipo: se inscribe con pase (art. 20). Poné 0 si no se cobra.",
          })
        : "";

    /** @param {string} valor @param {string} [error] */
    const campoCedula = (valor, error) =>
      campo({
        id: "ins-cedula",
        etiqueta: "Cédula",
        control: inputCedula({ id: "ins-cedula", valor }),
        ayuda: "Escribila como quieras: 12345678 o 1.234.567-8. Si ya jugó en la liga, reutilizamos sus datos.",
        error,
      });

    /** @param {number | string} valor @param {string} [error] */
    const campoPena = (valor, error) =>
      campo({
        id: "ins-pena",
        etiqueta: "Pena en otra liga (partidos)",
        // TODO(C-10): hoy es un dato que se carga a mano; no hay consulta a OFI.
        control: html`<input class="ui-campo__control" id="ins-pena" name="pena" type="number" min="0" step="1" value="${valor}" inputmode="numeric">`,
        ayuda: `En OFI u otra organización deportiva. Con ${temporada.parametros.pena_externa_minima} o más no se puede inscribir.`,
        error,
      });

    const camposJugadorNuevo = () => html`
      ${campo({ id: "ins-nombre", etiqueta: "Nombre", control: html`<input class="ui-campo__control" id="ins-nombre" name="nombre" required autocomplete="off">` })}
      ${campo({ id: "ins-apellido", etiqueta: "Apellido", control: html`<input class="ui-campo__control" id="ins-apellido" name="apellido" required autocomplete="off">` })}
      ${campo({
        id: "ins-nacimiento",
        etiqueta: "Fecha de nacimiento",
        // TODO(C-03): la liga casi no la registra; se pide solo para el cupo Juvenil.
        control: html`<input class="ui-campo__control" id="ins-nacimiento" name="fecha_nacimiento" type="date" max="${hoy}">`,
        ayuda: "Obligatoria solo para el cupo Juvenil.",
      })}`;

    const formulario = html`<form class="ui-dialogo__form f-lista-buena-fe__form" data-form="inscribir">
      <p class="f-lista-buena-fe__ayuda">
        ${fijaMontos
          ? html`Se inscribe en <strong>${et.equipo.nombre}</strong> para la ${temporada.nombre}. Abajo fijás lo que se le cobra al equipo; si la temporada anterior
              estuvo en otro equipo, también el pase. Reuní la cédula, la foto y la firma para validarlas.`
          : html`Se inscribe en <strong>${et.equipo.nombre}</strong> para la ${temporada.nombre}. Se genera el cargo de inscripción de
              ${formatearMonto(sugeridoInscripcion)} a abonar a la liga por el delegado; si la temporada anterior estuvo en otro equipo, se suma el pase de
              ${formatearMonto(sugeridoPase)}. Reuní la cédula, la foto y la firma para que el cuerpo neutral las valide.`}
      </p>
      <div data-region="errores"></div>
      <fieldset class="f-lista-buena-fe__fieldset f-lista-buena-fe__fieldset--form">
        <legend class="f-lista-buena-fe__legend">Jugador</legend>
        <div class="f-lista-buena-fe__cedula">
          <div class="f-lista-buena-fe__cedula-campo" data-region="campo-cedula">${campoCedula("")}</div>
          ${boton({ texto: "Buscar", icono: "buscar", accion: "buscar-cedula" })}
        </div>
        <div class="f-lista-buena-fe__jugador-nuevo" data-region="jugador">${camposJugadorNuevo()}</div>
      </fieldset>
      <fieldset class="f-lista-buena-fe__fieldset f-lista-buena-fe__fieldset--form">
        <legend class="f-lista-buena-fe__legend">Inscripción</legend>
        ${campo({
          id: "ins-cupo",
          etiqueta: "Cupo",
          control: html`<select class="ui-campo__control" id="ins-cupo" name="cupo">
            <option value="">${SIN_CUPO}</option>
            ${Object.entries(CUPOS).map(([valor, texto]) => html`<option value="${valor}">${texto} (${cupos[valor].usados} de ${cupos[valor].tope} usados)</option>`)}
          </select>`,
          ayuda: "Primera: la temporada pasada jugó en mayores en una liga de FIFA u OFI. Oriundo: igual que Primera, pero ya estuvo en este equipo en alguna de las últimas 3 temporadas. Juvenil: viene del Consejo Único Juvenil; si cumple 18 este año no ocupa lugar.",
        })}
        ${campo({
          id: "ins-procedencia",
          etiqueta: "Viene de (opcional)",
          control: html`<input class="ui-campo__control" id="ins-procedencia" name="procedencia" autocomplete="off" list="ins-procedencias">
            <datalist id="ins-procedencias">${equipos.filter((e) => e.id !== et.id).map((e) => html`<option value="${e.equipo.nombre}"></option>`)}</datalist>`,
          ayuda: "Equipo o liga donde jugó antes, si corresponde.",
        })}
        <div data-region="campo-pena">${campoPena(0)}</div>
      </fieldset>
      ${fijaMontos
        ? html`<fieldset class="f-lista-buena-fe__fieldset f-lista-buena-fe__fieldset--form">
            <legend class="f-lista-buena-fe__legend">Lo que se cobra</legend>
            ${campo({
              id: "ins-monto",
              etiqueta: "Monto de la inscripción",
              control: inputMonto({ id: "ins-monto", nombre: "monto_inscripcion", valor: sugeridoInscripcion }),
              ayuda: "Se genera un cargo al equipo por este monto. Poné 0 si no se cobra.",
            })}
            <div data-region="campo-pase"></div>
          </fieldset>`
        : ""}
      <div class="f-lista-buena-fe__form-acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Inscribir jugador", variante: "primario", tipo: "submit" })}
      </div>
    </form>`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: "Inscribir jugador", contenido: formulario });
    const region = (/** @type {string} */ nombre) => /** @type {HTMLElement} */ (dialogo.querySelector(`[data-region="${nombre}"]`));
    const inputDeCedula = () => /** @type {HTMLInputElement} */ (dialogo.querySelector("#ins-cedula"));
    conectarInputCedula(inputDeCedula());
    inputDeCedula().focus();

    // La fecha de nacimiento es obligatoria solo con el cupo Juvenil. TODO(C-03)
    dialogo.addEventListener("change", (evento) => {
      if (/** @type {HTMLElement} */ (evento.target).id !== "ins-cupo") return;
      const nacimiento = /** @type {HTMLInputElement | null} */ (dialogo.querySelector("#ins-nacimiento"));
      if (nacimiento) nacimiento.required = /** @type {HTMLSelectElement} */ (evento.target).value === "juvenil";
    });

    let revisada = "";
    let existente = /** @type {Jugador | null} */ (null);

    /** @param {string} valor @param {string} [error] */
    const repintarCedula = (valor, error) => {
      pintar(region("campo-cedula"), campoCedula(valor, error));
      conectarInputCedula(inputDeCedula());
    };

    async function revisarCedula() {
      const valor = inputDeCedula().value.trim();
      if (!valor || valor === revisada) return;
      revisada = valor;
      if (!esCedulaValida(valor)) {
        repintarCedula(valor, "La cédula no es válida. Revisá el dígito verificador.");
        return;
      }
      if (dialogo.querySelector('[data-region="campo-cedula"] .ui-campo--error')) repintarCedula(formatearCedula(valor));

      const encontrado = await buscarJugadorPorCedula(valor);
      if ((encontrado?.id ?? null) === (existente?.id ?? null) && region("jugador").childElementCount) return;
      existente = encontrado;
      pintar(
        region("jugador"),
        encontrado
          ? alerta({
              tono: "info",
              titulo: `${encontrado.nombre} ${encontrado.apellido} ya está en la liga`,
              contenido: "Reutilizamos sus datos de otras temporadas: no hace falta cargarlos de nuevo.",
            })
          : camposJugadorNuevo(),
      );
      if (fijaMontos) pintar(region("campo-pase"), campoPase(!!encontrado && (await correspondePase(valor, et.id))));
    }

    dialogo.addEventListener("focusout", (evento) => {
      if (/** @type {HTMLElement} */ (evento.target).id === "ins-cedula") revisarCedula();
    });
    dialogo.addEventListener("click", (evento) => {
      if (/** @type {HTMLElement} */ (evento.target).closest('[data-accion="buscar-cedula"]')) {
        revisada = "";
        revisarCedula();
      }
    });

    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const form = /** @type {HTMLFormElement} */ (evento.target);
      const fd = new FormData(form);
      const cedula = String(fd.get("cedula") ?? "");
      const pena = Number(fd.get("pena") || 0);
      /** @param {string} nombre */
      const montoDe = (nombre) => (fd.has(nombre) ? (parsearMonto(String(fd.get(nombre))) ?? Number.NaN) : undefined);
      pintar(region("errores"), html``);

      const resultado = await inscribirJugador({
        equipo_temporada_id: et.id,
        cedula,
        nombre: String(fd.get("nombre") ?? ""),
        apellido: String(fd.get("apellido") ?? ""),
        fecha_nacimiento: String(fd.get("fecha_nacimiento") ?? ""),
        cupo: /** @type {import('../../core/domain/modelos.js').Cupo | null} */ (String(fd.get("cupo") ?? "") || null),
        procedencia: String(fd.get("procedencia") ?? ""),
        penaOfiPartidos: Number.isFinite(pena) ? pena : 0,
        fecha: hoy,
        usuarioId: usuario.id,
        montos: fijaMontos ? { inscripcion: montoDe("monto_inscripcion"), pase: montoDe("monto_pase") } : undefined,
      });

      if (!resultado.ok) {
        const deCedula = resultado.errores.filter((e) => e.codigo === "cedula-invalida" || e.codigo === "ya-inscripto");
        const dePena = resultado.errores.find((e) => e.codigo === "pena-ofi");
        const otros = resultado.errores.filter((e) => !deCedula.includes(e) && e !== dePena);
        if (deCedula.length) repintarCedula(cedula, deCedula.map((e) => e.texto).join(" "));
        if (dePena) pintar(region("campo-pena"), campoPena(pena, dePena.texto));
        if (otros.length) {
          pintar(
            region("errores"),
            alerta({ tono: "peligro", titulo: "No se pudo inscribir", contenido: html`${otros.map((e) => html`<p>${e.texto}</p>`)}` }),
          );
        }
        return;
      }

      cerrar();
      const { jugador, inscripcion, conPase, cobrado } = resultado;
      mostrarToast(
        `Inscribiste a ${jugador.nombre} ${jugador.apellido} con el N° ${inscripcion.numero_lbf}. ${!cobrado ? "No se generó ningún cargo" : conPase ? `Se cobra la inscripción con pase: ${formatearMonto(cobrado)}` : `Se generó el cargo de ${formatearMonto(cobrado)}`}.`,
      );
      vista.texto = "";
      vista.filtro = "todos";
      vista.orden = { clave: "numero", desc: true };
      vista.mostrar = POR_PAGINA;
      await recargar();
    });
  }

  // ---------- Documentación: entrega del delegado y revisión del cuerpo neutral ----------

  async function revisarLista() {
    if (!puede(usuario, "validar:lista-buena-fe")) return;
    const pendientes = documentosParaValidar(datos.filas.map((f) => f.ins), hoy);
    if (!pendientes.length) return;
    const ok = await confirmar({
      titulo: `Validar la lista de ${datos.et.equipo.nombre}`,
      texto: `Confirmá que revisaste ${pendientes.length === 1 ? "el documento presentado pendiente" : `los ${pendientes.length} documentos presentados pendientes`} de validación. Los documentos sin presentar seguirán pendientes.`,
      textoConfirmar: "Validar lista",
    });
    if (!ok) return;
    try {
      const cantidad = await validarListaBuenaFe(datos.et.id, hoy, usuario);
      await recargar();
      mostrarToast(`Validaste ${cantidad} ${cantidad === 1 ? "documento" : "documentos"} de la lista de buena fe.`);
    } catch (error) {
      mostrarToast(error.message || "No se pudo validar la lista. Volvé a intentar.", { tono: "peligro" });
    }
  }

  /** @param {string} inscripcionId */
  function abrirDocumentacion(inscripcionId) {
    if (!datos.puedeValidar && !datos.puedePresentar) return;
    const fila = datos.filas.find((f) => f.ins.id === inscripcionId);
    if (!fila) return;
    const { ins, jugador } = fila;
    const nombre = `${jugador.nombre} ${jugador.apellido}`;

    const esRevision = datos.puedeValidar;
    /** @param {string} name @param {string} etiqueta @param {string | null} dia @param {string} textoSi @param {string} textoNo @param {boolean} [bloqueado] */
    const check = (name, etiqueta, dia, textoSi, textoNo, bloqueado = false) => html`<label class="f-lista-buena-fe__check">
      <input class="f-lista-buena-fe__check-control" type="checkbox" name="${name}" ${dia ? "checked" : ""} ${bloqueado ? "disabled" : ""}>
      <span class="f-lista-buena-fe__check-texto">
        <span>${etiqueta}</span>
        <span class="f-lista-buena-fe__check-ayuda">${dia ? `${textoSi} el ${formatearFecha(dia)}` : textoNo}</span>
      </span>
    </label>`;

    const formulario = html`<form class="ui-dialogo__form" data-form="documentacion">
      <p class="f-lista-buena-fe__ayuda">${nombre} · N° ${ins.numero_lbf} · ${datos.et.equipo.nombre}</p>
      ${esRevision ? "" : html`<p class="f-lista-buena-fe__ayuda">Marcá la documentación que entregás a la liga. El cuerpo neutral la revisa y valida después.</p>`}
      <fieldset class="f-lista-buena-fe__fieldset">
        <legend class="f-lista-buena-fe__legend">${esRevision ? "Validación de documentación" : "Documentación presentada"}</legend>
        ${DOCUMENTOS.map(([clave, etiqueta]) => {
          const presentadaEl = fechaDocumentoPresentado(ins, clave);
          return esRevision
            ? check(clave, etiqueta, ins[`${clave}_validada_el`], "Validada", presentadaEl ? `Presentada el ${formatearFecha(presentadaEl)} · Sin validar` : "Sin presentar")
            : check(clave, etiqueta, presentadaEl, ins[`${clave}_validada_el`] ? "Validada por la liga" : "Presentada", "Sin presentar", !!presentadaEl);
        })}
      </fieldset>
      ${esRevision ? html`<fieldset class="f-lista-buena-fe__fieldset">
        <legend class="f-lista-buena-fe__legend">Liga oficial</legend>
        ${check("descartado", "Jugó en la liga oficial esta temporada (queda descartado)", ins.descartado_desde, "Descartado desde", "No está descartado")}
      </fieldset>` : ""}
      <div class="f-lista-buena-fe__form-acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: esRevision ? "Guardar validación" : "Presentar documentación", variante: "primario", tipo: "submit" })}
      </div>
    </form>`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: "Documentación del jugador", contenido: formulario });

    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const form = /** @type {HTMLFormElement} */ (evento.target);
      const marcado = (/** @type {string} */ n) => /** @type {HTMLInputElement} */ (form.elements.namedItem(n)).checked;

      if (!esRevision) {
        const guardar = /** @type {HTMLButtonElement} */ (form.querySelector('[type="submit"]'));
        guardar.disabled = true;
        try {
          await presentarDocumentacion(ins.id, DOCUMENTOS.filter(([clave]) => marcado(clave)).map(([clave]) => clave), hoy, usuario);
          cerrar();
          await recargar();
          mostrarToast("Presentaste la documentación. Queda pendiente de validación por la liga.");
        } catch (error) {
          guardar.disabled = false;
          mostrarToast(error.message || "No se pudo presentar la documentación. Volvé a intentar.", { tono: "peligro" });
        }
        return;
      }

      // TODO(C-08): "jugó en la liga oficial" es una marca manual del cuerpo neutral.
      const descartar = marcado("descartado");
      if (descartar && !ins.descartado_desde) {
        const ok = await confirmar({
          titulo: `¿Marcar a ${nombre} como descartado?`,
          texto: "Jugó en la liga oficial durante la temporada: no va a estar habilitado por el resto de la temporada.",
          textoConfirmar: "Marcar como descartado",
          peligro: true,
        });
        if (!ok) return;
      }

      // TODO(C-07): se guarda el día de la validación, para saber si estaba habilitado en cada partido.
      for (const [clave] of DOCUMENTOS) {
        const antes = !!ins[`${clave}_validada_el`];
        if (marcado(clave) !== antes) await validarDocumento(ins.id, clave, marcado(clave), hoy, usuario);
      }
      if (descartar !== !!ins.descartado_desde) await marcarDescartado(ins.id, descartar ? hoy : null);

      cerrar();
      await recargar();
      const nueva = datos.filas.find((f) => f.ins.id === ins.id);
      const cuando = datos.esProximo ? `para el ${formatearFechaCorta(datos.fecha)}` : "hoy";
      if (nueva?.hab?.habilitado) {
        mostrarToast(`Guardaste la documentación: ${nombre} quedó habilitado ${cuando}.`);
      } else {
        const motivo = nueva?.hab?.motivos[0]?.texto ?? "";
        mostrarToast(`Guardaste la documentación. ${nombre} sigue no habilitado: ${motivo}`, { tono: "info" });
      }
    });
  }

  pintarPantalla();
  // Desde el inicio se llega con `#/lista-buena-fe?inscribir` para abrir directo el formulario.
  if (location.hash.includes("?inscribir")) {
    history.replaceState(null, "", "#/lista-buena-fe");
    if (datos.puedeInscribir) abrirInscripcion();
  }
}
