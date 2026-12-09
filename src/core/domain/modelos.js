/**
 * Entidades del dominio, declaradas con JSDoc. Pasan casi tal cual a interfaces de TypeScript.
 * Ver PLAN.md → Modelo de datos.
 *
 * Convenciones:
 * - IDs: string. En el seed son legibles y estables (`eq-01`, `jug-0001`); en runtime, `crypto.randomUUID()`.
 * - Fechas: `aaaa-mm-dd` (día) o ISO completo (momento, por ejemplo `cargadoEl`).
 * - Montos: number en UYU.
 * - Nada se borra: los registros se anulan con una `Anulacion`.
 */

/**
 * @typedef {Object} Anulacion
 * @property {string} motivo
 * @property {string} responsable  id del usuario
 * @property {string} fecha  ISO
 */

/**
 * Parámetros que cambian año a año con el reglamento. Nunca se escriben fijos en el código.
 * @typedef {Object} ParametrosTemporada
 * @property {number} valorUm  valor de la UM en UYU. TODO(C-14): ¿la UM es la UR o un valor de la liga?
 * @property {number} valorUr  valor de la UR en UYU
 * @property {number} montoInscripcion  por jugador
 * @property {number} montoPase  pase entre temporadas, además de la inscripción (reglamento, art. 20)
 * @property {number} montoPaseEspecial  pase del día de pases; no se suma la inscripción (reglamento, art. 20 bis)
 * @property {number} pasesEspecialesPorEquipo  cuántos jugadores puede sumar un equipo el día de pases (art. 20 bis)
 * @property {number} cuposPrimera  jugadores de Primera por equipo (reglamento, art. 15)
 * @property {number} cuposPrimeraEquipoNuevo  lugares de Primera que se suman a un equipo recién afiliado (art. 17)
 * @property {number} cuposOriundo  jugadores oriundos por equipo (art. 19)
 * @property {number} cuposJuvenil  juveniles por equipo, sin contar a los que cumplen 18 en la temporada (art. 23)
 * @property {number | null} montoConfirmacion  confirmación de participación del equipo. TODO(C-14): falta el monto
 * @property {number | null} montoDerechoProtesta  TODO(C-14): falta el monto
 * @property {number} urEquipoNuevo  cuántas UR paga un equipo nuevo
 * @property {number} amarillasPorFecha  cada cuántas amarillas acumuladas se suspende 1 fecha (estatuto, art. 70 a)
 * @property {number} amarillasPorFechaLiguilla  lo mismo en la Liguilla, que cuenta aparte (estatuto, art. 70 c)
 * @property {boolean} rojaReiniciaAmarillas  una roja vuelve a cero la cuenta de amarillas (estatuto, art. 70 b)
 * @property {number} fechasPorRoja  pena automática por roja hasta el fallo del Tribunal de Penas (doble amarilla: 1)
 * @property {number} rojasPorMulta  cada cuántos expulsados del equipo hay multa en el acumulado (estatuto, art. 70 d)
 * @property {number} rojasPorMultaLiguilla  lo mismo en la Liguilla, que empieza de cero (estatuto, art. 70 e)
 * @property {number} umMultaRojas  UM de la primera multa por expulsados; se duplica si reincide (estatuto, art. 70 d y e)
 * @property {number} expulsadosParaObservacion  expulsados de un equipo en un mismo partido para quedar observado (estatuto, art. 70 f)
 * @property {MultaTipificada[]} multas  multas del estatuto que se aplican automáticamente (art. 72)
 * @property {number} penaExternaMinima  desde cuántos partidos de pena en otra organización no se puede inscribir (reglamento, art. 34)
 * @property {number} puntosVictoria  TODO(C-27)
 * @property {number} puntosEmpate  TODO(C-27)
 */

/**
 * Una multa tipificada en el estatuto, con su valor en UM o UR. Cambia con el estatuto de cada temporada.
 * @typedef {Object} MultaTipificada
 * @property {string} id  estable, por ejemplo `no-presentacion`
 * @property {string} concepto  "No presentarse a jugar un partido"
 * @property {number} cantidad  por ejemplo 3
 * @property {'UM' | 'UR'} unidad
 * @property {string} articulo  referencia al estatuto, por ejemplo "Art. 72"
 */

/**
 * @typedef {Object} Temporada
 * @property {string} id
 * @property {number} anio
 * @property {string} nombre
 * @property {string} inicio
 * @property {string} fin
 * @property {string} cierreListaBuenaFe  TODO(C-09)
 * @property {string} diaPases  TODO(C-08)
 * @property {string} inicioLiguilla  también es el cierre de inscripciones. TODO(C-09)
 * @property {ParametrosTemporada} parametros
 */

/**
 * @typedef {'rueda' | 'liguilla'} TipoTorneo
 * - `rueda`: suma en la tabla de la temporada (Apertura, Clausura).
 * - `liguilla`: tiene su tabla, y sus tarjetas cuentan aparte (estatuto, art. 70 c y e).
 */

/**
 * @typedef {Object} Torneo  Una rueda de la temporada. Cuántas hay y cómo se llaman se decide cada año (C-01).
 * @property {string} id
 * @property {string} temporadaId
 * @property {TipoTorneo} tipo
 * @property {string} nombre
 * @property {number} orden
 * @property {Anulacion | null} [anulacion]  si se quitó del fixture
 */

/**
 * @typedef {Object} Equipo  Datos permanentes del equipo.
 * @property {string} id
 * @property {string} nombre
 * @property {string} iniciales  para el escudo cuando no hay imagen
 * @property {string | null} escudo  url de la imagen, o null
 */

/**
 * @typedef {'activo' | 'pendiente-asamblea'} EstadoEquipoTemporada
 */

/**
 * @typedef {Object} EquipoTemporada  El equipo en una temporada.
 * @property {string} id
 * @property {string} equipoId
 * @property {string} temporadaId
 * @property {number | null} posicion  posición sorteada (1 a 12). TODO(C-02)
 * @property {boolean} confirmado  confirmó su participación
 * @property {EstadoEquipoTemporada} estado  TODO(C-23)
 * @property {Anulacion | null} [baja]  dejó de participar en la temporada; lo que ya jugó se conserva. TODO(C-28)
 * @property {Anulacion[]} [bajasAnteriores]  si se dio de baja y volvió
 */

/**
 * @typedef {Object} Cancha
 * @property {string} id
 * @property {string} nombre
 */

/**
 * @typedef {Object} Jugador  La persona. Se mantiene entre temporadas: es el historial.
 * @property {string} id
 * @property {string} cedula  solo dígitos, con el verificador
 * @property {string} nombre
 * @property {string} apellido
 * @property {string | null} fechaNacimiento  obligatoria solo para el cupo Juvenil. TODO(C-03)
 */

/**
 * Cupo especial de la inscripción. La mayoría de los jugadores no tiene: es Libre (en la inscripción va `null`).
 * @typedef {'primera' | 'oriundo' | 'juvenil'} Cupo
 */

/**
 * @typedef {Object} Baja
 * @property {string} fecha
 * @property {'pase' | 'otro'} motivo
 * @property {string | null} paseId
 */

/**
 * @typedef {Object} Inscripcion  Un renglón de la lista de buena fe.
 * @property {string} id
 * @property {string} jugadorId
 * @property {string} equipoTemporadaId
 * @property {number} numero  número en la lista de buena fe. TODO(C-05): ¿es el N° LSF?
 * @property {Cupo | null} cupo  null: Libre
 * @property {string | null} [procedencia]  equipo o liga de donde viene, si corresponde
 * @property {string} fecha  día de la inscripción
 * @property {string | null} cedulaValidadaEl  día en que el cuerpo neutral validó la cédula vigente. TODO(C-07)
 * @property {string | null} fotoValidadaEl  TODO(C-07)
 * @property {string | null} firmaValidadaEl  TODO(C-07)
 * @property {Partial<Record<'cedula' | 'foto' | 'firma', { fecha: string, responsable: string }>>} [documentosPresentados]  entregas registradas por el delegado
 * @property {Partial<Record<'cedula' | 'foto' | 'firma', string>>} [documentosValidadosPor]  usuario del cuerpo neutral que revisó cada documento
 * @property {boolean} penaOfi  tenía una pena externa que impide inscribirse (bloquea). TODO(C-10)
 * @property {string | null} descartadoDesde  jugó en la liga oficial (marca manual). TODO(C-08)
 * @property {Baja | null} baja  dada de baja (por ejemplo, por pase)
 * @property {string} cargadaPor  id del usuario
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {'entre-temporadas' | 'dia-de-pases'} TipoPase
 */

/**
 * @typedef {Object} Pase
 * @property {string} id
 * @property {string} jugadorId
 * @property {string | null} inscripcionOrigenId
 * @property {string} inscripcionDestinoId
 * @property {string} fecha
 * @property {TipoPase} tipo
 * @property {string | null} cargoId
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {Object} Fecha  La jornada.
 * @property {string} id
 * @property {string} torneoId
 * @property {number} numero
 * @property {string | null} dia  día previsto
 * @property {Anulacion | null} [anulacion]  si se quitó del fixture
 */

/**
 * @typedef {'sin-programar' | 'programado' | 'jugado' | 'suspendido'} EstadoPartido
 */

/**
 * @typedef {Object} Partido
 * @property {string} id
 * @property {string} fechaId
 * @property {string} localId  EquipoTemporada
 * @property {string} visitanteId  EquipoTemporada
 * @property {string | null} canchaId
 * @property {string | null} dia
 * @property {string | null} horaInicio  `HH:MM`
 * @property {string | null} horaFin  `HH:MM`
 * @property {number | null} golesLocal
 * @property {number | null} golesVisitante
 * @property {EstadoPartido} estado
 * @property {Anulacion | null} [anulacion]  si se quitó del fixture
 */

/**
 * @typedef {Object} PlanillaPartido  Una por equipo y partido. Quien firma, jugó. TODO(C-13)
 * @property {string} id
 * @property {string} partidoId
 * @property {string} equipoTemporadaId
 * @property {string[]} firmaron  ids de Inscripcion
 * @property {string} tecnico
 * @property {string} ayudante
 * @property {string} delegado
 * @property {string} cargadaPor  id del usuario
 * @property {string} cargadaEl  ISO
 */

/**
 * @typedef {'gol' | 'amarilla' | 'roja'} TipoEvento
 */

/**
 * @typedef {Object} EventoPartido
 * @property {TipoEvento} tipo
 * @property {string} inscripcionId
 * @property {string} jugadorId
 * @property {string} equipoTemporadaId
 * @property {number | null} minuto
 */

/**
 * @typedef {Object} FormularioArbitral  TODO(C-13)
 * @property {string} id
 * @property {string} partidoId
 * @property {[string, string, string]} terna
 * @property {string} observaciones
 * @property {EventoPartido[]} eventos
 * @property {string} cargadoPor
 * @property {string} cargadoEl  ISO
 */

/**
 * @typedef {'suspension' | 'multa'} TipoSancion
 * @typedef {'roja' | 'acumulacion' | 'multa-rojas' | 'multa-estatuto' | 'manual'} OrigenSancion
 * @typedef {'vigente' | 'cumplida' | 'anulada'} EstadoSancion
 */

/**
 * Integrante del cuerpo técnico o delegado sancionado (no está en la lista de buena fe).
 * @typedef {Object} PersonaSancionada
 * @property {string} nombre
 * @property {'tecnico' | 'ayudante' | 'delegado'} rol
 */

/**
 * @typedef {Object} Sancion
 * Suspensión por fechas a un jugador o a un integrante del cuerpo técnico, o multa a un equipo.
 * El estado (vigente, cumplida) no se guarda: se calcula con `estadoSancion` para una fecha.
 * @property {string} id
 * @property {string} temporadaId
 * @property {TipoSancion} tipo
 * @property {OrigenSancion} origen
 * @property {string | null} jugadorId  solo en suspensiones a jugadores
 * @property {PersonaSancionada | null} [persona]  solo en suspensiones al cuerpo técnico o al delegado
 * @property {string | null} inscripcionId  solo en suspensiones
 * @property {string} equipoTemporadaId
 * @property {number} fechas  fechas de suspensión (0 en multas)
 * @property {number} monto  UYU (0 en suspensiones)
 * @property {string | null} partidoId  partido que la originó
 * @property {string} fecha  día desde el que corre (el del partido que la originó)
 * @property {string} observaciones
 * @property {string | null} [motivo]  por ejemplo "Doble amonestación" o "Agresión"
 * @property {string | null} [articulo]  del código de penas o del estatuto, por ejemplo "8" o "9.10"
 * @property {string | null} [falloEl]  día del fallo del Tribunal de Penas, si ya falló
 * @property {string | null} cargoId  en multas, el cargo que generó
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {'inscripcion' | 'pase' | 'confirmacion' | 'multa' | 'manual'} OrigenCargo
 */

/**
 * @typedef {Object} Cargo  Lo que alguien debe.
 * Si tiene `inscripcionId`, es deuda del jugador; si no, es deuda del equipo. TODO(C-15)
 * @property {string} id
 * @property {string} temporadaId
 * @property {string} concepto
 * @property {number} monto  UYU
 * @property {string} equipoTemporadaId
 * @property {string | null} inscripcionId
 * @property {OrigenCargo} origen
 * @property {string | null} origenId  id de la inscripción, pase o sanción que lo generó
 * @property {string} fecha
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {Object} Movimiento  Asiento contable del tesorero.
 * @property {string} id
 * @property {'ingreso' | 'egreso'} tipo
 * @property {string} fecha
 * @property {string} responsable  id del usuario
 * @property {string} concepto
 * @property {string} rubro
 * @property {string} subrubro
 * @property {string} observaciones
 * @property {string} comprobante
 * @property {number} monto  UYU, siempre positivo
 * @property {string | null} cargoId  el cargo que cancela, si corresponde
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {'cuerpo-neutral' | 'delegado'} Rol
 */

/**
 * @typedef {Object} Usuario
 * @property {string} id
 * @property {string} nombre
 * @property {Rol} rol
 * @property {string | null} cargo  presidente, tesorero… (solo cuerpo neutral)
 * @property {string | null} equipoId  Equipo del delegado
 */

/**
 * Resultado de la regla de habilitación.
 * @typedef {Object} Motivo
 * @property {string} codigo
 * @property {string} texto
 */

/**
 * @typedef {Object} Habilitacion
 * @property {boolean} habilitado
 * @property {Motivo[]} motivos  por qué no está habilitado (vacío si lo está)
 * @property {Motivo[]} avisos  información útil que no inhabilita
 */

export {};
