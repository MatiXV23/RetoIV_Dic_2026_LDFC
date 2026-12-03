# 04. Modelado del sistema

Este documento reúne los casos de uso, el modelo conceptual y las interacciones. El [catálogo funcional](03-ingenieria-de-requisitos.md#requisitos-funcionales) indica la etapa de cada capacidad. Consultá la [matriz de permisos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) para determinar qué acciones y datos corresponden a cada actor.

## Contexto del sistema

### DFD de contexto

El diagrama muestra la demo como un solo proceso y los datos que intercambia con cada actor. Tesorería representa una función del cuerpo neutral. Los permisos de consulta y edición se detallan en la [matriz de permisos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo).

```mermaid
flowchart LR
    D["Delegado"] -->|Altas, pases, planilla propia y consultas| P0(["0. Gestionar la Liga"])
    P0 -->|Estado del trámite, fixture, legajo, resultados, habilitación y deuda autorizados| D
    N["Cuerpo neutral"] -->|Configuración, programación, gestión de altas y pases, formulario arbitral, sanciones y consultas| P0
    P0 -->|Temporada, trámites, legajo, resultados, habilitación, historial y alertas| N
    T["Tesorería"] -->|Cargos, movimientos y consultas contables| P0
    P0 -->|Saldos y comprobantes| T
```

### DFD de nivel 1

El nivel 1 detalla cómo se transforman y conservan los mismos datos. Los rectángulos representan actores, los recuadros redondeados representan procesos y los cilindros representan almacenes lógicos. Las flechas nombran los datos intercambiados.

```mermaid
flowchart LR
    D["Delegado"]
    N["Cuerpo neutral"]
    T["Tesorería"]

    P1(["1.0 Gestionar temporada y fixture"])
    P2(["2.0 Gestionar inscripciones y pases"])
    P3(["3.0 Registrar legajo y derivar resultados"])
    P4(["4.0 Gestionar disciplina y calcular habilitación"])
    P5(["5.0 Registrar y consultar tesorería"])

    D1[("D1 Temporada y fixture")]
    D2[("D2 Jugadores, inscripciones y pases")]
    D3[("D3 Legajos y eventos")]
    D4[("D4 Sanciones")]
    D5[("D5 Cargos y movimientos")]

    N -->|Parámetros y programación| P1
    P1 -->|Temporada y calendario vigente| N
    D -->|Consulta de fixture| P1
    P1 -->|Fixture por fecha o equipo| D
    P1 -->|Temporada y programación registrada| D1
    D1 -->|Calendario y clubes participantes| P1

    D -->|Altas y solicitudes de pase| P2
    N -->|Altas, pases, controles y constancias| P2
    P2 -->|Estado del trámite| D
    P2 -->|Altas, pases y controles registrados| N
    D1 -->|Plazos y parámetros de inscripción| P2
    D2 -->|Ficha y antecedentes de inscripción| P2
    P2 -->|Inscripciones y pases registrados| D2
    P2 -->|Cargos de inscripción y pase| P5

    D -->|Planilla propia y consulta deportiva| P3
    N -->|Formulario arbitral y consulta deportiva| P3
    P3 -->|Legajo y resultados autorizados| D
    P3 -->|Legajo, tablas e historial| N
    D1 -->|Partido programado| P3
    D2 -->|Inscripciones del encuentro| P3
    D3 -->|Planillas, resultados y eventos registrados| P3
    P3 -->|Planillas, formulario y eventos actualizados| D3

    D -->|Consulta de habilitación para un partido| P4
    N -->|Sanciones y consulta de habilitación| P4
    P4 -->|Estado y motivos autorizados| D
    P4 -->|Estados, alertas e historial disciplinario| N
    D1 -->|Fecha y parámetros de temporada| P4
    D2 -->|Inscripciones y controles vigentes| P4
    D3 -->|Participaciones y tarjetas| P4
    D4 -->|Sanciones, vigencias y saldos| P4
    P4 -->|Sanciones y fechas de cumplimiento| D4
    D5 -->|Cargos y pagos aplicables a la fecha| P4
    P4 -->|Multas generadas| P5

    T -->|Cargos, movimientos y consultas contables| P5
    D -->|Consulta de deuda de su club| P5
    P5 -->|Saldo autorizado del club| D
    P5 -->|Saldos y comprobantes| T
    D5 -->|Cargos, movimientos y comprobantes registrados| P5
    P5 -->|Cargos y movimientos registrados| D5
```

Los almacenes agrupan las entidades del [modelo conceptual](#modelo-conceptual). Para la consulta de habilitación, el cálculo toma la fecha del partido y aplica la [regla de habilitación](03-ingenieria-de-requisitos.md#regla-de-habilitación).

## Casos de uso

### Diagrama de casos de uso

Las líneas asocian actores y casos de uso. Tesorería y Secretaría son funciones del cuerpo neutral. La [matriz de permisos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) detalla el alcance de cada asociación.

```mermaid
flowchart LR
    CN["«actor» Cuerpo neutral"]
    DE["«actor» Delegado"]
    TA["«actor» Tribunal arbitral"]
    PU["«actor» Perfil de publicación por definir"]

    subgraph DEMO["Demo de gestión de la Liga"]
        U01(["CU-01 · Preparar temporada"])
        U02(["CU-02 · Programar partido"])
        U03(["CU-03 · Inscribir jugador"])
        U04(["CU-04 · Gestionar pase"])
        U05(["CU-05 · Completar legajo"])
        U06(["CU-06 · Consultar habilitación"])
        U07(["CU-07 · Registrar sanción y su cumplimiento"])
        U08(["CU-08 · Registrar cargo o movimiento"])
        U09(["CU-09 · Consultar resultados e historial"])
    end

    subgraph FUTURO["Producto posterior"]
        U10(["CU-10 · Tramitar protesta"])
        U11(["CU-11 · Publicar contenido"])
    end

    CN --- U01
    CN --- U02
    CN --- U03
    CN --- U04
    CN --- U05
    CN --- U06
    CN --- U07
    CN ---|Tesorería| U08
    CN --- U09
    DE --- U03
    DE --- U04
    DE --- U05
    DE --- U06
    DE --- U09
    DE --- U10
    CN ---|Secretaría| U10
    TA --- U10
    PU --- U11
```

### Catálogo de casos de uso

| Caso | Actor principal | Resultado esperado | Requisitos |
| --- | --- | --- | --- |
| CU-01. Preparar temporada | Cuerpo neutral | Temporada con fases, fechas, equipos y parámetros configurados. | RF-01, RF-02 |
| CU-02. Programar partido | Cuerpo neutral | Cruce con jornada, horario y cancha visible para los delegados. El legajo puede registrar la terna. | RF-05 |
| CU-03. Inscribir jugador | Delegado y cuerpo neutral | Inscripción en la lista de buena fe del club, con controles documentales y cargo según los parámetros de ejemplo. | RF-02, RF-03 |
| CU-04. Gestionar pase | Delegado y cuerpo neutral | Solicitud, fecha, inscripciones de origen y destino y cargo vinculado, si corresponde. | RF-04 |
| CU-05. Completar legajo | Delegados de ambos clubes y cuerpo neutral | Dos planillas de jugadores y un formulario arbitral vinculados al mismo encuentro. | RF-06 |
| CU-06. Consultar habilitación | Cuerpo neutral o delegado | Estado del jugador para un partido concreto y motivos visibles según el perfil. | RF-07, RF-10, RF-12 |
| CU-07. Registrar sanción y su cumplimiento | Cuerpo neutral | Sanción vinculada a su origen, con vigencia, fechas cumplidas y saldo. | RF-07 |
| CU-08. Registrar cargo o movimiento | Tesorería, dentro del cuerpo neutral | Cargo identificado y movimiento imputado cuando corresponda. El delegado consulta la deuda de su club. | RF-10, RF-12 |
| CU-09. Consultar resultados e historial | Cuerpo neutral o delegado | Tabla, goleadores y antecedentes internos que se pueden relacionar con el legajo. | RF-08, RF-11, RF-12 |
| CU-10. Tramitar protesta | Delegados, Secretaría y tribunal arbitral | Expediente con presentación, descargo, fallo y sus efectos registrados. | RF-09, RF-10, RF-11 |
| CU-11. Publicar contenido | Perfil de publicación por definir | Noticias, tabla u otros contenidos autorizados accesibles al público. | RF-08, RF-12 |

### CU-03. Inscribir jugador

1. El delegado entra a la lista de buena fe de su club y selecciona la temporada. Busca al jugador por los campos permitidos para reutilizar su ficha si ya existe.
2. Carga el número de lista y el cupo declarado. La inscripción queda asociada al equipo en esa temporada y genera el cargo de ejemplo previsto en la demo.
3. El cuerpo neutral registra los controles y Tesorería registra el pago. La inscripción queda disponible para [consultar la habilitación](#cu-06-consultar-habilitación-para-un-partido).

**Alternativas.** Si el alta no cumple una [condición de inscripción](03-ingenieria-de-requisitos.md#regla-de-habilitación), se informa el motivo y la lista se conserva. Si falta un control posterior, el estado queda visible con el motivo autorizado.

### CU-05. Completar legajo y derivar estadísticas

1. Los delegados registran los firmantes en la planilla de su equipo.
2. El cuerpo neutral registra el formulario arbitral. Cada pieza queda vinculada al mismo [legajo](#legajo-del-partido).
3. La consulta de estadísticas y los avisos de disciplina usan el partido como respaldo, según [RN-07](03-ingenieria-de-requisitos.md#reglas-de-negocio).

**Alternativas.** Si falta una planilla, el legajo señala cuál. Si los datos discrepan, se conserva el origen de cada dato para la revisión. Ver VA-02 y VA-04 en los [escenarios con la Liga](06-validacion-con-el-cliente.md#escenarios-para-revisar).

### CU-06. Consultar habilitación para un partido

1. El usuario selecciona un encuentro pasado o futuro desde el fixture, el legajo o la búsqueda de jugador.
2. El dominio evalúa la [regla de habilitación](03-ingenieria-de-requisitos.md#regla-de-habilitación) para ese encuentro.
3. La vista muestra el estado y los motivos según los [permisos del perfil](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo).

**Alternativas.** Al cambiar la fecha de referencia, se vuelve a consultar con los registros que corresponden al partido seleccionado. Ver VA-01 y VA-03 en los [escenarios con la Liga](06-validacion-con-el-cliente.md#escenarios-para-revisar).

## Modelo conceptual

El diagrama representa las relaciones del dominio de la demo. Participación vincula cada inscripción con la planilla del encuentro y aporta la evidencia de firma. El producto puede ampliar este modelo para custodia de adjuntos, expedientes y publicaciones.

```mermaid
erDiagram
    TEMPORADA ||--o{ TORNEO : organiza
    TORNEO ||--o{ FECHA : agrupa
    FECHA ||--o{ PARTIDO : programa
    CANCHA o|--o{ PARTIDO : recibe
    TEMPORADA ||--o{ EQUIPO_TEMPORADA : admite
    EQUIPO ||--o{ EQUIPO_TEMPORADA : participa
    EQUIPO_TEMPORADA ||--o{ PARTIDO : "actúa de local"
    EQUIPO_TEMPORADA ||--o{ PARTIDO : "actúa de visitante"
    EQUIPO_TEMPORADA ||--o{ INSCRIPCION : registra
    JUGADOR ||--o{ INSCRIPCION : integra
    PARTIDO ||--o{ PLANILLA_PARTIDO : "reúne"
    EQUIPO_TEMPORADA ||--o{ PLANILLA_PARTIDO : presenta
    PLANILLA_PARTIDO ||--o{ PARTICIPACION : acredita
    INSCRIPCION ||--o{ PARTICIPACION : identifica
    PARTIDO ||--o| FORMULARIO_ARBITRAL : "reúne"
    FORMULARIO_ARBITRAL ||--o{ EVENTO_PARTIDO : registra
    INSCRIPCION ||--o{ EVENTO_PARTIDO : protagoniza
    INSCRIPCION ||--o| PASE : "es origen de"
    INSCRIPCION ||--o| PASE : "es destino de"
    JUGADOR o|--o{ SANCION : recibe
    EQUIPO_TEMPORADA o|--o{ SANCION : recibe
    EQUIPO_TEMPORADA o|--o{ CARGO : debe
    INSCRIPCION o|--o{ CARGO : debe
    CARGO o|--o{ MOVIMIENTO : "se cancela con"
    EQUIPO o|--o{ USUARIO : "tiene delegados"
```

| Entidad | Datos y restricciones del modelo |
| --- | --- |
| Temporada | Año, referencia al reglamento, fechas configurables de la lista de buena fe, pases y cierre de inscripciones. Parámetros de montos, tarjetas y multas. |
| Torneo y fecha | Una fase, como primera rueda, segunda rueda o Liguilla, agrupa las jornadas de su temporada. |
| Equipo | Datos permanentes del club, incluidos nombre, escudo, contactos, autoridades y directiva. |
| Equipo en temporada | Posición sorteada, confirmación y estado de participación para esa edición. |
| Cancha | Sede en el catálogo de la Liga. Puede quedar pendiente en un encuentro todavía sin programación firme. |
| Jugador | Identidad e historial propios, independientes de sus inscripciones. Los datos personales previstos son nombre, cédula y fecha de nacimiento por confirmar (C-03). |
| Inscripción | Número y cupo de lista, fecha de inscripción y habilitación registral, fechas de controles, constancia de verificación externa y fecha de efecto de su estado. |
| Pase | Relación entre inscripción de origen y de destino, fecha y referencia al cargo. Se representa el pase registrado. Los estados del trámite se revisan en C-08. |
| Sanción | Destinatario único, jugador o equipo. Registra origen, partido y resolución cuando corresponda, vigencia, fechas totales y cumplidas, saldo y observaciones. |
| Cargo | Obligación de un equipo o inscripción. Guarda concepto, monto en pesos uruguayos y origen, por ejemplo inscripción, pase, confirmación, multa o alta manual. |
| Movimiento | Ingreso o egreso con fecha, importe, responsable, concepto, rubro, subrubro, comprobante y observaciones. Puede indicar el cargo al que se aplica. |
| Usuario | Rol y vínculo con un equipo cuando actúa como delegado. Ver la [matriz de permisos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo). |

### Legajo del partido

| Pieza | Datos y evidencia |
| --- | --- |
| Partido | Temporada, competencia, jornada, local, visitante, fecha, horario programado, cancha y resultado. Los dos equipos pertenecen a la misma temporada y son distintos. |
| Planilla de jugadores | Identificación y horario efectivo del encuentro, casilla de firma por jugador y firmas de técnico, ayudante y delegado. Las notas también mencionan la firma del rival (C-13). La participación se acredita según [RN-04](03-ingenieria-de-requisitos.md#reglas-de-negocio). |
| Formulario arbitral | Terna y sus firmas, firmas de delegados, cancha, inicio y fin efectivos, goles, amonestaciones, expulsiones y observaciones. Las observaciones pueden anunciar una nota posterior. |
| Participación y evento | La participación enlaza a la inscripción del equipo de la planilla. Un evento referencia el formulario arbitral y la inscripción involucrada. |
| Registros vinculados | Fallos o sanciones, documentación de respaldo y evidencia de una corrección del resultado oficial según el alcance de [RF-06, RF-07 y RF-09](03-ingenieria-de-requisitos.md#requisitos-funcionales). |

El legajo puede estar incompleto durante la carga. Se conserva como máximo una planilla por equipo del encuentro y un formulario arbitral. La confirmación de firmas y del procedimiento de corrección queda en C-13.

## Interacción de consulta y carga del legajo

```mermaid
sequenceDiagram
    actor D as Delegado
    participant L as Legajo
    participant P as Permisos
    participant R as Datos de la demo
    participant H as Habilitación

    D->>L: Abre un partido
    L->>P: Comprueba permiso de consulta y club
    alt Consulta permitida
        L->>R: Obtiene legajo y datos vigentes a la fecha del partido
        L->>H: Calcula estado y motivos para el encuentro
        H-->>L: Devuelve resultado de habilitación
        L->>P: Filtra campos y motivos por club
        L-->>D: Muestra legajo y estados autorizados
        D->>L: Envía una planilla de jugadores
        L->>P: Comprueba permiso de edición y club de la planilla
        alt Planilla de su equipo
            L->>R: Guarda los firmantes de la planilla
            L-->>D: Confirma guardado y muestra avisos
        else Edición fuera de su alcance
            L-->>D: Informa que la planilla está fuera de su alcance
        end
    else Consulta fuera de su alcance
        L-->>D: Informa que el partido está fuera de su alcance
    end
```

La secuencia usa los [permisos de la demo](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo). Su aplicación al producto se describe en [diseño técnico y arquitectura](07-diseno-tecnico-y-arquitectura.md#evolución-al-producto).

## Estados e historial

| Registro | Estados o fechas del modelo | Evidencia que se conserva |
| --- | --- | --- |
| Partido | Programado, jugado o suspendido. | Programación y legajo vinculados a la jornada. La validación del cierre y de cambios firmes queda en C-13 y C-27. |
| Inscripción | Activa o con fecha de cese. Fecha de inscripción y de habilitación registral cuando corresponda. | Controles documentales fechados, pase, cargo y movimientos aplicados. La aptitud para un partido se calcula aparte. |
| Sanción | Vigente, cumplida o anulada. | Evento o resolución de origen, vigencia, fechas computadas, saldo y motivo de anulación. |
| Protesta | Trámite futuro desde la recepción hasta la resolución. | Arancel, escrito, evidencia, aviso, descargo y fallo. Estados definitivos y firmeza pendientes en C-20. |

La fecha de efecto permite reconstruir el estado deportivo. La fecha de registro indica cuándo se incorporó o corrigió el dato. La conservación del respaldo sigue [RN-09](03-ingenieria-de-requisitos.md#reglas-de-negocio). [Escenarios de validación](06-validacion-con-el-cliente.md#escenarios-para-revisar)

### Estado de una suspensión deportiva

El recorrido muestra el estado de una suspensión por fechas. Los criterios que determinan qué partidos computan siguen pendientes (C-11 y C-12). La anulación conserva el antecedente según [RN-09](03-ingenieria-de-requisitos.md#reglas-de-negocio).

```mermaid
stateDiagram-v2
    [*] --> Vigente: Se registra la suspensión con fecha de efecto
    Vigente --> Vigente: Computa un partido y queda saldo
    Vigente --> Cumplida: Computa el último partido pendiente
    Vigente --> Anulada: Se registra una anulación autorizada
```

El efecto de corregir una suspensión ya cumplida se revisa con la Liga en [VA-03](06-validacion-con-el-cliente.md#escenarios-para-revisar).
