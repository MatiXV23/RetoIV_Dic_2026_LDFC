/**
 * Genera los diagramas de flujo de la app (SVG) y el documento docs/flujos-de-la-app.md
 * a partir de flujos.mjs, que es la única fuente. Si cambia un flujo, se cambia ahí y se vuelve a correr:
 *
 *   node docs/flujos/generar.mjs
 */

import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EPICAS } from "../historias/historias.mjs";
import { FLUJOS, SUBFLUJOS } from "./flujos.mjs";
import { dibujar, revisar } from "./motor.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const DIAGRAMAS = join(AQUI, "diagramas");
const DOCUMENTO = join(AQUI, "..", "flujos-de-la-app.md");

const TODOS = [...FLUJOS, ...SUBFLUJOS];
for (const f of FLUJOS) f.tipo = "principal";
for (const f of SUBFLUJOS) f.tipo = "subflujo";

// El MVP sale de los nodos: los marcados `fuera` no están en el MVP (inicio y fin no cuentan).
for (const f of TODOS) {
  const pasos = f.diagrama.nodos.filter((n) => n.tipo !== "inicio" && n.tipo !== "fin");
  const fuera = pasos.filter((n) => n.fuera).length;
  f.mvp = fuera === 0 ? "Sí" : fuera === pasos.length ? "No" : "En parte";
}

// Las historias se numeran HU-01… en el orden de las épicas, igual que en el PDF de historias.
const HU = new Map();
for (const e of EPICAS) for (const h of e.historias) HU.set(h.antes, `HU-${String(HU.size + 1).padStart(2, "0")}`);
const historias = (f) => f.historias.map((id) => `${HU.get(id)} (${id})`).join(", ");

// 1. Revisar antes de escribir nada
const problemas = TODOS.flatMap((f) => revisar({ ...f.diagrama, id: f.id, titulo: f.nombre }));
const ids = new Set(TODOS.map((f) => f.id));
for (const f of TODOS) {
  for (const h of f.historias) if (!HU.has(h)) problemas.push(`${f.id}: la historia ${h} no existe`);
  for (const s of f.subflujos ?? []) if (!ids.has(s)) problemas.push(`${f.id}: usa el subflujo ${s}, que no existe`);
  for (const n of f.diagrama.nodos) {
    const ref = n.tipo === "sub" ? n.texto.match(/^(S-\d\d)/)?.[1] : null;
    if (n.tipo === "sub" && (!ref || !ids.has(ref))) problemas.push(`${f.id}/${n.id}: el subflujo tiene que empezar con un ID que exista (S-nn)`);
  }
}
if (problemas.length) {
  console.error(problemas.join("\n"));
  process.exit(1);
}

// 2. Diagramas
mkdirSync(DIAGRAMAS, { recursive: true });
for (const viejo of readdirSync(DIAGRAMAS)) if (viejo.endsWith(".svg")) rmSync(join(DIAGRAMAS, viejo));
const archivo = (f) => `${f.id.toLowerCase()}-${f.slug}.svg`;
for (const f of TODOS) writeFileSync(join(DIAGRAMAS, archivo(f)), dibujar({ ...f.diagrama, id: f.id, titulo: f.nombre }) + "\n");

// 3. Documento
const ancla = (f) => `${f.id}. ${f.nombre}`.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, "").replace(/ /g, "-");
const enlace = (id) => {
  const f = TODOS.find((x) => x.id === id);
  return `[${f.id} ${f.nombre}](#${ancla(f)})`;
};
const usadoEn = (s) => FLUJOS.filter((f) => f.subflujos?.includes(s.id)).map((f) => f.id);

const fila = (f) => `| [${f.id}](#${ancla(f)}) | ${f.nombre} | ${f.actores} | ${f.mvp} | ${historias(f)} |`;

function seccion(f, nivel) {
  const h = "#".repeat(nivel);
  const partes = [`${h} ${f.id}. ${f.nombre}`, ""];
  partes.push(`**Quién:** ${f.actores} · **Dónde empieza:** ${f.entrada} · **MVP:** ${f.mvp} · **Historias:** ${historias(f)}`, "");
  if (f.tipo === "subflujo") partes.push(`**Se usa en:** ${usadoEn(f).map(enlace).join(", ") || "—"}`, "");
  partes.push(f.resumen, "");
  partes.push("**Pasos**", "", ...f.pasos.map((p, i) => `${i + 1}. ${p}`), "");
  if (f.alternativas?.length) partes.push("**Alternativas y errores**", "", ...f.alternativas.map((a) => `- ${a}`), "");
  if (f.subflujos?.length) partes.push(`**Subflujos:** ${f.subflujos.map(enlace).join(", ")}`, "");
  partes.push(`![Diagrama de flujo: ${f.nombre}](flujos/diagramas/${archivo(f)})`, "");
  return partes.join("\n");
}

const md = `# Flujos de la app

<!-- Generado con \`node docs/flujos/generar.mjs\` a partir de docs/flujos/flujos.mjs. No lo edites a mano: cambiá los datos y volvé a generarlo. -->

Este documento recorre lo que hace cada persona en la app, pantalla por pantalla, tal como funciona la demo hoy. Los **flujos principales** son las tareas completas; los **subflujos** son pedazos que se repiten en varios flujos o que tienen reglas propias.

Complementa los [diagramas de flujo de los procesos](04-modelado-del-sistema.md#diagramas-de-flujo), que siguen cada proceso de la liga (un partido, una sanción, un pase) aunque ocurra fuera de la app. Acá el foco es la app: qué toca la persona, qué decide y qué hace la app sola. Las historias de usuario están en [historias-de-usuario.md](historias-de-usuario.md).

## Cómo leer los diagramas

- **Carriles:** cada columna es quién hace el paso: el **cuerpo neutral**, el **delegado**, quien entra **sin sesión** o el **sistema** (la app sola, en el carril lila).
- **Inicio y fin:** las cápsulas azul marino.
- **Paso:** un rectángulo. Si tiene borde azul, lo hace la app sola.
- **Decisión:** un rombo, con sus salidas rotuladas.
- **Subflujo:** un rectángulo con dos barras a los costados. Su detalle está en su propio diagrama.
- **Fuera del MVP:** borde punteado y fondo durazno. Está en la demo, pero el MVP sale sin eso.

## Índice

### Flujos principales

| ID | Flujo | Quién | MVP | Historias |
|---|---|---|---|---|
${FLUJOS.map(fila).join("\n")}

### Subflujos

| ID | Subflujo | Quién | MVP | Historias |
|---|---|---|---|---|
${SUBFLUJOS.map(fila).join("\n")}

## Flujos principales

${FLUJOS.map((f) => seccion(f, 3)).join("\n")}
## Subflujos

${SUBFLUJOS.map((f) => seccion(f, 3)).join("\n")}`;

writeFileSync(DOCUMENTO, md.trimEnd() + "\n");
console.log(`${FLUJOS.length} flujos y ${SUBFLUJOS.length} subflujos → ${DOCUMENTO}`);
