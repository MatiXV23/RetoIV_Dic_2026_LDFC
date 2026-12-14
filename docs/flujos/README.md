# 4. Flujos de la app

[← Historias de usuario](../historias/README.md) · Siguiente: [Reglas de negocio →](../05-reglas-de-negocio.md)

Qué hace cada persona en la app, paso a paso, tal como funciona la demo. Los **flujos principales** son tareas completas; los **subflujos** son partes que se repiten o que tienen reglas propias. Cada flujo tiene su diagrama, las historias que cubre y una captura de la demo.

## Cómo leer los diagramas

- **Carriles:** quién hace el paso: el cuerpo neutral, el delegado, quien entra sin sesión o el **sistema** (carril lila).
- **Paso:** un rectángulo. Con borde azul, lo hace la app sola.
- **Decisión:** un rombo, con sus salidas rotuladas.
- **Subflujo:** un rectángulo con dos barras a los costados; tiene su propio diagrama.
- **Fuera del MVP:** borde punteado y fondo durazno. Está en la demo, pero el MVP sale sin eso.

## Flujos principales

| Flujo | Quién | MVP | Historias |
|---|---|---|---|
| [F-01 · Entrar y moverse por la app](f-01-entrar.md) | Cualquiera | Sí | [HU-67](../historias/10-datos-y-publicacion.md#hu-67), [HU-68](../historias/10-datos-y-publicacion.md#hu-68) |
| [F-02 · Saber si un jugador puede jugar](f-02-puede-jugar.md) | Cuerpo neutral y delegado | Sí | [HU-39](../historias/06-disciplina-y-habilitacion.md#hu-39), [HU-40](../historias/06-disciplina-y-habilitacion.md#hu-40), [HU-42](../historias/06-disciplina-y-habilitacion.md#hu-42), [HU-17](../historias/03-lista-de-buena-fe.md#hu-17) |
| [F-03 · Inscribir un jugador](f-03-inscribir.md) | Delegado (su equipo) y cuerpo neutral | En parte | [HU-12](../historias/03-lista-de-buena-fe.md#hu-12), [HU-18](../historias/03-lista-de-buena-fe.md#hu-18), [HU-52](../historias/08-tesoreria.md#hu-52) |
| [F-04 · Presentar y validar la documentación](f-04-documentacion.md) | Delegado presenta, cuerpo neutral valida | En parte | [HU-13](../historias/03-lista-de-buena-fe.md#hu-13), [HU-14](../historias/03-lista-de-buena-fe.md#hu-14), [HU-19](../historias/03-lista-de-buena-fe.md#hu-19) |
| [F-05 · Revisar las listas de buena fe](f-05-listas.md) | Cuerpo neutral y delegado | En parte | [HU-15](../historias/03-lista-de-buena-fe.md#hu-15), [HU-16](../historias/03-lista-de-buena-fe.md#hu-16), [HU-20](../historias/03-lista-de-buena-fe.md#hu-20) |
| [F-06 · Programar o suspender un partido](f-06-programar.md) | Cuerpo neutral | Sí | [HU-02](../historias/01-temporada-y-fixture.md#hu-02), [HU-03](../historias/01-temporada-y-fixture.md#hu-03) |
| [F-07 · Preparar un partido](f-07-preparar-partido.md) | Cuerpo neutral y delegado | Sí | [HU-27](../historias/05-partidos-y-legajo.md#hu-27), [HU-31](../historias/05-partidos-y-legajo.md#hu-31), [HU-41](../historias/06-disciplina-y-habilitacion.md#hu-41), [HU-43](../historias/06-disciplina-y-habilitacion.md#hu-43) |
| [F-08 · Cargar la planilla de jugadores](f-08-planilla.md) | Delegado (su equipo) y cuerpo neutral (los dos) | Sí | [HU-28](../historias/05-partidos-y-legajo.md#hu-28), [HU-32](../historias/05-partidos-y-legajo.md#hu-32) |
| [F-09 · Cargar el formulario arbitral](f-09-formulario-arbitral.md) | Cuerpo neutral | Sí | [HU-29](../historias/05-partidos-y-legajo.md#hu-29), [HU-30](../historias/05-partidos-y-legajo.md#hu-30), [HU-33](../historias/06-disciplina-y-habilitacion.md#hu-33), [HU-47](../historias/07-resultados-y-estadisticas.md#hu-47), [HU-48](../historias/07-resultados-y-estadisticas.md#hu-48) |
| [F-10 · Sancionar](f-10-sancionar.md) | Cuerpo neutral | Sí | [HU-34](../historias/06-disciplina-y-habilitacion.md#hu-34), [HU-35](../historias/06-disciplina-y-habilitacion.md#hu-35), [HU-36](../historias/06-disciplina-y-habilitacion.md#hu-36), [HU-37](../historias/06-disciplina-y-habilitacion.md#hu-37), [HU-38](../historias/06-disciplina-y-habilitacion.md#hu-38) |
| [F-11 · Llevar la caja](f-11-caja.md) | Cuerpo neutral | Sí | [HU-52](../historias/08-tesoreria.md#hu-52), [HU-53](../historias/08-tesoreria.md#hu-53), [HU-54](../historias/08-tesoreria.md#hu-54), [HU-55](../historias/08-tesoreria.md#hu-55), [HU-56](../historias/08-tesoreria.md#hu-56) |
| [F-12 · Consultar las cuentas del equipo](f-12-cuentas.md) | Delegado | Sí | [HU-57](../historias/08-tesoreria.md#hu-57), [HU-58](../historias/08-tesoreria.md#hu-58) |
| [F-13 · Armar la temporada](f-13-temporada.md) | Cuerpo neutral | En parte | [HU-01](../historias/01-temporada-y-fixture.md#hu-01), [HU-05](../historias/01-temporada-y-fixture.md#hu-05), [HU-04](../historias/01-temporada-y-fixture.md#hu-04), [HU-55](../historias/08-tesoreria.md#hu-55) |
| [F-14 · Gestionar equipos, canchas y usuarios](f-14-equipos-usuarios.md) | Cuerpo neutral | En parte | [HU-08](../historias/02-equipos-y-usuarios.md#hu-08), [HU-10](../historias/02-equipos-y-usuarios.md#hu-10), [HU-11](../historias/02-equipos-y-usuarios.md#hu-11), [HU-09](../historias/02-equipos-y-usuarios.md#hu-09) |
| [F-15 · Consultar la tabla y los goleadores](f-15-tabla.md) | Cualquiera | En parte | [HU-47](../historias/07-resultados-y-estadisticas.md#hu-47), [HU-48](../historias/07-resultados-y-estadisticas.md#hu-48), [HU-49](../historias/07-resultados-y-estadisticas.md#hu-49), [HU-50](../historias/07-resultados-y-estadisticas.md#hu-50), [HU-76](../historias/10-datos-y-publicacion.md#hu-76) |
| [F-16 · Seguir la liga sin entrar](f-16-sitio-publico.md) | Hincha (sin sesión) | No | [HU-75](../historias/10-datos-y-publicacion.md#hu-75), [HU-76](../historias/10-datos-y-publicacion.md#hu-76) |
| [F-17 · Leer y publicar noticias](f-17-noticias.md) | Cualquiera lee; el cuerpo neutral publica | No | [HU-77](../historias/10-datos-y-publicacion.md#hu-77) |
| [F-18 · Registrar un pase](f-18-pase.md) | Cuerpo neutral y delegado | No | [HU-22](../historias/04-pases.md#hu-22), [HU-23](../historias/04-pases.md#hu-23), [HU-24](../historias/04-pases.md#hu-24), [HU-25](../historias/04-pases.md#hu-25) |
| [F-19 · Consultar el estatuto y el reglamento](f-19-documentos.md) | Cuerpo neutral y delegado | No | [HU-71](../historias/10-datos-y-publicacion.md#hu-71) |

## Subflujos

| Flujo | Quién | MVP | Historias |
|---|---|---|---|
| [S-01 · Calcular la habilitación](s-01-habilitacion.md) | Sistema | Sí | [HU-40](../historias/06-disciplina-y-habilitacion.md#hu-40), [HU-42](../historias/06-disciplina-y-habilitacion.md#hu-42), [HU-43](../historias/06-disciplina-y-habilitacion.md#hu-43), [HU-35](../historias/06-disciplina-y-habilitacion.md#hu-35) |
| [S-02 · Mostrar a cada rol lo que puede ver](s-02-que-ve-cada-rol.md) | Sistema | Sí | [HU-16](../historias/03-lista-de-buena-fe.md#hu-16), [HU-39](../historias/06-disciplina-y-habilitacion.md#hu-39) |
| [S-03 · Validar una inscripción](s-03-validar-inscripcion.md) | Sistema | En parte | [HU-12](../historias/03-lista-de-buena-fe.md#hu-12), [HU-18](../historias/03-lista-de-buena-fe.md#hu-18) |
| [S-04 · Generar un cargo](s-04-generar-cargo.md) | Sistema | Sí | [HU-52](../historias/08-tesoreria.md#hu-52), [HU-43](../historias/06-disciplina-y-habilitacion.md#hu-43) |
| [S-05 · Validar la programación](s-05-validar-programacion.md) | Sistema | Sí | [HU-02](../historias/01-temporada-y-fixture.md#hu-02) |
| [S-06 · Revisar las sanciones sugeridas](s-06-revisar-sanciones.md) | Cuerpo neutral y sistema | Sí | [HU-33](../historias/06-disciplina-y-habilitacion.md#hu-33) |
| [S-07 · Corregir el formulario arbitral](s-07-corregir-formulario.md) | Cuerpo neutral | Sí | [HU-30](../historias/05-partidos-y-legajo.md#hu-30) |
| [S-08 · Descontar las fechas de una suspensión](s-08-descontar-fechas.md) | Sistema | Sí | [HU-35](../historias/06-disciplina-y-habilitacion.md#hu-35) |
| [S-09 · Registrar el fallo del Tribunal](s-09-fallo-tribunal.md) | Cuerpo neutral | Sí | [HU-34](../historias/06-disciplina-y-habilitacion.md#hu-34) |
| [S-10 · Cobrar un cargo](s-10-cobrar-cargo.md) | Cuerpo neutral | Sí | [HU-53](../historias/08-tesoreria.md#hu-53), [HU-55](../historias/08-tesoreria.md#hu-55), [HU-43](../historias/06-disciplina-y-habilitacion.md#hu-43) |
| [S-11 · Anular un registro](s-11-anular.md) | Cuerpo neutral | En parte | [HU-37](../historias/06-disciplina-y-habilitacion.md#hu-37), [HU-56](../historias/08-tesoreria.md#hu-56), [HU-24](../historias/04-pases.md#hu-24) |
| [S-12 · Elegir la temporada que se está viendo](s-12-temporada-en-vista.md) | Cuerpo neutral | Sí | [HU-04](../historias/01-temporada-y-fixture.md#hu-04) |

Para ver los procesos de la liga completos (incluso lo que pasa fuera de la app), mirá los [diagramas de procesos](../06-modelo-del-sistema.md#procesos).

---

[← Historias de usuario](../historias/README.md) · Siguiente: [Reglas de negocio →](../05-reglas-de-negocio.md)
