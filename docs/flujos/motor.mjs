/**
 * Dibuja un diagrama de flujo con carriles (quién hace cada paso) como SVG, sin dependencias.
 *
 * Cada nodo va en una grilla: `carril` (columna de un actor), `fila` (de arriba hacia abajo) y, si el carril
 * tiene más de un lugar, `lugar` (0, 1…). Las flechas se trazan en ángulo recto entre los nodos.
 */

// Paleta de los documentos del equipo (la misma que usa la app)
const C = {
  marino: "#0B0B6E",
  azul: "#1717B0",
  naranja: "#FF6600",
  lila: "#EEF0FC",
  linea: "#D6D9EA",
  borde: "#B9BBD3",
  texto: "#2B2D42",
  gris: "#5E6283",
  flecha: "#4F5B73",
  fuera: "#FFF2E8",
};

const ANCHO_LUGAR = 300;
const ALTO_FILA = 132;
const MARGEN = 24;
const ARRIBA = 92; // lugar para el título
const CABECERA = 56; // nombre del carril
const PASO = { ancho: 236, alto: 84 };
const DECISION = { ancho: 236, alto: 112 };
const EXTREMO = { ancho: 150, alto: 44 };
const FUENTE = 15;
const INTERLINEA = 19;

/** @param {string} t */
const escapar = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Corta el texto en líneas de hasta `max` caracteres (aprox.). Respeta los "\n" explícitos.
 * @param {string} texto
 * @param {number} max
 */
function lineas(texto, max) {
  const salida = [];
  for (const parrafo of texto.split("\n")) {
    let actual = "";
    for (const palabra of parrafo.split(" ")) {
      if (!actual) actual = palabra;
      else if ((actual + " " + palabra).length <= max) actual += " " + palabra;
      else {
        salida.push(actual);
        actual = palabra;
      }
    }
    if (actual) salida.push(actual);
  }
  return salida;
}

/**
 * @typedef {Object} Nodo
 * @property {string} id
 * @property {'inicio' | 'fin' | 'paso' | 'decision' | 'sub' | 'sistema'} tipo  `sub`: llama a un subflujo; `sistema`: lo hace la app sola
 * @property {string} carril
 * @property {number} fila
 * @property {number} [lugar]
 * @property {string} texto
 * @property {boolean} [fuera]  fuera del MVP o pendiente: borde punteado
 *
 * @typedef {Object} Flecha
 * @property {string} de
 * @property {string} a
 * @property {string} [etq]  "Sí", "No"…
 * @property {'abajo' | 'izquierda' | 'derecha' | 'arriba'} [sale]  por dónde sale (por defecto, abajo)
 * @property {'arriba' | 'izquierda' | 'derecha' | 'abajo'} [entra]  por dónde entra (por defecto, arriba)
 * @property {number} [desvio]  para rodeos: cuánto se aleja del nodo (en px) antes de subir o bajar
 * @property {boolean} [punteada]
 *
 * @typedef {Object} Diagrama
 * @property {string} id
 * @property {string} titulo
 * @property {{ id: string, nombre: string, lugares?: number, sistema?: boolean }[]} carriles
 * @property {Nodo[]} nodos
 * @property {Flecha[]} flechas
 */

/**
 * @param {Diagrama} d
 * @returns {string} el SVG
 */
export function dibujar(d) {
  // Columnas: x de cada carril
  let x = MARGEN;
  /** @type {Record<string, { x: number, ancho: number, lugares: number, sistema: boolean, nombre: string }>} */
  const carriles = {};
  for (const c of d.carriles) {
    const lugares = c.lugares ?? 1;
    carriles[c.id] = { x, ancho: lugares * ANCHO_LUGAR, lugares, sistema: !!c.sistema, nombre: c.nombre };
    x += lugares * ANCHO_LUGAR + 8;
  }
  const ancho = x - 8 + MARGEN;
  const filas = Math.max(...d.nodos.map((n) => n.fila)) + 1;
  const alto = ARRIBA + CABECERA + filas * ALTO_FILA + MARGEN + 8;

  /** Centro y medidas de cada nodo */
  const pos = Object.fromEntries(
    d.nodos.map((n) => {
      const c = carriles[n.carril];
      if (!c) throw new Error(`${d.id}: el nodo ${n.id} usa un carril que no existe (${n.carril})`);
      const cx = c.x + ANCHO_LUGAR * ((n.lugar ?? (c.lugares - 1) / 2) + 0.5);
      const cy = ARRIBA + CABECERA + ALTO_FILA * (n.fila + 0.5);
      const m = n.tipo === "decision" ? DECISION : n.tipo === "inicio" || n.tipo === "fin" ? EXTREMO : PASO;
      return [n.id, { cx, cy, w: m.ancho, h: m.alto }];
    }),
  );

  const partes = [];
  partes.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="${ancho}" height="${alto}" font-family="Montserrat, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif">`);
  partes.push(`<title>${escapar(`${d.id}. ${d.titulo}`)}</title>`);
  partes.push(`<style>
  .carril { fill: #FFFFFF; stroke: ${C.linea}; stroke-width: 1.6; }
  .carril-sis { fill: ${C.lila}; stroke: ${C.borde}; stroke-width: 1.6; }
  .carril-etq { fill: ${C.naranja}; font-size: 15px; font-weight: 700; letter-spacing: 0.12em; text-anchor: middle; }
  .paso { fill: #FFFFFF; stroke: ${C.borde}; stroke-width: 1.6; }
  .sistema { fill: #FFFFFF; stroke: ${C.azul}; stroke-width: 1.6; }
  .sub { fill: #FFFFFF; stroke: ${C.marino}; stroke-width: 1.8; }
  .fuera { fill: ${C.fuera}; stroke-dasharray: 7 5; }
  .decision { fill: #FFFFFF; stroke: ${C.marino}; stroke-width: 1.8; stroke-linejoin: round; }
  .extremo { fill: ${C.marino}; }
  .t { fill: ${C.texto}; font-size: ${FUENTE}px; text-anchor: middle; }
  .t-dec { fill: ${C.marino}; font-size: ${FUENTE - 0.5}px; font-weight: 700; text-anchor: middle; }
  .t-ext { fill: #FFFFFF; font-size: ${FUENTE}px; font-weight: 700; text-anchor: middle; }
  .t-sub { fill: ${C.marino}; font-size: ${FUENTE}px; font-weight: 600; text-anchor: middle; }
  .linea { fill: none; stroke: ${C.flecha}; stroke-width: 1.8; stroke-linejoin: round; }
  .punteada { stroke-dasharray: 7 5; }
  .etq { fill: ${C.marino}; font-size: 14px; font-weight: 700; }
  .etq-fondo { fill: #FFFFFF; }
  .titulo { fill: ${C.marino}; font-size: 24px; font-weight: 700; }
  .id { fill: ${C.naranja}; font-size: 13px; font-weight: 700; letter-spacing: 0.3em; }
</style>`);
  partes.push(`<defs><marker id="flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="11" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="${C.flecha}"/></marker></defs>`);
  partes.push(`<rect width="${ancho}" height="${alto}" fill="#FFFFFF"/>`);
  partes.push(`<text class="id" x="${MARGEN}" y="38">${escapar(d.id.toUpperCase())}</text>`);
  partes.push(`<text class="titulo" x="${MARGEN}" y="70">${escapar(d.titulo)}</text>`);

  for (const c of Object.values(carriles)) {
    partes.push(`<rect class="${c.sistema ? "carril-sis" : "carril"}" x="${c.x}" y="${ARRIBA}" width="${c.ancho}" height="${alto - ARRIBA - MARGEN}" rx="14"/>`);
    partes.push(`<text class="carril-etq" x="${c.x + c.ancho / 2}" y="${ARRIBA + 34}">${escapar(c.nombre.toUpperCase())}</text>`);
  }

  // Flechas primero, para que los nodos queden encima
  const etiquetas = [];
  for (const f of d.flechas) {
    const a = pos[f.de];
    const b = pos[f.a];
    if (!a || !b) throw new Error(`${d.id}: flecha con un nodo que no existe (${f.de} → ${f.a})`);
    const nodoDe = d.nodos.find((n) => n.id === f.de);
    const sale = f.sale ?? "abajo";
    const entra = f.entra ?? (sale === "abajo" ? "arriba" : Math.abs(a.cy - b.cy) < 1 ? (b.cx > a.cx ? "izquierda" : "derecha") : b.cy > a.cy ? "arriba" : "abajo");
    const punto = (p, lado) =>
      lado === "abajo" ? [p.cx, p.cy + p.h / 2] : lado === "arriba" ? [p.cx, p.cy - p.h / 2] : lado === "izquierda" ? [p.cx - p.w / 2, p.cy] : [p.cx + p.w / 2, p.cy];
    const [x1, y1] = punto(a, sale);
    const [x2, y2] = punto(b, entra);
    /** @type {number[][]} */
    let ruta;
    if (sale === "abajo" && entra === "arriba") {
      if (Math.abs(x1 - x2) < 1) ruta = [[x1, y1], [x2, y2]];
      else {
        const ym = y2 - 26; // el codo queda justo arriba del destino
        ruta = [[x1, y1], [x1, ym], [x2, ym], [x2, y2]];
      }
    } else if ((sale === "izquierda" || sale === "derecha") && entra === "arriba") {
      ruta = [[x1, y1], [x2, y1], [x2, y2]];
    } else if ((sale === "izquierda" || sale === "derecha") && (entra === "izquierda" || entra === "derecha")) {
      if (Math.abs(y1 - y2) < 1 && (sale !== entra)) ruta = [[x1, y1], [x2, y2]];
      else {
        // Rodeo: sale de costado, sube o baja por afuera y entra de costado
        const desvio = f.desvio ?? 40;
        // Mismo lado: rodea por afuera. Lados opuestos: baja o sube por el hueco entre los dos nodos.
        const xr =
          sale === entra
            ? sale === "izquierda" ? Math.min(x1, x2) - desvio : Math.max(x1, x2) + desvio
            : entra === "derecha" ? x2 + desvio : x2 - desvio;
        ruta = [[x1, y1], [xr, y1], [xr, y2], [x2, y2]];
      }
    } else if ((sale === "izquierda" || sale === "derecha") && entra === "abajo") {
      ruta = [[x1, y1], [x2, y1], [x2, y2]];
    } else if (sale === "abajo" && (entra === "izquierda" || entra === "derecha")) {
      ruta = [[x1, y1], [x1, y2], [x2, y2]];
    } else if (sale === "arriba" && entra === "arriba") {
      // Vuelta hacia un nodo de más arriba: entra desde arriba, sumándose a la línea que ya llega
      const ym = y2 - 26;
      ruta = [[x1, y1], [x1, ym], [x2, ym], [x2, y2]];
    } else if (sale === "arriba") {
      ruta = [[x1, y1], [x1, y2], [x2, y2]];
    } else {
      ruta = [[x1, y1], [x2, y2]];
    }
    partes.push(`<path class="linea${f.punteada ? " punteada" : ""}" d="M${ruta.map((p) => p.map((v) => Math.round(v)).join(" ")).join(" L")}" marker-end="url(#flecha)"/>`);
    if (f.etq) {
      // La etiqueta va pegada a la salida del nodo
      const [ex, ey] = sale === "abajo" ? [x1 + 8, y1 + 18] : sale === "derecha" ? [x1 + 8, y1 - 8] : sale === "izquierda" ? [x1 - 8, y1 - 8] : [x1 + 8, y1 - 8];
      const ancla = sale === "izquierda" ? "end" : "start";
      // El halo que separa la etiqueta de las líneas toma el color del carril donde está
      const halo = d.carriles.find((c) => c.id === nodoDe?.carril)?.sistema ? C.lila : "#FFFFFF";
      etiquetas.push(`<text class="etq" x="${Math.round(ex)}" y="${Math.round(ey)}" text-anchor="${ancla}" paint-order="stroke" stroke="${halo}" stroke-width="5" stroke-linejoin="round">${escapar(f.etq)}</text>`);
    }
  }

  for (const n of d.nodos) {
    const p = pos[n.id];
    const x0 = p.cx - p.w / 2;
    const y0 = p.cy - p.h / 2;
    const fuera = n.fuera ? " fuera" : "";
    if (n.tipo === "inicio" || n.tipo === "fin") {
      partes.push(`<rect class="extremo" x="${x0}" y="${y0}" width="${p.w}" height="${p.h}" rx="${p.h / 2}"/>`);
      partes.push(texto(n.texto, p.cx, p.cy, "t-ext", 16));
    } else if (n.tipo === "decision") {
      partes.push(`<polygon class="decision${fuera}" points="${p.cx},${y0} ${p.cx + p.w / 2},${p.cy} ${p.cx},${y0 + p.h} ${x0},${p.cy}"/>`);
      partes.push(texto(n.texto, p.cx, p.cy, "t-dec", 17));
    } else if (n.tipo === "sub") {
      partes.push(`<rect class="sub${fuera}" x="${x0}" y="${y0}" width="${p.w}" height="${p.h}" rx="4"/>`);
      partes.push(`<path class="sub" d="M${x0 + 12} ${y0} V${y0 + p.h} M${x0 + p.w - 12} ${y0} V${y0 + p.h}"/>`);
      partes.push(texto(n.texto, p.cx, p.cy, "t-sub", 21));
    } else {
      partes.push(`<rect class="${n.tipo === "sistema" ? "sistema" : "paso"}${fuera}" x="${x0}" y="${y0}" width="${p.w}" height="${p.h}" rx="8"/>`);
      partes.push(texto(n.texto, p.cx, p.cy, "t", 26));
    }
  }
  partes.push(...etiquetas);
  partes.push("</svg>");
  return partes.join("\n");
}

/** Texto centrado en varias líneas. */
function texto(t, cx, cy, clase, max) {
  const ls = lineas(t, max);
  const y0 = cy - ((ls.length - 1) * INTERLINEA) / 2 + 5;
  return ls.map((l, i) => `<text class="${clase}" x="${cx}" y="${Math.round(y0 + i * INTERLINEA)}">${escapar(l)}</text>`).join("\n");
}

/**
 * Revisa que el texto entre en cada nodo, para no publicar un diagrama con texto cortado.
 * @param {Diagrama} d
 * @returns {string[]} problemas
 */
export function revisar(d) {
  const problemas = [];
  // El título del carril va en mayúsculas espaciadas: entran unos 22 caracteres por columna
  for (const c of d.carriles) if (c.nombre.length > 22 * (c.lugares ?? 1)) problemas.push(`${d.id}: el nombre del carril «${c.nombre}» no entra; dale más lugares`);
  const ocupados = new Map();
  for (const n of d.nodos) {
    const max = n.tipo === "decision" ? 17 : n.tipo === "sub" ? 21 : n.tipo === "inicio" || n.tipo === "fin" ? 16 : 26;
    // Un rombo con más de dos líneas toca los bordes
    const lim = n.tipo === "decision" ? 2 : n.tipo === "inicio" || n.tipo === "fin" ? 1 : 4;
    const ls = lineas(n.texto, max);
    if (ls.length > lim) problemas.push(`${d.id}/${n.id}: ${ls.length} líneas (máximo ${lim}): «${n.texto}»`);
    if (ls.some((l) => l.length > max + 2)) problemas.push(`${d.id}/${n.id}: una palabra no entra: «${n.texto}»`);
    const clave = `${n.carril}/${n.fila}/${n.lugar ?? "c"}`;
    if (ocupados.has(clave)) problemas.push(`${d.id}: ${n.id} y ${ocupados.get(clave)} ocupan el mismo lugar`);
    ocupados.set(clave, n.id);
  }
  const ids = new Set(d.nodos.map((n) => n.id));
  for (const f of d.flechas) if (!ids.has(f.de) || !ids.has(f.a)) problemas.push(`${d.id}: flecha ${f.de} → ${f.a} con un nodo que no existe`);
  return problemas;
}
