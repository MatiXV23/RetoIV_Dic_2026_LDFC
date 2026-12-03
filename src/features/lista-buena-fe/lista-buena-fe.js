/**
 * Lista de buena fe (el delegado la ve como "Mi equipo").
 * - Lista anual de jugadores de un equipo con su estado de habilitación para el próximo partido.
 * - El delegado inscribe jugadores y presenta documentación a la liga.
 * - El cuerpo neutral valida cédula, foto y firma, y marca a los descartados por la liga oficial.
 * - De otros equipos, el delegado ve solo nombre, número y estado. TODO(C-18)
 */

import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { esCedulaValida } from "../../core/domain/cedula.js";
import { deudaTotal } from "../../core/domain/deuda.js";
import { documentosParaValidar, fechaDocumentoPresentado } from "../../core/domain/lista-buena-fe.js";
import { equiposDeTemporada } from "../../core/data/equipos.js";
import { contextoTemporada, habilitacionEnContexto, habilitacionVisible, proximoPartido } from "../../core/data/habilitaciones.js";
import { buscarJugadorPorCedula, inscribirJugador, marcarDescartado, presentarDocumentacion, validarDocumento, validarListaBuenaFe } from "../../core/data/inscripciones.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { formatearCedula, formatearFecha, formatearFechaCorta, formatearMonto, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado as estadoUi } from "../../shared/ui/estado.js";
import { conectarInputCedula, inputCedula } from "../../shared/ui/input-cedula.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('../../core/domain/modelos.js').Jugador} Jugador */
/** @typedef {import('../../core/domain/modelos.js').Habilitacion} Habilitacion */

const POR_PAGINA = 25;

/** TODO(C-04): el cupo es un dato de la inscripción; la app no lo valida. */
const CUPOS = { primera: "Primera", oriundo: "Oriundo", juvenil: "Juvenil" };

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
 */

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const hoy = hoyIso();
  const temporada = await temporadaActual(hoy);
  const equipos = await equiposDeTemporada(temporada.id);

  if (!equipos.length) {
    pintar(contenedor, vacio({ icono: "lista", titulo: "No hay equipos en la temporada", texto: "Cuando el cuerpo neutral cargue los equipos, vas a ver sus listas acá." }));
    return;
  }

  const miEquipo = equipoDelUsuario(usuario);
  const vista = {
    equipoTemporadaId: (equipos.find((e) => e.equipoId === miEquipo) ?? equipos[0]).id,
    texto: "",
    filtro: "todos",
    orden: { clave: "numero", desc: false },
    mostrar: POR_PAGINA,
  };

  /** Datos del equipo elegido, ya calculados. */
  let datos = await cargar();

  async function cargar() {
    const ctx = await contextoTemporada(temporada.id);
    const et = /** @type {(typeof equipos)[number]} */ (equipos.find((e) => e.id === vista.equipoTemporadaId));
    const proximo = proximoPartido(ctx, et.id, hoy);
    const fecha = proximo?.dia ?? hoy;
    let rival = "";
    if (proximo) {
      const rivalId = proximo.localId === et.id ? proximo.visitanteId : proximo.localId;
      const etRival = ctx.equiposTemporada.get(rivalId);
      rival = (etRival && ctx.equipos.get(etRival.equipoId)?.nombre) ?? "";
    }

    /** @type {FilaJugador[]} */
    const filas = ctx.inscripciones
      .filter((i) => i.equipoTemporadaId === et.id && !i.anulacion)
      .flatMap((ins) => {
        const jugador = ctx.jugadores.get(ins.jugadorId);
        if (!jugador) return [];
        const deBaja = !!(ins.baja && ins.baja.fecha <= hoy);
        const cargos = ctx.cargosPorInscripcion.get(ins.id) ?? [];
        const movimientos = cargos.flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []);
        return [
          {
            ins,
            jugador,
            deBaja,
            hab: deBaja ? null : habilitacionVisible(habilitacionEnContexto(ctx, ins, fecha), usuario, et.equipoId),
            deuda: deudaTotal(cargos, movimientos, hoy),
            faltan: DOCUMENTOS.filter(([clave]) => !ins[`${clave}ValidadaEl`]).map(([clave]) => clave === "cedula" ? "cédula" : clave),
          },
        ];
      });

    return {
      et,
      fecha,
      esProximo: !!proximo,
      rival,
      filas,
      verDatos: puede(usuario, "ver:datos-personales", { equipoId: et.equipoId }),
      verDeuda: puede(usuario, "ver:deuda", { equipoId: et.equipoId }),
      puedeInscribir: puede(usuario, "inscribir:jugador", { equipoId: et.equipoId }),
      puedeValidar: puede(usuario, "validar:inscripcion"),
      puedePresentar: puede(usuario, "presentar:documentacion", { equipoId: et.equipoId }),
    };
  }

  // ---------- Pintado ----------

  function pintarPantalla() {
    const { et, fecha, esProximo, rival, filas, verDatos, puedeInscribir, puedeValidar } = datos;
    const activos = filas.filter((f) => !f.deBaja);
    const pendientes = documentosParaValidar(filas.map((f) => f.ins), hoy);
    const listaValidada = activos.length > 0 && activos.every((f) => !f.faltan.length);
    const habilitados = activos.filter((f) => f.hab?.habilitado).length;
    const titulo = et.equipoId === miEquipo ? "Mi equipo" : "Lista de buena fe";
    const cuando = esProximo ? `para el ${formatearFechaCorta(fecha)}${rival ? ` contra ${rival}` : ""}` : "para hoy";

    pintar(
      contenedor,
      html`<section class="l-pagina f-lista-buena-fe">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>${titulo}</h1>
            <p class="l-pagina__subtitulo">${temporada.nombre} · ${et.equipo.nombre}</p>
          </div>
          ${puedeInscribir && puedeValidar ? boton({ texto: "Inscribir jugador", accion: "inscribir" }) : ""}
          ${puedeValidar || puedeInscribir
            ? html`<div class="f-lista-buena-fe__accion">
                ${puedeValidar
                  ? boton({ texto: "Validar lista", variante: "primario", accion: "validar-lista", bloque: true, deshabilitado: !pendientes.length })
                  : boton({ texto: "Inscribir jugador", variante: "primario", accion: "inscribir", bloque: true })}
              </div>`
            : ""}
        </header>

        <div class="f-lista-buena-fe__equipo">
          ${escudo(et.equipo, { tamano: "md" })}
          <div class="f-lista-buena-fe__select">
            ${campo({
              id: "lbf-equipo",
              etiqueta: "Equipo",
              control: html`<select class="ui-campo__control" id="lbf-equipo">
                ${equipos.map((e) => html`<option value="${e.id}" ${e.id === et.id ? "selected" : ""}>${e.equipo.nombre}</option>`)}
              </select>`,
            })}
          </div>
        </div>

        ${verDatos
          ? html`<div class="f-lista-buena-fe__validacion">
              ${estadoUi(listaValidada ? "cumplida" : "pendiente", listaValidada ? "Lista validada" : "Lista pendiente de validación")}
              <p class="f-lista-buena-fe__ayuda">El delegado carga los jugadores y reúne la documentación. El cuerpo neutral revisa y valida la lista.</p>
              <p class="f-lista-buena-fe__ayuda">${pendientes.length} ${pendientes.length === 1 ? "documento presentado" : "documentos presentados"} por validar. La habilitación también depende de las deudas y sanciones.</p>
            </div>`
          : alerta({ tono: "info", titulo: "Ves la información pública de este equipo", contenido: "De los jugadores de otros equipos se muestran solo el nombre, el número y el estado." })}

        <ul class="f-lista-buena-fe__resumen" role="list">
          <li><strong class="u-numeros">${activos.length}</strong> en la lista</li>
          <li><strong class="u-numeros">${habilitados}</strong> habilitados</li>
          <li><strong class="u-numeros">${activos.length - habilitados}</strong> no habilitados</li>
          <li class="f-lista-buena-fe__cuando">Estado calculado ${cuando}</li>
        </ul>

        <div class="f-lista-buena-fe__filtros">
          ${busquedaLista({
            id: "lbf-buscar",
            etiqueta: verDatos ? "Buscar por nombre, número o cédula" : "Buscar por nombre o número",
            placeholder: verDatos ? "Nombre, N° o cédula" : "Nombre o N°",
            valor: vista.texto,
          })}
          <div class="f-lista-buena-fe__chips" role="group" aria-label="Filtrar por estado">
            ${FILTROS.map(
              ([valor, texto]) => html`<button class="f-lista-buena-fe__chip" type="button" data-accion="filtrar" data-valor="${valor}"
                aria-pressed="${String(vista.filtro === valor)}">${texto}</button>`,
            )}
          </div>
        </div>

        <div class="f-lista-buena-fe__lista" data-region="lista"></div>
      </section>`,
    );
    pintarLista();
  }

  function pintarLista() {
    const region = contenedor.querySelector('[data-region="lista"]');
    if (!region) return;
    const { filas, verDatos, verDeuda, puedeValidar, puedePresentar } = datos;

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
        return String(f.ins.numero) === digitos || (verDatos && digitos.length >= 4 && f.jugador.cedula.includes(digitos));
      }
      const nombre = normalizarBusqueda(`${f.jugador.nombre} ${f.jugador.apellido}`);
      return palabras.every((p) => nombre.includes(p));
    });

    /** @type {Record<string, (f: FilaJugador) => string | number>} */
    const valores = {
      numero: (f) => f.ins.numero,
      jugador: (f) => `${f.jugador.apellido} ${f.jugador.nombre}`,
      cupo: (f) => CUPOS[f.ins.cupo],
      estado: (f) => (f.hab?.habilitado ? 1 : 0),
      deuda: (f) => f.deuda,
    };
    const ordenadas = ordenarPor(visibles, valores[vista.orden.clave] ?? valores.numero, vista.orden.desc);
    const mostradas = ordenadas.slice(0, vista.mostrar);

    const columnas = [
      { clave: "numero", titulo: "N°", ordenable: true, numerica: true },
      { clave: "jugador", titulo: "Jugador", ordenable: true, principal: true },
      { clave: "cupo", titulo: "Cupo", ordenable: true },
      { clave: "estado", titulo: "Estado", ordenable: true },
      ...(verDatos ? [{ clave: "documentacion", titulo: "Documentación" }] : []),
      ...(verDeuda ? [{ clave: "deuda", titulo: "Deuda", ordenable: true, numerica: true }] : []),
      ...(puedeValidar || puedePresentar ? [{ clave: "acciones", titulo: "Acciones" }] : []),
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
          texto: consulta || vista.filtro !== "todos" ? "Probá con otro nombre o sacá el filtro." : "Inscribí al primer jugador de la lista.",
        }),
        filas: mostradas.map((f) => ({
          id: f.ins.id,
          href: enlace("jugadores", f.jugador.id),
          atenuada: f.deBaja,
          celdas: {
            numero: f.ins.numero,
            jugador: html`<span class="f-lista-buena-fe__jugador">
              <span>${f.jugador.nombre} ${f.jugador.apellido}</span>
              ${verDatos ? html`<span class="f-lista-buena-fe__ci">CI ${formatearCedula(f.jugador.cedula)}</span>` : ""}
            </span>`,
            cupo: CUPOS[f.ins.cupo],
            estado: celdaEstado(f),
            documentacion: f.faltan.length
              ? html`<span class="f-lista-buena-fe__estado">
                  ${estadoUi("pendiente", `Sin validar: ${f.faltan.join(", ")}`)}
                  <span class="f-lista-buena-fe__motivo">${DOCUMENTOS.filter(([clave]) => !fechaDocumentoPresentado(f.ins, clave)).length
                    ? `Sin presentar: ${DOCUMENTOS.filter(([clave]) => !fechaDocumentoPresentado(f.ins, clave)).map(([clave]) => clave === "cedula" ? "cédula" : clave).join(", ")}`
                    : "Presentada a la liga"}</span>
                </span>`
              : estadoUi("cumplida", "Validada por la liga"),
            deuda: f.deuda > 0 ? estadoUi("deuda", formatearMonto(f.deuda)) : "—",
            acciones: f.deBaja ? "" : boton({ texto: "Documentación", variante: "secundario", accion: "documentacion", valor: f.ins.id }),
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
    const extra = hab.motivos.length > 1 ? ` (y ${hab.motivos.length - 1} más)` : "";
    return html`<span class="f-lista-buena-fe__estado">
      ${estadoUi("no-habilitado")}
      <span class="f-lista-buena-fe__motivo">${hab.motivos[0].texto}${extra}</span>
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
    if (accion === "documentacion") abrirDocumentacion(valor);
    if (accion === "validar-lista") revisarLista();
    if (accion === "filtrar") {
      vista.filtro = valor;
      vista.mostrar = POR_PAGINA;
      contenedor.querySelectorAll(".f-lista-buena-fe__chip").forEach((chip) => {
        chip.setAttribute("aria-pressed", String(chip.getAttribute("data-valor") === valor));
      });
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
    vista.equipoTemporadaId = objetivo.value;
    vista.texto = "";
    vista.filtro = "todos";
    vista.mostrar = POR_PAGINA;
    await recargar();
    /** @type {HTMLElement | null} */ (contenedor.querySelector("#lbf-equipo"))?.focus();
  });

  // ---------- Inscribir jugador ----------

  function abrirInscripcion() {
    if (!datos.puedeInscribir) return;
    const { et } = datos;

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
        etiqueta: "Pena de OFI (partidos)",
        // TODO(C-10): hoy es un dato que se carga a mano; no hay consulta a OFI.
        control: html`<input class="ui-campo__control" id="ins-pena" name="pena" type="number" min="0" step="1" value="${valor}" inputmode="numeric">`,
        ayuda: `Con más de ${temporada.parametros.penaOfiMaxima} partidos de pena no se puede inscribir.`,
        error,
      });

    const camposJugadorNuevo = () => html`
      ${campo({ id: "ins-nombre", etiqueta: "Nombre", control: html`<input class="ui-campo__control" id="ins-nombre" name="nombre" required autocomplete="off">` })}
      ${campo({ id: "ins-apellido", etiqueta: "Apellido", control: html`<input class="ui-campo__control" id="ins-apellido" name="apellido" required autocomplete="off">` })}
      ${campo({
        id: "ins-nacimiento",
        etiqueta: "Fecha de nacimiento",
        // TODO(C-03): la fecha de nacimiento se pide para el cupo Juvenil.
        control: html`<input class="ui-campo__control" id="ins-nacimiento" name="fechaNacimiento" type="date" required max="${hoy}">`,
      })}`;

    const formulario = html`<form class="ui-dialogo__form f-lista-buena-fe__form" data-form="inscribir">
      <p class="f-lista-buena-fe__ayuda">
        Se inscribe en <strong>${et.equipo.nombre}</strong> para la ${temporada.nombre}. Se genera el cargo de inscripción de
        ${formatearMonto(temporada.parametros.montoInscripcion)} a abonar a la liga por el delegado. Reuní la cédula, la foto y la firma para que el cuerpo neutral las valide.
      </p>
      <div data-region="errores"></div>
      <div class="f-lista-buena-fe__cedula">
        <div class="f-lista-buena-fe__cedula-campo" data-region="campo-cedula">${campoCedula("")}</div>
        ${boton({ texto: "Buscar", icono: "buscar", accion: "buscar-cedula" })}
      </div>
      <div class="f-lista-buena-fe__jugador-nuevo" data-region="jugador">${camposJugadorNuevo()}</div>
      ${campo({
        id: "ins-cupo",
        etiqueta: "Cupo",
        control: html`<select class="ui-campo__control" id="ins-cupo" name="cupo" required>
          ${Object.entries(CUPOS).map(([valor, texto]) => html`<option value="${valor}">${texto}</option>`)}
        </select>`,
        ayuda: "Primera: jugó el año pasado en una liga de OFI. Oriundo: 3 temporadas en el equipo. Juvenil: menor de 18.",
      })}
      <div data-region="campo-pena">${campoPena(0)}</div>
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
      pintar(region("errores"), html``);

      const resultado = await inscribirJugador({
        equipoTemporadaId: et.id,
        cedula,
        nombre: String(fd.get("nombre") ?? ""),
        apellido: String(fd.get("apellido") ?? ""),
        fechaNacimiento: String(fd.get("fechaNacimiento") ?? ""),
        cupo: /** @type {import('../../core/domain/modelos.js').Cupo} */ (String(fd.get("cupo"))),
        penaOfiPartidos: Number.isFinite(pena) ? pena : 0,
        fecha: hoy,
        usuarioId: usuario.id,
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
      const { jugador, inscripcion } = resultado;
      mostrarToast(
        `Inscribiste a ${jugador.nombre} ${jugador.apellido} con el N° ${inscripcion.numero}. Se generó el cargo de ${formatearMonto(temporada.parametros.montoInscripcion)}.`,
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
      <p class="f-lista-buena-fe__ayuda">${nombre} · N° ${ins.numero} · ${datos.et.equipo.nombre}</p>
      ${esRevision ? "" : html`<p class="f-lista-buena-fe__ayuda">Marcá la documentación que entregás a la liga. El cuerpo neutral la revisa y valida después.</p>`}
      <fieldset class="f-lista-buena-fe__fieldset">
        <legend class="f-lista-buena-fe__legend">${esRevision ? "Validación de documentación" : "Documentación presentada"}</legend>
        ${DOCUMENTOS.map(([clave, etiqueta]) => {
          const presentadaEl = fechaDocumentoPresentado(ins, clave);
          return esRevision
            ? check(clave, etiqueta, ins[`${clave}ValidadaEl`], "Validada", presentadaEl ? `Presentada el ${formatearFecha(presentadaEl)} · Sin validar` : "Sin presentar")
            : check(clave, etiqueta, presentadaEl, ins[`${clave}ValidadaEl`] ? "Validada por la liga" : "Presentada", "Sin presentar", !!presentadaEl);
        })}
      </fieldset>
      ${esRevision ? html`<fieldset class="f-lista-buena-fe__fieldset">
        <legend class="f-lista-buena-fe__legend">Liga oficial</legend>
        ${check("descartado", "Jugó en la liga oficial esta temporada (queda descartado)", ins.descartadoDesde, "Descartado desde", "No está descartado")}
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
      if (descartar && !ins.descartadoDesde) {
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
        const antes = !!ins[`${clave}ValidadaEl`];
        if (marcado(clave) !== antes) await validarDocumento(ins.id, clave, marcado(clave), hoy, usuario);
      }
      if (descartar !== !!ins.descartadoDesde) await marcarDescartado(ins.id, descartar ? hoy : null);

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
}
