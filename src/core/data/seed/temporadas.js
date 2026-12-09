/** Seed: temporadas. Fechas y montos ficticios o supuestos (ver TODO). */

/** @type {import('../../domain/modelos.js').Temporada[]} */
export const temporadas = [
  {
    id: "tem-2026",
    anio: 2026,
    nombre: "Temporada 2026",
    inicio: "2026-04-01",
    fin: "2026-12-30",
    cierreListaBuenaFe: "2026-04-04", // TODO(C-09): falta la fecha real
    diaPases: "2026-08-01", // TODO(C-08): falta la fecha real
    inicioLiguilla: "2026-12-19", // TODO(C-01, C-09)
    parametros: {
      valorUm: 1800, // C-14: 1 UM = $ 1.800
      valorUr: 1800, // TODO(C-14): ¿la UM es la UR? Mientras tanto, mismo valor
      montoInscripcion: 450, // Reglamento, art. 5: ¼ UM
      montoPase: 450, // Reglamento, art. 20: ¼ UM además de la inscripción
      montoPaseEspecial: 900, // Reglamento, art. 20 bis: ½ UM
      pasesEspecialesPorEquipo: 3, // Reglamento, art. 20 bis
      cuposPrimera: 3, // Reglamento, art. 15
      cuposPrimeraEquipoNuevo: 1, // Reglamento, art. 17
      cuposOriundo: 3, // Reglamento, art. 19
      cuposJuvenil: 3, // Reglamento, art. 23
      montoConfirmacion: null, // TODO(C-14): falta el monto
      montoDerechoProtesta: 1800, // Estatuto, art. 74: 1 UM, se devuelve si la protesta prospera
      urEquipoNuevo: 4, // C-14 y C-23
      amarillasPorFecha: 5, // Estatuto, art. 70 a
      amarillasPorFechaLiguilla: 2, // Estatuto, art. 70 c
      rojaReiniciaAmarillas: true, // Estatuto, art. 70 b
      fechasPorRoja: 1, // Pena automática; la definitiva la fija el Tribunal de Penas (art. 71)
      rojasPorMulta: 5, // Estatuto, art. 70 d (C-19)
      rojasPorMultaLiguilla: 3, // Estatuto, art. 70 e
      umMultaRojas: 2, // Estatuto, art. 70 d y e (C-19)
      expulsadosParaObservacion: 5, // Estatuto, art. 70 f
      // Estatuto, art. 72: multas automáticas, a pagar en la sesión siguiente.
      multas: [
        { id: "inasistencia-sesion", concepto: "Inasistencia a una sesión del Consejo Superior", cantidad: 1, unidad: "UM", articulo: "Art. 72" },
        { id: "llegada-tarde", concepto: "Llegada tarde o retiro temprano de una sesión", cantidad: 0.5, unidad: "UM", articulo: "Art. 72" },
        { id: "sin-pelotas", concepto: "El local no presentó pelotas", cantidad: 1, unidad: "UM", articulo: "Art. 72" },
        { id: "sin-formulario", concepto: "No presentó el formulario del partido en la sesión", cantidad: 1, unidad: "UM", articulo: "Art. 72" },
        { id: "sin-resultado", concepto: "No publicó el resultado del partido", cantidad: 1, unidad: "UM", articulo: "Art. 72" },
        { id: "no-presentacion", concepto: "No se presentó a jugar (campeonato)", cantidad: 3, unidad: "UM", articulo: "Art. 72" },
        { id: "no-presentacion-liguilla", concepto: "No se presentó a jugar (Liguilla)", cantidad: 5, unidad: "UM", articulo: "Art. 72" },
        { id: "agresion-juez", concepto: "Un jugador agredió físicamente a un juez", cantidad: 10, unidad: "UM", articulo: "Art. 72" },
        { id: "suspension-partido", concepto: "Responsable de la suspensión de un partido", cantidad: 5, unidad: "UM", articulo: "Art. 72" },
        { id: "trofeo-fuera-de-plazo", concepto: "Devolvió fuera de plazo un trofeo en custodia", cantidad: 3, unidad: "UR", articulo: "Art. 72" },
        { id: "persona-no-grata", concepto: "Integrante o simpatizante declarado persona no grata", cantidad: 2, unidad: "UM", articulo: "Art. 25" },
      ],
      penaExternaMinima: 10, // Reglamento, art. 34: con 10 partidos o más no se puede inscribir
      puntosVictoria: 3, // TODO(C-27)
      puntosEmpate: 1, // TODO(C-27)
    },
  },
];
