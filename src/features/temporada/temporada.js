/**
 * Temporada: torneos, fechas clave y parámetros del reglamento (montos, tarjetas, multas, puntos).
 * El cuerpo neutral los edita; el delegado ve fechas, plazos y lo que se le cobra.
 * Todo sale de la Temporada: nada se escribe fijo en el código, porque el reglamento cambia cada año.
 */

import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { listarFechas } from "../../core/data/partidos.js";
import { actualizarTemporada, listarTorneos, temporadaActual } from "../../core/data/temporadas.js";
import { validarFechasClave, validarParametros } from "../../core/domain/parametros-temporada.js";
import { formatearFecha, formatearMonto, hoyIso, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo } from "../../shared/ui/dialogo.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
import { mostrarToast } from "../../shared/ui/toast.js";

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
  /** @type {Temporada} */
  let temporada;

  async function pintarTodo() {
    const hoy = hoyIso();
    temporada = await temporadaActual(hoy);
    const torneos = await listarTorneos(temporada.id);
    const fechas = await listarFechas(torneos.map((t) => t.id));
    const p = temporada.parametros;

    const resumenTorneo = (/** @type {import('../../core/domain/modelos.js').Torneo} */ t) => {
      const delTorneo = fechas.filter((f) => f.torneoId === t.id).sort((a, b) => a.numero - b.numero);
      if (t.tipo === "liguilla" || !delTorneo.length) {
        // TODO(C-01): la Liguilla no tiene formato definido.
        return dato(t.nombre, "Formato a definir", `Empieza el ${formatearFecha(temporada.inicioLiguilla)}`);
      }
      const desde = delTorneo[0].dia;
      const hasta = delTorneo[delTorneo.length - 1].dia;
      return dato(
        t.nombre,
        `${delTorneo.length} fechas`,
        desde && hasta ? `Del ${formatearFecha(desde)} al ${formatearFecha(hasta)}` : undefined,
      );
    };

    pintar(
      contenedor,
      html`<section class="l-pagina f-temporada">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>${temporada.nombre}</h1>
            <p class="l-pagina__subtitulo">Del ${formatearFecha(temporada.inicio)} al ${formatearFecha(temporada.fin)}. Las reglas y los montos se definen cada año.</p>
          </div>
        </header>

        <section class="l-pagina__seccion">
          ${encabezadoSeccion("Fechas clave", puedeGestionar ? "editar-fechas" : null, "Editar fechas")}
          <dl class="f-temporada__datos">
            ${dato("Cierre de la lista de buena fe", formatearFecha(temporada.cierreListaBuenaFe), cuanto(temporada.cierreListaBuenaFe, hoy))}
            ${dato("Día de pases", formatearFecha(temporada.diaPases), cuanto(temporada.diaPases, hoy))}
            ${dato("Inicio de la Liguilla", formatearFecha(temporada.inicioLiguilla), `Cierre de inscripciones · ${cuanto(temporada.inicioLiguilla, hoy)}`)}
          </dl>
        </section>

        <section class="l-pagina__seccion">
          <h2 class="l-pagina__seccion-titulo">Torneos</h2>
          <dl class="f-temporada__datos">${torneos.map(resumenTorneo)}</dl>
        </section>

        <section class="l-pagina__seccion">
          ${encabezadoSeccion(puedeGestionar ? "Montos" : "Lo que se cobra", puedeGestionar ? "editar-montos" : null, "Editar montos")}
          <dl class="f-temporada__datos">
            ${dato("Inscripción por jugador", formatearMonto(p.montoInscripcion))}
            ${dato("Pase", formatearMonto(p.montoPase), p.valorUm > 0 ? `${+(p.montoPase / p.valorUm).toFixed(2)} UM` : undefined)}
            ${puedeGestionar
              ? html`${dato("Confirmación de participación", montoODefinir(p.montoConfirmacion))}
                  ${dato("Derecho de protesta", montoODefinir(p.montoDerechoProtesta))}
                  ${dato("Equipo nuevo", `${p.urEquipoNuevo} UR`, formatearMonto(p.urEquipoNuevo * p.valorUr))}
                  ${dato("Valor de la UM", formatearMonto(p.valorUm))}
                  ${dato("Valor de la UR", formatearMonto(p.valorUr))}`
              : ""}
          </dl>
        </section>

        ${puedeGestionar
          ? html`<section class="l-pagina__seccion">
              ${encabezadoSeccion("Tarjetas, multas y tabla", "editar-reglas", "Editar reglas")}
              <dl class="f-temporada__datos">
                ${dato("Acumulación de amarillas", `${p.amarillasPorFecha} amarillas = 1 fecha`)}
                ${dato("Roja", `${p.fechasPorRoja} ${p.fechasPorRoja === 1 ? "fecha" : "fechas"} de suspensión`, "El cuerpo neutral la puede ampliar")}
                ${dato(
                  "Multa por rojas",
                  `Cada ${p.rojasPorMulta} rojas: ${p.umMultaRojas} UM`,
                  `${formatearMonto(p.umMultaRojas * p.valorUm)} la primera; se duplica si reincide`,
                )}
                ${dato("Pena de OFI", `Más de ${p.penaOfiMaxima} partidos`, "No se puede inscribir")}
                ${dato("Puntos", `${p.puntosVictoria} por victoria · ${p.puntosEmpate} por empate`)}
              </dl>
            </section>`
          : ""}
      </section>`,
    );
  }

  /**
   * Abre un diálogo con un formulario; al enviarlo llama a `guardar` con los datos.
   * Si `guardar` devuelve errores, los muestra arriba del formulario y no cierra.
   * @param {string} titulo
   * @param {import('../../core/html.js').HtmlSeguro} campos
   * @param {string} textoGuardar
   * @param {(datos: FormData) => Promise<import('../../core/domain/modelos.js').Motivo[]>} guardar
   */
  function editar(titulo, campos, textoGuardar, guardar) {
    const { dialogo, cerrar } = abrirDialogo({
      titulo,
      contenido: html`<form class="ui-dialogo__form f-temporada__form" novalidate>
        <div class="f-temporada__errores" aria-live="assertive"></div>
        ${campos}
        <div class="ui-dialogo__acciones">
          ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
          ${boton({ texto: textoGuardar, variante: "primario", tipo: "submit" })}
        </div>
      </form>`,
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
      const errores = await guardar(new FormData(form));
      if (errores.length) {
        mostrarErrores(errores);
        return;
      }
      cerrar();
      await pintarTodo();
      mostrarToast("Guardaste los cambios de la temporada.");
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
   * @param {{ min?: number, ayuda?: string }} [opciones]
   */
  const campoNumero = (nombre, etiqueta, valor, { min = 0, ayuda } = {}) =>
    campo({
      id: `temporada-${nombre}`,
      etiqueta,
      ayuda,
      control: html`<input class="ui-campo__control" id="temporada-${nombre}" name="${nombre}" type="number" inputmode="numeric" min="${min}" step="1" value="${valor}" required>`,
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

  contenedor.addEventListener("click", (evento) => {
    const accion = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]")?.getAttribute("data-accion");
    if (!accion || !puedeGestionar) return;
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
            ${campoFecha("diaPases", "Día de pases", temporada.diaPases, "Entre la primera y la segunda rueda.")}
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
            ${campoMonto("montoPase", "Pase", p.montoPase)}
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
            ${campoNumero("fechasPorRoja", "Fechas de suspensión por roja", p.fechasPorRoja, { min: 1 })}
            ${campoNumero("rojasPorMulta", "Rojas del equipo para la multa", p.rojasPorMulta, { min: 1 })}
            ${campoNumero("umMultaRojas", "UM de la primera multa por rojas", p.umMultaRojas, { ayuda: "Se duplica en cada reincidencia." })}
            ${campoNumero("penaOfiMaxima", "Pena de OFI máxima (partidos)", p.penaOfiMaxima, { ayuda: "Con una pena mayor no se puede inscribir." })}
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
            fechasPorRoja: entero(datos, "fechasPorRoja"),
            rojasPorMulta: entero(datos, "rojasPorMulta"),
            umMultaRojas: entero(datos, "umMultaRojas"),
            penaOfiMaxima: entero(datos, "penaOfiMaxima"),
            puntosVictoria: entero(datos, "puntosVictoria"),
            puntosEmpate: entero(datos, "puntosEmpate"),
          }),
      );
    }
  });

  await pintarTodo();
}
