# 3. Historias de usuario

[← El MVP](../02-mvp.md) · Siguiente: [Flujos de la app →](../flujos/README.md)

78 historias en 10 épicas. Cada una tiene su prioridad, si entra en el MVP, sus criterios de aceptación (*Dado / Cuando / Entonces*) y enlaces al flujo que la recorre en la app y a lo que falta confirmar con la liga. También están en [PDF](historias-de-usuario.pdf), con el formato del backlog.

| Prioridad | Qué significa | MVP |
|---|---|---|
| **Imprescindible** | Sin esto no se resuelven la habilitación ni el legajo del partido, o quedan expuestos datos personales. | Sí |
| **Importante** | Hace falta para llevar la temporada en la app o resuelve otro problema de la entrevista. | Sí |
| **Posterior** | Completa o amplía; mientras tanto hay una forma manual aceptable. | No |

## Épicas

| Épica | Historias | En el MVP |
|---|---|---|
| [Temporada y fixture](01-temporada-y-fixture.md) | 7 | 4 |
| [Equipos, delegados y usuarios](02-equipos-y-usuarios.md) | 4 | 3 |
| [Lista de buena fe e inscripciones](03-lista-de-buena-fe.md) | 10 | 6 |
| [Pases](04-pases.md) | 5 | 0 |
| [Partidos y legajo](05-partidos-y-legajo.md) | 6 | 6 |
| [Disciplina y habilitación](06-disciplina-y-habilitacion.md) | 14 | 11 |
| [Resultados y estadísticas](07-resultados-y-estadisticas.md) | 5 | 2 |
| [Tesorería](08-tesoreria.md) | 10 | 7 |
| [Protestas y fallos](09-protestas-y-fallos.md) | 5 | 0 |
| [Datos, administración y publicación](10-datos-y-publicacion.md) | 12 | 2 |
| **Total** | **78** | **41** |

## Todas las historias

El *código en la demo* (por ejemplo `LBF-01`) es el que muestra el botón **MVP** de la demo.

### [Temporada y fixture](01-temporada-y-fixture.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="fix-01"></a>[HU-01 · Crear la temporada y cargar su formato](01-temporada-y-fixture.md#hu-01) | Importante | ✅ |
| <a id="fix-02"></a>[HU-02 · Programar y suspender un partido](01-temporada-y-fixture.md#hu-02) | Importante | ✅ |
| <a id="fix-03"></a>[HU-03 · Consultar el fixture](01-temporada-y-fixture.md#hu-03) | Importante | ✅ |
| <a id="fix-05"></a>[HU-04 · Elegir la temporada que se consulta](01-temporada-y-fixture.md#hu-04) | Importante | ✅ |
| <a id="fix-04"></a>[HU-05 · Fijar las fechas clave](01-temporada-y-fixture.md#hu-05) | Posterior | — |
| <a id="fix-06"></a>[HU-06 · Recibir avisos de la programación](01-temporada-y-fixture.md#hu-06) | Posterior | — |
| <a id="fix-07"></a>[HU-07 · Sortear en la app](01-temporada-y-fixture.md#hu-07) | Posterior | — |

### [Equipos, delegados y usuarios](02-equipos-y-usuarios.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="equ-01"></a>[HU-08 · Gestionar los equipos de la temporada](02-equipos-y-usuarios.md#hu-08) | Importante | ✅ |
| <a id="acc-04"></a>[HU-09 · Administrar los usuarios](02-equipos-y-usuarios.md#hu-09) | Importante | ✅ |
| <a id="equ-02"></a>[HU-10 · Registrar las canchas](02-equipos-y-usuarios.md#hu-10) | Importante | ✅ |
| <a id="equ-03"></a>[HU-11 · Registrar el ingreso de un equipo nuevo](02-equipos-y-usuarios.md#hu-11) | Posterior | — |

### [Lista de buena fe e inscripciones](03-lista-de-buena-fe.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="lbf-01"></a>[HU-12 · Inscribir a un jugador](03-lista-de-buena-fe.md#hu-12) | Imprescindible | ✅ |
| <a id="lbf-03"></a>[HU-13 · Avisar la documentación entregada](03-lista-de-buena-fe.md#hu-13) | Importante | ✅ |
| <a id="lbf-04"></a>[HU-14 · Validar la documentación](03-lista-de-buena-fe.md#hu-14) | Importante | ✅ |
| <a id="lbf-05"></a>[HU-15 · Consultar las listas con la habilitación](03-lista-de-buena-fe.md#hu-15) | Imprescindible | ✅ |
| <a id="acc-02"></a>[HU-16 · Consultar a los rivales](03-lista-de-buena-fe.md#hu-16) | Imprescindible | ✅ |
| <a id="his-02"></a>[HU-17 · Consultar la ficha del jugador](03-lista-de-buena-fe.md#hu-17) | Importante | ✅ |
| <a id="lbf-02"></a>[HU-18 · Controlar cupos, pena externa y plazo](03-lista-de-buena-fe.md#hu-18) | Posterior | — |
| <a id="lbf-06"></a>[HU-19 · Marcar a un descartado](03-lista-de-buena-fe.md#hu-19) | Posterior | — |
| <a id="lbf-07"></a>[HU-20 · Dar de baja a un jugador](03-lista-de-buena-fe.md#hu-20) | Posterior | — |
| <a id="lbf-08"></a>[HU-21 · Emitir el carné](03-lista-de-buena-fe.md#hu-21) | Posterior | — |

### [Pases](04-pases.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="pas-01"></a>[HU-22 · Registrar un pase](04-pases.md#hu-22) | Posterior | — |
| <a id="pas-02"></a>[HU-23 · Controlar el período de pases](04-pases.md#hu-23) | Posterior | — |
| <a id="pas-03"></a>[HU-24 · Anular un pase](04-pases.md#hu-24) | Posterior | — |
| <a id="pas-04"></a>[HU-25 · Solicitar un pase](04-pases.md#hu-25) | Posterior | — |
| <a id="pas-05"></a>[HU-26 · Consultar la liga oficial](04-pases.md#hu-26) | Posterior | — |

### [Partidos y legajo](05-partidos-y-legajo.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="leg-01"></a>[HU-27 · Consultar el legajo del partido](05-partidos-y-legajo.md#hu-27) | Imprescindible | ✅ |
| <a id="leg-02"></a>[HU-28 · Cargar la planilla de mi equipo](05-partidos-y-legajo.md#hu-28) | Imprescindible | ✅ |
| <a id="leg-03"></a>[HU-29 · Cargar el formulario arbitral](05-partidos-y-legajo.md#hu-29) | Imprescindible | ✅ |
| <a id="leg-04"></a>[HU-30 · Corregir el formulario arbitral](05-partidos-y-legajo.md#hu-30) | Importante | ✅ |
| <a id="leg-05"></a>[HU-31 · Descargar los formularios en PDF](05-partidos-y-legajo.md#hu-31) | Importante | ✅ |
| <a id="leg-06"></a>[HU-32 · Consultar lo registrado en mis partidos](05-partidos-y-legajo.md#hu-32) | Importante | ✅ |

### [Disciplina y habilitación](06-disciplina-y-habilitacion.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="san-01"></a>[HU-33 · Confirmar las sanciones sugeridas](06-disciplina-y-habilitacion.md#hu-33) | Imprescindible | ✅ |
| <a id="san-02"></a>[HU-34 · Cargar una sanción o un fallo](06-disciplina-y-habilitacion.md#hu-34) | Imprescindible | ✅ |
| <a id="san-03"></a>[HU-35 · Descontar las fechas cumplidas](06-disciplina-y-habilitacion.md#hu-35) | Imprescindible | ✅ |
| <a id="san-05"></a>[HU-36 · Sancionar a un equipo o a un dirigente](06-disciplina-y-habilitacion.md#hu-36) | Importante | ✅ |
| <a id="san-06"></a>[HU-37 · Borrar una sanción cargada por error](06-disciplina-y-habilitacion.md#hu-37) | Importante | ✅ |
| <a id="san-07"></a>[HU-38 · Consultar las sanciones de la temporada](06-disciplina-y-habilitacion.md#hu-38) | Importante | ✅ |
| <a id="hab-01"></a>[HU-39 · Buscar a un jugador](06-disciplina-y-habilitacion.md#hu-39) | Importante | ✅ |
| <a id="hab-02"></a>[HU-40 · Calcular la habilitación](06-disciplina-y-habilitacion.md#hu-40) | Imprescindible | ✅ |
| <a id="hab-03"></a>[HU-41 · Ver los no habilitados en el legajo](06-disciplina-y-habilitacion.md#hu-41) | Imprescindible | ✅ |
| <a id="hab-04"></a>[HU-42 · Reconstruir la habilitación a una fecha](06-disciplina-y-habilitacion.md#hu-42) | Imprescindible | ✅ |
| <a id="hab-05"></a>[HU-43 · Ver un equipo no habilitado por deuda](06-disciplina-y-habilitacion.md#hu-43) | Importante | ✅ |
| <a id="san-04"></a>[HU-44 · Arrastrar la suspensión](06-disciplina-y-habilitacion.md#hu-44) | Posterior | — |
| <a id="hab-06"></a>[HU-45 · Ver quiénes están en capilla](06-disciplina-y-habilitacion.md#hu-45) | Posterior | — |
| <a id="hab-07"></a>[HU-46 · Recibir avisos de no habilitación](06-disciplina-y-habilitacion.md#hu-46) | Posterior | — |

### [Resultados y estadísticas](07-resultados-y-estadisticas.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="tab-01"></a>[HU-47 · Consultar la tabla de posiciones](07-resultados-y-estadisticas.md#hu-47) | Importante | ✅ |
| <a id="tab-02"></a>[HU-48 · Consultar los goleadores](07-resultados-y-estadisticas.md#hu-48) | Importante | ✅ |
| <a id="tab-03"></a>[HU-49 · Aplicar los desempates](07-resultados-y-estadisticas.md#hu-49) | Posterior | — |
| <a id="tab-04"></a>[HU-50 · Consultar el fair play](07-resultados-y-estadisticas.md#hu-50) | Posterior | — |
| <a id="tab-05"></a>[HU-51 · Armar la Liguilla](07-resultados-y-estadisticas.md#hu-51) | Posterior | — |

### [Tesorería](08-tesoreria.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="pag-01"></a>[HU-52 · Generar los cargos](08-tesoreria.md#hu-52) | Imprescindible | ✅ |
| <a id="pag-02"></a>[HU-53 · Registrar un cobro](08-tesoreria.md#hu-53) | Imprescindible | ✅ |
| <a id="pag-03"></a>[HU-54 · Llevar la caja](08-tesoreria.md#hu-54) | Importante | ✅ |
| <a id="pag-04"></a>[HU-55 · Cargar el valor de la UM y la UR](08-tesoreria.md#hu-55) | Importante | ✅ |
| <a id="pag-05"></a>[HU-56 · Borrar un movimiento o un cargo](08-tesoreria.md#hu-56) | Importante | ✅ |
| <a id="pag-06"></a>[HU-57 · Ver el estado de cuenta de mi equipo](08-tesoreria.md#hu-57) | Importante | ✅ |
| <a id="pag-07"></a>[HU-58 · Ver el resumen de la liga por rubro](08-tesoreria.md#hu-58) | Importante | ✅ |
| <a id="pag-08"></a>[HU-59 · Emitir recibos numerados](08-tesoreria.md#hu-59) | Posterior | — |
| <a id="pag-09"></a>[HU-60 · Exportar el balance anual](08-tesoreria.md#hu-60) | Posterior | — |
| <a id="pag-10"></a>[HU-61 · Pagar en línea](08-tesoreria.md#hu-61) | Posterior | — |

### [Protestas y fallos](09-protestas-y-fallos.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="pro-01"></a>[HU-62 · Registrar una protesta](09-protestas-y-fallos.md#hu-62) | Posterior | — |
| <a id="pro-02"></a>[HU-63 · Cobrar y devolver el derecho de protesta](09-protestas-y-fallos.md#hu-63) | Posterior | — |
| <a id="pro-03"></a>[HU-64 · Controlar los plazos de la protesta](09-protestas-y-fallos.md#hu-64) | Posterior | — |
| <a id="pro-04"></a>[HU-65 · Aplicar el fallo al resultado](09-protestas-y-fallos.md#hu-65) | Posterior | — |
| <a id="pro-05"></a>[HU-66 · Presentar la protesta desde la app](09-protestas-y-fallos.md#hu-66) | Posterior | — |

### [Datos, administración y publicación](10-datos-y-publicacion.md)

| Historia | Prioridad | MVP |
|---|---|---|
| <a id="acc-01"></a>[HU-67 · Iniciar sesión](10-datos-y-publicacion.md#hu-67) | Imprescindible | ✅ |
| <a id="acc-06"></a>[HU-68 · Usar la app en el celular](10-datos-y-publicacion.md#hu-68) | Importante | ✅ |
| <a id="acc-05"></a>[HU-69 · Respaldar los datos](10-datos-y-publicacion.md#hu-69) | Posterior | — |
| <a id="his-01"></a>[HU-70 · Auditar los cambios](10-datos-y-publicacion.md#hu-70) | Posterior | — |
| <a id="his-03"></a>[HU-71 · Consultar el estatuto y el reglamento](10-datos-y-publicacion.md#hu-71) | Posterior | — |
| <a id="his-04"></a>[HU-72 · Importar las planillas anteriores](10-datos-y-publicacion.md#hu-72) | Posterior | — |
| <a id="his-05"></a>[HU-73 · Asociar la normativa a la temporada](10-datos-y-publicacion.md#hu-73) | Posterior | — |
| <a id="his-06"></a>[HU-74 · Exportar los datos](10-datos-y-publicacion.md#hu-74) | Posterior | — |
| <a id="pub-01"></a>[HU-75 · Ver el fixture y los resultados sin entrar](10-datos-y-publicacion.md#hu-75) | Posterior | — |
| <a id="pub-02"></a>[HU-76 · Ver la tabla y los goleadores sin entrar](10-datos-y-publicacion.md#hu-76) | Posterior | — |
| <a id="pub-03"></a>[HU-77 · Publicar noticias](10-datos-y-publicacion.md#hu-77) | Posterior | — |
| <a id="pub-04"></a>[HU-78 · Ver la ficha de cada club](10-datos-y-publicacion.md#hu-78) | Posterior | — |

---

[← El MVP](../02-mvp.md) · Siguiente: [Flujos de la app →](../flujos/README.md)
