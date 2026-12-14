import { test } from "node:test";
import assert from "node:assert/strict";
import { ordenarNoticias, separarParrafos, validarNoticia } from "./noticias.js";

const valida = { titulo: "Se juega la final", categoria: "Campeonato", resumen: "El sábado en la cancha 1.", texto: "Primer párrafo.\n\nSegundo párrafo." };

test("una noticia completa no tiene errores", () => {
  assert.deepEqual(validarNoticia(valida), []);
});

test("pide título, categoría válida, resumen y texto", () => {
  const errores = validarNoticia({ titulo: "  ", categoria: "Otra", resumen: "", texto: "\n\n  " });
  assert.deepEqual(errores.map((e) => e.campo), ["titulo", "categoria", "resumen", "texto"]);
});

test("limita el largo del título y del resumen", () => {
  const errores = validarNoticia({ ...valida, titulo: "x".repeat(121), resumen: "y".repeat(201) });
  assert.deepEqual(errores.map((e) => e.campo), ["titulo", "resumen"]);
});

test("una línea en blanco separa los párrafos y se limpian los espacios", () => {
  assert.deepEqual(separarParrafos("  Uno\ncon salto  \n \n\nDos  "), ["Uno con salto", "Dos"]);
});

test("ordena de la más nueva a la más vieja; el mismo día, la última publicada primero", () => {
  const orden = ordenarNoticias([
    { id: "a", fecha: "2026-12-01" },
    { id: "b", fecha: "2026-12-10" },
    { id: "c", fecha: "2026-12-10" },
  ]);
  assert.deepEqual(orden.map((n) => n.id), ["c", "b", "a"]);
});
