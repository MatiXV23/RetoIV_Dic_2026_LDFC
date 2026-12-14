// Genera historias-de-usuario.pdf con el formato del backlog funcional (v0.1 del 04/12/2026).
// Uso: node docs/historias/generar.mjs   (necesita Google Chrome y poppler: pdftotext)
// Arma el HTML, lo imprime con Chrome sin ventana y repite una vez para poner los números de página del índice.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { EPICAS, PENDIENTES } from "./historias.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const REC = join(AQUI, "recursos");
const SALIDA = join(AQUI, "historias-de-usuario.pdf");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const VERSION = "0.2";
const FECHA = "11 de diciembre de 2026";
const EQUIPO = ["Brahian Nuñez", "Matias Perez", "Candela Carbone", "Luis Cartagena", "Mateo Kusminsky", "Leandro Pereira"];
const PRIORIDAD = { 1: "Imprescindible", 2: "Importante", 3: "Posterior" };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const datos = (archivo, tipo) => `data:${tipo};base64,${readFileSync(join(REC, archivo)).toString("base64")}`;

// Numeración HU-nn en el orden de las épicas.
let n = 0;
for (const e of EPICAS) for (const h of e.historias) {
  h.hu = `HU-${String(++n).padStart(2, "0")}`;
  h.etapa = !h.mvp ? "Producto" : h.ampliacion ? "Demo + Producto" : "Demo";
}
const TODAS = EPICAS.flatMap((e) => e.historias);
const cuenta = (lista, f) => lista.filter(f).length;

// ---------- Piezas ----------

const encabezadoSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="28mm" viewBox="0 0 1240 165">
<image href="${datos("encabezado.jpg", "image/jpeg")}" width="1240" height="165" preserveAspectRatio="none"/>
<text x="113" y="87" fill="#fff" font-family="Montserrat" font-weight="700" font-size="15" letter-spacing="6">RETO DICIEMBRE 2026  ·  ANÁLISIS Y DISEÑO</text>
<text x="113" y="108" fill="#fff" fill-opacity=".85" font-family="Montserrat" font-size="14">Historias de usuario del sistema de gestión</text>
<clipPath id="circulo"><circle cx="1096" cy="68" r="28"/></clipPath>
<image href="${datos("logo-liga.png", "image/png")}" x="1068" y="40" width="56" height="56" clip-path="url(#circulo)"/>
</svg>`;

// Estrella amarilla para las historias que entran en el MVP.
const ESTRELLA = `<svg class="estrella" viewBox="0 0 24 24" aria-label="En el MVP"><path d="M12 1.8l3.1 6.4 7 1-5.1 4.9 1.2 7L12 17.8l-6.2 3.3 1.2-7L1.9 9.2l7-1z"/></svg>`;
const estrella = (h) => (h.mvp ? ESTRELLA : "");

const etiqueta = (t) => `<div class="etq">${esc(t)}</div>`;

function tarjeta(h) {
  const criterios = h.criterios.map((k) => `<li><b>Dado que</b> ${esc(k.dado)}, <b>cuando</b> ${esc(k.cuando)}, <b>entonces</b> ${esc(k.entonces)}.</li>`).join("");
  const origen = [...h.origen, h.cu].filter((x) => x && x !== "—").join(" · ") || "—";
  return `<article class="hu">
  <header class="hu__cab">
    <div class="hu__id">${h.hu}${estrella(h)}</div>
    <div class="hu__tit">${esc(h.titulo)}</div>
    <div class="hu__pri hu__pri--${h.prioridad}"><span>${PRIORIDAD[h.prioridad].toUpperCase()}</span>${esc(h.etapa)}</div>
  </header>
  <div class="hu__bloque">${etiqueta("Historia")}<p class="hu__texto"><span class="suave">Como</span> <b>${esc(h.rol)}</b>, <span class="suave">quiero</span> ${esc(h.quiero)} <span class="suave">para</span> ${esc(h.para)}.</p></div>
  <div class="hu__bloque hu__crit">${etiqueta("Criterios de aceptación")}<ul>${criterios}</ul></div>
  ${h.ampliacion ? `<div class="hu__bloque hu__amp">${etiqueta("Ampliación recomendada")}<p>${esc(h.ampliacion)}</p></div>` : ""}
  <footer class="hu__origen"><span class="etq etq--gris">Origen</span>${esc(origen)}</footer>
</article>`;
}

const seccion = (num, titulo, id) => `<h2 class="sec" id="${id}"><span>${num ? `<span class="num">${num}</span> ` : ""}${esc(titulo)}</span></h2>`;
const sub = (titulo, id) => `<h3 class="sub" id="${id}"><span class="tri">▸</span> ${esc(titulo)}</h3>`;

function tabla(columnas, filas, clase = "") {
  return `<table class="tb ${clase}"><thead><tr>${columnas.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
  <tbody>${filas.map((f) => `<tr>${f.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

// ---------- Índice ----------

const INDICE = [
  { id: "s1", texto: "1. Introducción", buscar: "1. Introducción" },
  { id: "s11", texto: "1.1. Propósito", buscar: "1.1 Propósito", nivel: 2 },
  { id: "s12", texto: "1.2. Cómo leer una historia", buscar: "1.2 Cómo leer una historia", nivel: 2 },
  { id: "s13", texto: "1.3. Definición de terminado", buscar: "1.3 Definición de terminado", nivel: 2 },
  { id: "s14", texto: "1.4. Perfiles", buscar: "1.4 Perfiles", nivel: 2 },
  { id: "s2", texto: "2. Resumen del backlog", buscar: "2. Resumen del backlog" },
  ...EPICAS.map((e, i) => ({ id: `e${i + 1}`, texto: `Épica ${i + 1} · ${e.nombre}`, buscar: `Épica ${i + 1} · ${e.nombre}` })),
  { id: "s3", texto: "3. Trazabilidad con el SRS", buscar: "3. Trazabilidad con el SRS" },
  { id: "s31", texto: "3.1. Requisitos sin historia", buscar: "3.1 Requisitos sin historia", nivel: 2 },
  { id: "s4", texto: "4. Pendientes que afectan a las historias", buscar: "4. Pendientes que afectan a las historias" },
];

// ---------- Documento ----------

function documento(paginas) {
  const pag = (id) => paginas?.[id] ?? "00";
  const imprescindibles = cuenta(TODAS, (h) => h.prioridad === 1);
  const importantes = cuenta(TODAS, (h) => h.prioridad === 2);
  const posteriores = cuenta(TODAS, (h) => h.prioridad === 3);
  const enDemo = cuenta(TODAS, (h) => h.mvp);

  const sinRequisito = TODAS.filter((h) => !h.origen.some((o) => /\b(RF|RN|RNF)-/.test(o)));
  const pendientes = Object.keys(PENDIENTES).sort()
    .map((cod) => ({ cod, hus: TODAS.filter((h) => h.pendientes?.includes(cod)).map((h) => h.hu) }))
    .filter((p) => p.hus.length);

  const portada = `<section class="portada">
  <div class="portada__logos"><img src="recursos/logo-liga.png" alt="Fútbol Comercial"><img src="recursos/logo-ucu.png" alt="Universidad Católica del Uruguay"></div>
  <p class="portada__inst">UNIVERSIDAD CATÓLICA DEL URUGUAY  ·  CAMPUS SALTO</p>
  <p class="portada__reto">RETO DICIEMBRE 2026  ·  ANÁLISIS Y DISEÑO</p>
  <h1 class="portada__titulo"><b>Historias</b><br>de usuario</h1>
  <p class="portada__bajada">backlog funcional del sistema de gestión</p>
  <div class="portada__raya"></div>
  <p class="portada__cliente">Liga Salteña de Fútbol Comercial</p>
  <p class="portada__fecha">${FECHA}  ·  Versión ${VERSION} (borrador)</p>
  <div class="portada__equipo">
    <p class="portada__etq">EQUIPO DE ANÁLISIS</p>
    <p>${EQUIPO.slice(0, 3).join("  ·  ")}<br>${EQUIPO.slice(3).join("  ·  ")}</p>
    <p><span class="portada__etq">PROFESOR</span>  Nicolás Zunini</p>
  </div>
</section>`;

  const resumen = `<section class="pagina">
  <p class="kicker">RESUMEN</p>
  <h2 class="titulo-grande">Abstract</h2>
  <div class="destacado destacado--naranja"><p>Este documento reúne las historias de usuario del sistema de gestión de la Liga Salteña de Fútbol Comercial, en el marco del Reto de Diciembre 2026 de la Universidad Católica del Uruguay, Campus Salto. Expresa desde cada perfil (cuerpo neutral, delegados e hinchas) lo que necesita hacer con el sistema, con criterios de aceptación verificables, prioridad, etapa de entrega y la ampliación recomendada para después del MVP. Cada historia se vincula con los problemas planteados en la entrevista y con los requisitos y casos de uso del SRS, que prevalece ante cualquier diferencia, y se agrupa en épicas que siguen el orden sugerido para construir la demo.</p></div>
  <p class="kicker kicker--sep">CONTROL DEL DOCUMENTO</p>
  <table class="control">
    <tr><th>DOCUMENTO</th><td>Historias de usuario y backlog funcional</td></tr>
    <tr><th>PROYECTO</th><td>Sistema de gestión de la Liga Salteña de Fútbol Comercial</td></tr>
    <tr><th>VERSIÓN Y ESTADO</th><td>${VERSION} · Borrador para revisión del equipo y de la Liga</td></tr>
    <tr><th>FECHA</th><td>${FECHA}</td></tr>
    <tr><th>CAMBIOS</th><td>Reemplaza a la versión 0.1 (4 de diciembre de 2026) con las historias revisadas contra la demo, el alcance acordado para el MVP y la ampliación recomendada de cada historia.</td></tr>
    <tr><th>CLIENTE</th><td>Liga Salteña de Fútbol Comercial (LSFC)</td></tr>
    <tr><th>EQUIPO</th><td>${EQUIPO.slice(0, -1).join(", ")} y ${EQUIPO.at(-1)}</td></tr>
    <tr><th>PROFESOR</th><td>Nicolás Zunini · UCU Campus Salto</td></tr>
    <tr><th>FUENTES</th><td>Entrevista 1, Estatuto (ago. 2025), Reglamento (mar. 2026), revisión de la demo (11/12/2026) y repositorio del proyecto</td></tr>
  </table>
</section>`;

  const indice = `<section class="pagina">
  <p class="kicker">ÍNDICE</p>
  <h2 class="titulo-grande">Contenido</h2>
  <ol class="toc">${INDICE.map((t) => `<li class="toc__item${t.nivel === 2 ? " toc__item--sub" : ""}${t.id.startsWith("e") || /^s\d$/.test(t.id) ? " toc__item--sep" : ""}"><span class="toc__texto">${esc(t.texto)}</span><span class="toc__puntos"></span><span class="toc__pag">${pag(t.id)}</span></li>`).join("")}</ol>
</section>`;

  const intro = `<section class="pagina">
  ${seccion("1.", "Introducción", "s1")}
  ${sub("1.1 Propósito", "s11")}
  <p>Este documento reúne las historias de usuario del sistema de gestión de la Liga Salteña de Fútbol Comercial. Complementa a la especificación de requisitos (SRS): el SRS dice qué debe cumplir el sistema; las historias lo expresan desde quien lo usa y sirven de backlog para planificar, estimar y probar cada entrega.</p>
  <p>Las historias salen de revisar la demo del 11/12/2026 contra los problemas que planteó la Liga en la entrevista, los requisitos del SRS y los pendientes del plan. Cada una remite al problema, al requisito y al caso de uso que la originan. Si un requisito cambia, el SRS prevalece y la historia se ajusta.</p>
  ${sub("1.2 Cómo leer una historia", "s12")}
  <p>Todas siguen el mismo formato: <b>Como</b> un perfil, <b>quiero</b> una capacidad, <b>para</b> obtener un beneficio. Debajo van los criterios de aceptación en formato Dado / Cuando / Entonces, la ampliación recomendada si la tiene, la prioridad, la etapa y su origen.</p>
  ${tabla(["Elemento", "Significado"], [
    ["<b>HU-nn</b>", "Identificador único y estable de la historia. No se reutiliza si una historia se descarta."],
    ["<b>Prioridad</b>", "<b>Imprescindible</b> (sin ella no se resuelven la habilitación ni el legajo del partido, o quedan expuestos datos personales), <b>Importante</b> (hace falta para llevar la temporada en la app o resuelve otro problema de la entrevista) o <b>Posterior</b> (completa o mejora algo que mientras tanto se resuelve a mano)."],
    ["<b>Etapa</b>", "<b>Demo</b> (entra en el MVP, lo que se construye ahora), <b>Demo + Producto</b> (entra en el MVP y su ampliación recomendada queda para después) o <b>Producto</b> (queda fuera del MVP)."],
    ["<b>Ampliación recomendada</b>", "Lo que conviene sumarle a una historia del MVP después de entregarlo. La historia funciona sin eso: suele ser un filtro, un aviso, un atajo o el rastro de auditoría."],
    [`<b>En el MVP</b>`, `${ESTRELLA} La estrella amarilla junto al número marca las historias que entran en el MVP: las de etapa Demo y Demo + Producto.`],
    ["<b>Origen</b>", "Problema de la entrevista (PE-1 historial, PE-2 transparencia, PE-3 documentación de los partidos, PE-5 habilitación, PE-6 estadísticas, PE-7 datos personales y sencillez), requisito del SRS (RF funcional, RN regla de negocio, RNF no funcional), escenario de validación (VA), pregunta para la próxima entrevista (Pnn) y caso de uso (CU)."],
  ], "tb--def")}
  ${sub("1.3 Definición de terminado", "s13")}
  <ul class="lista">
    <li>Se cumplen todos los criterios de aceptación de la historia.</li>
    <li>La regla de dominio asociada tiene pruebas automáticas que pasan.</li>
    <li>La acción respeta la matriz de permisos del rol que la usa.</li>
    <li>Funciona en celular (375 px) y en escritorio, con los umbrales tomados de los parámetros de la temporada.</li>
    <li>Si la historia depende de un pendiente (C-xx) sin resolver, el supuesto queda documentado y marcado en el código con TODO(C-xx).</li>
  </ul>
  ${sub("1.4 Perfiles", "s14")}
  ${tabla(["Perfil", "Quién es", "Qué ve en la demo"], [
    ["<b>Cuerpo neutral</b>", "Presidente, vicepresidente, tesorero, secretario y vocales. Todos usan el mismo perfil.", "Inicio (fixture), Listas, Tabla, Pagos, Sanciones, Temporada, Equipos y canchas, Usuarios y Documentos."],
    ["<b>Delegado</b>", "Representa a su equipo ante la liga. Un equipo puede tener varios delegados.", "Inicio, Mi equipo, Rivales, Tabla y Documentos. No ve datos personales de otros equipos."],
    ["<b>Hincha</b>", "Cualquier persona, sin iniciar sesión.", "Sitio público: partidos, tabla y noticias. Queda fuera del MVP."],
  ], "tb--perfiles")}
  ${seccion("2.", "Resumen del backlog", "s2")}
  <p>El backlog tiene <b>${TODAS.length} historias</b> en ${EPICAS.length} épicas. De ellas, <b>${imprescindibles}</b> son imprescindibles, <b>${importantes}</b> importantes y <b>${posteriores}</b> posteriores. <b>${enDemo}</b> entran en la demo, que es el MVP.</p>
  ${tabla(["Épica", "Historias", "Imprescindibles", "En demo"], [
    ...EPICAS.map((e) => [esc(e.nombre), e.historias.length, cuenta(e.historias, (h) => h.prioridad === 1), cuenta(e.historias, (h) => h.mvp)]),
    ["<b>Total</b>", `<b>${TODAS.length}</b>`, `<b>${imprescindibles}</b>`, `<b>${enDemo}</b>`],
  ], "tb--resumen")}
</section>`;

  const epicas = EPICAS.map((e, i) => `<section class="pagina">
  ${seccion("", `Épica ${i + 1} · ${e.nombre}`, `e${i + 1}`)}
  <p>${esc(e.texto)}</p>
  ${e.historias.map(tarjeta).join("")}
</section>`).join("");

  const traza = `<section class="pagina">
  ${seccion("3.", "Trazabilidad con el SRS", "s3")}
  <p>La tabla enlaza cada historia con los requisitos y casos de uso del SRS. La estrella marca las que entran en el MVP. La columna «Antes» da el identificador que todavía usan el repositorio y el botón MVP de la demo.</p>
  ${tabla(["Historia", "Título", "Requisitos", "Caso de uso", "Prioridad", "Antes"],
    TODAS.map((h) => [`<b>${h.hu}</b>${estrella(h)}`, esc(h.titulo), esc(h.origen.filter((o) => /\b(RF|RN|RNF|VA)-|^P\d/.test(o)).join(", ") || "—"), esc(h.cu), PRIORIDAD[h.prioridad], esc(h.antes)]), "tb--traza")}
  ${sub("3.1 Requisitos sin historia", "s31")}
  <p>Todos los requisitos funcionales del SRS (RF-01 a RF-12) tienen al menos una historia. Al revés, estas historias no salen de un requisito del SRS sino directamente de un problema de la entrevista, de un escenario de validación, de un pendiente o de una pregunta para la próxima entrevista: ${sinRequisito.map((h) => `<span class="nw">${h.hu}</span>`).join(", ").replace(/, ([^,]*)$/, " y $1")}. Conviene sumarlas al SRS en su próxima versión.</p>
</section>`;

  const pend = `<section class="pagina">
  ${seccion("4.", "Pendientes que afectan a las historias", "s4")}
  <p>Algunos criterios dependen de reglas que la Liga todavía no confirmó. Se implementan con el supuesto indicado y se corrigen cuando llegue la respuesta.</p>
  ${tabla(["Pendiente", "Historias afectadas", "Supuesto actual"], pendientes.map((p) => [p.cod, p.hus.join(", "), esc(PENDIENTES[p.cod])]), "tb--pend")}
  <div class="fin"><img src="recursos/isotipo.svg" alt=""><p>FIN DEL DOCUMENTO</p></div>
</section>`;

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Historias de usuario · Liga Salteña de Fútbol Comercial</title>
<style>${readFileSync(join(AQUI, "estilos.css"), "utf8")}</style></head>
<body>${portada}${resumen}${indice}${intro}${epicas}${traza}${pend}</body></html>`;
}

// ---------- Impresión ----------

const tmp = mkdtempSync(join(tmpdir(), "historias-"));
const ENCABEZADO = join(REC, "encabezado.svg"); // intermedio: se borra al terminar
writeFileSync(ENCABEZADO, encabezadoSvg());

function imprimir(html) {
  const archivo = join(AQUI, ".historias.html");
  writeFileSync(archivo, html);
  execFileSync(CHROME, ["--headless=new", "--no-pdf-header-footer", `--user-data-dir=${join(tmp, "perfil")}`, `--print-to-pdf=${SALIDA}`, `file://${archivo}`], { stdio: "ignore" });
  rmSync(archivo);
}

function paginasDeTitulos() {
  const texto = execFileSync("pdftotext", ["-layout", SALIDA, "-"], { encoding: "utf8" });
  const paginas = texto.split("\f");
  const resultado = {};
  for (const t of INDICE) {
    const i = paginas.findIndex((p, k) => k >= 3 && p.replace(/\s+/g, " ").includes(t.buscar));
    if (i < 0) throw new Error(`No encontré «${t.buscar}» en el PDF`);
    resultado[t.id] = i + 1;
  }
  return resultado;
}

imprimir(documento());
imprimir(documento(paginasDeTitulos()));
rmSync(tmp, { recursive: true, force: true });
rmSync(ENCABEZADO);
console.log(`${SALIDA} · ${TODAS.length} historias`);
