/**
 * Router por hash: `#/fixture`, `#/partidos/par-r1-01-03`.
 * Solo resuelve qué ruta corresponde y avisa cuando cambia el hash.
 * Qué se pinta y quién puede verlo lo decide `main.js`.
 */

/**
 * @typedef {Object} RutaResuelta
 * @property {import('../rutas.js').Ruta} ruta
 * @property {Record<string, string>} params
 */

/**
 * Busca la ruta que corresponde a un hash.
 * Los patrones son como `partidos/:id`.
 * @param {string} hash  por ejemplo "#/partidos/par-r1-01-03"
 * @param {import('../rutas.js').Ruta[]} rutas
 * @returns {RutaResuelta | null}
 */
export function resolver(hash, rutas) {
  const camino = hash.replace(/^#\/?/, "").split("?")[0].replace(/\/$/, "");
  const segmentos = camino ? camino.split("/") : [];

  for (const ruta of rutas) {
    const patron = ruta.patron.split("/");
    if (patron.length !== segmentos.length) continue;

    /** @type {Record<string, string>} */
    const params = {};
    const coincide = patron.every((parte, i) => {
      if (parte.startsWith(":")) {
        params[parte.slice(1)] = decodeURIComponent(segmentos[i]);
        return true;
      }
      return parte === segmentos[i];
    });
    if (coincide) return { ruta, params };
  }
  return null;
}

/**
 * Arma un hash a partir de un camino: `enlace('partidos', id)` → `#/partidos/<id>`.
 * @param {...string} partes
 * @returns {string}
 */
export function enlace(...partes) {
  return "#/" + partes.map((p) => encodeURIComponent(p)).join("/");
}

/**
 * Navega a un camino.
 * @param {string} hash
 */
export function ir(hash) {
  if (location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    location.hash = hash;
  }
}

/**
 * Llama a `alCambiar` cada vez que cambia el hash, y una vez al arrancar.
 * @param {() => void} alCambiar
 */
export function escuchar(alCambiar) {
  window.addEventListener("hashchange", alCambiar);
  alCambiar();
}
