/**
 * Temporada: ruedas, fechas y partidos (fixture-temporada.js), fechas clave y parámetros del reglamento (montos,
 * tarjetas, multas, puntos). Acá se elige qué temporada se está viendo; las anteriores son solo para consultar.
 * El cuerpo neutral los edita; el delegado ve fechas, plazos y lo que se le cobra.
 * Todo sale de la Temporada: nada se escribe fijo en el código, porque el reglamento cambia cada año.
 */

import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { agregarCotizacion, listarCotizaciones } from "../../core/data/contabilidad.js";
import { actualizarTemporada, crearTemporada, listarTemporadas, temporadaActual, temporadaEnVista, verTemporada } from "../../core/data/temporadas.js";
import { validarCotizacion, valorUnidad } from "../../core/domain/cotizaciones.js";
import { validarFechasClave } from "../../core/domain/parametros-temporada.js";
import { formatearFecha, formatearMonto, hoyIso, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo } from "../../shared/ui/dialogo.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
import { plegable } from "../../shared/ui/plegable.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { PARAMETROS, crearFixtureTemporada } from "./fixture-temporada.js";

/** Las secciones plegadas de parámetros, para dejarlas como estaban al volver a pintar. */
const SECCIONES_PLEGADAS = `[data-plegable="${PARAMETROS}"]`;

/** @typedef {import('../../core/domain/modelos.js').Temporada} Temporada */

/**
 * Días entre dos fechas `aaaa-mm-dd` (positivo si `hasta` es posterior).
 * @param {string} desde
 * @param {string} hasta
 */
function diasEntre(desde, hasta) {
  const ms = (/** @type {string} */ iso) => {
    const [a, m, d] = iso.split("-").map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((ms(hasta) - ms(desde)) / 86_400_000);
}

/**
 * "Faltan 5 días", "Es hoy" o "Ya pasó".
 * @param {string} fecha
 * @param {string} hoy
 */
function cuanto(fecha, hoy) {
  const dias = diasEntre(hoy, fecha);
  if (dias === 0) return "Es hoy";
  if (dias < 0) return "Ya pasó";
  return dias === 1 ? "Falta 1 día" : `Faltan ${dias} días`;
}

/**
 * Un dato del tipo "etiqueta: valor", con una nota chica opcional.
 * @param {string} etiqueta
 * @param {string} valor
 * @param {string} [nota]
 */
function dato(etiqueta, valor, nota) {
  return html`<div class="f-temporada__dato">
    <dt class="f-temporada__etiqueta">${etiqueta}</dt>
    <dd class="f-temporada__valor">${valor}${nota ? html`<span class="f-temporada__nota">${nota}</span>` : ""}</dd>
  </div>`;
}

/**
 * Sección plegada (cerrada al entrar) para lo que se consulta poco: montos y reglas.
 * @param {string} titulo
 * @param {string | null} accion
 * @param {string} textoBoton
 * @param {import('../../core/html.js').HtmlSeguro} contenido
 */
function seccionPlegada(titulo, accion, textoBoton, contenido) {
  return plegable({
    clave: PARAMETROS,
    titulo,
    conAire: true,
    contenido: html`${accion ? html`<div class="f-temporada__plegable-accion">${boton({ texto: textoBoton, variante: "secundario", accion })}</div>` : ""}${contenido}`,
  });
}

/**
 * Encabezado de sección con una acción de edición opcional.
 * @param {string} titulo
 * @param {string | null} accion
 * @param {string} textoBoton
 */
function encabezadoSeccion(titulo, accion, textoBoton) {
  return html`<div class="f-temporada__seccion-encabezado">
    <h2 class="l-pagina__seccion-titulo">${titulo}</h2>
    ${accion ? boton({ texto: textoBoton, variante: "secundario", accion }) : ""}
  </div>`;
}

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const usuario = usuarioActual();
  const puedeGestionar = puede(usuario, "gestionar:temporada");
  if (!usuario) return;
  /** @type {Temporada} */
  let temporada;
  /** Las temporadas anteriores no se cambian. */
  let editable = false;
  /** Valor de hoy de la UM y la UR (salen de las cotizaciones, no de la temporada). */
  let valores = { UM: 0, UR: 0 };
  /** @type {Record<'UM' | 'UR', string>} desde qué día vale cada uno */
  let vigentes = { UM: "", UR: "" };
  const fixture = crearFixtureTemporada({ usuarioId: usuario.id, abrirFormulario, refrescar: pintarTodo });

  async function pintarTodo() {
    const hoy = hoyIso();
    const [vista, actual, temporadas, cotizaciones] = await Promise.all([temporadaEnVista(hoy), temporadaActual(hoy), listarTemporadas(), listarCotizaciones()]);
    valores = { UM: valorUnidad(cotizaciones, "UM", hoy) ?? 0, UR: valorUnidad(cotizaciones, "UR", hoy) ?? 0 };
    // listarCotizaciones viene de la más nueva a la más vieja.
    const desde = (/** @type {'UM' | 'UR'} */ u) => cotizaciones.find((c) => c.unidad === u && c.vigente_desde <= hoy)?.vigente_desde ?? "";
    vigentes = { UM: desde("UM"), UR: desde("UR") };
    temporada = vista.temporada;
    editable = puedeGestionar && !vista.soloConsulta;
    await fixture.cargar(temporada.id);
    const plegables = [...contenedor.querySelectorAll(SECCIONES_PLEGADAS)].map((d) => /** @type {HTMLDetailsElement} */ (d).open);

    pintar(
      contenedor,
      html`<section class="l-pagina f-temporada">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>${temporada.nombre}</h1>
            <p class="l-pagina__subtitulo">Del ${formatearFecha(temporada.inicio)} al ${formatearFecha(temporada.fin)}. ${vista.soloConsulta ? "Es una temporada anterior: solo se puede consultar." : "El formato y las fechas se definen cada año."}</p>
          </div>
          <div class="f-temporada__elegir">
            ${campo({
              id: "temporada-vista",
              etiqueta: "Temporada que estás viendo",
              control: html`<select class="ui-campo__control" id="temporada-vista">
                ${temporadas.map((t) => html`<option value="${t.id}" ${t.id === temporada.id ? "selected" : ""}>${t.anio}${t.id === actual.id ? " (actual)" : ""}</option>`)}
              </select>`,
            })}
            ${puedeGestionar ? boton({ texto: "Crear temporada", accion: "crear-temporada" }) : ""}
          </div>
        </header>

        ${fixture.pintarSeccion(editable)}

        <section class="l-pagina__seccion">
          ${encabezadoSeccion("Fechas clave", editable ? "editar-fechas" : null, "Editar fechas")}
          <dl class="f-temporada__datos">
            ${dato("Día de pases", formatearFecha(temporada.dia_pases), cuanto(temporada.dia_pases, hoy))}
            ${dato("Inicio de la Liguilla", formatearFecha(temporada.inicio_liguilla), `Cierre de inscripciones · ${cuanto(temporada.inicio_liguilla, hoy)}`)}
          </dl>
        </section>

        ${puedeGestionar
          ? seccionPlegada("UM y UR", "editar-unidades", "Cambiar UM y UR", html`
              <dl class="f-temporada__datos">
                ${dato("Valor de la UM", formatearMonto(valores.UM), vigentes.UM ? `Desde el ${formatearFecha(vigentes.UM)}` : "Sin valor cargado")}
                ${dato("Valor de la UR", formatearMonto(valores.UR), vigentes.UR ? `Desde el ${formatearFecha(vigentes.UR)}` : "Sin valor cargado")}
              </dl>
              <p class="f-temporada__nota">Las deudas en UM o UR se cobran al valor del día del pago. Un valor nuevo no cambia los pagos ya hechos.</p>`)
          : ""}
      </section>`,
    );
    // Al volver a pintar, las secciones siguen como las dejó el usuario.
    contenedor.querySelectorAll(SECCIONES_PLEGADAS).forEach((d, i) => (/** @type {HTMLDetailsElement} */ (d).open = !!plegables[i]));
  }

  /**
   * Formulario de una sola acción, para los parámetros de la temporada.
   * @param {string} titulo
   * @param {import('../../core/html.js').HtmlSeguro} campos
   * @param {string} textoGuardar
   * @param {(datos: FormData) => Promise<import('../../core/domain/modelos.js').Motivo[]>} guardar
   */
  const editar = (titulo, campos, textoGuardar, guardar) => abrirFormulario({ titulo, campos, textoGuardar, guardar });

  /**
   * Abre un diálogo con un formulario; al enviarlo llama a `guardar` con los datos.
   * Si `guardar` devuelve errores, los muestra arriba del formulario y no cierra.
   * @type {import('./fixture-temporada.js').AbrirFormulario}
   */
  function abrirFormulario({ titulo, campos, textoGuardar, guardar, mensaje = "Guardaste los cambios de la temporada.", otro, quitar }) {
    const { dialogo, cerrar } = abrirDialogo({
      titulo,
      contenido: html`<form class="ui-dialogo__form f-temporada__form" novalidate>
        <div class="f-temporada__errores" aria-live="assertive"></div>
        ${campos}
        <div class="ui-dialogo__acciones">
          ${otro ? boton({ texto: otro.texto, variante: "secundario", tipo: "submit", accion: "guardar-y-otro" }) : boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
          ${boton({ texto: textoGuardar, variante: "primario", tipo: "submit" })}
        </div>
        ${quitar
          ? html`<div class="f-temporada__quitar">
              ${quitar.impedimento
                ? html`<p class="l-pagina__subtitulo">No se puede quitar. ${quitar.impedimento.texto}</p>`
                : boton({ texto: quitar.texto, variante: "peligro", accion: "quitar" })}
            </div>`
          : ""}
      </form>`,
    });
    dialogo.addEventListener("click", (evento) => {
      if (!(/** @type {HTMLElement} */ (evento.target).closest('[data-accion="quitar"]'))) return;
      cerrar();
      quitar?.alQuitar();
    });
    // El día y la hora de un partido se piden solo si tiene cancha.
    dialogo.addEventListener("change", (evento) => {
      const control = /** @type {HTMLSelectElement} */ (evento.target);
      if (control.name === "cancha_id") /** @type {HTMLElement} */ (dialogo.querySelector("[data-con-cancha]")).hidden = !control.value;
    });
    const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
    const zonaErrores = /** @type {HTMLElement} */ (dialogo.querySelector(".f-temporada__errores"));

    /** @param {import('../../core/domain/modelos.js').Motivo[]} errores */
    const mostrarErrores = (errores) => {
      pintar(
        zonaErrores,
        alerta({
          tono: "peligro",
          titulo: errores.length === 1 ? "Revisá este dato" : "Revisá estos datos",
          contenido: html`<ul class="f-temporada__lista-errores">${errores.map((e) => html`<li>${e.texto}</li>`)}</ul>`,
        }),
      );
      zonaErrores.classList.remove("m-shake");
      void zonaErrores.offsetWidth; // reinicia la animación si se repite el error
      zonaErrores.classList.add("m-shake");
    };

    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const cargarOtro = evento.submitter?.getAttribute("data-accion") === "guardar-y-otro";
      const errores = await guardar(new FormData(form));
      if (errores.length) {
        mostrarErrores(errores);
        return;
      }
      cerrar();
      await pintarTodo();
      mostrarToast(mensaje);
      if (cargarOtro) otro?.alGuardar();
    });
  }

  /**
   * @param {string} nombre
   * @param {string} etiqueta
   * @param {string} valor
   * @param {string} [ayuda]
   */
  const campoFecha = (nombre, etiqueta, valor, ayuda) =>
    campo({
      id: `temporada-${nombre}`,
      etiqueta,
      ayuda,
      control: html`<input class="ui-campo__control" id="temporada-${nombre}" name="${nombre}" type="date" value="${valor}" required>`,
    });

  /**
   * @param {string} nombre
   * @param {string} etiqueta
   * @param {number} valor
   * @param {{ min?: number, ayuda?: string, paso?: number }} [opciones]
   */
  const campoNumero = (nombre, etiqueta, valor, { min = 0, ayuda, paso = 1 } = {}) =>
    campo({
      id: `temporada-${nombre}`,
      etiqueta,
      ayuda,
      control: html`<input class="ui-campo__control" id="temporada-${nombre}" name="${nombre}" type="number" inputmode="${paso === 1 ? "numeric" : "decimal"}" min="${min}" step="${paso}" value="${valor}" required>`,
    });

  /**
   * @param {string} nombre
   * @param {string} etiqueta
   * @param {number | null} valor
   * @param {{ requerido?: boolean, ayuda?: string }} [opciones]
   */
  const campoMonto = (nombre, etiqueta, valor, { requerido = true, ayuda } = {}) =>
    campo({
      id: `temporada-${nombre}`,
      etiqueta,
      ayuda,
      control: inputMonto({ id: `temporada-${nombre}`, nombre, valor: valor ?? "", requerido }),
    });

  /** @param {FormData} datos @param {string} nombre */
  const entero = (datos, nombre) => Number(datos.get(nombre));

  /**
   * Lee un monto; null si quedó vacío, NaN si no se entiende.
   * @param {FormData} datos
   * @param {string} nombre
   */
  const monto = (datos, nombre) => {
    const texto = String(datos.get(nombre) ?? "").trim();
    if (!texto) return null;
    return parsearMonto(texto) ?? Number.NaN;
  };

  /** Año nuevo: mismos parámetros y equipos, sin ruedas. Las fechas clave se proponen un año después. */
  async function nuevaTemporada() {
    const [base] = await listarTemporadas();
    const anio = base.anio + 1;
    const unAnioDespues = (/** @type {string} */ iso) => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4).replace("-02-29", "-02-28")}`;
    abrirFormulario({
      titulo: "Crear temporada",
      textoGuardar: "Crear temporada",
      mensaje: "Creaste la temporada. Ahora agregale las ruedas.",
      campos: html`<p class="l-pagina__subtitulo">Copia los montos y las reglas de ${base.anio}; después los podés cambiar. Empieza sin ruedas ni partidos.</p>
        ${campoNumero("anio", "Año", anio, { min: 1980 })}
        <label class="f-temporada__check">
          <input type="checkbox" name="conEquipos" checked>
          <span>Traer los equipos de ${base.anio}</span>
        </label>
        <fieldset class="f-temporada__grupo">
          <legend class="f-temporada__leyenda">Fechas clave</legend>
          ${campoFecha("inicio", "Inicio", unAnioDespues(base.inicio))}
          ${campoFecha("fin", "Fin", unAnioDespues(base.fin))}
          ${campoFecha("dia_pases", "Día de pases", unAnioDespues(base.dia_pases))}
          ${campoFecha("inicio_liguilla", "Inicio de la Liguilla", unAnioDespues(base.inicio_liguilla), "También es el último día para inscribir jugadores.")}
        </fieldset>`,
      guardar: async (datos) => {
        const texto = (/** @type {string} */ clave) => String(datos.get(clave) ?? "");
        const resultado = await crearTemporada(
          { anio: entero(datos, "anio"), inicio: texto("inicio"), fin: texto("fin"), dia_pases: texto("dia_pases"), inicio_liguilla: texto("inicio_liguilla") },
          base,
          { conEquipos: datos.get("conEquipos") === "on" },
        );
        if (!resultado.ok) return resultado.errores;
        verTemporada(resultado.temporada.id);
        return [];
      },
    });
  }

  contenedor.addEventListener("change", async (evento) => {
    const objetivo = /** @type {HTMLSelectElement} */ (evento.target);
    if (objetivo.id !== "temporada-vista") return;
    verTemporada(objetivo.value);
    await pintarTodo();
    /** @type {HTMLElement | null} */ (contenedor.querySelector("#temporada-vista"))?.focus();
  });

  contenedor.addEventListener("toggle", (evento) => fixture.alPlegar(/** @type {HTMLDetailsElement} */ (evento.target)), true);

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    const accion = objetivo?.getAttribute("data-accion");
    if (!accion) return;
    if (accion === "crear-temporada" && puedeGestionar) nuevaTemporada();
    fixture.alAccion(accion, objetivo?.getAttribute("data-valor") ?? "", editable);
    if (!editable) return;

    if (accion === "editar-fechas") {
      editar(
        "Fechas clave",
        html`<fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Temporada</legend>
            ${campoFecha("inicio", "Inicio", temporada.inicio)}
            ${campoFecha("fin", "Fin", temporada.fin)}
          </fieldset>
          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Plazos</legend>
            ${campoFecha("dia_pases", "Día de pases", temporada.dia_pases, "Cuando se abren los pases durante la temporada.")}
            ${campoFecha("inicio_liguilla", "Inicio de la Liguilla", temporada.inicio_liguilla, "También es el último día para inscribir jugadores.")}
          </fieldset>`,
        "Guardar fechas",
        async (datos) => {
          const fechas = {
            inicio: String(datos.get("inicio")),
            fin: String(datos.get("fin")),
            dia_pases: String(datos.get("dia_pases")),
            inicio_liguilla: String(datos.get("inicio_liguilla")),
          };
          const errores = validarFechasClave(fechas);
          if (!errores.length) await actualizarTemporada(temporada.id, fechas);
          return errores;
        },
      );
    }

    if (accion === "editar-unidades") {
      editar(
        "UM y UR",
        html`<fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Valor en pesos</legend>
            ${campoMonto("valorUm", "Valor de la UM", valores.UM)}
            ${campoMonto("valorUr", "Valor de la UR", valores.UR)}
            ${campoFecha("vigente_desde", "Vale desde", hoyIso(), "Los pagos anteriores a ese día conservan el valor que tenían.")}
          </fieldset>`,
        "Guardar valores",
        async (datos) => {
          // Un valor nuevo se agrega como cotización; las anteriores no se tocan.
          const vigenteDesde = String(datos.get("vigente_desde") ?? "");
          const nuevas = /** @type {const} */ ([["UM", monto(datos, "valorUm")], ["UR", monto(datos, "valorUr")]])
            // Solo se agrega la unidad cuyo valor cambió.
            .filter(([unidad, valor]) => valor !== valores[unidad])
            .map(([unidad, valor]) => ({ unidad, valor: valor ?? Number.NaN, vigente_desde: vigenteDesde, cargada_por: usuario.id }));
          const errores = nuevas.flatMap((c) => validarCotizacion(c));
          if (errores.length) return errores;
          for (const c of nuevas) await agregarCotizacion(c);
          return [];
        },
      );
    }
  });

  await pintarTodo();
}
