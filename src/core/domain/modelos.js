/**
 * Entidades del dominio, declaradas con JSDoc. Pasan casi tal cual a interfaces de TypeScript.
 * Ver PLAN.md → Modelo de datos.
 *
 * Convenciones:
 * - IDs: string. En el seed son legibles y estables (`eq-01`, `jug-0001`); en runtime, `crypto.randomUUID()`.
 * - Fechas: `aaaa-mm-dd` (día) o ISO completo (momento, por ejemplo `cargado_el`).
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
 * Unidad en la que se expresa un monto. UM y UR se pasan a pesos con la cotización vigente.
 * @typedef {'UYU' | 'UM' | 'UR'} Unidad
 */

/**
 * Valor en pesos de una UM o una UR desde una fecha. Se agrega una nueva cada vez que cambia; las viejas se
 * conservan para saber con qué valor se pagó cada cargo. TODO(C-14): ¿la UM es la UR o un valor de la liga?
 * @typedef {Object} Cotizacion
 * @property {string} id
 * @property {'UM' | 'UR'} unidad
 * @property {string} vigente_desde  `aaaa-mm-dd`
 * @property {number} valor  UYU
 * @property {string} cargada_por  id del usuario
 */

/**
 * Parámetros que cambian año a año con el reglamento. Nunca se escriben fijos en el código.
 * @typedef {Object} ParametrosTemporada
 * @property {number} monto_inscripcion  por jugador
 * @property {number} monto_pase  pase entre temporadas, además de la inscripción (reglamento, art. 20)
 * @property {number} monto_pase_especial  pase del día de pases; no se suma la inscripción (reglamento, art. 20 bis)
 * @property {number} pases_especiales_por_equipo  cuántos jugadores puede sumar un equipo el día de pases (art. 20 bis)
 * @property {number} cupos_primera  jugadores de Primera por equipo (reglamento, art. 15)
 * @property {number} cupos_primera_equipo_nuevo  lugares de Primera que se suman a un equipo recién afiliado (art. 17)
 * @property {number} cupos_oriundo  jugadores oriundos por equipo (art. 19)
 * @property {number} cupos_juvenil  juveniles por equipo, sin contar a los que cumplen 18 en la temporada (art. 23)
 * @property {number | null} monto_confirmacion  confirmación de participación del equipo. TODO(C-14): falta el monto
 * @property {number | null} monto_derecho_protesta  TODO(C-14): falta el monto
 * @property {number} ur_equipo_nuevo  cuántas UR paga un equipo nuevo
 * @property {number} amarillas_por_fecha  cada cuántas amarillas acumuladas se suspende 1 fecha (estatuto, art. 70 a)
 * @property {number} amarillas_por_fecha_liguilla  lo mismo en la Liguilla, que cuenta aparte (estatuto, art. 70 c)
 * @property {boolean} roja_reinicia_amarillas  una roja vuelve a cero la cuenta de amarillas (estatuto, art. 70 b)
 * @property {number} fechas_por_roja  pena automática por roja hasta el fallo del Tribunal de Penas (doble amarilla: 1)
 * @property {number} rojas_por_multa  cada cuántos expulsados del equipo hay multa en el acumulado (estatuto, art. 70 d)
 * @property {number} rojas_por_multa_liguilla  lo mismo en la Liguilla, que empieza de cero (estatuto, art. 70 e)
 * @property {number} um_multa_rojas  UM de la primera multa por expulsados; se duplica si reincide (estatuto, art. 70 d y e)
 * @property {number} expulsados_para_observacion  expulsados de un equipo en un mismo partido para quedar observado (estatuto, art. 70 f)
 * @property {number} pena_externa_minima  desde cuántos partidos de pena en otra organización no se puede inscribir (reglamento, art. 34)
 * @property {number} puntos_victoria  TODO(C-27)
 * @property {number} puntos_empate  TODO(C-27)
 */

/**
 * @typedef {Object} Temporada
 * @property {string} id
 * @property {number} anio
 * @property {string} nombre
 * @property {string} inicio
 * @property {string} fin
 * @property {string} dia_pases  TODO(C-08)
 * @property {string} inicio_liguilla  también es el cierre de inscripciones. TODO(C-09)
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
 * @property {string} temporada_id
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
 * @property {string} equipo_id
 * @property {string} temporada_id
 * @property {boolean} confirmado  confirmó su participación
 * @property {EstadoEquipoTemporada} estado  TODO(C-23)
 * @property {Anulacion | null} [baja]  dejó de participar en la temporada; lo que ya jugó se conserva. TODO(C-28)
 * @property {Anulacion[]} [bajas_anteriores]  si se dio de baja y volvió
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
 * @property {string | null} fecha_nacimiento  obligatoria solo para el cupo Juvenil. TODO(C-03)
 */

/**
 * Cupo especial de la inscripción. La mayoría de los jugadores no tiene: es Libre (en la inscripción va `null`).
 * @typedef {'primera' | 'oriundo' | 'juvenil'} Cupo
 */

/**
 * @typedef {Object} Baja
 * @property {string} fecha
 * @property {'pase' | 'otro'} motivo
 * @property {string | null} pase_id
 */

/**
 * @typedef {Object} Inscripcion  Un renglón de la lista de buena fe.
 * @property {string} id
 * @property {string} jugador_id
 * @property {string} equipo_temporada_id
 * @property {number} numero_lbf  número en la lista de buena fe. TODO(C-05): ¿es el N° LSF?
 * @property {Cupo | null} cupo  null: Libre
 * @property {string | null} [procedencia]  equipo o liga de donde viene, si corresponde
 * @property {string} fecha  día de la inscripción
 * @property {string | null} cedula_validada_el  día en que el cuerpo neutral validó la cédula vigente. TODO(C-07)
 * @property {string | null} foto_validada_el  TODO(C-07)
 * @property {string | null} firma_validada_el  TODO(C-07)
 * @property {Partial<Record<'cedula' | 'foto' | 'firma', { fecha: string, responsable: string }>>} [documentos_presentados]  entregas registradas por el delegado
 * @property {Partial<Record<'cedula' | 'foto' | 'firma', string>>} [documentos_validados_por]  usuario del cuerpo neutral que revisó cada documento
 * @property {boolean} pena_ofi  tenía una pena externa que impide inscribirse (bloquea). TODO(C-10)
 * @property {string | null} descartado_desde  jugó en la liga oficial (marca manual). TODO(C-08)
 * @property {Baja | null} baja  dada de baja (por ejemplo, por pase)
 * @property {string} cargada_por  id del usuario
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {'entre-temporadas' | 'dia-de-pases'} TipoPase
 */

/**
 * @typedef {Object} Pase
 * @property {string} id
 * @property {string} jugador_id
 * @property {string | null} inscripcion_origen_id
 * @property {string} inscripcion_destino_id
 * @property {string} fecha
 * @property {TipoPase} tipo
 * @property {string | null} cargo_id
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {Object} Fecha  La jornada.
 * @property {string} id
 * @property {string} torneo_id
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
 * @property {string} fecha_id
 * @property {string} local_id  EquipoTemporada
 * @property {string} visitante_id  EquipoTemporada
 * @property {string | null} cancha_id
 * @property {string | null} dia
 * @property {string | null} hora_inicio  `HH:MM`. No se registra la hora de fin.
 * @property {number | null} goles_local
 * @property {number | null} goles_visitante
 * @property {EstadoPartido} estado
 * @property {Anulacion | null} [anulacion]  si se quitó del fixture
 */

/**
 * @typedef {Object} PlanillaPartido  Una por equipo y partido. Quien firma, jugó. TODO(C-13)
 * @property {string} id
 * @property {string} partido_id
 * @property {string} equipo_temporada_id
 * @property {string[]} firmaron  ids de Inscripcion
 * @property {string} tecnico
 * @property {string} ayudante
 * @property {string} delegado
 * @property {string} cargada_por  id del usuario
 * @property {string} cargada_el  ISO
 */

/**
 * @typedef {'gol' | 'amarilla' | 'roja'} TipoEvento
 */

/**
 * @typedef {Object} EventoPartido
 * @property {TipoEvento} tipo
 * @property {string} inscripcion_id
 * @property {string} jugador_id
 * @property {string} equipo_temporada_id
 * @property {number | null} minuto
 */

/**
 * @typedef {Object} FormularioArbitral  TODO(C-13)
 * @property {string} id
 * @property {string} partido_id
 * @property {[string, string, string]} terna
 * @property {string} observaciones
 * @property {EventoPartido[]} eventos
 * @property {string} cargado_por
 * @property {string} cargado_el  ISO
 * @property {Omit<FormularioArbitral, 'id' | 'versiones'>[]} [versiones]  las anteriores, si se corrigió (nada se borra)
 */

/**
 * @typedef {'suspension' | 'multa'} TipoSancion
 * @typedef {'roja' | 'acumulacion' | 'multa-rojas' | 'manual'} OrigenSancion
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
 * @property {string} temporada_id
 * @property {TipoSancion} tipo
 * @property {OrigenSancion} origen
 * @property {string | null} jugador_id  solo en suspensiones a jugadores
 * @property {PersonaSancionada | null} [persona]  solo en suspensiones al cuerpo técnico o al delegado
 * @property {string | null} inscripcion_id  solo en suspensiones
 * @property {string} equipo_temporada_id
 * @property {number} fechas  fechas de suspensión (0 en multas)
 * @property {number} monto  en `unidad` (0 en suspensiones)
 * @property {Unidad} [unidad]  de la multa; si falta, UYU
 * @property {string | null} partido_id  partido que la originó
 * @property {string} fecha  día desde el que corre (el del partido que la originó)
 * @property {string} observaciones
 * @property {string | null} [motivo]  por ejemplo "Doble amonestación" o "Agresión"
 * @property {string | null} [articulo]  del código de penas o del estatuto, por ejemplo "8" o "9.10"
 * @property {string | null} [fallo_el]  día del fallo del Tribunal de Penas, si ya falló
 * @property {string | null} cargo_id  en multas, el cargo que generó
 * @property {Anulacion | null} anulacion
 */

/**
 * @typedef {'inscripcion' | 'pase' | 'confirmacion' | 'multa' | 'manual'} OrigenCargo
 */

/**
 * @typedef {Object} Cargo  Lo que alguien debe.
 * Si tiene `inscripcion_id`, es deuda del jugador; si no, es deuda del equipo. TODO(C-15)
 * @property {string} id
 * @property {string} temporada_id
 * @property {string} concepto
 * @property {Unidad} unidad  TODO(C-14): una deuda en UM o UR se paga al valor del día del pago
 * @property {number} monto  en `unidad`
 * @property {number} monto_restante  en `unidad`; lo actualiza el repositorio al registrar o anular un pago
 * @property {string} equipo_temporada_id
 * @property {string | null} inscripcion_id
 * @property {OrigenCargo} origen
 * @property {string | null} origen_id  id de la inscripción, pase o sanción que lo generó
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
 * @property {string} observaciones
 * @property {string} comprobante
 * @property {number} monto  UYU, siempre positivo
 * @property {string | null} cargo_id  el cargo que cancela, si corresponde
 * @property {number | null} [cotizacion]  valor en UYU de la unidad del cargo el día del pago (null si el cargo es en UYU)
 * @property {number | null} [monto_cancelado]  cuánto descontó del cargo, en la unidad del cargo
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
 * @property {string | null} equipo_id  Equipo del delegado
 */

/**
 * Noticia del sitio público. Fuera del MVP (PUB-03): la demo trae algunas de ejemplo y el cuerpo neutral puede publicar más.
 * @typedef {Object} Noticia
 * @property {string} id
 * @property {string} fecha  `aaaa-mm-dd`, el día en que se publicó
 * @property {string} categoria  una de `CATEGORIAS_NOTICIA` (core/domain/noticias.js)
 * @property {string} titulo
 * @property {string} resumen  la bajada que se ve en la lista
 * @property {string[]} parrafos
 * @property {{ src: string, alt: string }} [imagen]  opcional: solo las de ejemplo traen una ilustración
 * @property {string | null} usuario_id  quién la publicó; null en las de ejemplo
 * @property {boolean} [ejemplo]  viene con la demo, con texto inventado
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
