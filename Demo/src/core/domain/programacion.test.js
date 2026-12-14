import { test } from "node:test";
import assert from "node:assert/strict";
import { validarProgramacion } from "./programacion.js";

/** @returns {any} */
function partido(datos = {}) {
  return {
    id: "par-2",
    fecha_id: "f",
    local_id: "a",
    visitante_id: "b",
    cancha_id: "can-01",
    dia: "2026-12-05",
    hora_inicio: "14:00",
    goles_local: null,
    goles_visitante: null,
    estado: "programado",
    ...datos,
  };
}

const base = { partido_id: "par-1", cancha_id: "can-01", dia: "2026-12-05", hora_inicio: "16:00" };
const codigos = (e) => e.map((x) => x.codigo);

test("una programación en horario y con la cancha libre es válida", () => {
  assert.deepEqual(validarProgramacion(base, [partido()]), []);
});

test("fuera de la franja de 14 a 18 no se puede", () => {
  assert.deepEqual(codigos(validarProgramacion({ ...base, hora_inicio: "13:00" }, [])), ["fuera-de-horario"]);
  assert.deepEqual(codigos(validarProgramacion({ ...base, hora_inicio: "18:00" }, [])), ["fuera-de-horario"]);
});

test("detecta la cancha ocupada a la misma hora; a otra hora no choca", () => {
  const errores = validarProgramacion({ ...base, hora_inicio: "14:00" }, [partido()], () => "Arsenal 1");
  assert.deepEqual(codigos(errores), ["cancha-ocupada"]);
  assert.equal(errores[0].texto, "Arsenal 1 ya tiene un partido a las 14:00 ese día.");
  assert.deepEqual(validarProgramacion({ ...base, hora_inicio: "15:00" }, [partido()]), []);
});

test("no choca con otra cancha, otro día, un suspendido ni consigo mismo", () => {
  const otros = [
    partido({ cancha_id: "can-02", hora_inicio: "16:00" }),
    partido({ dia: "2026-12-12", hora_inicio: "16:00" }),
    partido({ estado: "suspendido", hora_inicio: "16:00" }),
    partido({ id: "par-1", hora_inicio: "16:00" }),
  ];
  assert.deepEqual(validarProgramacion(base, otros), []);
});

test("faltan datos", () => {
  assert.deepEqual(codigos(validarProgramacion({ ...base, cancha_id: "", hora_inicio: "" }, [])), ["sin-cancha", "sin-hora"]);
});
