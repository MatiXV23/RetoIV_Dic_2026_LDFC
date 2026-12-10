/**
 * Temporada → ruedas, fechas y partidos: se cargan, se cambian y se quitan a mano, porque el formato se decide
 * cada año (C-01). Una rueda vacía también se puede armar con la plantilla de todos contra todos.
 * Cada cosa se quita desde su propio formulario de edición; con partidos jugados no se puede.
 */

import { listarCanchas } from "../../core/data/canchas.js";
import { equiposDeTemporada } from "../../core/data/equipos.js";
import { armarConPlantilla, guardarFecha, guardarPartido, guardarRueda, partidosConLegajo, quitarDelFixture } from "../../core/data/fixture.js";
import { listarFechas, partidosDeFechas } from "../../core/data/partidos.js";
import { listarTorneos } from "../../core/data/temporadas.js";
import { fechaSugerida, impedimentoParaQuitar } from "../../core/domain/armado-fixture.js";
import { HORARIO_DESDE, HORARIO_HASTA } from "../../core/domain/programacion.js";
import { formatearFechaCorta } from "../../core/formato.js";
import { html } from "../../core/html.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { confirmar } from "../../shared/ui/dialogo.js";
import { estado } from "../../shared/ui/estado.js";
import { filaPartido, listaPartidos } from "../../shared/ui/partido.js";
import { plegable } from "../../shared/ui/plegable.js";
import { segmentos } from "../../shared/ui/segmentos.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Torneo} Torneo */
/** @typedef {import('../../core/domain/modelos.js').Fecha} Fecha */
/** @typedef {import('../../core/domain/modelos.js').Partido} Partido */
/** @typedef {import('../../core/domain/modelos.js').Motivo} Motivo */
/** @typedef {import('../../core/html.js').HtmlSeguro} HtmlSeguro */

/**
 * Abre un diálogo con un formulario (lo provee la pantalla). `guardar` devuelve los errores, o una lista vacía.
 * @typedef {(opciones: {
 *   titulo: string, campos: HtmlSeguro, textoGuardar: string, guardar: (datos: FormData) => Promise<Motivo[]>, mensaje?: string,
 *   otro?: { texto: string, alGuardar: () => void }, quitar?: { texto: string, impedimento: Motivo | null, alQuitar: () => void },
 * }) => void} AbrirFormulario
 */

const TIPOS = {
  rueda: "Suma en la tabla de la temporada",
  liguilla: "Va aparte: tiene su tabla y sus tarjetas (Liguilla)",
};

/** Clave de las secciones plegadas de parámetros (montos, reglas, multas), que no son fechas. */
export const PARAMETROS = "parametros";

const plural = (/** @type {number} */ n, /** @type {string} */ uno, /** @type {string} */ varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * @param {Object} opciones
 * @param {string} opciones.usuarioId
 * @param {AbrirFormulario} opciones.abrirFormulario
 * @param {() => Promise<void>} opciones.refrescar  vuelve a cargar y pintar la pantalla
 */
export function crearFixtureTemporada({ usuarioId, abrirFormulario, refrescar }) {
  let temporadaId = "";
  let ruedaId = "";
  /** Fechas abiertas, para no cerrarlas al volver a pintar. */
  const abiertas = new Set();
  /** @type {Awaited<ReturnType<typeof leer>>} */
  let datos;

  /** @param {string} id */
  async function leer(id) {
    const torneos = await listarTorneos(id);
    const fechas = (await listarFechas(torneos.map((t) => t.id))).sort((a, b) => a.numero - b.numero);
    const [partidos, equipos, canchas, conLegajo] = await Promise.all([
      partidosDeFechas(fechas.map((f) => f.id)),
      equiposDeTemporada(id),
      listarCanchas(),
      partidosConLegajo(),
    ]);
    return { torneos, fechas, partidos, equipos, canchas, conLegajo };
  }

  /** @param {string} id  temporada */
  async function cargar(id) {
    datos = await leer(id);
    temporadaId = id;
    if (!datos.torneos.some((t) => t.id === ruedaId)) ruedaId = datos.torneos[0]?.id ?? "";
  }

  const nombreEquipo = (/** @type {string} */ id) => datos.equipos.find((et) => et.id === id)?.equipo.nombre ?? "—";
  const fechasDe = (/** @type {string} */ torneoId) => datos.fechas.filter((f) => f.torneoId === torneoId);
  const partidosDe = (/** @type {Fecha[]} */ fechas) => datos.partidos.filter((p) => fechas.some((f) => f.id === p.fechaId));
  const impedimento = (/** @type {Partido[]} */ partidos) => impedimentoParaQuitar(partidos, datos.conLegajo);

  // ---------- Pintado ----------

  /** Para la fila de un partido: el equipo con su escudo. Si se dio de baja y no está, va un guion. */
  const equipoDe = (/** @type {string} */ id) => datos.equipos.find((et) => et.id === id)?.equipo ?? { nombre: "—", iniciales: "—", escudo: null };

  /** @param {Partido} p @param {Fecha} f @param {boolean} editable */
  function filaDePartido(p, f, editable) {
    const jugado = p.estado === "jugado";
    const otroDia = p.dia && p.dia !== f.dia ? formatearFechaCorta(p.dia) : "";
    const cancha = datos.canchas.find((c) => c.id === p.canchaId)?.nombre ?? "";
    const detalle =
      p.estado === "suspendido" ? estado("anulada", "Suspendido")
      : p.estado === "sin-programar" ? estado("pendiente", "Sin programar")
      : [otroDia, cancha, p.estado === "programado" ? `${p.horaInicio} a ${p.horaFin}` : ""].filter(Boolean).join(" · ");
    const cruce = `${nombreEquipo(p.localId)} vs ${nombreEquipo(p.visitanteId)}`;
    return filaPartido({
      local: equipoDe(p.localId),
      visitante: equipoDe(p.visitanteId),
      centro: jugado ? `${p.golesLocal} – ${p.golesVisitante}` : p.estado === "programado" ? (p.horaInicio ?? "vs") : "vs",
      esResultado: jugado,
      detalle,
      accion: editable && !impedimento([p]) ? boton({ texto: `Editar ${cruce}`, variante: "fantasma", icono: "mas", soloIcono: true, accion: "editar-partido", valor: p.id }) : undefined,
    });
  }

  /** @param {Fecha} f @param {boolean} editable */
  function bloqueFecha(f, editable) {
    const partidos = partidosDe([f]);
    return plegable({
      clave: f.id,
      titulo: `Fecha ${f.numero}`,
      detalle: f.dia ? formatearFechaCorta(f.dia) : "Día a definir",
      fin: partidos.length ? plural(partidos.length, "partido", "partidos") : "Sin partidos",
      abierto: abiertas.has(f.id),
      contenido: html`${partidos.length ? listaPartidos(partidos.map((p) => filaDePartido(p, f, editable))) : ""}
        ${editable
          ? html`<div class="f-temporada__acciones f-temporada__acciones--fecha">
              ${boton({ texto: "Editar fecha", variante: "fantasma", accion: "editar-fecha", valor: f.id })}
              ${boton({ texto: "Agregar partido", accion: "agregar-partido", valor: f.id })}
            </div>`
          : ""}`,
    });
  }

  /** @param {Torneo} t @param {boolean} editable */
  function panelRueda(t, editable) {
    const fechas = fechasDe(t.id);
    return html`<div class="f-temporada__rueda">
      <div class="f-temporada__seccion-encabezado">
        <p class="l-pagina__subtitulo">${plural(fechas.length, "fecha", "fechas")} · ${plural(partidosDe(fechas).length, "partido", "partidos")} · ${TIPOS[t.tipo]}</p>
        ${editable
          ? html`<div class="f-temporada__acciones">
              ${boton({ texto: `Editar ${t.nombre}`, variante: "fantasma", accion: "editar-rueda", valor: t.id })}
              ${fechas.length ? boton({ texto: "Agregar fecha", accion: "agregar-fecha", valor: t.id }) : ""}
            </div>`
          : ""}
      </div>
      ${fechas.length
        ? html`<div class="f-temporada__fechas">${fechas.map((f) => bloqueFecha(f, editable))}</div>`
        : vacio({
            icono: "calendario",
            titulo: `${t.nombre} todavía no tiene fechas`,
            texto: editable ? "Cargalas una por una o armá todos los cruces con la plantilla de todos contra todos." : undefined,
            accion: editable
              ? html`<div class="f-temporada__acciones">
                  ${boton({ texto: "Agregar fecha", accion: "agregar-fecha", valor: t.id })}
                  ${boton({ texto: "Usar la plantilla", accion: "usar-plantilla", valor: t.id })}
                </div>`
              : undefined,
          })}
    </div>`;
  }

  /** @param {boolean} editable */
  function pintarSeccion(editable) {
    const rueda = datos.torneos.find((t) => t.id === ruedaId);
    return html`<section class="l-pagina__seccion" aria-labelledby="temporada-fixture">
      <div class="f-temporada__seccion-encabezado">
        <h2 class="l-pagina__seccion-titulo" id="temporada-fixture">Ruedas, fechas y partidos</h2>
        ${editable ? boton({ texto: "Agregar rueda", accion: "agregar-rueda" }) : ""}
      </div>
      ${rueda
        ? html`${segmentos({ etiqueta: "Rueda", accion: "ver-rueda", elegido: ruedaId, opciones: datos.torneos.map((t) => ({ valor: t.id, texto: t.nombre })) })}
            ${panelRueda(rueda, editable)}`
        : vacio({
            icono: "calendario",
            titulo: "La temporada todavía no tiene ruedas",
            texto: editable ? "Agregá la primera, por ejemplo Apertura. Después le cargás las fechas y los partidos." : undefined,
          })}
    </section>`;
  }

  // ---------- Formularios ----------

  /**
   * @param {'rueda' | 'fecha' | 'partido'} que
   * @param {string} id
   * @param {string} nombre  "Apertura", "la fecha 3"
   * @param {Partido[]} partidos
   */
  const quitar = (que, id, nombre, partidos) => ({
    texto: `Quitar ${que}`,
    impedimento: impedimento(partidos),
    alQuitar: async () => {
      const ok = await confirmar({
        titulo: `¿Quitar ${nombre}?`,
        texto: que === "partido" || !partidos.length ? "Deja de aparecer en el fixture." : `Deja de aparecer en el fixture, con ${partidos.length === 1 ? "su partido" : `sus ${partidos.length} partidos`}.`,
        textoConfirmar: `Quitar ${que}`,
        peligro: true,
      });
      if (!ok) return;
      const resultado = await quitarDelFixture(que, id, usuarioId);
      await refrescar();
      if (resultado.ok) mostrarToast(`Quitaste ${nombre} del fixture.`);
      else mostrarToast(resultado.errores[0].texto, { tono: "peligro" });
    },
  });

  /** @param {Torneo | null} t  null para agregar una nueva */
  function formularioRueda(t) {
    const cantidad = datos.torneos.length + (t ? 0 : 1);
    const lugar = t ? datos.torneos.indexOf(t) + 1 : cantidad;
    abrirFormulario({
      titulo: t ? `Editar ${t.nombre}` : "Agregar rueda",
      textoGuardar: t ? "Guardar rueda" : "Agregar rueda",
      mensaje: t ? "Guardaste la rueda." : "Agregaste la rueda. Ahora cargale las fechas.",
      campos: html`${campo({
          id: "rueda-nombre",
          etiqueta: "Nombre",
          control: html`<input class="ui-campo__control" id="rueda-nombre" name="nombre" value="${t?.nombre ?? ""}" list="rueda-nombres" maxlength="30" autocomplete="off" required>
            <datalist id="rueda-nombres"><option value="Apertura"></option><option value="Clausura"></option><option value="Liguilla"></option></datalist>`,
        })}
        ${campo({
          id: "rueda-tipo",
          etiqueta: "Cómo cuenta",
          control: html`<select class="ui-campo__control" id="rueda-tipo" name="tipo">
            ${Object.entries(TIPOS).map(([valor, texto]) => html`<option value="${valor}" ${t?.tipo === valor ? "selected" : ""}>${texto}</option>`)}
          </select>`,
        })}
        ${cantidad > 1
          ? campo({
              id: "rueda-orden",
              etiqueta: "Lugar en la temporada",
              control: html`<select class="ui-campo__control" id="rueda-orden" name="orden">
                ${Array.from({ length: cantidad }, (_, i) => html`<option value="${i + 1}" ${i + 1 === lugar ? "selected" : ""}>${i + 1}.º</option>`)}
              </select>`,
            })
          : ""}`,
      guardar: async (d) => {
        const resultado = await guardarRueda({
          id: t?.id,
          temporadaId,
          nombre: String(d.get("nombre") ?? ""),
          tipo: /** @type {import('../../core/domain/modelos.js').TipoTorneo} */ (String(d.get("tipo"))),
          orden: Number(d.get("orden") ?? 1),
        });
        if (!resultado.ok) return resultado.errores;
        ruedaId = resultado.torneo.id;
        return [];
      },
      quitar: t ? quitar("rueda", t.id, t.nombre, partidosDe(fechasDe(t.id))) : undefined,
    });
  }

  /** @param {string} torneoId @param {Fecha | null} f  null para agregar una nueva */
  function formularioFecha(torneoId, f) {
    const valores = f ?? fechaSugerida(fechasDe(torneoId));
    abrirFormulario({
      titulo: f ? `Editar la fecha ${f.numero}` : "Agregar fecha",
      textoGuardar: f ? "Guardar fecha" : "Agregar fecha",
      mensaje: f ? "Guardaste la fecha." : "Agregaste la fecha. Ahora cargale los partidos.",
      campos: html`${campo({
          id: "fecha-numero",
          etiqueta: "Número de fecha",
          control: html`<input class="ui-campo__control" id="fecha-numero" name="numero" type="number" min="1" step="1" inputmode="numeric" value="${valores.numero}" required>`,
        })}
        ${campo({
          id: "fecha-dia",
          etiqueta: "Día previsto",
          ayuda: "Dejalo vacío si todavía no se sabe.",
          control: html`<input class="ui-campo__control" id="fecha-dia" name="dia" type="date" value="${valores.dia ?? ""}">`,
        })}`,
      guardar: async (d) => {
        const resultado = await guardarFecha({ id: f?.id, torneoId, numero: Number(d.get("numero")), dia: String(d.get("dia") ?? "") || null });
        if (!resultado.ok) return resultado.errores;
        abiertas.add(resultado.fecha.id);
        return [];
      },
      quitar: f ? quitar("fecha", f.id, `la fecha ${f.numero}`, partidosDe([f])) : undefined,
    });
  }

  /** @param {Fecha} f @param {Partido | null} p  null para agregar uno nuevo */
  function formularioPartido(f, p) {
    const ocupados = new Set(partidosDe([f]).filter((x) => x.id !== p?.id).flatMap((x) => [x.localId, x.visitanteId]));
    // Solo los que todavía no juegan en la fecha. Uno de baja aparece si ya estaba en el partido.
    const libres = datos.equipos.filter((et) => !ocupados.has(et.id) && (!et.baja || et.id === p?.localId || et.id === p?.visitanteId));
    if (libres.length < 2) {
      mostrarToast(`Todos los equipos ya juegan en la fecha ${f.numero}.`, { tono: "peligro" });
      return;
    }
    const selectorEquipo = (/** @type {string} */ nombre, /** @type {string} */ etiqueta, /** @type {string | undefined} */ valor) =>
      campo({
        id: `partido-${nombre}`,
        etiqueta,
        control: html`<select class="ui-campo__control" id="partido-${nombre}" name="${nombre}" required>
          <option value="">Elegí un equipo</option>
          ${libres.map((et) => html`<option value="${et.id}" ${et.id === valor ? "selected" : ""}>${et.equipo.nombre}</option>`)}
        </select>`,
      });
    const hora = (/** @type {string} */ nombre, /** @type {string} */ etiqueta, /** @type {string} */ valor) =>
      campo({
        id: `partido-${nombre}`,
        etiqueta,
        control: html`<input class="ui-campo__control" id="partido-${nombre}" name="${nombre}" type="time" min="${HORARIO_DESDE}" max="${HORARIO_HASTA}" value="${valor}">`,
      });

    abrirFormulario({
      titulo: p ? "Editar partido" : `Agregar partido a la fecha ${f.numero}`,
      textoGuardar: p ? "Guardar partido" : "Agregar partido",
      mensaje: p ? "Guardaste el partido." : "Agregaste el partido.",
      campos: html`${selectorEquipo("localId", "Local", p?.localId)}
        ${selectorEquipo("visitanteId", "Visitante", p?.visitanteId)}
        ${campo({
          id: "partido-canchaId",
          etiqueta: "Cancha",
          ayuda: "Sin cancha, el partido queda sin programar. Después lo podés programar acá o desde el fixture.",
          control: html`<select class="ui-campo__control" id="partido-canchaId" name="canchaId">
            <option value="">Sin programar</option>
            ${datos.canchas.map((c) => html`<option value="${c.id}" ${c.id === p?.canchaId ? "selected" : ""}>${c.nombre}</option>`)}
          </select>`,
        })}
        <fieldset class="f-temporada__grupo" data-con-cancha ${p?.canchaId ? "" : "hidden"}>
          <legend class="u-oculto-visual">Día y hora</legend>
          ${campo({ id: "partido-dia", etiqueta: "Día", control: html`<input class="ui-campo__control" id="partido-dia" name="dia" type="date" value="${p?.dia ?? f.dia ?? ""}">` })}
          <div class="f-temporada__horas">
            ${hora("horaInicio", "Empieza", p?.horaInicio ?? HORARIO_DESDE)}
            ${hora("horaFin", "Termina", p?.horaFin ?? "15:45")}
          </div>
        </fieldset>`,
      guardar: async (d) => {
        const texto = (/** @type {string} */ clave) => String(d.get(clave) ?? "");
        const resultado = await guardarPartido({
          id: p?.id,
          fechaId: f.id,
          localId: texto("localId"),
          visitanteId: texto("visitanteId"),
          programacion: texto("canchaId") ? { canchaId: texto("canchaId"), dia: texto("dia"), horaInicio: texto("horaInicio"), horaFin: texto("horaFin") } : null,
        });
        return resultado.ok ? [] : resultado.errores;
      },
      // Para cargar una fecha entera sin volver a abrir el formulario.
      otro: !p && libres.length >= 4 ? { texto: "Agregar y cargar otro", alGuardar: () => formularioPartido(f, null) } : undefined,
      quitar: p ? quitar("partido", p.id, `${nombreEquipo(p.localId)} vs ${nombreEquipo(p.visitanteId)}`, [p]) : undefined,
    });
  }

  /** @param {Torneo} t */
  function formularioPlantilla(t) {
    const equipos = datos.equipos.filter((et) => !et.baja).sort((a, b) => (a.posicion ?? 99) - (b.posicion ?? 99));
    const sorteados = equipos.every((et, i) => et.posicion === i + 1);
    // En una Liguilla juegan algunos: se eligen a mano. En una rueda, todos, en el orden del sorteo si ya se hizo.
    const posicion = (/** @type {number} */ i) => (t.tipo === "liguilla" ? 0 : i + 1);
    const otraRueda = datos.torneos.some((x) => x.id !== t.id && x.tipo === t.tipo && fechasDe(x.id).length);
    abrirFormulario({
      titulo: `Armar ${t.nombre} con la plantilla`,
      textoGuardar: "Armar fechas y partidos",
      mensaje: "Se armaron las fechas y los partidos. Los podés cambiar a mano.",
      campos: html`<p class="l-pagina__subtitulo">
          Todos contra todos, según la posición de cada equipo.
          ${t.tipo === "liguilla" ? "Elegí la posición de los que juegan." : sorteados ? "Están las posiciones del sorteo." : "Poné las posiciones que salieron en el sorteo."}
        </p>
        <fieldset class="f-temporada__grupo">
          <legend class="f-temporada__leyenda">Posiciones</legend>
          <ul class="f-temporada__posiciones" role="list">
            ${equipos.map(
              (et, i) => html`<li class="f-temporada__posicion">
                <label for="pos-${et.id}">${et.equipo.nombre}</label>
                <select class="ui-campo__control f-temporada__posicion-select" id="pos-${et.id}" name="pos-${et.id}">
                  <option value="0" ${posicion(i) === 0 ? "selected" : ""}>No juega</option>
                  ${equipos.map((_, n) => html`<option value="${n + 1}" ${posicion(i) === n + 1 ? "selected" : ""}>${n + 1}</option>`)}
                </select>
              </li>`,
            )}
          </ul>
        </fieldset>
        <label class="f-temporada__check">
          <input type="checkbox" name="invertir" ${otraRueda && t.tipo === "rueda" ? "checked" : ""}>
          <span>Invertir la localía (revancha de la rueda anterior)</span>
        </label>
        ${campo({
          id: "plantilla-dia",
          etiqueta: "Día de la fecha 1",
          ayuda: "Las demás quedan cada 7 días y las podés cambiar. Dejalo vacío si todavía no se sabe.",
          control: html`<input class="ui-campo__control" id="plantilla-dia" name="dia" type="date">`,
        })}`,
      guardar: async (d) => {
        const posiciones = Object.fromEntries(equipos.map((et) => [et.id, Number(d.get(`pos-${et.id}`))]).filter(([, n]) => n));
        const resultado = await armarConPlantilla(t.id, { posiciones, invertir: d.get("invertir") === "on", primerDia: String(d.get("dia") ?? "") || null });
        return resultado.ok ? [] : resultado.errores;
      },
    });
  }

  /**
   * Atiende las acciones de esta sección.
   * @param {string} accion
   * @param {string} valor
   * @param {boolean} editable
   */
  async function alAccion(accion, valor, editable) {
    if (accion === "ver-rueda") {
      ruedaId = valor;
      await refrescar();
      return;
    }
    if (!editable) return;
    const rueda = datos.torneos.find((t) => t.id === valor);
    const fecha = datos.fechas.find((f) => f.id === valor);
    const partido = datos.partidos.find((p) => p.id === valor);
    if (accion === "agregar-rueda") formularioRueda(null);
    if (accion === "editar-rueda" && rueda) formularioRueda(rueda);
    if (accion === "usar-plantilla" && rueda) formularioPlantilla(rueda);
    if (accion === "agregar-fecha" && rueda) formularioFecha(rueda.id, null);
    if (accion === "editar-fecha" && fecha) formularioFecha(fecha.torneoId, fecha);
    if (accion === "agregar-partido" && fecha) formularioPartido(fecha, null);
    if (accion === "editar-partido" && partido) {
      const suFecha = datos.fechas.find((f) => f.id === partido.fechaId);
      if (suFecha) formularioPartido(suFecha, partido);
    }
  }

  /** Recuerda qué fechas abrió o cerró el usuario. @param {HTMLDetailsElement} detalles */
  function alPlegar(detalles) {
    const id = detalles.getAttribute?.("data-plegable");
    if (!id || id === PARAMETROS) return;
    if (detalles.open) abiertas.add(id);
    else abiertas.delete(id);
  }

  return { cargar, pintarSeccion, alAccion, alPlegar };
}
