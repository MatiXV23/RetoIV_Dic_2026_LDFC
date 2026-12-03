/** Seed: temporadas. Fechas y montos ficticios o supuestos (ver TODO). */

/** @type {import('../../domain/modelos.js').Temporada[]} */
export const temporadas = [
  {
    id: "tem-2026",
    anio: 2026,
    nombre: "Temporada 2026",
    inicio: "2026-04-01",
    fin: "2026-12-20",
    cierreListaBuenaFe: "2026-04-04", // TODO(C-09): falta la fecha real
    diaPases: "2026-08-01", // TODO(C-08): falta la fecha real
    inicioLiguilla: "2026-12-19", // TODO(C-01, C-09)
    parametros: {
      valorUm: 1800, // C-14: 1 UM = $ 1.800
      valorUr: 1800, // TODO(C-14): ¿la UM es la UR? Mientras tanto, mismo valor
      montoInscripcion: 450, // C-14
      montoPase: 1800, // C-14: 1 UM. TODO(C-14): ¿incluye la inscripción?
      montoConfirmacion: null, // TODO(C-14): falta el monto
      montoDerechoProtesta: null, // TODO(C-14): falta el monto
      urEquipoNuevo: 4, // C-14 y C-23
      amarillasPorFecha: 5, // TODO(C-11)
      fechasPorRoja: 1, // TODO(C-11)
      rojasPorMulta: 5, // C-19
      umMultaRojas: 2, // C-19
      penaOfiMaxima: 10, // C-10
      puntosVictoria: 3, // TODO(C-26)
      puntosEmpate: 1, // TODO(C-26)
    },
  },
];
