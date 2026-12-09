/**
 * Router por hash: `#/fixture`, `#/partidos/par-r1-01-03`.
 * Solo resuelve qué ruta corresponde y avisa cuando cambia el hash.
 * Qué se pinta y quién puede verlo lo decide `main.js`.
 */

/**
 * Busca la ruta que corresponde a un hash.
 * Los patrones son como `partidos/:id`.
 * @template {{ patron: string }} R
 * @param {string} hash  por ejemplo "#/partidos/par-r1-01-03"
 * @param {R[]} rutas
 * @returns {{ ruta: R, params: Record<string, string> } | null}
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
 * Llama a `alCambiar` cada vez que cambia el hash, y una vez al arrancar.
 * @param {() => void} alCambiar
 */
export function escuchar(alCambiar) {
  window.addEventListener("hashchange", alCambiar);
  alCambiar();
}
