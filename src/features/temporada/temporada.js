/**
 * Temporada: ruedas, fechas y partidos (fixture-temporada.js), fechas clave y parámetros del reglamento (montos,
 * tarjetas, multas, puntos). Acá se elige qué temporada se está viendo; las anteriores son solo para consultar.
 * El cuerpo neutral los edita; el delegado ve fechas, plazos y lo que se le cobra.
 * Todo sale de la Temporada: nada se escribe fijo en el código, porque el reglamento cambia cada año.
 */

import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { actualizarTemporada, crearTemporada, listarTemporadas, temporadaActual, temporadaEnVista, verTemporada } from "../../core/data/temporadas.js";
import { validarFechasClave, validarParametros } from "../../core/domain/parametros-temporada.js";
import { formatearFecha, formatearMonto, formatearNumero, hoyIso, parsearMonto } from "../../core/formato.js";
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
/** @typedef {import('../../core/domain/modelos.js').ParametrosTemporada} ParametrosTemporada */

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

/** @param {number | null} monto */
function montoODefinir(monto) {
  // TODO(C-14): los montos sin definir quedan en null hasta que el cliente los confirme.
  return monto === null ? "A definir" : formatearMonto(monto);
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
 * Sección plegada (cerrada al entrar) para lo que se consulta poco: montos, reglas y multas.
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
  const fixture = crearFixtureTemporada({ usuarioId: usuario.id, abrirFormulario, refrescar: pintarTodo });

  async function pintarTodo() {
    const hoy = hoyIso();
    const [vista, actual, temporadas] = await Promise.all([temporadaEnVista(hoy), temporadaActual(hoy), listarTemporadas()]);
    temporada = vista.temporada;
    editable = puedeGestionar && !vista.soloConsulta;
    await fixture.cargar(temporada.id);
    const p = temporada.parametros;
    const plegables = [...contenedor.querySelectorAll(SECCIONES_PLEGADAS)].map((d) => /** @type {HTMLDetailsElement} */ (d).open);

    pintar(
      contenedor,
      html`<section class="l-pagina f-temporada">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>${temporada.nombre}</h1>
            <p class="l-pagina__subtitulo">Del ${formatearFecha(temporada.inicio)} al ${formatearFecha(temporada.fin)}. ${vista.soloConsulta ? "Es una temporada anterior: solo se puede consultar." : "El formato, las reglas y los montos se definen cada año."}</p>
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
            ${dato("Cierre de la lista de buena fe", formatearFecha(temporada.cierreListaBuenaFe), cuanto(temporada.cierreListaBuenaFe, hoy))}
            ${dato("Día de pases", formatearFecha(temporada.diaPases), cuanto(temporada.diaPases, hoy))}
            ${dato("Inicio de la Liguilla", formatearFecha(temporada.inicioLiguilla), `Cierre de inscripciones · ${cuanto(temporada.inicioLiguilla, hoy)}`)}
          </dl>
        </section>

        ${seccionPlegada(puedeGestionar ? "Montos" : "Lo que se cobra", editable ? "editar-montos" : null, "Editar montos", html`
          <dl class="f-temporada__datos">
            ${dato("Inscripción por jugador", formatearMonto(p.montoInscripcion))}
            ${dato("Pase entre temporadas", formatearMonto(p.montoPase), "Además de la inscripción")}
            ${dato("Pase del día de pases", formatearMonto(p.montoPaseEspecial), `Hasta ${p.pasesEspecialesPorEquipo} por equipo, solo jugadores libres`)}
            ${puedeGestionar
              ? html`${dato("Confirmación de participación", montoODefinir(p.montoConfirmacion))}
                  ${dato("Derecho de protesta", montoODefinir(p.montoDerechoProtesta))}
                  ${dato("Equipo nuevo", `${p.urEquipoNuevo} UR`, formatearMonto(p.urEquipoNuevo * p.valorUr))}
                  ${dato("Valor de la UM", formatearMonto(p.valorUm))}
                  ${dato("Valor de la UR", formatearMonto(p.valorUr))}`
              : ""}
          </dl>`)}

        ${puedeGestionar
          ? html`${seccionPlegada("Tarjetas, multas y tabla", editable ? "editar-reglas" : null, "Editar reglas", html`
              <dl class="f-temporada__datos">
                ${dato(
                  "Acumulación de amarillas",
                  `${p.amarillasPorFecha} amarillas = 1 fecha`,
                  `En la Liguilla, ${p.amarillasPorFechaLiguilla}.${p.rojaReiniciaAmarillas ? " Una roja vuelve la cuenta a cero." : ""}`,
                )}
                ${dato("Roja", `${p.fechasPorRoja} ${p.fechasPorRoja === 1 ? "fecha" : "fechas"} de suspensión automática`, "Hasta el fallo del Tribunal de Penas")}
                ${dato(
                  "Multa por expulsados",
                  `Cada ${p.rojasPorMulta} expulsados: ${p.umMultaRojas} UM`,
                  `${formatearMonto(p.umMultaRojas * p.valorUm)} la primera; se duplica si reincide. En la Liguilla, cada ${p.rojasPorMultaLiguilla}, contando de cero.`,
                )}
                ${dato("Equipo observado", `${p.expulsadosParaObservacion} expulsados en un partido`, "Queda observado por el Tribunal de Penas")}
                ${dato("Pena en otra liga", `${p.penaExternaMinima} partidos o más`, "No se puede inscribir")}
                ${dato("Cupos por equipo", `${p.cuposPrimera} de Primera · ${p.cuposOriundo} oriundos · ${p.cuposJuvenil} juveniles`, `Un equipo nuevo suma ${p.cuposPrimeraEquipoNuevo} de Primera. Los juveniles que cumplen 18 en la temporada no ocupan lugar.`)}
                ${dato("Puntos", `${p.puntosVictoria} por victoria · ${p.puntosEmpate} por empate`)}
              </dl>`)}

            ${seccionPlegada("Multas del estatuto", editable ? "editar-multas" : null, "Editar multas", html`
              <dl class="f-temporada__datos">
                ${(p.multas ?? []).map((m) =>
                  dato(
                    m.concepto,
                    `${formatearNumero(m.cantidad)} ${m.unidad}`,
                    `${formatearMonto(m.cantidad * (m.unidad === "UR" ? p.valorUr : p.valorUm))} · ${m.articulo}`,
                  ),
                )}
              </dl>`)}`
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
      if (control.name === "canchaId") /** @type {HTMLElement} */ (dialogo.querySelector("[data-con-cancha]")).hidden = !control.value;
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

  /**
   * Guarda parámetros nuevos (mezclados con los actuales) si son válidos.
   * @param {Partial<ParametrosTemporada>} cambios
   */
  async function guardarParametros(cambios) {
    const parametros = { ...temporada.parametros, ...cambios };
    const errores = validarParametros(parametros);
    if (!errores.length) await actualizarTemporada(temporada.id, { parametros });
    return errores;
  }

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
          ${campoFecha("cierreListaBuenaFe", "Cierre de la lista de buena fe", unAnioDespues(base.cierreListaBuenaFe))}
          ${campoFecha("diaPases", "Día de pases", unAnioDespues(base.diaPases))}
          ${campoFecha("inicioLiguilla", "Inicio de la Liguilla", unAnioDespues(base.inicioLiguilla), "También es el último día para inscribir jugadores.")}
        </fieldset>`,
      guardar: async (datos) => {
        const texto = (/** @type {string} */ clave) => String(datos.get(clave) ?? "");
        const resultado = await crearTemporada(
          { anio: entero(datos, "anio"), inicio: texto("inicio"), fin: texto("fin"), cierreListaBuenaFe: texto("cierreListaBuenaFe"), diaPases: texto("diaPases"), inicioLiguilla: texto("inicioLiguilla") },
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
    const p = temporada.parametros;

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
            ${campoFecha("cierreListaBuenaFe", "Cierre de la lista de buena fe", temporada.cierreListaBuenaFe, "Hasta ese día los delegados entregan la lista.")}
            ${campoFecha("diaPases", "Día de pases", temporada.diaPases, "Cuando se abren los pases durante la temporada.")}
            ${campoFecha("inicioLiguilla", "Inicio de la Liguilla", temporada.inicioLiguilla, "También es el último día para inscribir jugadores.")}
          </fieldset>`,
        "Guardar fechas",
        async (datos) => {
          const fechas = {
            inicio: String(datos.get("inicio")),
            fin: String(datos.get("fin")),
            cierreListaBuenaFe: String(datos.get("cierreListaBuenaFe")),
            diaPases: String(datos.get("diaPases")),
            inicioLiguilla: String(datos.get("inicioLiguilla")),
          };
          const errores = validarFechasClave(fechas);
          if (!errores.length) await actualizarTemporada(temporada.id, fechas);
          return errores;
        },
      );
    }

    if (accion === "editar-montos") {
      editar(
        "Montos",
        html`<fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Unidades</legend>
            ${campoMonto("valorUm", "Valor de la UM", p.valorUm)}
            ${campoMonto("valorUr", "Valor de la UR", p.valorUr)}
            ${campoNumero("urEquipoNuevo", "UR que paga un equipo nuevo", p.urEquipoNuevo)}
          </fieldset>
          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Cobros</legend>
            ${campoMonto("montoInscripcion", "Inscripción por jugador", p.montoInscripcion)}
            ${campoMonto("montoPase", "Pase entre temporadas", p.montoPase, { ayuda: "Se suma a la inscripción." })}
            ${campoMonto("montoPaseEspecial", "Pase del día de pases", p.montoPaseEspecial, { ayuda: "No se suma a la inscripción." })}
            ${campoMonto("montoConfirmacion", "Confirmación de participación", p.montoConfirmacion, { requerido: false, ayuda: "Dejalo vacío si todavía no está definido." })}
            ${campoMonto("montoDerechoProtesta", "Derecho de protesta", p.montoDerechoProtesta, { requerido: false, ayuda: "Dejalo vacío si todavía no está definido." })}
          </fieldset>`,
        "Guardar montos",
        async (datos) =>
          guardarParametros({
            valorUm: monto(datos, "valorUm") ?? Number.NaN,
            valorUr: monto(datos, "valorUr") ?? Number.NaN,
            urEquipoNuevo: entero(datos, "urEquipoNuevo"),
            montoInscripcion: monto(datos, "montoInscripcion") ?? Number.NaN,
            montoPase: monto(datos, "montoPase") ?? Number.NaN,
            montoPaseEspecial: monto(datos, "montoPaseEspecial") ?? Number.NaN,
            montoConfirmacion: monto(datos, "montoConfirmacion"),
            montoDerechoProtesta: monto(datos, "montoDerechoProtesta"),
          }),
      );
    }

    if (accion === "editar-reglas") {
      editar(
        "Tarjetas, multas y tabla",
        html`<fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Tarjetas y multas</legend>
            ${campoNumero("amarillasPorFecha", "Amarillas para suspender 1 fecha", p.amarillasPorFecha, { min: 1 })}
            ${campoNumero("amarillasPorFechaLiguilla", "Amarillas para suspender en la Liguilla", p.amarillasPorFechaLiguilla, { min: 1 })}
            <label class="f-temporada__check">
              <input type="checkbox" name="rojaReiniciaAmarillas" ${p.rojaReiniciaAmarillas ? "checked" : ""}>
              <span>Una roja vuelve a cero la cuenta de amarillas</span>
            </label>
            ${campoNumero("fechasPorRoja", "Fechas de suspensión automática por roja", p.fechasPorRoja, { min: 1, ayuda: "Hasta que falle el Tribunal de Penas." })}
          </fieldset>
          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Expulsados del equipo</legend>
            ${campoNumero("rojasPorMulta", "Expulsados para la multa", p.rojasPorMulta, { min: 1 })}
            ${campoNumero("rojasPorMultaLiguilla", "Expulsados para la multa en la Liguilla", p.rojasPorMultaLiguilla, { min: 1, ayuda: "En la Liguilla se cuenta de cero." })}
            ${campoNumero("umMultaRojas", "UM de la primera multa", p.umMultaRojas, { ayuda: "Se duplica en cada reincidencia." })}
            ${campoNumero("expulsadosParaObservacion", "Expulsados en un partido para quedar observado", p.expulsadosParaObservacion, { min: 1 })}
          </fieldset>
          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Inscripción y pases, por equipo</legend>
            ${campoNumero("cuposPrimera", "Jugadores de Primera", p.cuposPrimera)}
            ${campoNumero("cuposPrimeraEquipoNuevo", "Primera adicional para un equipo nuevo", p.cuposPrimeraEquipoNuevo)}
            ${campoNumero("cuposOriundo", "Oriundos", p.cuposOriundo)}
            ${campoNumero("cuposJuvenil", "Juveniles", p.cuposJuvenil, { ayuda: "Sin contar a los que cumplen 18 en la temporada." })}
            ${campoNumero("pasesEspecialesPorEquipo", "Pases el día de pases", p.pasesEspecialesPorEquipo)}
          </fieldset>
          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Pena en otra liga</legend>
            ${campoNumero("penaExternaMinima", "Partidos de pena que impiden inscribir", p.penaExternaMinima, { min: 1, ayuda: "Con esa cantidad o más no se puede inscribir." })}
          </fieldset>
          <fieldset class="f-temporada__grupo">
            <legend class="f-temporada__leyenda">Tabla de posiciones</legend>
            ${campoNumero("puntosVictoria", "Puntos por victoria", p.puntosVictoria)}
            ${campoNumero("puntosEmpate", "Puntos por empate", p.puntosEmpate)}
          </fieldset>`,
        "Guardar reglas",
        async (datos) =>
          guardarParametros({
            amarillasPorFecha: entero(datos, "amarillasPorFecha"),
            amarillasPorFechaLiguilla: entero(datos, "amarillasPorFechaLiguilla"),
            rojaReiniciaAmarillas: datos.get("rojaReiniciaAmarillas") === "on",
            fechasPorRoja: entero(datos, "fechasPorRoja"),
            rojasPorMulta: entero(datos, "rojasPorMulta"),
            rojasPorMultaLiguilla: entero(datos, "rojasPorMultaLiguilla"),
            umMultaRojas: entero(datos, "umMultaRojas"),
            expulsadosParaObservacion: entero(datos, "expulsadosParaObservacion"),
            cuposPrimera: entero(datos, "cuposPrimera"),
            cuposPrimeraEquipoNuevo: entero(datos, "cuposPrimeraEquipoNuevo"),
            cuposOriundo: entero(datos, "cuposOriundo"),
            cuposJuvenil: entero(datos, "cuposJuvenil"),
            pasesEspecialesPorEquipo: entero(datos, "pasesEspecialesPorEquipo"),
            penaExternaMinima: entero(datos, "penaExternaMinima"),
            puntosVictoria: entero(datos, "puntosVictoria"),
            puntosEmpate: entero(datos, "puntosEmpate"),
          }),
      );
    }

    if (accion === "editar-multas") {
      const multas = p.multas ?? [];
      editar(
        "Multas del estatuto",
        html`<fieldset class="f-temporada__grupo">
          <legend class="f-temporada__leyenda">Cantidad de cada multa</legend>
          ${multas.map((m) => campoNumero(`multa-${m.id}`, `${m.concepto} (${m.unidad})`, m.cantidad, { paso: 0.5, ayuda: m.articulo }))}
        </fieldset>`,
        "Guardar multas",
        async (datos) =>
          guardarParametros({
            multas: multas.map((m) => ({ ...m, cantidad: Number(String(datos.get(`multa-${m.id}`) ?? "").replace(",", ".")) })),
          }),
      );
    }
  });

  await pintarTodo();
}
