import { test } from "node:test";
import assert from "node:assert/strict";
import { documentosParaValidar, fechaDocumentoPresentado } from "./lista-buena-fe.js";

const fecha = "2026-12-03";
const inscripcion = (cambios = {}) => ({
  id: "ins-1", fecha: "2026-03-10", baja: null, anulacion: null,
  cedula_validada_el: "2026-03-11", foto_validada_el: null, firma_validada_el: null,
  documentos_presentados: { foto: { fecha, responsable: "usr-del-01" } }, ...cambios,
});

test("validar la lista incluye solo documentos presentados sin aprobar los faltantes", () => {
  const ins = inscripcion();
  const antes = structuredClone(ins);
  assert.deepEqual(documentosParaValidar([ins], fecha), [{ inscripcion_id: "ins-1", documento: "foto" }]);
  assert.deepEqual(ins, antes);
});

test("respeta la fecha de entrega y de inscripción y excluye bajas y anuladas", () => {
  const inscripciones = [
    inscripcion({ baja: { fecha, motivo: "pase" } }),
    inscripcion({ anulacion: { fecha, responsable: "usr-cn-01", motivo: "Duplicada" } }),
    inscripcion({ fecha: "2026-12-04" }),
    inscripcion({ documentos_presentados: { foto: { fecha: "2026-12-04", responsable: "usr-del-01" } } }),
  ];
  assert.deepEqual(documentosParaValidar(inscripciones, fecha), []);
  assert.equal(documentosParaValidar([inscripcion({ baja: { fecha: "2026-12-04" } })], fecha).length, 1);
});

test("conserva validaciones previas y admite inscripciones del seed sin campos nuevos", () => {
  const ins = inscripcion({ documentos_presentados: undefined });
  assert.equal(fechaDocumentoPresentado(ins, "cedula"), "2026-03-11");
  assert.equal(fechaDocumentoPresentado(ins, "firma"), null);
  assert.deepEqual(documentosParaValidar([ins], fecha), []);
  assert.deepEqual(documentosParaValidar([inscripcion({ foto_validada_el: fecha })], fecha), []);
  assert.deepEqual(documentosParaValidar([], fecha), []);
});
