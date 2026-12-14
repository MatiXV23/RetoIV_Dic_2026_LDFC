# 6. Modelo del sistema

[← Reglas de negocio](05-reglas-de-negocio.md) · Siguiente: [Datos →](07-datos.md)

## Contexto

```mermaid
flowchart LR
    D["Delegado"] -->|inscripciones, planilla de su equipo, consultas| P0(["App de la liga"])
    P0 -->|fixture, legajo, habilitación, tabla, su estado de cuenta| D
    N["Cuerpo neutral"] -->|temporada, validaciones, formulario arbitral, sanciones, cobros| P0
    P0 -->|legajos, habilitación, alertas, historial, caja| N
```

## Casos de uso

```mermaid
flowchart LR
    CN["Cuerpo neutral"]
    DE["Delegado"]
    TA["Tribunal"]
    PU["Público"]

    subgraph MVP["MVP"]
        U01(["CU-01 Preparar temporada"])
        U02(["CU-02 Programar partido"])
        U03(["CU-03 Inscribir jugador"])
        U05(["CU-05 Completar legajo"])
        U06(["CU-06 Consultar habilitación"])
        U07(["CU-07 Registrar sanción"])
        U08(["CU-08 Registrar cargo o movimiento"])
        U09(["CU-09 Consultar resultados e historial"])
    end

    subgraph DESPUES["Después del MVP"]
        U04(["CU-04 Gestionar pase"])
        U10(["CU-10 Tramitar protesta"])
        U11(["CU-11 Publicar contenido"])
    end

    CN --- U01 & U02 & U03 & U04 & U05 & U06 & U07 & U08 & U09 & U10
    DE --- U03 & U04 & U05 & U06 & U09 & U10
    TA --- U10
    PU --- U11
```

| Caso de uso | Actor | Historias |
|---|---|---|
| <a id="cu-01"></a>**CU-01** Preparar temporada | Cuerpo neutral | [HU-01 · Crear la temporada y cargar su formato](historias/01-temporada-y-fixture.md#hu-01) · [HU-05 · Fijar las fechas clave](historias/01-temporada-y-fixture.md#hu-05) · [HU-08 · Gestionar los equipos de la temporada](historias/02-equipos-y-usuarios.md#hu-08) · [HU-09 · Administrar los usuarios](historias/02-equipos-y-usuarios.md#hu-09) · [HU-11 · Registrar el ingreso de un equipo nuevo](historias/02-equipos-y-usuarios.md#hu-11) · [HU-51 · Armar la Liguilla](historias/07-resultados-y-estadisticas.md#hu-51) · [HU-67 · Iniciar sesión](historias/10-datos-y-publicacion.md#hu-67) · [HU-73 · Asociar la normativa a la temporada](historias/10-datos-y-publicacion.md#hu-73) |
| <a id="cu-02"></a>**CU-02** Programar partido | Cuerpo neutral | [HU-02 · Programar y suspender un partido](historias/01-temporada-y-fixture.md#hu-02) · [HU-03 · Consultar el fixture](historias/01-temporada-y-fixture.md#hu-03) · [HU-06 · Recibir avisos de la programación](historias/01-temporada-y-fixture.md#hu-06) · [HU-07 · Sortear en la app](historias/01-temporada-y-fixture.md#hu-07) · [HU-10 · Registrar las canchas](historias/02-equipos-y-usuarios.md#hu-10) |
| <a id="cu-03"></a>**CU-03** Inscribir jugador | Delegado y cuerpo neutral | [HU-12 · Inscribir a un jugador](historias/03-lista-de-buena-fe.md#hu-12) · [HU-13 · Avisar la documentación entregada](historias/03-lista-de-buena-fe.md#hu-13) · [HU-14 · Validar la documentación](historias/03-lista-de-buena-fe.md#hu-14) · [HU-18 · Controlar cupos, pena externa y plazo](historias/03-lista-de-buena-fe.md#hu-18) · [HU-19 · Marcar a un descartado](historias/03-lista-de-buena-fe.md#hu-19) · [HU-20 · Dar de baja a un jugador](historias/03-lista-de-buena-fe.md#hu-20) · [HU-21 · Emitir el carné](historias/03-lista-de-buena-fe.md#hu-21) · [HU-26 · Consultar la liga oficial](historias/04-pases.md#hu-26) |
| <a id="cu-04"></a>**CU-04** Gestionar pase | Delegado y cuerpo neutral | [HU-22 · Registrar un pase](historias/04-pases.md#hu-22) · [HU-23 · Controlar el período de pases](historias/04-pases.md#hu-23) · [HU-24 · Anular un pase](historias/04-pases.md#hu-24) · [HU-25 · Solicitar un pase](historias/04-pases.md#hu-25) |
| <a id="cu-05"></a>**CU-05** Completar legajo | Delegados y cuerpo neutral | [HU-27 · Consultar el legajo del partido](historias/05-partidos-y-legajo.md#hu-27) · [HU-28 · Cargar la planilla de mi equipo](historias/05-partidos-y-legajo.md#hu-28) · [HU-29 · Cargar el formulario arbitral](historias/05-partidos-y-legajo.md#hu-29) · [HU-30 · Corregir el formulario arbitral](historias/05-partidos-y-legajo.md#hu-30) · [HU-31 · Descargar los formularios en PDF](historias/05-partidos-y-legajo.md#hu-31) · [HU-32 · Consultar lo registrado en mis partidos](historias/05-partidos-y-legajo.md#hu-32) |
| <a id="cu-06"></a>**CU-06** Consultar habilitación | Cuerpo neutral y delegado | [HU-15 · Consultar las listas con la habilitación](historias/03-lista-de-buena-fe.md#hu-15) · [HU-16 · Consultar a los rivales](historias/03-lista-de-buena-fe.md#hu-16) · [HU-39 · Buscar a un jugador](historias/06-disciplina-y-habilitacion.md#hu-39) · [HU-40 · Calcular la habilitación](historias/06-disciplina-y-habilitacion.md#hu-40) · [HU-41 · Ver los no habilitados en el legajo](historias/06-disciplina-y-habilitacion.md#hu-41) · [HU-42 · Reconstruir la habilitación a una fecha](historias/06-disciplina-y-habilitacion.md#hu-42) · [HU-43 · Ver un equipo no habilitado por deuda](historias/06-disciplina-y-habilitacion.md#hu-43) · [HU-45 · Ver quiénes están en capilla](historias/06-disciplina-y-habilitacion.md#hu-45) · [HU-46 · Recibir avisos de no habilitación](historias/06-disciplina-y-habilitacion.md#hu-46) |
| <a id="cu-07"></a>**CU-07** Registrar sanción | Cuerpo neutral | [HU-33 · Confirmar las sanciones sugeridas](historias/06-disciplina-y-habilitacion.md#hu-33) · [HU-34 · Cargar una sanción o un fallo](historias/06-disciplina-y-habilitacion.md#hu-34) · [HU-35 · Descontar las fechas cumplidas](historias/06-disciplina-y-habilitacion.md#hu-35) · [HU-36 · Sancionar a un equipo o a un dirigente](historias/06-disciplina-y-habilitacion.md#hu-36) · [HU-37 · Borrar una sanción cargada por error](historias/06-disciplina-y-habilitacion.md#hu-37) · [HU-38 · Consultar las sanciones de la temporada](historias/06-disciplina-y-habilitacion.md#hu-38) · [HU-44 · Arrastrar la suspensión](historias/06-disciplina-y-habilitacion.md#hu-44) |
| <a id="cu-08"></a>**CU-08** Registrar cargo o movimiento | Cuerpo neutral (tesorero) | [HU-52 · Generar los cargos](historias/08-tesoreria.md#hu-52) · [HU-53 · Registrar un cobro](historias/08-tesoreria.md#hu-53) · [HU-54 · Llevar la caja](historias/08-tesoreria.md#hu-54) · [HU-55 · Cargar el valor de la UM y la UR](historias/08-tesoreria.md#hu-55) · [HU-56 · Borrar un movimiento o un cargo](historias/08-tesoreria.md#hu-56) · [HU-57 · Ver el estado de cuenta de mi equipo](historias/08-tesoreria.md#hu-57) · [HU-58 · Ver el resumen de la liga por rubro](historias/08-tesoreria.md#hu-58) · [HU-59 · Emitir recibos numerados](historias/08-tesoreria.md#hu-59) · [HU-60 · Exportar el balance anual](historias/08-tesoreria.md#hu-60) · [HU-61 · Pagar en línea](historias/08-tesoreria.md#hu-61) |
| <a id="cu-09"></a>**CU-09** Consultar resultados e historial | Cuerpo neutral y delegado | [HU-04 · Elegir la temporada que se consulta](historias/01-temporada-y-fixture.md#hu-04) · [HU-17 · Consultar la ficha del jugador](historias/03-lista-de-buena-fe.md#hu-17) · [HU-47 · Consultar la tabla de posiciones](historias/07-resultados-y-estadisticas.md#hu-47) · [HU-48 · Consultar los goleadores](historias/07-resultados-y-estadisticas.md#hu-48) · [HU-49 · Aplicar los desempates](historias/07-resultados-y-estadisticas.md#hu-49) · [HU-50 · Consultar el fair play](historias/07-resultados-y-estadisticas.md#hu-50) · [HU-70 · Auditar los cambios](historias/10-datos-y-publicacion.md#hu-70) · [HU-71 · Consultar el estatuto y el reglamento](historias/10-datos-y-publicacion.md#hu-71) · [HU-72 · Importar las planillas anteriores](historias/10-datos-y-publicacion.md#hu-72) · [HU-74 · Exportar los datos](historias/10-datos-y-publicacion.md#hu-74) |
| <a id="cu-10"></a>**CU-10** Tramitar protesta | Delegados, secretaría y Tribunal | [HU-62 · Registrar una protesta](historias/09-protestas-y-fallos.md#hu-62) · [HU-63 · Cobrar y devolver el derecho de protesta](historias/09-protestas-y-fallos.md#hu-63) · [HU-64 · Controlar los plazos de la protesta](historias/09-protestas-y-fallos.md#hu-64) · [HU-65 · Aplicar el fallo al resultado](historias/09-protestas-y-fallos.md#hu-65) · [HU-66 · Presentar la protesta desde la app](historias/09-protestas-y-fallos.md#hu-66) |
| <a id="cu-11"></a>**CU-11** Publicar contenido | Cuerpo neutral | [HU-75 · Ver el fixture y los resultados sin entrar](historias/10-datos-y-publicacion.md#hu-75) · [HU-76 · Ver la tabla y los goleadores sin entrar](historias/10-datos-y-publicacion.md#hu-76) · [HU-77 · Publicar noticias](historias/10-datos-y-publicacion.md#hu-77) · [HU-78 · Ver la ficha de cada club](historias/10-datos-y-publicacion.md#hu-78) |

## Procesos

Cada diagrama sigue un proceso de la liga completo, incluso lo que pasa fuera de la app. Separa en carriles quién hace cada paso. Debajo de cada uno, las historias y los flujos de la app que lo cubren.

### Partido

Desde la programación hasta la tabla y las sanciones.

[![Diagrama del proceso de un partido](diagramas/flujo-partido.svg)](diagramas/flujo-partido.svg)

**Historias:** [HU-02](historias/01-temporada-y-fixture.md#hu-02) · [HU-27](historias/05-partidos-y-legajo.md#hu-27) · [HU-28](historias/05-partidos-y-legajo.md#hu-28) · [HU-29](historias/05-partidos-y-legajo.md#hu-29) · [HU-30](historias/05-partidos-y-legajo.md#hu-30) · [HU-33](historias/06-disciplina-y-habilitacion.md#hu-33) · [HU-47](historias/07-resultados-y-estadisticas.md#hu-47) · **Flujos:** [F-06](flujos/f-06-programar.md) · [F-07](flujos/f-07-preparar-partido.md) · [F-08](flujos/f-08-planilla.md) · [F-09](flujos/f-09-formulario-arbitral.md)

### Habilitación de un jugador

Revisa todas las condiciones a la fecha del partido y junta los motivos.

[![Diagrama del proceso de habilitación](diagramas/flujo-habilitacion.svg)](diagramas/flujo-habilitacion.svg)

**Historias:** [HU-39](historias/06-disciplina-y-habilitacion.md#hu-39) · [HU-40](historias/06-disciplina-y-habilitacion.md#hu-40) · [HU-41](historias/06-disciplina-y-habilitacion.md#hu-41) · [HU-42](historias/06-disciplina-y-habilitacion.md#hu-42) · [HU-43](historias/06-disciplina-y-habilitacion.md#hu-43) · **Flujos:** [F-02](flujos/f-02-puede-jugar.md) · [S-01](flujos/s-01-habilitacion.md) · [Regla](05-reglas-de-negocio.md#habilitación)

### Sanción

Desde que se genera hasta que se cumple o se anula.

[![Diagrama del proceso de una sanción](diagramas/flujo-sancion.svg)](diagramas/flujo-sancion.svg)

**Historias:** [HU-33](historias/06-disciplina-y-habilitacion.md#hu-33) · [HU-34](historias/06-disciplina-y-habilitacion.md#hu-34) · [HU-35](historias/06-disciplina-y-habilitacion.md#hu-35) · [HU-36](historias/06-disciplina-y-habilitacion.md#hu-36) · [HU-37](historias/06-disciplina-y-habilitacion.md#hu-37) · **Flujos:** [F-10](flujos/f-10-sancionar.md) · [S-06](flujos/s-06-revisar-sanciones.md) · [S-08](flujos/s-08-descontar-fechas.md) · [S-09](flujos/s-09-fallo-tribunal.md)

### Inscripción

Desde la cédula hasta la habilitación. El jugador queda inscripto aunque falte la documentación o el pago, pero no habilitado.

[![Diagrama del proceso de inscripción](diagramas/flujo-inscripcion.svg)](diagramas/flujo-inscripcion.svg)

**Historias:** [HU-12](historias/03-lista-de-buena-fe.md#hu-12) · [HU-13](historias/03-lista-de-buena-fe.md#hu-13) · [HU-14](historias/03-lista-de-buena-fe.md#hu-14) · [HU-52](historias/08-tesoreria.md#hu-52) · **Flujos:** [F-03](flujos/f-03-inscribir.md) · [F-04](flujos/f-04-documentacion.md) · [S-03](flujos/s-03-validar-inscripcion.md)

### Cobros y deudas

Cómo un cargo se vuelve deuda y cómo se salda, con pagos parciales.

[![Diagrama del proceso de cobros y deudas](diagramas/flujo-cobros.svg)](diagramas/flujo-cobros.svg)

**Historias:** [HU-52](historias/08-tesoreria.md#hu-52) · [HU-53](historias/08-tesoreria.md#hu-53) · [HU-54](historias/08-tesoreria.md#hu-54) · [HU-55](historias/08-tesoreria.md#hu-55) · [HU-43](historias/06-disciplina-y-habilitacion.md#hu-43) · **Flujos:** [F-11](flujos/f-11-caja.md) · [S-04](flujos/s-04-generar-cargo.md) · [S-10](flujos/s-10-cobrar-cargo.md)

### Resultados e historial

Las consultas que se apoyan en lo cargado en cada partido. Una temporada anterior es solo de consulta.

[![Diagrama del proceso de resultados e historial](diagramas/flujo-historial.svg)](diagramas/flujo-historial.svg)

**Historias:** [HU-47](historias/07-resultados-y-estadisticas.md#hu-47) · [HU-48](historias/07-resultados-y-estadisticas.md#hu-48) · [HU-04](historias/01-temporada-y-fixture.md#hu-04) · [HU-17](historias/03-lista-de-buena-fe.md#hu-17) · **Flujos:** [F-15](flujos/f-15-tabla.md) · [S-12](flujos/s-12-temporada-en-vista.md)

### Preparar la temporada

Equipos, ruedas, fechas y partidos. Los cruces se sortean fuera de la app y se cargan a mano.

[![Diagrama del proceso de preparar la temporada](diagramas/flujo-temporada.svg)](diagramas/flujo-temporada.svg)

**Historias:** [HU-01](historias/01-temporada-y-fixture.md#hu-01) · [HU-08](historias/02-equipos-y-usuarios.md#hu-08) · [HU-10](historias/02-equipos-y-usuarios.md#hu-10) · [HU-09](historias/02-equipos-y-usuarios.md#hu-09) · **Flujos:** [F-13](flujos/f-13-temporada.md) · [F-14](flujos/f-14-equipos-usuarios.md)

### Fuera del MVP

| Proceso | Historias | Flujos |
|---|---|---|
| [Pase](diagramas/flujo-pase.svg) | [HU-22](historias/04-pases.md#hu-22) · [HU-23](historias/04-pases.md#hu-23) · [HU-24](historias/04-pases.md#hu-24) · [HU-25](historias/04-pases.md#hu-25) | [F-18](flujos/f-18-pase.md) |
| [Protesta](diagramas/flujo-protesta.svg) (sigue el estatuto, art. 39 a 41 y 73 a 75) | [HU-62](historias/09-protestas-y-fallos.md#hu-62) · [HU-63](historias/09-protestas-y-fallos.md#hu-63) · [HU-64](historias/09-protestas-y-fallos.md#hu-64) · [HU-65](historias/09-protestas-y-fallos.md#hu-65) · [HU-66](historias/09-protestas-y-fallos.md#hu-66) | — |
| [Sitio público](diagramas/flujo-publico.svg) | [HU-75](historias/10-datos-y-publicacion.md#hu-75) · [HU-76](historias/10-datos-y-publicacion.md#hu-76) · [HU-77](historias/10-datos-y-publicacion.md#hu-77) | [F-16](flujos/f-16-sitio-publico.md) · [F-17](flujos/f-17-noticias.md) |

---

[← Reglas de negocio](05-reglas-de-negocio.md) · Siguiente: [Datos →](07-datos.md)
