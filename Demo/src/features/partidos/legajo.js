/**
 * Legajo del partido: todo lo de un partido en una pantalla.
 * Arriba de todo, las alertas de habilitación (staging). Después el partido, las planillas de
 * jugadores de cada equipo y el formulario arbitral.
 *
 * Si el partido ya se jugó, sirve para una protesta: muestra si cada firmante ESTABA habilitado ese día.
 */

import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { listarCanchas } from "../../core/data/canchas.js";
import { contextoTemporada, habilitacionDeEquipoEnContexto, habilitacionEnContexto } from "../../core/data/habilitaciones.js";
import { corregirFormulario, guardarFormulario, guardarPlanilla, sancionesSugeridas } from "../../core/data/legajo.js";
import { formularioDePartido, listarFechas, obtenerPartido, planillasDePartido } from "../../core/data/partidos.js";
import { listarTemporadas, listarTorneos, temporadaActual } from "../../core/data/temporadas.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { equiposObservados, fechasPendientes } from "../../core/domain/sanciones.js";
import { descargarPdf } from "../../core/descarga.js";
import { generarFormulariosPartido } from "../../core/documentos/formularios-partido.js";
import { generarPlanillaJugadores } from "../../core/documentos/planilla-jugadores.js";
import { formatearFecha, formatearFechaCorta, formatearImporte, formatearMonto, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { icono } from "../../shared/ui/icono.js";
import { busquedaLista, normalizarBusqueda } from "../../shared/ui/lista-tabla.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('../../core/domain/modelos.js').Jugador} Jugador */
/** @typedef {import('../../core/domain/modelos.js').Habilitacion} Habilitacion */
/** @typedef {import('../../core/domain/modelos.js').Motivo} Motivo */
/** @typedef {import('../../core/domain/modelos.js').TipoEvento} TipoEvento */
/** @typedef {import('../../core/domain/modelos.js').Sancion} Sancion */

const NOMBRE_TIPO_EVENTO = { gol: "Gol", amarilla: "Amarilla", roja: "Roja" };

const ESTADO_PARTIDO = {
  jugado: { tipo: "cumplida", texto: "Jugado" },
  programado: { tipo: "pendiente", texto: "Programado" },
  "sin-programar": { tipo: "pendiente", texto: "Sin programar" },
  suspendido: { tipo: "anulada", texto: "Suspendido" },
};

/** `2026-12-05` → `sáb 05/12/2026` */
function fechaLarga(/** @type {string} */ iso) {
  return `${formatearFechaCorta(iso)}/${iso.slice(0, 4)}`;
}

/** ISO completo → `05/12/2026 20:30` en la hora local. */
function momento(/** @type {string} */ iso) {
  const d = new Date(iso);
  const dos = (/** @type {number} */ n) => String(n).padStart(2, "0");
  const dia = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  return `${formatearFecha(dia)} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/**
 * Carga todo lo que necesita la pantalla.
 * @param {string} partidoId
 */
async function cargarDatos(partidoId) {
  const partido = await obtenerPartido(partidoId);
  if (!partido) return null;

  let temporada = null;
  let fecha = null;
  let torneo = null;
  for (const t of await listarTemporadas()) {
    const torneos = await listarTorneos(t.id);
    const fechas = await listarFechas(torneos.map((x) => x.id));
    const f = fechas.find((x) => x.id === partido.fecha_id);
    if (f) {
      temporada = t;
      fecha = f;
      torneo = torneos.find((x) => x.id === f.torneo_id) ?? null;
      break;
    }
  }
  if (!temporada || !fecha) return null;
  // Los partidos de temporadas anteriores son solo para consultar.
  const soloConsulta = temporada.anio < (await temporadaActual(hoyIso())).anio;

  const [ctx, planillas, formulario, canchas, usuarios] = await Promise.all([
    contextoTemporada(temporada.id),
    planillasDePartido(partidoId),
    formularioDePartido(partidoId),
    listarCanchas(),
    listarUsuarios(),
  ]);

  // Día para el que se calcula la habilitación: el del partido, o el previsto si todavía no tiene.
  const dia = partido.dia ?? fecha.dia ?? hoyIso();
  const usuario = usuarioActual();
  const inscripcionPorId = new Map(ctx.inscripciones.map((i) => [i.id, i]));

  const lados = [partido.local_id, partido.visitante_id].map((etId) => {
    const et = ctx.equiposTemporada.get(etId);
    const equipo = ctx.equipos.get(et?.equipo_id ?? "");
    const activas = ctx.inscripciones
      .filter((i) => i.equipo_temporada_id === etId && !i.anulacion && i.fecha <= dia && !(i.baja && i.baja.fecha <= dia))
      .sort((a, b) => a.numero_lbf - b.numero_lbf);
    /** @type {Map<string, Habilitacion>} */
    const habPorInscripcion = new Map(activas.map((i) => [i.id, habilitacionEnContexto(ctx, i, dia)]));
    const planilla = planillas.find((p) => p.equipo_temporada_id === etId) ?? null;
    const firmantes = (planilla?.firmaron ?? [])
      .map((id) => inscripcionPorId.get(id))
      .filter((i) => !!i)
      .map((ins) => {
        const i = /** @type {Inscripcion} */ (ins);
        return {
          inscripcion: i,
          jugador: ctx.jugadores.get(i.jugador_id),
          habilitacion: habPorInscripcion.get(i.id) ?? habilitacionEnContexto(ctx, i, dia),
        };
      })
      .sort((a, b) => a.inscripcion.numero_lbf - b.inscripcion.numero_lbf);

    return {
      etId,
      equipo: /** @type {import('../../core/domain/modelos.js').Equipo} */ (equipo),
      activas,
      habPorInscripcion,
      planilla,
      firmantes,
      habEquipo: habilitacionDeEquipoEnContexto(ctx, etId, dia),
      // TODO(C-21): el delegado no ve las deudas de otros equipos.
      verDeuda: puede(usuario, "ver:deuda", { equipo_id: equipo?.id }),
      puedeCargarPlanilla: !soloConsulta && puede(usuario, "cargar:planilla", { equipo_id: equipo?.id }),
      esDelUsuario: !!equipo && equipoDelUsuario(usuario) === equipo.id,
    };
  });

  return {
    partido,
    temporada,
    fecha,
    torneo,
    dia,
    ctx,
    formulario,
    soloConsulta,
    lados,
    cancha: canchas.find((c) => c.id === partido.cancha_id) ?? null,
    nombreUsuario: new Map(usuarios.map((u) => [u.id, u.nombre])),
  };
}

/** @typedef {NonNullable<Awaited<ReturnType<typeof cargarDatos>>>} Datos */
/** @typedef {Datos['lados'][number]} Lado */

/**
 * Motivos que se pueden mostrar. Para otros equipos se ocultan los montos (C-18, C-21).
 * La deuda del equipo no se repite jugador por jugador: tiene su propia alerta.
 * @param {Motivo[]} motivos
 * @param {boolean} verDeuda
 * @returns {string[]}
 */
function textosMotivos(motivos, verDeuda) {
  if (!verDeuda) return motivos.length ? ["Los motivos los ven su equipo y el cuerpo neutral."] : [];
  return motivos
    .filter((m) => m.codigo !== "deuda-equipo")
    .map((m) => (m.codigo === "deuda-jugador" && !verDeuda ? "Motivo administrativo (lo ven su equipo y el cuerpo neutral)." : m.texto));
}

/** @param {Inscripcion} ins @param {Jugador | undefined} jugador */
function nombreConNumero(ins, jugador) {
  return `N° ${ins.numero_lbf} · ${jugador ? `${jugador.nombre} ${jugador.apellido}` : "Jugador"}`;
}

/** @param {string[]} textos */
function listaTextos(textos) {
  return html`<ul class="f-partidos__lista-alerta">${textos.map((t) => html`<li>${t}</li>`)}</ul>`;
}

/**
 * Alerta de equipo no habilitado por deuda.
 * @param {Lado} lado
 * @param {boolean} jugado
 */
function alertaEquipo(lado, jugado) {
  if (lado.habEquipo.habilitado) return "";
  const motivo = lado.verDeuda ? lado.habEquipo.motivos.map((m) => m.texto).join(" ") : "Los motivos los ven su equipo y el cuerpo neutral.";
  return alerta({
    tono: "peligro",
    titulo: `${jugado ? "Equipo no habilitado ese día" : "Equipo no habilitado"}: ${lado.equipo.nombre}`,
    contenido: motivo,
  });
}

/**
 * Alertas de un partido que todavía no se jugó: los no habilitados de la lista de buena fe.
 * @param {Lado} lado
 */
function alertasPrevias(lado) {
  const noHabilitados = lado.activas
    .map((ins) => ({ ins, textos: textosMotivos(/** @type {Habilitacion} */ (lado.habPorInscripcion.get(ins.id)).motivos, lado.verDeuda) }))
    .filter((x) => x.textos.length > 0);

  return html`${alertaEquipo(lado, false)}
    ${noHabilitados.length
      ? alerta({
          tono: "peligro",
          titulo: `${lado.equipo.nombre}: ${noHabilitados.length} ${noHabilitados.length === 1 ? "no habilitado" : "no habilitados"}`,
          contenido: html`<ul class="f-partidos__lista-alerta">
            ${noHabilitados.map(({ ins, textos }) => html`<li><strong>${etiquetaJugador(ins)}</strong>: ${textos.join(" ")}</li>`)}
          </ul>`,
        })
      : alerta({ tono: "exito", titulo: `${lado.equipo.nombre}: todos los de la lista de buena fe están habilitados` })}`;
}

/** Jugadores del contexto de la temporada, para armar etiquetas. Se carga en cada pintada. */
let jugadoresDelContexto = /** @type {Map<string, Jugador>} */ (new Map());

/** Nombre y número de una inscripción. @param {Inscripcion} ins */
function etiquetaJugador(ins) {
  return nombreConNumero(ins, jugadoresDelContexto.get(ins.jugador_id));
}

/**
 * Alertas de un partido jugado: ¿firmó alguien que no estaba habilitado ese día?
 * @param {Lado} lado
 */
function alertasProtesta(lado) {
  if (!lado.planilla) {
    return html`${alertaEquipo(lado, true)}${alerta({
      tono: "aviso",
      titulo: `${lado.equipo.nombre}: no hay planilla de jugadores cargada`,
      contenido: "Sin la planilla no se puede saber quién jugó.",
    })}`;
  }
  const irregulares = lado.firmantes
    .map((f) => ({ ...f, textos: textosMotivos(f.habilitacion.motivos, lado.verDeuda) }))
    .filter((f) => f.textos.length > 0);

  return html`${alertaEquipo(lado, true)}
    ${irregulares.length
      ? alerta({
          tono: "peligro",
          titulo: `${lado.equipo.nombre}: ${irregulares.length === 1 ? "firmó 1 jugador que no estaba habilitado" : `firmaron ${irregulares.length} jugadores que no estaban habilitados`} ese día`,
          contenido: html`<ul class="f-partidos__lista-alerta">
            ${irregulares.map((f) => html`<li><strong>${nombreConNumero(f.inscripcion, f.jugador)}</strong>: ${f.textos.join(" ")}</li>`)}
          </ul>`,
        })
      : alerta({ tono: "exito", titulo: `${lado.equipo.nombre}: todos los que firmaron estaban habilitados ese día` })}`;
}

/**
 * Avisos útiles (no inhabilitan): última fecha de sanción, una amarilla más y suspende.
 * @param {Datos} datos
 */
function alertaAvisos(datos) {
  const textos = datos.lados.flatMap((lado) =>
    lado.activas.flatMap((ins) => {
      const h = lado.habPorInscripcion.get(ins.id);
      return (h?.avisos ?? []).map((a) => `${etiquetaJugador(ins)} (${lado.equipo.nombre}): ${a.texto}`);
    }),
  );
  if (!textos.length) return "";
  return alerta({ tono: "info", titulo: "A tener en cuenta", contenido: listaTextos(textos) });
}

/** @param {Datos} datos */
function seccionAlertas(datos) {
  const { partido } = datos;
  if (partido.estado === "suspendido") {
    return alerta({ tono: "aviso", titulo: "Partido suspendido", contenido: "No cuenta como fecha cumplida para las sanciones." });
  }
  const jugado = partido.estado === "jugado";
  return html`<section class="f-partidos__alertas" aria-label="Alertas de habilitación">
    ${!jugado && !partido.dia
      ? html`<p class="l-pagina__subtitulo">Calculado para ${datos.fecha.dia ? `el día previsto de la fecha (${fechaLarga(datos.dia)})` : "hoy"}: todavía no tiene día ni cancha.</p>`
      : ""}
    ${jugado ? alertaObservados(datos) : alertaCuerpoTecnico(datos)}
    ${datos.lados.map((lado) => (jugado ? alertasProtesta(lado) : alertasPrevias(lado)))}
    ${jugado ? "" : alertaAvisos(datos)}
  </section>`;
}

/**
 * Equipo con muchos expulsados en el partido: queda observado por el Tribunal de Penas (estatuto, art. 70 f).
 * @param {Datos} datos
 */
function alertaObservados(datos) {
  if (!datos.formulario || !datos.temporada) return "";
  const observados = equiposObservados(datos.formulario.eventos, datos.temporada.parametros);
  return html`${observados.map((etId) => {
    const lado = datos.lados.find((l) => l.etId === etId);
    return alerta({
      tono: "aviso",
      titulo: `${lado?.equipo.nombre ?? "Un equipo"}: ${datos.temporada?.parametros.expulsados_para_observacion} o más expulsados en este partido`,
      contenido: "Queda observado por el Tribunal de Penas ante el Consejo Superior. Si reincide, puede perder 3 puntos.",
    });
  })}`;
}

/**
 * Integrantes del cuerpo técnico o delegados suspendidos para este partido (no pueden estar en el banco).
 * @param {Datos} datos
 */
function alertaCuerpoTecnico(datos) {
  const items = datos.lados.flatMap((lado) =>
    (datos.ctx.sancionesCuerpoTecnico.get(lado.etId) ?? [])
      .map((s) => ({ s, lado, pendientes: fechasPendientes(s, datos.ctx.partidosPorEquipo.get(lado.etId) ?? [], datos.dia) }))
      .filter((x) => x.pendientes > 0),
  );
  if (!items.length) return "";
  return alerta({
    tono: "peligro",
    titulo: items.length === 1 ? "Cuerpo técnico suspendido" : "Cuerpos técnicos suspendidos",
    contenido: html`<ul class="f-partidos__lista-alerta">
      ${items.map(({ s, lado, pendientes }) => html`<li><strong>${s.persona?.nombre}</strong> (${lado.equipo.nombre}): le ${pendientes === 1 ? "queda 1 fecha" : `quedan ${pendientes} fechas`} de suspensión.</li>`)}
    </ul>`,
  });
}

/** @param {Datos} datos */
function encabezado(datos) {
  const { partido, fecha, torneo, cancha, lados } = datos;
  const [local, visitante] = lados;
  const jugado = partido.estado === "jugado";
  const e = ESTADO_PARTIDO[partido.estado];
  const detalles = [
    partido.dia ? fechaLarga(partido.dia) : `Día previsto: ${fecha.dia ? fechaLarga(fecha.dia) : "a definir"}`,
    partido.hora_inicio ?? null,
    cancha?.nombre ?? null,
  ].filter(Boolean);

  return html`<header class="f-partidos__partido">
    <h1 class="u-oculto-visual">Legajo del partido: ${local.equipo.nombre} vs ${visitante.equipo.nombre}</h1>
    <div class="f-partidos__contexto">
      <span>${torneo?.nombre ?? ""} · Fecha ${fecha.numero}</span>
      ${estado(/** @type {any} */ (e.tipo), e.texto)}
    </div>
    <div class="f-partidos__marcador">
      <div class="f-partidos__equipo">
        ${escudo(local.equipo, { tamano: "md" })}
        <span class="f-partidos__equipo-nombre">${local.equipo.nombre}</span>
      </div>
      <div class="f-partidos__resultado" aria-label="${jugado ? `Resultado ${partido.goles_local} a ${partido.goles_visitante}` : "Sin resultado"}">
        ${jugado ? html`<span>${partido.goles_local}</span><span class="f-partidos__guion">–</span><span>${partido.goles_visitante}</span>` : html`<span class="f-partidos__vs">vs</span>`}
      </div>
      <div class="f-partidos__equipo f-partidos__equipo--visitante">
        ${escudo(visitante.equipo, { tamano: "md" })}
        <span class="f-partidos__equipo-nombre">${visitante.equipo.nombre}</span>
      </div>
    </div>
    <p class="f-partidos__detalles">${detalles.join(" · ")}</p>
  </header>`;
}

/**
 * @param {Datos} datos
 * @param {Lado} lado
 * @param {boolean} esPrimario
 */
function tarjetaPlanilla(datos, lado, esPrimario) {
  const { planilla } = lado;
  const jugado = datos.partido.estado === "jugado";
  const sePuedeCargar =
    lado.puedeCargarPlanilla && datos.partido.estado !== "sin-programar" && datos.partido.estado !== "suspendido";
  const versiones = planilla?.versiones?.length ?? 0;
  // En la planilla solo se marca a quien no estaba habilitado: los demás no necesitan cartel.

  return html`<article class="f-partidos__planilla">
    <header class="f-partidos__planilla-encabezado">
      ${escudo(lado.equipo)}
      <h3 class="f-partidos__planilla-titulo">${lado.equipo.nombre}</h3>
    </header>
    ${planilla
      ? html`<p class="f-partidos__meta">${planilla.firmaron.length} firmaron (jugaron)</p>
          <ul class="f-partidos__firmantes" role="list">
            ${lado.firmantes.map(
              (f) => html`<li class="f-partidos__firmante">
                <span class="f-partidos__numero">${f.inscripcion.numero_lbf}</span>
                <span class="f-partidos__firmante-nombre">${f.jugador ? `${f.jugador.nombre} ${f.jugador.apellido}` : "—"}</span>
                ${f.habilitacion.habilitado ? "" : estado("no-habilitado", jugado ? "No estaba habilitado" : undefined)}
              </li>`,
            )}
          </ul>
          <dl class="f-partidos__staff">
            <div><dt>Técnico</dt><dd>${planilla.tecnico || "—"}</dd></div>
            <div><dt>Ayudante</dt><dd>${planilla.ayudante || "—"}</dd></div>
            <div><dt>Delegado</dt><dd>${planilla.delegado || "—"}</dd></div>
          </dl>
          <p class="f-partidos__meta">
            Cargada por ${datos.nombreUsuario.get(planilla.cargada_por) ?? "—"} el ${momento(planilla.cargada_el)}${versiones
              ? ` · corregida ${versiones === 1 ? "1 vez" : `${versiones} veces`}`
              : ""}
          </p>`
      : html`<p class="f-partidos__sin-datos">Todavía no se cargó la planilla de jugadores.</p>`}
    ${sePuedeCargar
      ? boton({
          texto: planilla ? "Corregir planilla" : "Cargar planilla de jugadores",
          variante: esPrimario ? "primario" : "secundario",
          accion: "cargar-planilla",
          valor: lado.etId,
          bloque: true,
        })
      : ""}
  </article>`;
}

/**
 * @param {Datos} datos
 * @param {boolean} puedeCargar
 */
function seccionFormulario(datos, puedeCargar) {
  const { formulario, partido } = datos;
  if (!formulario) {
    const puede = puedeCargar && !!partido.dia && partido.estado !== "suspendido";
    return html`<section class="l-pagina__seccion">
      <h2 class="l-pagina__seccion-titulo">Formulario arbitral</h2>
      ${vacio({
        icono: "tarjeta",
        titulo: "Todavía no se cargó el formulario arbitral",
        texto: partido.dia ? "Lo carga el cuerpo neutral después del partido." : "Primero hay que programar el partido.",
        accion: puede ? boton({ texto: "Cargar formulario arbitral", variante: "primario", accion: "cargar-formulario" }) : undefined,
      })}
    </section>`;
  }

  const inscripcionPorId = new Map(datos.ctx.inscripciones.map((i) => [i.id, i]));
  return html`<section class="l-pagina__seccion">
    <h2 class="l-pagina__seccion-titulo">Formulario arbitral</h2>
    <div class="f-partidos__formulario">
      <p><strong>Terna:</strong> ${formulario.terna.filter(Boolean).join(", ")}</p>
      <div class="f-partidos__eventos-equipos">
        ${datos.lados.map((lado) => {
          const eventos = formulario.eventos
            .filter((e) => e.equipo_temporada_id === lado.etId)
            .sort((a, b) => (a.minuto ?? 999) - (b.minuto ?? 999));
          return html`<div class="f-partidos__eventos-equipo">
            <h3 class="f-partidos__eventos-titulo">${escudo(lado.equipo)} ${lado.equipo.nombre}</h3>
            ${eventos.length
              ? html`<ul class="f-partidos__eventos" role="list">
                  ${eventos.map((e) => {
                    const ins = inscripcionPorId.get(e.inscripcion_id);
                    const jugador = datos.ctx.jugadores.get(e.jugador_id);
                    return html`<li class="f-partidos__evento">
                      <span class="f-partidos__evento-tipo f-partidos__evento-tipo--${e.tipo}">${NOMBRE_TIPO_EVENTO[e.tipo]}</span>
                      <span class="f-partidos__evento-minuto">${e.minuto ? `${e.minuto}'` : ""}</span>
                      <span>${ins ? `N° ${ins.numero_lbf} · ` : ""}${jugador ? `${jugador.nombre} ${jugador.apellido}` : "—"}</span>
                    </li>`;
                  })}
                </ul>`
              : html`<p class="f-partidos__sin-datos">Sin goles ni tarjetas.</p>`}
          </div>`;
        })}
      </div>
      ${formulario.observaciones ? html`<p><strong>Observaciones:</strong> ${formulario.observaciones}</p>` : ""}
      <p class="f-partidos__meta">${formulario.versiones?.length ? "Corregido" : "Cargado"} por ${datos.nombreUsuario.get(formulario.cargado_por) ?? "—"} el ${momento(formulario.cargado_el)}</p>
      ${puedeCargar ? html`<div class="f-partidos__acciones-formulario">${boton({ texto: "Corregir formulario arbitral", variante: "secundario", accion: "corregir-formulario" })}</div>` : ""}
    </div>
  </section>`;
}

/** @param {Datos} datos */
function vista(datos) {
  const usuario = usuarioActual();
  const puedeFormulario = !datos.soloConsulta && puede(usuario, "cargar:formulario-arbitral");
  // Un solo primario por pantalla: el formulario para el cuerpo neutral, la planilla para el delegado.
  const primarioPlanilla = !puedeFormulario;
  const descargables = formulariosParaDescargar(datos);

  return html`<section class="l-pagina f-partidos">
    <a class="l-pagina__volver" href="#/inicio">${icono("izquierda")}Volver al fixture</a>
    ${encabezado(datos)}
    ${seccionAlertas(datos)}

    <section class="l-pagina__seccion">
      <div class="f-partidos__seccion-encabezado">
        <h2 class="l-pagina__seccion-titulo">Planillas de jugadores</h2>
        ${descargables
          ? boton({
              texto: descargables === "todos" ? "Descargar formularios" : "Descargar planilla para firmar",
              icono: "flecha-abajo",
              accion: "descargar-formularios",
            })
          : ""}
      </div>
      <div class="f-partidos__planillas">
        ${datos.lados.map((lado) => tarjetaPlanilla(datos, lado, primarioPlanilla && lado.esDelUsuario))}
      </div>
    </section>

    ${seccionFormulario(datos, puedeFormulario)}
  </section>`;
}

// ---------- PDF: formularios en blanco para completar en la cancha ----------

/**
 * Qué formularios en blanco puede descargar el usuario: el cuerpo neutral, los tres del partido; el delegado, solo la
 * planilla de su equipo. Si el partido ya se jugó, ninguno.
 * @param {Datos} datos
 * @returns {'todos' | 'planilla' | null}
 */
function formulariosParaDescargar(datos) {
  if (datos.soloConsulta || datos.partido.estado === "jugado") return null;
  if (puede(usuarioActual(), "cargar:formulario-arbitral")) return "todos";
  return datos.lados.some((lado) => lado.puedeCargarPlanilla) ? "planilla" : null;
}

/**
 * Descarga los formularios en blanco, en un solo PDF.
 * En las planillas va toda la lista de buena fe vigente el día del partido, también los no habilitados, como en el papel.
 * @param {Datos} datos
 */
function descargarFormularios(datos) {
  const cuales = formulariosParaDescargar(datos);
  const { numero } = datos.fecha;
  const [local, visitante] = datos.lados.map((lado) => ({
    nombre: lado.equipo.nombre,
    propio: lado.puedeCargarPlanilla,
    jugadores: lado.activas.flatMap((ins) => {
      const jugador = datos.ctx.jugadores.get(ins.jugador_id);
      return jugador ? [{ numero: ins.numero_lbf, nombre: jugador.nombre, apellido: jugador.apellido }] : [];
    }),
  }));

  if (cuales === "todos") {
    const rueda = datos.torneo?.nombre ?? "";
    const pdf = generarFormulariosPartido(numero, rueda, local.nombre, local.jugadores, visitante.nombre, visitante.jugadores);
    descargarPdf(pdf, ["formularios-fecha", numero, local.nombre, "vs", visitante.nombre]);
    mostrarToast("Descargaste el formulario arbitral y las dos planillas.");
  }
  if (cuales === "planilla") {
    const equipo = local.propio ? local : visitante;
    descargarPdf(generarPlanillaJugadores(numero, equipo.nombre, equipo === local, equipo.jugadores), ["planilla-fecha", numero, equipo.nombre]);
    mostrarToast(`Descargaste la planilla de ${equipo.nombre}.`);
  }
}

// ---------- Diálogo: planilla de jugadores ----------

/**
 * @param {Datos} datos
 * @param {Lado} lado
 * @param {() => Promise<void>} alGuardar
 */
function abrirPlanilla(datos, lado, alGuardar) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const marcados = new Set(lado.planilla?.firmaron ?? []);
  const delegadoPorDefecto = lado.planilla?.delegado ?? (lado.esDelUsuario ? usuario.nombre : "");

  const contenido = html`<form class="ui-dialogo__form f-partidos__form" novalidate>
    <p class="l-pagina__subtitulo">Marcá a los que firmaron la planilla: quien firma, jugó. El estado es el del ${fechaLarga(datos.dia)}.</p>
    ${busquedaLista({ id: "planilla-busqueda", etiqueta: "Buscar en la lista de buena fe", placeholder: "Buscar por nombre o N°" })}
    <fieldset class="f-partidos__fieldset">
      <legend class="u-oculto-visual">Jugadores que firmaron</legend>
      <ul class="f-partidos__checks" role="list">
        ${lado.activas.map((ins) => {
          const jugador = datos.ctx.jugadores.get(ins.jugador_id);
          const h = /** @type {Habilitacion} */ (lado.habPorInscripcion.get(ins.id));
          const nombre = jugador ? `${jugador.nombre} ${jugador.apellido}` : "—";
          const buscar = normalizarBusqueda(`${ins.numero_lbf} ${nombre}`);
          return html`<li class="f-partidos__check-fila" data-busqueda="${buscar}">
            <label class="f-partidos__check">
              <input type="checkbox" name="firmo" value="${ins.id}" data-habilitado="${h.habilitado ? "si" : "no"}" ${marcados.has(ins.id) ? "checked" : ""}>
              <span class="f-partidos__numero">${ins.numero_lbf}</span>
              <span class="f-partidos__check-nombre">${nombre}</span>
              ${estado(h.habilitado ? "habilitado" : "no-habilitado")}
            </label>
            ${h.habilitado
              ? ""
              : html`<p class="f-partidos__aviso-firma" ${marcados.has(ins.id) ? "" : "hidden"}>
                  Firmó sin estar habilitado: ${h.motivos.map((m) => m.texto).join(" ")}
                </p>`}
          </li>`;
        })}
      </ul>
    </fieldset>
    <div class="f-partidos__campos">
      ${campo({ id: "planilla-tecnico", etiqueta: "Técnico", control: html`<input class="ui-campo__control" id="planilla-tecnico" name="tecnico" value="${lado.planilla?.tecnico ?? ""}">` })}
      ${campo({ id: "planilla-ayudante", etiqueta: "Ayudante", control: html`<input class="ui-campo__control" id="planilla-ayudante" name="ayudante" value="${lado.planilla?.ayudante ?? ""}">` })}
      ${campo({ id: "planilla-delegado", etiqueta: "Delegado", control: html`<input class="ui-campo__control" id="planilla-delegado" name="delegado" value="${delegadoPorDefecto}">` })}
    </div>
    <div class="f-partidos__resumen" aria-live="polite"></div>
    <div class="ui-dialogo__acciones">
      ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
      ${boton({ texto: "Guardar planilla", variante: "primario", tipo: "submit" })}
    </div>
  </form>`;

  const { dialogo, cerrar } = abrirDialogo({ titulo: `Planilla de jugadores: ${lado.equipo.nombre}`, contenido, ancho: true });
  const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
  const resumen = /** @type {HTMLElement} */ (dialogo.querySelector(".f-partidos__resumen"));
  const checks = () => /** @type {HTMLInputElement[]} */ ([...form.querySelectorAll('input[name="firmo"]')]);

  const actualizarResumen = () => {
    const marcadas = checks().filter((c) => c.checked);
    const irregulares = marcadas.filter((c) => c.dataset.habilitado === "no");
    pintar(
      resumen,
      html`<p class="f-partidos__meta">${marcadas.length === 1 ? "Marcaste 1 jugador." : `Marcaste ${marcadas.length} jugadores.`}</p>
        ${irregulares.length
          ? alerta({
              tono: "peligro",
              titulo: irregulares.length === 1 ? "Firmó 1 jugador no habilitado" : `Firmaron ${irregulares.length} jugadores no habilitados`,
              contenido: "Revisá la planilla: si jugaron sin estar habilitados, el rival puede protestar.",
            })
          : ""}`,
    );
  };
  actualizarResumen();

  form.addEventListener("change", (evento) => {
    const check = /** @type {HTMLInputElement} */ (evento.target);
    if (check.name !== "firmo") return;
    const aviso = check.closest("li")?.querySelector(".f-partidos__aviso-firma");
    if (aviso instanceof HTMLElement) aviso.hidden = !check.checked;
    actualizarResumen();
  });

  form.addEventListener("input", (evento) => {
    const input = /** @type {HTMLInputElement} */ (evento.target);
    if (!input.classList.contains("ui-lista-tabla__input")) return;
    const palabras = normalizarBusqueda(input.value).split(/\s+/).filter(Boolean);
    form.querySelectorAll(".f-partidos__check-fila").forEach((fila) => {
      const texto = fila.getAttribute("data-busqueda") ?? "";
      /** @type {HTMLElement} */ (fila).hidden = !palabras.every((p) => texto.includes(p));
    });
  });

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const firmaron = checks().filter((c) => c.checked).map((c) => c.value);
    if (!firmaron.length) {
      pintar(resumen, html`<div class="m-shake">${alerta({ tono: "peligro", titulo: "Marcá al menos un jugador que firmó la planilla." })}</div>`);
      return;
    }
    const valor = (/** @type {string} */ nombre) => String(new FormData(form).get(nombre) ?? "").trim();
    const irregulares = checks().filter((c) => c.checked && c.dataset.habilitado === "no").length;
    await guardarPlanilla(
      {
        partido_id: datos.partido.id,
        equipo_temporada_id: lado.etId,
        firmaron,
        tecnico: valor("tecnico"),
        ayudante: valor("ayudante"),
        delegado: valor("delegado"),
      },
      usuario.id,
    );
    cerrar();
    mostrarToast(
      irregulares
        ? `Planilla de ${lado.equipo.nombre} guardada, con ${irregulares === 1 ? "1 jugador no habilitado" : `${irregulares} jugadores no habilitados`}.`
        : `Planilla de ${lado.equipo.nombre} guardada.`,
      { tono: irregulares ? "info" : "exito" },
    );
    await alGuardar();
  });
}

// ---------- Diálogo: formulario arbitral ----------

/**
 * @typedef {Object} EventoEnEdicion
 * @property {TipoEvento} tipo
 * @property {string} etId
 * @property {string} inscripcion_id
 * @property {string} minuto
 */

/**
 * Carga el formulario arbitral o, si el partido ya lo tiene, lo corrige (LEG-04).
 * @param {Datos} datos
 * @param {() => Promise<void>} alGuardar
 */
function abrirFormulario(datos, alGuardar) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const [local, visitante] = datos.lados;
  const anterior = datos.formulario;
  const corrigiendo = !!anterior;

  /** Jugadores elegibles por equipo: los que firmaron la planilla, o la lista de buena fe si no hay planilla. */
  const jugadoresDe = new Map(
    datos.lados.map((lado) => {
      const inscripciones = lado.planilla ? lado.firmantes.map((f) => f.inscripcion) : lado.activas;
      return [
        lado.etId,
        inscripciones.map((ins) => {
          const j = datos.ctx.jugadores.get(ins.jugador_id);
          return { ins, etiqueta: `N° ${ins.numero_lbf} · ${j ? `${j.nombre} ${j.apellido}` : "—"}` };
        }),
      ];
    }),
  );

  /** @type {EventoEnEdicion[]} */
  const eventos = (anterior?.eventos ?? []).map((e) => ({ tipo: e.tipo, etId: e.equipo_temporada_id, inscripcion_id: e.inscripcion_id, minuto: e.minuto ? String(e.minuto) : "" }));

  const contenido = html`<form class="ui-dialogo__form f-partidos__form" novalidate>
    ${corrigiendo
      ? alerta({ tono: "info", titulo: "Estás corrigiendo un formulario ya guardado", contenido: "Al guardar se recalculan el resultado, la tabla y los goleadores. Si cambian las tarjetas, vas a revisar de nuevo las sanciones. La versión anterior queda guardada." })
      : ""}
    <fieldset class="f-partidos__fieldset">
      <legend class="f-partidos__legend">Terna</legend>
      <div class="f-partidos__campos">
        ${[1, 2, 3].map((n) =>
          campo({
            id: `terna-${n}`,
            etiqueta: `Integrante ${n} de la terna`,
            control: html`<input class="ui-campo__control" id="terna-${n}" name="terna-${n}" required autocomplete="off" value="${anterior?.terna[n - 1] ?? ""}">`,
          }),
        )}
      </div>
    </fieldset>

    <fieldset class="f-partidos__fieldset">
      <legend class="f-partidos__legend">Goles y tarjetas</legend>
      <p class="f-partidos__resultado-vivo" aria-live="polite"></p>
      <div class="f-partidos__filas-eventos"></div>
      <div class="f-partidos__agregar">
        ${boton({ texto: "Agregar gol", variante: "secundario", accion: "agregar-evento", valor: "gol" })}
        ${boton({ texto: "Agregar amarilla", variante: "secundario", accion: "agregar-evento", valor: "amarilla" })}
        ${boton({ texto: "Agregar roja", variante: "secundario", accion: "agregar-evento", valor: "roja" })}
      </div>
    </fieldset>

    ${campo({
      id: "formulario-observaciones",
      etiqueta: "Observaciones",
      control: html`<textarea class="ui-campo__control f-partidos__textarea" id="formulario-observaciones" name="observaciones" rows="3">${anterior?.observaciones ?? ""}</textarea>`,
    })}
    <div class="f-partidos__errores" aria-live="assertive"></div>
    <div class="ui-dialogo__acciones">
      ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
      ${boton({ texto: corrigiendo ? "Guardar corrección" : "Guardar formulario arbitral", variante: "primario", tipo: "submit" })}
    </div>
  </form>`;

  const { dialogo, cerrar } = abrirDialogo({
    titulo: `${corrigiendo ? "Corregir el formulario arbitral" : "Formulario arbitral"}: ${local.equipo.nombre} vs ${visitante.equipo.nombre}`,
    contenido,
    ancho: true,
  });
  const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
  const filas = /** @type {HTMLElement} */ (form.querySelector(".f-partidos__filas-eventos"));
  const resultado = /** @type {HTMLElement} */ (form.querySelector(".f-partidos__resultado-vivo"));
  const errores = /** @type {HTMLElement} */ (form.querySelector(".f-partidos__errores"));

  const pintarResultado = () => {
    const goles = (/** @type {string} */ et) => eventos.filter((e) => e.tipo === "gol" && e.etId === et).length;
    pintar(resultado, html`Resultado: ${local.equipo.nombre} <strong>${goles(local.etId)} – ${goles(visitante.etId)}</strong> ${visitante.equipo.nombre}`);
  };

  const pintarFilas = () => {
    pintar(
      filas,
      eventos.length
        ? html`<ul class="f-partidos__lista-eventos" role="list">
            ${eventos.map(
              (e, i) => html`<li class="f-partidos__fila-evento" data-indice="${i}">
                <span class="f-partidos__evento-tipo f-partidos__evento-tipo--${e.tipo}">${NOMBRE_TIPO_EVENTO[e.tipo]}</span>
                ${campo({
                  id: `evento-${i}-equipo`,
                  etiqueta: "Equipo",
                  control: html`<select class="ui-campo__control" id="evento-${i}-equipo" name="equipo">
                    ${datos.lados.map((l) => html`<option value="${l.etId}" ${l.etId === e.etId ? "selected" : ""}>${l.equipo.nombre}</option>`)}
                  </select>`,
                })}
                ${campo({
                  id: `evento-${i}-jugador`,
                  etiqueta: "Jugador",
                  control: html`<select class="ui-campo__control" id="evento-${i}-jugador" name="jugador" required>
                    <option value="">Elegí un jugador</option>
                    ${(jugadoresDe.get(e.etId) ?? []).map(
                      (j) => html`<option value="${j.ins.id}" ${j.ins.id === e.inscripcion_id ? "selected" : ""}>${j.etiqueta}</option>`,
                    )}
                  </select>`,
                })}
                ${campo({
                  id: `evento-${i}-minuto`,
                  etiqueta: "Minuto",
                  control: html`<input class="ui-campo__control f-partidos__minuto" id="evento-${i}-minuto" name="minuto" inputmode="numeric" value="${e.minuto}" placeholder="—">`,
                })}
                ${boton({ texto: `Quitar ${NOMBRE_TIPO_EVENTO[e.tipo].toLowerCase()}`, variante: "fantasma", icono: "cerrar", soloIcono: true, accion: "quitar-evento", valor: String(i) })}
              </li>`,
            )}
          </ul>`
        : html`<p class="f-partidos__sin-datos">Sin goles ni tarjetas por ahora.</p>`,
    );
    pintarResultado();
  };
  pintarFilas();

  form.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    const accion = objetivo?.getAttribute("data-accion");
    if (accion === "agregar-evento") {
      const ultimo = eventos.at(-1);
      eventos.push({ tipo: /** @type {TipoEvento} */ (objetivo?.getAttribute("data-valor")), etId: ultimo?.etId ?? local.etId, inscripcion_id: "", minuto: "" });
      pintarFilas();
      /** @type {HTMLElement | null} */ (filas.querySelector(`[data-indice="${eventos.length - 1}"] select[name="jugador"]`))?.focus();
    }
    if (accion === "quitar-evento") {
      eventos.splice(Number(objetivo?.getAttribute("data-valor")), 1);
      pintarFilas();
    }
  });

  form.addEventListener("change", (evento) => {
    const control = /** @type {HTMLInputElement | HTMLSelectElement} */ (evento.target);
    const fila = control.closest("[data-indice]");
    if (!fila) return;
    const e = eventos[Number(fila.getAttribute("data-indice"))];
    if (control.name === "equipo") {
      e.etId = control.value;
      e.inscripcion_id = "";
      pintarFilas();
    }
    if (control.name === "jugador") e.inscripcion_id = control.value;
  });

  form.addEventListener("input", (evento) => {
    const control = /** @type {HTMLInputElement} */ (evento.target);
    const fila = control.closest("[data-indice]");
    if (fila && control.name === "minuto") eventos[Number(fila.getAttribute("data-indice"))].minuto = control.value;
  });

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const fd = new FormData(form);
    const terna = /** @type {[string, string, string]} */ ([1, 2, 3].map((n) => String(fd.get(`terna-${n}`) ?? "").trim()));
    const problemas = [];
    if (terna.some((t) => !t)) problemas.push("Completá los tres integrantes de la terna.");
    if (eventos.some((e) => !e.inscripcion_id)) problemas.push("Elegí el jugador de cada gol o tarjeta.");
    if (eventos.some((e) => e.minuto && !/^\d{1,3}$/.test(e.minuto.trim()))) problemas.push("El minuto tiene que ser un número, por ejemplo 23.");
    if (problemas.length) {
      pintar(errores, html`<div class="m-shake">${alerta({ tono: "peligro", titulo: "Revisá el formulario", contenido: listaTextos(problemas) })}</div>`);
      return;
    }

    const inscripcionPorId = new Map(datos.ctx.inscripciones.map((i) => [i.id, i]));
    const eventosFormulario = eventos.map((e) => ({
      tipo: e.tipo,
      inscripcion_id: e.inscripcion_id,
      jugador_id: inscripcionPorId.get(e.inscripcion_id)?.jugador_id ?? "",
      equipo_temporada_id: e.etId,
      minuto: e.minuto ? Number(e.minuto) : null,
    }));

    // Antes de guardar, el cuerpo neutral revisa las sanciones que sugiere el estatuto: fija las fechas y los montos.
    const sugeridas = await sancionesSugeridas(datos.partido.id, eventosFormulario, { corrigiendo });
    if (!sugeridas.ok) {
      pintar(errores, html`<div class="m-shake">${alerta({ tono: "peligro", titulo: sugeridas.error })}</div>`);
      return;
    }
    const sanciones = sugeridas.sanciones.length ? await revisarSanciones(sugeridas.sanciones, (s) => describirSancion(datos, s)) : [];
    if (!sanciones) return;

    const guardado = {
      partido_id: datos.partido.id,
      terna,
      observaciones: String(fd.get("observaciones") ?? "").trim(),
      eventos: eventosFormulario,
      sanciones,
    };
    if (corrigiendo) {
      const respuesta = await corregirFormulario(guardado, usuario.id);
      if (!respuesta.ok) {
        pintar(errores, html`<div class="m-shake">${alerta({ tono: "peligro", titulo: respuesta.error })}</div>`);
        return;
      }
      cerrar();
      const partes = [];
      if (respuesta.creadas.length) partes.push(`nuevas: ${respuesta.creadas.map((s) => describirSancion(datos, s)).join(", ")}`);
      if (respuesta.anuladas.length) partes.push(`anuladas: ${respuesta.anuladas.map((s) => describirSancion(datos, s)).join(", ")}`);
      mostrarToast(partes.length ? `Corregiste el formulario. Sanciones ${partes.join("; ")}.` : "Corregiste el formulario arbitral.");
      await alGuardar();
      return;
    }

    const respuesta = await guardarFormulario(guardado, usuario.id);
    if (!respuesta.ok) {
      pintar(errores, html`<div class="m-shake">${alerta({ tono: "peligro", titulo: respuesta.error })}</div>`);
      return;
    }

    cerrar();
    const descripciones = respuesta.sanciones.map((s) => describirSancion(datos, s));
    mostrarToast(
      descripciones.length
        ? `Formulario guardado. Se ${descripciones.length === 1 ? "generó 1 sanción" : `generaron ${descripciones.length} sanciones`}: ${descripciones.join(", ")}.`
        : "Formulario arbitral guardado.",
    );
    await alGuardar();
  });
}

/**
 * Una sanción en palabras, para la revisión y el aviso al guardar.
 * @param {Datos} datos
 * @param {Omit<Sancion, 'id' | 'cargo_id'>} s
 * @returns {string}
 */
function describirSancion(datos, s) {
  if (s.tipo === "multa") {
    const equipo = datos.lados.find((l) => l.etId === s.equipo_temporada_id)?.equipo.nombre ?? "el equipo";
    return `multa de ${formatearImporte(s.monto, s.unidad)} a ${equipo}`;
  }
  const j = datos.ctx.jugadores.get(s.jugador_id ?? "");
  const nombre = j ? `${j.nombre} ${j.apellido}` : "un jugador";
  const fechas = s.fechas === 1 ? "1 fecha" : `${s.fechas} fechas`;
  return s.origen === "acumulacion" ? `suspensión por acumulación de amarillas a ${nombre} (${fechas})` : `suspensión a ${nombre} (${fechas})`;
}

/**
 * Muestra las sanciones que sugiere el estatuto para que el cuerpo neutral fije las fechas y los montos, o descarte
 * las que no van. Devuelve las que quedan, o null si cancela (el formulario sigue abierto, sin guardar).
 * @param {Omit<Sancion, 'id' | 'cargo_id'>[]} sugeridas
 * @param {(s: Omit<Sancion, 'id' | 'cargo_id'>) => string} describir
 * @returns {Promise<Omit<Sancion, 'id' | 'cargo_id'>[] | null>}
 */
function revisarSanciones(sugeridas, describir) {
  const titulo = (/** @type {Omit<Sancion, 'id' | 'cargo_id'>} */ s) => {
    const texto = describir(s).replace(/ \(\d+ fechas?\)$/, "");
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  };
  const { dialogo, cerrar } = abrirDialogo({
    titulo: "Revisá las sanciones",
    contenido: html`<form class="ui-dialogo__form f-partidos__form">
      <p>Por las tarjetas del formulario corresponden estas sanciones. Fijá las fechas o el monto, y destildá las que no van.</p>
      ${sugeridas.map(
        (s, i) => html`<fieldset class="f-partidos__fieldset f-partidos__sancion" data-indice="${i}">
          <legend class="u-oculto-visual">${titulo(s)}</legend>
          <label class="f-partidos__check">
            <input type="checkbox" name="aplicar-${i}" checked>
            <span class="f-partidos__check-nombre f-partidos__sancion-titulo">${titulo(s)}</span>
          </label>
          ${s.observaciones ? html`<p class="f-partidos__meta">${s.observaciones}</p>` : ""}
          ${s.tipo === "multa"
            ? campo({
                id: `san-monto-${i}`,
                etiqueta: `Monto (${s.unidad ?? "UYU"})`,
                control: html`<input class="ui-campo__control" id="san-monto-${i}" name="valor-${i}" type="number" min="0.01" step="any" value="${s.monto}" inputmode="decimal" required>`,
                ayuda: "Se genera un cargo al equipo por este monto.",
              })
            : campo({
                id: `san-fechas-${i}`,
                etiqueta: "Fechas de suspensión",
                control: html`<input class="ui-campo__control" id="san-fechas-${i}" name="valor-${i}" type="number" min="1" step="1" value="${s.fechas}" inputmode="numeric" required>`,
              })}
        </fieldset>`,
      )}
      <div class="ui-dialogo__acciones">
        ${boton({ texto: "Volver al formulario", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Guardar formulario", variante: "primario", tipo: "submit" })}
      </div>
    </form>`,
  });

  return new Promise((resolver) => {
    /** @type {Omit<Sancion, 'id' | 'cargo_id'>[] | null} */
    let respuesta = null;
    dialogo.addEventListener("close", () => resolver(respuesta));
    // Una sanción descartada no pide su valor.
    dialogo.addEventListener("change", (evento) => {
      const control = /** @type {HTMLInputElement} */ (evento.target);
      if (!control.name.startsWith("aplicar-")) return;
      const valor = /** @type {HTMLInputElement | null} */ (control.closest("fieldset")?.querySelector('input[name^="valor-"]'));
      if (valor) valor.disabled = !control.checked;
    });
    dialogo.addEventListener("submit", (evento) => {
      evento.preventDefault();
      const fd = new FormData(/** @type {HTMLFormElement} */ (evento.target));
      respuesta = sugeridas.flatMap((s, i) => {
        if (!fd.has(`aplicar-${i}`)) return [];
        const valor = Number(fd.get(`valor-${i}`));
        return [s.tipo === "multa" ? { ...s, monto: valor } : { ...s, fechas: valor }];
      });
      cerrar();
    });
  });
}

// ---------- Pantalla ----------

/**
 * @param {HTMLElement} contenedor
 * @param {{ id: string }} params
 */
export async function render(contenedor, { id }) {
  /** @type {Datos | null} */
  let datos = null;

  const pintarTodo = async () => {
    datos = await cargarDatos(id);
    if (!datos) {
      pintar(
        contenedor,
        vacio({
          icono: "calendario",
          titulo: "No encontramos ese partido",
          texto: "Puede que el link esté mal. Buscalo en el fixture.",
          accion: boton({ texto: "Ir al fixture", href: "#/inicio" }),
        }),
      );
      return;
    }
    jugadoresDelContexto = datos.ctx.jugadores;
    pintar(contenedor, vista(datos));
  };

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo || !datos) return;
    const accion = objetivo.getAttribute("data-accion");
    if (accion === "cargar-planilla") {
      const lado = datos.lados.find((l) => l.etId === objetivo.getAttribute("data-valor"));
      if (lado) abrirPlanilla(datos, lado, pintarTodo);
    }
    if (accion === "descargar-formularios") descargarFormularios(datos);
    if (accion === "cargar-formulario" || accion === "corregir-formulario") abrirFormulario(datos, pintarTodo);
  });

  await pintarTodo();
}
