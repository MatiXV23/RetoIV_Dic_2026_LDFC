# 2. El MVP

[← La liga](01-la-liga.md) · Siguiente: [Historias de usuario →](historias/README.md)

El MVP lo construye un equipo de unos 6 estudiantes en 2 o 3 semanas. Por eso entra **lo mínimo para resolver los problemas de la entrevista**: [PE-5](01-la-liga.md#pe-5) habilitación y [PE-3](01-la-liga.md#pe-3) documentación de los partidos, más lo que hace falta para llevar una temporada en la app.

**41 de 78 historias.** Entran las *imprescindibles* y las *importantes*; las *posteriores* quedan para después.

| Entra | Queda fuera |
|---|---|
| Temporada, fixture y programación | El sitio público y las noticias |
| Equipos, canchas y usuarios | Pases |
| Lista de buena fe y validación de documentos | Protestas |
| Legajo del partido: planillas y formulario arbitral | Auditoría: anular en vez de borrar, quién cargó cada dato |
| Sanciones y habilitación | Lo que solo sirve desde la segunda temporada (arrastrar saldos y sanciones) |
| Pagos: cargos, cobros y estado de cuenta | Controles automáticos de cupos y plazos (se revisan a mano) |
| Tabla y goleadores | Recibos, exportaciones y pago en línea |

> **La demo hace más que el MVP.** En cada pantalla de la [demo](https://matixv23.github.io/RetoIV_Dic_2026_LDFC/Demo/), el botón **MVP** numera sobre la pantalla qué entra, qué queda fuera y qué conviene sumar después.

## Qué entra, por épica

| Épica | Historias del MVP |
|---|---|
| [Temporada y fixture](historias/01-temporada-y-fixture.md) | [HU-01 · Crear la temporada y cargar su formato](historias/01-temporada-y-fixture.md#hu-01) · [HU-02 · Programar y suspender un partido](historias/01-temporada-y-fixture.md#hu-02) · [HU-03 · Consultar el fixture](historias/01-temporada-y-fixture.md#hu-03) · [HU-04 · Elegir la temporada que se consulta](historias/01-temporada-y-fixture.md#hu-04) |
| [Equipos, delegados y usuarios](historias/02-equipos-y-usuarios.md) | [HU-08 · Gestionar los equipos de la temporada](historias/02-equipos-y-usuarios.md#hu-08) · [HU-09 · Administrar los usuarios](historias/02-equipos-y-usuarios.md#hu-09) · [HU-10 · Registrar las canchas](historias/02-equipos-y-usuarios.md#hu-10) |
| [Lista de buena fe e inscripciones](historias/03-lista-de-buena-fe.md) | [HU-12 · Inscribir a un jugador](historias/03-lista-de-buena-fe.md#hu-12) · [HU-13 · Avisar la documentación entregada](historias/03-lista-de-buena-fe.md#hu-13) · [HU-14 · Validar la documentación](historias/03-lista-de-buena-fe.md#hu-14) · [HU-15 · Consultar las listas con la habilitación](historias/03-lista-de-buena-fe.md#hu-15) · [HU-16 · Consultar a los rivales](historias/03-lista-de-buena-fe.md#hu-16) · [HU-17 · Consultar la ficha del jugador](historias/03-lista-de-buena-fe.md#hu-17) |
| [Partidos y legajo](historias/05-partidos-y-legajo.md) | [HU-27 · Consultar el legajo del partido](historias/05-partidos-y-legajo.md#hu-27) · [HU-28 · Cargar la planilla de mi equipo](historias/05-partidos-y-legajo.md#hu-28) · [HU-29 · Cargar el formulario arbitral](historias/05-partidos-y-legajo.md#hu-29) · [HU-30 · Corregir el formulario arbitral](historias/05-partidos-y-legajo.md#hu-30) · [HU-31 · Descargar los formularios en PDF](historias/05-partidos-y-legajo.md#hu-31) · [HU-32 · Consultar lo registrado en mis partidos](historias/05-partidos-y-legajo.md#hu-32) |
| [Disciplina y habilitación](historias/06-disciplina-y-habilitacion.md) | [HU-33 · Confirmar las sanciones sugeridas](historias/06-disciplina-y-habilitacion.md#hu-33) · [HU-34 · Cargar una sanción o un fallo](historias/06-disciplina-y-habilitacion.md#hu-34) · [HU-35 · Descontar las fechas cumplidas](historias/06-disciplina-y-habilitacion.md#hu-35) · [HU-36 · Sancionar a un equipo o a un dirigente](historias/06-disciplina-y-habilitacion.md#hu-36) · [HU-37 · Borrar una sanción cargada por error](historias/06-disciplina-y-habilitacion.md#hu-37) · [HU-38 · Consultar las sanciones de la temporada](historias/06-disciplina-y-habilitacion.md#hu-38) · [HU-39 · Buscar a un jugador](historias/06-disciplina-y-habilitacion.md#hu-39) · [HU-40 · Calcular la habilitación](historias/06-disciplina-y-habilitacion.md#hu-40) · [HU-41 · Ver los no habilitados en el legajo](historias/06-disciplina-y-habilitacion.md#hu-41) · [HU-42 · Reconstruir la habilitación a una fecha](historias/06-disciplina-y-habilitacion.md#hu-42) · [HU-43 · Ver un equipo no habilitado por deuda](historias/06-disciplina-y-habilitacion.md#hu-43) |
| [Resultados y estadísticas](historias/07-resultados-y-estadisticas.md) | [HU-47 · Consultar la tabla de posiciones](historias/07-resultados-y-estadisticas.md#hu-47) · [HU-48 · Consultar los goleadores](historias/07-resultados-y-estadisticas.md#hu-48) |
| [Tesorería](historias/08-tesoreria.md) | [HU-52 · Generar los cargos](historias/08-tesoreria.md#hu-52) · [HU-53 · Registrar un cobro](historias/08-tesoreria.md#hu-53) · [HU-54 · Llevar la caja](historias/08-tesoreria.md#hu-54) · [HU-55 · Cargar el valor de la UM y la UR](historias/08-tesoreria.md#hu-55) · [HU-56 · Borrar un movimiento o un cargo](historias/08-tesoreria.md#hu-56) · [HU-57 · Ver el estado de cuenta de mi equipo](historias/08-tesoreria.md#hu-57) · [HU-58 · Ver el resumen de la liga por rubro](historias/08-tesoreria.md#hu-58) |
| [Datos, administración y publicación](historias/10-datos-y-publicacion.md) | [HU-67 · Iniciar sesión](historias/10-datos-y-publicacion.md#hu-67) · [HU-68 · Usar la app en el celular](historias/10-datos-y-publicacion.md#hu-68) |

[Pases](historias/04-pases.md) y [Protestas y fallos](historias/09-protestas-y-fallos.md) quedan enteras fuera del MVP.

### Simplificaciones acordadas

- Lo cargado por error **se corrige o se borra**. Solo los cargos y los movimientos se anulan (para que la caja cierre).
- No se guarda quién cargó cada dato ni las versiones anteriores.
- En la base, de la documentación solo se guarda si la firma está registrada; la cédula y la foto se revisan a mano.
- Los montos se fijan en cada acción (inscripción, formulario arbitral); la temporada solo propone valores.
- No se suben archivos ni imágenes: todo se carga en formularios.

## Roles y permisos

| Módulo | Cuerpo neutral | Delegado (su equipo) | Delegado (otros equipos) |
|---|---|---|---|
| Temporada y fixture | Gestiona | Consulta | Consulta |
| Lista de buena fe | Gestiona y valida documentos | Inscribe y avisa documentos | Nombre, número, habilitación y sanción |
| Planilla de jugadores | Consulta y corrige | Carga la de su equipo | Consulta quién jugó |
| Formulario arbitral | Carga y corrige | Consulta | Consulta |
| Habilitación y motivos | Todo | Estado y motivos | Solo el estado |
| Sanciones | Gestiona y consulta el historial | Ve la sanción de cada jugador | Ve la sanción de cada jugador |
| Pagos | Gestiona | Estado de cuenta de su equipo y resumen de la liga | — |
| Tabla y goleadores | Consulta | Consulta | Consulta |
| Equipos, canchas y usuarios | Gestiona | — | — |

Un delegado **nunca** ve la cédula, el cupo ni los motivos de un jugador de otro equipo: tampoco en el buscador, el legajo ni las alertas. Los permisos se controlan **en la API**, no solo en la pantalla. [HU-16 · Consultar a los rivales](historias/03-lista-de-buena-fe.md#hu-16)

## Menú

| Cuerpo neutral | Delegado |
|---|---|
| Inicio (el fixture) | Inicio (el fixture) |
| Listas de buena fe | Mi equipo (con sus cuentas) |
| Tabla y goleadores | Rivales |
| Pagos | Tabla y goleadores |
| Sanciones | |
| Temporada | |
| Equipos y canchas | |
| Usuarios | |

Arriba, en todas las pantallas, el **buscador de jugadores**. En el celular, las 4 primeras secciones van en la barra de abajo y el resto en «Más». Capturas de cada una en [Pantallas](08-pantallas.md).

## Requisitos no funcionales

| | Qué se pide |
|---|---|
| **Celular primero** | Cada pantalla funciona a 375 px. Los delegados la usan en la cancha. |
| **Sencilla** | Cualquier dato a 2 o 3 toques del inicio. Sin menús anidados. |
| **Privacidad** | Ley 18.331: la matriz de permisos se aplica en la API, también en búsquedas y alertas. |
| **Rápida** | Toda acción responde en menos de 400 ms; las listas largas tienen búsqueda y filtros. |
| **Historia** | Las temporadas anteriores se consultan pero no se modifican. Respaldos automáticos (fuera del MVP, pero hay que preverlos). |

---

[← La liga](01-la-liga.md) · Siguiente: [Historias de usuario →](historias/README.md)
