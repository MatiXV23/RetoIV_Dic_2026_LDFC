/**
 * Historial de sanciones, solo para el cuerpo neutral: todas las suspensiones y multas, de una temporada
 * o de todas, con tres vistas (cada sanción, por equipo y por jugador).
 * Es solo consulta: las sanciones se cargan, se fallan y se anulan en la ficha del jugador y en Equipos.
 * El estado se calcula para hoy. Nada se borra: las anuladas siguen en el historial.
 */

import { usuarioActual } from "../../core/auth/sesion.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { sancionesDeTemporada } from "../../core/data/sanciones.js";
import { listarTemporadas, temporadaActual } from "../../core/data/temporadas.js";
import { aPesos } from "../../core/domain/cotizaciones.js";
import { saldoCargo, saldoEnPesos } from "../../core/domain/deuda.js";
import { ROLES_SANCIONABLES, estadoSancion, fechasPendientes } from "../../core/domain/sanciones.js";
import { formatearFecha, formatearImporte, formatearMonto, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { campo } from "../../shared/ui/campo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { busquedaLista, listaTabla, normalizarBusqueda, ordenarPor } from "../../shared/ui/lista-tabla.js";
import { segmentos } from "../../shared/ui/segmentos.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Sancion} Sancion */
/** @typedef {import('../../core/domain/modelos.js').Equipo} Equipo */
/** @typedef {import('../../core/domain/modelos.js').EstadoSancion} EstadoSancion */

const POR_PAGINA = 25;

const VISTAS = [
  { valor: "sanciones", texto: "Sanciones" },
  { valor: "equipos", texto: "Por equipo" },
  { valor: "jugadores", texto: "Por jugador" },
];

const ORIGEN = {
  roja: "Roja",
  acumulacion: "Acumulación de amarillas",
  "multa-rojas": "Multa por expulsados",
  manual: "Manual",
};

const ORDEN_ESTADO = { vigente: 0, cumplida: 1, anulada: 2 };

/**
 * Una sanción con todo lo que hace falta para mostrarla y filtrarla.
 * @typedef {Object} Registro
 * @property {Sancion} sancion
 * @property {string} temporada  nombre de la temporada
 * @property {string} sancionado  jugador, integrante del cuerpo técnico o equipo
 * @property {string} equipoNombre
 * @property {string} equipoClave  id del equipo permanente (agrupa las temporadas)
 * @property {Equipo | undefined} equipo
 * @property {EstadoSancion} estado
 * @property {number} pendientes  fechas que le quedan (suspensiones vigentes)
 * @property {number} saldo  lo que falta pagar (multas), en pesos al valor de hoy
 * @property {number} montoPesos  la multa en pesos al valor del día de la sanción
 */

/**
 * Totales de un equipo en la vista "Por equipo". Las anuladas no suman.
 * @typedef {{ clave: string, nombre: string, equipo: Equipo | undefined, suspensiones: number, fechas: number, multas: number, monto: number, vigentes: number }} GrupoEquipo
 */

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  pintar(contenedor, skeleton());
  if (!usuarioActual()) return;
  const hoy = hoyIso();
  const temporadas = await listarTemporadas();
  const actual = await temporadaActual(hoy);

  /** Filtros: sobreviven a cada repintado. `temporada` vacío = todas. */
  const filtros = {
    vista: "sanciones",
    temporada: actual.id,
    equipo: "",
    tipo: "",
    estado: "",
    texto: "",
    orden: { clave: "fecha", desc: true },
    mostrar: POR_PAGINA,
  };

  /** @type {Registro[]} */
  const registros = [];
  for (const t of temporadas) registros.push(...(await registrosDeTemporada(t, hoy)));

  /** Equipos que tienen alguna sanción, para el selector. */
  const equiposConSanciones = [...new Map(registros.map((r) => [r.equipoClave, r.equipoNombre])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1], "es"),
  );

  function pintarPagina() {
    pintar(
      contenedor,
      html`<section class="l-pagina f-sanciones">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Sanciones</h1>
            <p class="l-pagina__subtitulo">Historial de suspensiones y multas. Para cargar, fallar o anular una sanción, entrá a la ficha del jugador o a Equipos.</p>
          </div>
        </header>

        ${segmentos({ etiqueta: "Cómo ver las sanciones", accion: "vista", elegido: filtros.vista, opciones: VISTAS })}

        <div class="f-sanciones__filtros">
          ${busquedaLista({ id: "sanciones-buscar", etiqueta: "Buscar por jugador o equipo", placeholder: "Buscá por jugador o equipo", valor: filtros.texto })}
          ${campo({
            id: "sanciones-equipo",
            etiqueta: "Equipo",
            control: html`<select class="ui-campo__control" id="sanciones-equipo" name="equipo">
              <option value="">Todos los equipos</option>
              ${equiposConSanciones.map(([id, nombre]) => html`<option value="${id}" ${filtros.equipo === id ? "selected" : ""}>${nombre}</option>`)}
            </select>`,
          })}
        </div>

        <details class="f-sanciones__mas-filtros" ${filtros.tipo || filtros.estado || filtros.temporada !== actual.id ? "open" : ""}>
          <summary class="f-sanciones__mas-filtros-titulo">Más filtros</summary>
          <div class="f-sanciones__filtros">
            ${campo({
              id: "sanciones-temporada",
              etiqueta: "Temporada",
              control: html`<select class="ui-campo__control" id="sanciones-temporada" name="temporada">
                ${temporadas.map((t) => html`<option value="${t.id}" ${filtros.temporada === t.id ? "selected" : ""}>${t.nombre}</option>`)}
                <option value="" ${filtros.temporada === "" ? "selected" : ""}>Todas las temporadas</option>
              </select>`,
            })}
            ${campo({
              id: "sanciones-tipo",
              etiqueta: "Tipo",
              control: html`<select class="ui-campo__control" id="sanciones-tipo" name="tipo">
                <option value="">Suspensiones y multas</option>
                <option value="suspension" ${filtros.tipo === "suspension" ? "selected" : ""}>Solo suspensiones</option>
                <option value="multa" ${filtros.tipo === "multa" ? "selected" : ""}>Solo multas</option>
              </select>`,
            })}
            ${campo({
              id: "sanciones-estado",
              etiqueta: "Estado",
              control: html`<select class="ui-campo__control" id="sanciones-estado" name="estado">
                <option value="">Todos</option>
                <option value="vigente" ${filtros.estado === "vigente" ? "selected" : ""}>Vigentes</option>
                <option value="cumplida" ${filtros.estado === "cumplida" ? "selected" : ""}>Cumplidas o pagadas</option>
                <option value="anulada" ${filtros.estado === "anulada" ? "selected" : ""}>Anuladas</option>
              </select>`,
            })}
          </div>
        </details>

        <p class="f-sanciones__resumen" role="status" data-resumen></p>
        <div data-lista></div>
      </section>`,
    );
    pintarLista();
  }

  /** Registros que pasan los filtros (sin contar la vista). */
  function filtrados() {
    const texto = normalizarBusqueda(filtros.texto);
    return registros.filter((r) => {
      if (filtros.temporada && r.sancion.temporada_id !== filtros.temporada) return false;
      if (filtros.equipo && r.equipoClave !== filtros.equipo) return false;
      if (filtros.tipo && r.sancion.tipo !== filtros.tipo) return false;
      if (filtros.estado && r.estado !== filtros.estado) return false;
      if (texto && !normalizarBusqueda(`${r.sancionado} ${r.equipoNombre}`).includes(texto)) return false;
      return true;
    });
  }

  function pintarLista() {
    const lugar = contenedor.querySelector("[data-lista]");
    const resumen = contenedor.querySelector("[data-resumen]");
    if (!lugar || !resumen) return;
    const lista = filtrados();
    resumen.textContent = textoResumen(lista);
    if (filtros.vista === "equipos") pintar(lugar, tablaPorEquipo(lista));
    else if (filtros.vista === "jugadores") pintar(lugar, tablaPorJugador(lista));
    else pintar(lugar, tablaSanciones(lista));
  }

  /** "49 sanciones · 6 vigentes · $ 3.600 de multas impagas". */
  function textoResumen(/** @type {Registro[]} */ lista) {
    const vigentes = lista.filter((r) => r.estado === "vigente").length;
    const impago = lista.reduce((t, r) => t + (r.estado === "vigente" ? r.saldo : 0), 0);
    return [
      lista.length === 1 ? "1 sanción" : `${lista.length} sanciones`,
      vigentes === 1 ? "1 vigente" : `${vigentes} vigentes`,
      impago > 0 ? `${formatearMonto(impago)} de multas impagas` : "",
    ]
      .filter(Boolean)
      .join(" · ");
  }

  const sinResultados = () =>
    vacio({ icono: "tarjeta", titulo: "No hay sanciones con esos filtros", texto: "Probá con otra temporada, otro equipo o quitá la búsqueda." });

  /** Vista "Sanciones": una fila por sanción. */
  function tablaSanciones(/** @type {Registro[]} */ lista) {
    const { clave, desc } = filtros.orden;
    /** @type {Record<string, (r: Registro) => string | number>} */
    const valores = {
      fecha: (r) => r.sancion.fecha,
      sancionado: (r) => r.sancionado,
      equipo: (r) => r.equipoNombre,
      estado: (r) => ORDEN_ESTADO[r.estado],
    };
    const ordenada = ordenarPor(lista, valores[clave] ?? valores.fecha, desc);
    const variasTemporadas = !filtros.temporada && temporadas.length > 1;

    return listaTabla({
      etiqueta: "Historial de sanciones",
      orden: filtros.orden,
      total: ordenada.length,
      columnas: [
        { clave: "sancionado", titulo: "Sancionado", principal: true, ordenable: true },
        { clave: "equipo", titulo: "Equipo", ordenable: true, sinEtiqueta: true },
        { clave: "detalle", titulo: "Sanción", sinEtiqueta: true },
        { clave: "fecha", titulo: "Desde", ordenable: true, fin: true },
        ...(variasTemporadas ? [{ clave: "temporada", titulo: "Temporada", soloDesktop: true }] : []),
        { clave: "estado", titulo: "Estado", ordenable: true, sinEtiqueta: true },
        { clave: "partido", titulo: "Partido", soloDesktop: true },
      ],
      filas: ordenada.slice(0, filtros.mostrar).map((r) => ({
        id: r.sancion.id,
        href: r.sancion.jugador_id ? `#/jugadores/${r.sancion.jugador_id}` : undefined,
        atenuada: r.estado === "anulada",
        celdas: {
          sancionado: r.sancionado,
          equipo: equipoConEscudo(r),
          detalle: detalleSancion(r.sancion),
          fecha: formatearFecha(r.sancion.fecha),
          temporada: r.temporada,
          estado: estadoRegistro(r),
          partido: r.sancion.partido_id ? html`<a class="f-sanciones__legajo" href="#/partidos/${r.sancion.partido_id}">Ver legajo</a>` : "",
        },
      })),
      vacio: sinResultados(),
    });
  }

  /** Vista "Por equipo": cuántas sanciones tiene cada equipo, sumando las de sus jugadores. */
  function tablaPorEquipo(/** @type {Registro[]} */ lista) {
    /** @type {Map<string, GrupoEquipo>} */
    const grupos = new Map();
    for (const r of lista) {
      const g = grupos.get(r.equipoClave) ?? { clave: r.equipoClave, nombre: r.equipoNombre, equipo: r.equipo, suspensiones: 0, fechas: 0, multas: 0, monto: 0, vigentes: 0 };
      if (r.estado !== "anulada") {
        if (r.sancion.tipo === "suspension") {
          g.suspensiones += 1;
          g.fechas += r.sancion.fechas;
        } else {
          g.multas += 1;
          g.monto += r.montoPesos;
        }
      }
      if (r.estado === "vigente") g.vigentes += 1;
      grupos.set(r.equipoClave, g);
    }
    const { clave, desc } = filtros.orden;
    /** @type {Record<string, (g: GrupoEquipo) => string | number>} */
    const valores = { equipo: (g) => g.nombre, suspensiones: (g) => g.suspensiones, fechas: (g) => g.fechas, multas: (g) => g.multas, monto: (g) => g.monto, vigentes: (g) => g.vigentes };
    const filas = ordenarPor([...grupos.values()], valores[clave] ?? valores.suspensiones, desc);

    return listaTabla({
      etiqueta: "Sanciones por equipo",
      orden: filtros.orden,
      columnas: [
        { clave: "equipo", titulo: "Equipo", principal: true, ordenable: true },
        { clave: "suspensiones", titulo: "Suspensiones", numerica: true, ordenable: true },
        { clave: "fechas", titulo: "Fechas", numerica: true, ordenable: true, soloDesktop: true },
        { clave: "multas", titulo: "Multas", numerica: true, ordenable: true },
        { clave: "monto", titulo: "Monto de multas", numerica: true, ordenable: true, soloDesktop: true },
        { clave: "vigentes", titulo: "Vigentes", numerica: true, ordenable: true },
      ],
      filas: filas.map((g) => ({
        id: g.clave,
        celdas: {
          equipo: html`<button class="f-sanciones__grupo" type="button" data-accion="ver-equipo" data-valor="${g.clave}" aria-label="Ver las sanciones de ${g.nombre}">${g.equipo ? escudo(g.equipo) : ""}<span>${g.nombre}</span></button>`,
          suspensiones: g.suspensiones,
          fechas: g.fechas,
          multas: g.multas,
          monto: formatearMonto(g.monto),
          vigentes: g.vigentes,
        },
      })),
      vacio: sinResultados(),
    });
  }

  /** Vista "Por jugador": jugadores con sanciones (el cuerpo técnico y las multas quedan en la vista "Sanciones"). */
  function tablaPorJugador(/** @type {Registro[]} */ lista) {
    /** @type {Map<string, { jugador_id: string, nombre: string, equipos: Set<string>, sanciones: number, fechas: number, pendientes: number, ultima: string }>} */
    const grupos = new Map();
    for (const r of lista) {
      const id = r.sancion.jugador_id;
      if (!id) continue;
      const g = grupos.get(id) ?? { jugador_id: id, nombre: r.sancionado, equipos: new Set(), sanciones: 0, fechas: 0, pendientes: 0, ultima: "" };
      g.equipos.add(r.equipoNombre);
      if (r.estado !== "anulada") {
        g.sanciones += 1;
        g.fechas += r.sancion.fechas;
        if (r.sancion.fecha > g.ultima) g.ultima = r.sancion.fecha;
      }
      if (r.estado === "vigente") g.pendientes += r.pendientes;
      grupos.set(id, g);
    }
    const { clave, desc } = filtros.orden;
    /** @type {Record<string, (g: { nombre: string, sanciones: number, fechas: number, pendientes: number, ultima: string }) => string | number>} */
    const valores = { jugador: (g) => g.nombre, sanciones: (g) => g.sanciones, fechas: (g) => g.fechas, pendientes: (g) => g.pendientes, fecha: (g) => g.ultima };
    const filas = ordenarPor([...grupos.values()], valores[clave] ?? valores.sanciones, desc);
    const mostradas = filas.slice(0, filtros.mostrar);

    return listaTabla({
      etiqueta: "Sanciones por jugador",
      orden: filtros.orden,
      total: filas.length,
      columnas: [
        { clave: "jugador", titulo: "Jugador", principal: true, ordenable: true },
        { clave: "equipo", titulo: "Equipo" },
        { clave: "sanciones", titulo: "Sanciones", numerica: true, ordenable: true },
        { clave: "fechas", titulo: "Fechas", numerica: true, ordenable: true, soloDesktop: true },
        { clave: "pendientes", titulo: "Le quedan", numerica: true, ordenable: true },
        { clave: "fecha", titulo: "Última", ordenable: true, soloDesktop: true },
      ],
      filas: mostradas.map((g) => ({
        id: g.jugador_id,
        href: `#/jugadores/${g.jugador_id}`,
        celdas: {
          jugador: g.nombre,
          equipo: [...g.equipos].join(", "),
          sanciones: g.sanciones,
          fechas: g.fechas,
          pendientes: g.pendientes,
          fecha: g.ultima ? formatearFecha(g.ultima) : "",
        },
      })),
      vacio: sinResultados(),
    });
  }

  // ---------- Eventos (delegación) ----------

  contenedor.addEventListener("click", (evento) => {
    const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (evento.target).closest("[data-accion]"));
    if (!b) return;
    const { accion, valor = "" } = b.dataset;
    if (accion === "vista") {
      filtros.vista = valor;
      // Por defecto: lo más nuevo arriba, o los que más sanciones tienen.
      filtros.orden = { clave: valor === "sanciones" ? "fecha" : valor === "equipos" ? "suspensiones" : "sanciones", desc: true };
      filtros.mostrar = POR_PAGINA;
      pintarPagina();
    } else if (accion === "ver-equipo") {
      filtros.vista = "sanciones";
      filtros.equipo = valor;
      filtros.orden = { clave: "fecha", desc: true };
      filtros.mostrar = POR_PAGINA;
      pintarPagina();
    } else if (accion === "ordenar") {
      // Al elegir otra columna: textos de la A a la Z, estado con las vigentes primero, números y fechas de mayor a menor.
      const ascendente = ["sancionado", "equipo", "jugador", "estado"].includes(valor);
      filtros.orden = { clave: valor, desc: filtros.orden.clave === valor ? !filtros.orden.desc : !ascendente };
      pintarLista();
    } else if (accion === "mostrar-mas") {
      filtros.mostrar += POR_PAGINA;
      pintarLista();
    }
  });

  contenedor.addEventListener("input", (evento) => {
    const el = /** @type {HTMLInputElement} */ (evento.target);
    if (el.id !== "sanciones-buscar") return;
    filtros.texto = el.value;
    filtros.mostrar = POR_PAGINA;
    pintarLista();
  });

  contenedor.addEventListener("change", (evento) => {
    const el = /** @type {HTMLSelectElement} */ (evento.target);
    if (!["equipo", "temporada", "tipo", "estado"].includes(el.name)) return;
    filtros[/** @type {'equipo'} */ (el.name)] = el.value;
    filtros.mostrar = POR_PAGINA;
    pintarLista();
  });

  pintarPagina();
}

/**
 * Las sanciones de una temporada con su estado para hoy.
 * @param {import('../../core/domain/modelos.js').Temporada} temporada
 * @param {string} hoy
 * @returns {Promise<Registro[]>}
 */
async function registrosDeTemporada(temporada, hoy) {
  const [ctx, sanciones] = await Promise.all([contextoTemporada(temporada.id), sancionesDeTemporada(temporada.id)]);
  const cargos = new Map([...ctx.cargosPorEquipo.values()].flat().map((c) => [c.id, c]));

  return sanciones.map((s) => {
    const equipo = ctx.equipos.get(ctx.equiposTemporada.get(s.equipo_temporada_id)?.equipo_id ?? "");
    const partidosEquipo = ctx.partidosPorEquipo.get(s.equipo_temporada_id) ?? [];
    const cargo = s.cargo_id ? cargos.get(s.cargo_id) : undefined;
    const saldo = cargo ? saldoEnPesos(cargo, saldoCargo(cargo, ctx.movimientosPorCargo.get(cargo.id) ?? [], hoy), ctx.cotizaciones, hoy) : 0;
    const estadoHoy = estadoSancion(s, { partidosEquipo, fecha: hoy, saldoMulta: saldo });
    const jugador = s.jugador_id ? ctx.jugadores.get(s.jugador_id) : undefined;
    const equipoNombre = equipo?.nombre ?? "Sin equipo";
    return {
      sancion: s,
      temporada: temporada.nombre,
      sancionado: jugador
        ? `${jugador.nombre} ${jugador.apellido}`
        : s.persona
          ? `${s.persona.nombre} (${ROLES_SANCIONABLES[s.persona.rol] ?? s.persona.rol})`
          : equipoNombre,
      equipoNombre,
      equipoClave: equipo?.id ?? s.equipo_temporada_id,
      equipo,
      estado: estadoHoy,
      pendientes: estadoHoy === "vigente" && s.tipo === "suspension" ? (s.fecha >= hoy ? s.fechas : fechasPendientes(s, partidosEquipo, hoy)) : 0,
      saldo,
      montoPesos: s.tipo === "multa" ? (aPesos(s.monto, s.unidad ?? "UYU", ctx.cotizaciones, s.fecha) ?? 0) : 0,
    };
  });
}

/**
 * "Roja · 2 fechas · Agresión (art. 8) · falta el fallo del Tribunal" o "Multa por expulsados · $ 3.600".
 * @param {Sancion} s
 * @returns {string}
 */
function detalleSancion(s) {
  const partes = [ORIGEN[s.origen] ?? (s.tipo === "multa" ? "Multa" : "Suspensión")];
  if (s.tipo === "suspension") partes.push(s.fechas === 1 ? "1 fecha" : `${s.fechas} fechas`);
  else partes.push(formatearImporte(s.monto, s.unidad));
  if (s.motivo) partes.push(s.articulo ? `${s.motivo} (art. ${s.articulo})` : s.motivo);
  if (s.origen === "roja" && !s.fallo_el && !s.anulacion) partes.push("falta el fallo del Tribunal");
  if (s.anulacion) partes.push(`anulada: ${s.anulacion.motivo}`);
  return partes.join(" · ");
}

/** @param {Registro} r */
function estadoRegistro(r) {
  if (r.estado === "anulada") return estado("anulada");
  if (r.sancion.tipo === "multa") return r.estado === "vigente" ? estado("deuda", `Impaga · ${formatearMonto(r.saldo)}`) : estado("cumplida", "Pagada");
  if (r.estado === "vigente") return estado("vigente", r.pendientes === 1 ? "Vigente · le queda 1 fecha" : `Vigente · le quedan ${r.pendientes} fechas`);
  return estado("cumplida");
}

/** @param {Registro} r */
function equipoConEscudo(r) {
  return html`<span class="f-sanciones__equipo">${r.equipo ? escudo(r.equipo) : ""}<span>${r.equipoNombre}</span></span>`;
}
