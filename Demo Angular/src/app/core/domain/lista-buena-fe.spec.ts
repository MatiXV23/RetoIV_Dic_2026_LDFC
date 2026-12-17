import { documentosParaValidar, fechaDocumentoPresentado } from './lista-buena-fe';
import type { Inscripcion } from './modelos';

const fecha = '2026-12-03';
const inscripcion = (cambios: Partial<Inscripcion> = {}): Inscripcion =>
  ({
    id: 'ins-1',
    fecha: '2026-03-10',
    baja: null,
    anulacion: null,
    cedula_validada_el: '2026-03-11',
    foto_validada_el: null,
    firma_validada_el: null,
    documentos_presentados: { foto: { fecha, responsable: 'usr-del-01' } },
    ...cambios,
  }) as Inscripcion;

describe('core/domain/lista-buena-fe', () => {
  it('validar la lista incluye solo documentos presentados sin aprobar los faltantes', () => {
    const ins = inscripcion();
    const antes = structuredClone(ins);
    expect(documentosParaValidar([ins], fecha)).toEqual([{ inscripcion_id: 'ins-1', documento: 'foto' }]);
    expect(ins).toEqual(antes);
  });

  it('respeta la fecha de entrega y de inscripción y excluye bajas y anuladas', () => {
    const inscripciones = [
      inscripcion({ baja: { fecha, motivo: 'pase', pase_id: null } }),
      inscripcion({ anulacion: { fecha, responsable: 'usr-cn-01', motivo: 'Duplicada' } }),
      inscripcion({ fecha: '2026-12-04' }),
      inscripcion({ documentos_presentados: { foto: { fecha: '2026-12-04', responsable: 'usr-del-01' } } }),
    ];
    expect(documentosParaValidar(inscripciones, fecha)).toEqual([]);
    expect(
      documentosParaValidar([inscripcion({ baja: { fecha: '2026-12-04', motivo: 'otro', pase_id: null } })], fecha)
        .length,
    ).toBe(1);
  });

  it('conserva validaciones previas y admite inscripciones del seed sin campos nuevos', () => {
    const ins = inscripcion({ documentos_presentados: undefined });
    expect(fechaDocumentoPresentado(ins, 'cedula')).toBe('2026-03-11');
    expect(fechaDocumentoPresentado(ins, 'firma')).toBe(null);
    expect(documentosParaValidar([ins], fecha)).toEqual([]);
    expect(documentosParaValidar([inscripcion({ foto_validada_el: fecha })], fecha)).toEqual([]);
    expect(documentosParaValidar([], fecha)).toEqual([]);
  });
});
