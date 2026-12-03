import { test } from "node:test";
import assert from "node:assert/strict";
import { validarProgramacion, validarSorteo } from "./programacion.js";

/** @returns {any} */
function partido(datos = {}) {
  return {
    id: "par-2",
    fechaId: "f",
    localId: "a",
    visitanteId: "b",
    canchaId: "can-01",
    dia: "2026-12-05",
    horaInicio: "14:00",
    horaFin: "15:45",
    golesLocal: null,
    golesVisitante: null,
    estado: "programado",
    ...datos,
  };
}

const base = { partidoId: "par-1", canchaId: "can-01", dia: "2026-12-05", horaInicio: "16:00", horaFin: "17:45" };
const codigos = (e) => e.map((x) => x.codigo);

test("una programación en horario y con la cancha libre es válida", () => {
  assert.deepEqual(validarProgramacion(base, [partido()]), []);
});

test("fuera de la franja de 14 a 18 no se puede", () => {
  assert.deepEqual(codigos(validarProgramacion({ ...base, horaInicio: "13:00" }, [])), ["fuera-de-horario"]);
  assert.deepEqual(codigos(validarProgramacion({ ...base, horaFin: "18:30" }, [])), ["fuera-de-horario"]);
});

test("el fin tiene que ser después del inicio", () => {
  assert.deepEqual(codigos(validarProgramacion({ ...base, horaInicio: "17:00", horaFin: "16:00" }, [])), ["fin-antes-de-inicio"]);
});

test("detecta la cancha ocupada en un horario que se superpone", () => {
  const errores = validarProgramacion({ ...base, horaInicio: "15:00", horaFin: "16:30" }, [partido()], () => "Arsenal 1");
  assert.deepEqual(codigos(errores), ["cancha-ocupada"]);
  assert.equal(errores[0].texto, "Arsenal 1 ya tiene un partido de 14:00 a 15:45 ese día.");
});

test("no choca con otra cancha, otro día, un suspendido ni consigo mismo", () => {
  const otros = [
    partido({ canchaId: "can-02", horaInicio: "16:00" }),
    partido({ dia: "2026-12-12", horaInicio: "16:00" }),
    partido({ estado: "suspendido", horaInicio: "16:00" }),
    partido({ id: "par-1", horaInicio: "16:00" }),
  ];
  assert.deepEqual(validarProgramacion(base, otros), []);
});

test("faltan datos", () => {
  assert.deepEqual(codigos(validarProgramacion({ ...base, canchaId: "", horaFin: "" }, [])), ["sin-cancha", "sin-hora"]);
});

test("un sorteo válido tiene posiciones del 1 al n sin repetir", () => {
  assert.deepEqual(validarSorteo({ a: 1, b: 2, c: 3 }), []);
});

test("el sorteo rechaza posiciones repetidas o fuera de rango", () => {
  assert.deepEqual(codigos(validarSorteo({ a: 1, b: 1, c: 3 })), ["repetidas"]);
  assert.deepEqual(codigos(validarSorteo({ a: 1, b: 2, c: 4 })), ["fuera-de-rango"]);
});
