/**
 * Detalle de un jugador. Lo primero que se ve es su estado de habilitación (staging).
 * Versión mínima de la iteración 0, para que el buscador lleve a algún lado.
 * El historial completo, sanciones y pases se arman en la iteración 3.
 */

import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { contextoTemporada, habilitacionEnContexto, proximoPartido } from "../../core/data/habilitaciones.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { formatearCedula, formatearFecha, formatearFechaCorta, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { alerta } from "../../shared/ui/alerta.js";
import { escudo } from "../../shared/ui/escudo.js";
import { vacio } from "../../shared/ui/vacio.js";

const CUPOS = { primera: "Primera", oriundo: "Oriundo", juvenil: "Juvenil" };

/**
 * @param {HTMLElement} contenedor
 * @param {{ id: string }} params
 */
export async function render(contenedor, { id }) {
  const hoy = hoyIso();
  const temporada = await temporadaActual(hoy);
  const ctx = await contextoTemporada(temporada.id);
  const jugador = ctx.jugadores.get(id);
  const inscripcion = ctx.inscripciones
    .filter((i) => i.jugadorId === id && !i.anulacion && !(i.baja && i.baja.fecha <= hoy))
    .at(-1);

  if (!jugador || !inscripcion) {
    pintar(
      contenedor,
      vacio({ icono: "usuario", titulo: "No encontramos ese jugador", texto: `No está en ninguna lista de buena fe de la ${temporada.nombre}.` }),
    );
    return;
  }

  const et = ctx.equiposTemporada.get(inscripcion.equipoTemporadaId);
  const equipo = et ? ctx.equipos.get(et.equipoId) : undefined;
  const verDatos = puede(usuarioActual(), "ver:datos-personales", { equipoId: equipo?.id });
  const proximo = proximoPartido(ctx, inscripcion.equipoTemporadaId, hoy);
  const fecha = proximo?.dia ?? hoy;
  const { habilitado, motivos, avisos } = habilitacionEnContexto(ctx, inscripcion, fecha);

  let rival = "";
  if (proximo) {
    const rivalId = proximo.localId === inscripcion.equipoTemporadaId ? proximo.visitanteId : proximo.localId;
    const etRival = ctx.equiposTemporada.get(rivalId);
    rival = etRival ? (ctx.equipos.get(etRival.equipoId)?.nombre ?? "") : "";
  }
  const cuando = proximo ? `el ${formatearFechaCorta(fecha)}${rival ? ` contra ${rival}` : ""}` : "hoy";

  pintar(
    contenedor,
    html`<section class="l-pagina f-jugadores">
      <header class="f-jugadores__encabezado">
        ${equipo ? escudo(equipo, { tamano: "md" }) : ""}
        <div class="l-pagina__titulos">
          <h1>${jugador.nombre} ${jugador.apellido}</h1>
          <p class="l-pagina__subtitulo">N° ${inscripcion.numero} · ${equipo?.nombre ?? ""} · Cupo ${CUPOS[inscripcion.cupo]}</p>
        </div>
      </header>

      ${habilitado
        ? alerta({ tono: "exito", titulo: `Habilitado para jugar ${cuando}` })
        : alerta({
            tono: "peligro",
            titulo: `No habilitado para jugar ${cuando}`,
            contenido: html`<ul class="f-jugadores__motivos">${motivos.map((m) => html`<li>${m.texto}</li>`)}</ul>`,
          })}
      ${avisos.length
        ? alerta({
            tono: "aviso",
            titulo: "A tener en cuenta",
            contenido: html`<ul class="f-jugadores__motivos">${avisos.map((a) => html`<li>${a.texto}</li>`)}</ul>`,
          })
        : ""}

      <section class="l-pagina__seccion">
        <h2 class="l-pagina__seccion-titulo">Datos</h2>
        <dl class="f-jugadores__datos">
          <div><dt>Inscripción</dt><dd>${formatearFecha(inscripcion.fecha)}</dd></div>
          ${verDatos
            ? html`<div><dt>Cédula</dt><dd>${formatearCedula(jugador.cedula)}</dd></div>
                <div><dt>Nacimiento</dt><dd>${formatearFecha(jugador.fechaNacimiento)}</dd></div>`
            : ""}
        </dl>
        ${verDatos ? "" : html`<p class="l-pagina__subtitulo">Los datos personales de jugadores de otros equipos no se muestran.</p>`}
      </section>

      ${vacio({ icono: "reloj", titulo: "El historial se arma en la iteración 3", texto: "Temporadas, partidos jugados, sanciones y pases del jugador." })}
    </section>`,
  );
}
