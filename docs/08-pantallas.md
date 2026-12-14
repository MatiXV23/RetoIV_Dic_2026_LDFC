# 8. Pantallas

[← Datos](07-datos.md) · Siguiente: [Arquitectura →](09-arquitectura.md)

Capturas de la [demo](https://matixv23.github.io/RetoIV_Dic_2026_LDFC/Demo/), con datos ficticios. Sirven de referencia para el MVP: el orden de las cosas, los textos y qué se ve primero. Debajo de cada una, sus historias y flujos.

<img src="capturas/inicio-escritorio.webp" alt="La app en escritorio: menú lateral, buscador arriba y el fixture" width="100%">

<table>
<tr>
<td width="34%" valign="top"><img src="capturas/inicio-celular.webp" alt="Inicio del delegado en el celular, con la barra de abajo"></td>
<td valign="top">

**Escritorio:** menú lateral, buscador de jugadores siempre arriba.

**Celular:** las 4 primeras secciones en la barra de abajo y el resto en «Más». Es como lo usan los delegados en la cancha.

**Inicio** es el fixture, con la próxima fecha primero. Cada partido abre su legajo.

[HU-03](historias/01-temporada-y-fixture.md#hu-03) · [HU-68](historias/10-datos-y-publicacion.md#hu-68) · [F-01](flujos/f-01-entrar.md) · [F-06](flujos/f-06-programar.md)

</td>
</tr>
</table>

## ¿Puede jugar?

| | |
|---|---|
| <img src="../Demo/src/assets/tutorial/capturas/p1-buscador.webp" alt="Buscador con un jugador no habilitado" width="340"> | **Buscador.** Por nombre, número o cédula. Dice si está habilitado y por qué no. [HU-39](historias/06-disciplina-y-habilitacion.md#hu-39) · [F-02](flujos/f-02-puede-jugar.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p1-ficha.webp" alt="Ficha del jugador con la consulta a otra fecha" width="340"> | **Ficha del jugador.** Lo primero es su estado. Se puede consultar a cualquier fecha, para reconstruir un partido. [HU-42](historias/06-disciplina-y-habilitacion.md#hu-42) · [HU-17](historias/03-lista-de-buena-fe.md#hu-17) · [S-01](flujos/s-01-habilitacion.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p1-lista.webp" alt="Lista de buena fe filtrada por no habilitados" width="340"> | **Listas de buena fe.** Un equipo o todos, con la habilitación y la sanción de cada jugador. [HU-15](historias/03-lista-de-buena-fe.md#hu-15) · [F-05](flujos/f-05-listas.md) |
| <img src="../Demo/src/assets/tutorial/capturas/inscribir.webp" alt="Formulario de inscripción" width="340"> | **Inscribir un jugador.** Nombre, cédula, número y cupo; al final, el monto. [HU-12](historias/03-lista-de-buena-fe.md#hu-12) · [F-03](flujos/f-03-inscribir.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p1-documentacion.webp" alt="Documentación de un jugador" width="340"> | **Documentación.** El delegado avisa qué entregó; la liga valida cédula, foto y firma. [HU-13](historias/03-lista-de-buena-fe.md#hu-13) · [HU-14](historias/03-lista-de-buena-fe.md#hu-14) · [F-04](flujos/f-04-documentacion.md) |

## Los papeles del partido

| | |
|---|---|
| <img src="../Demo/src/assets/tutorial/capturas/p1-partido.webp" alt="Partido sin jugar con los no habilitados" width="340"> | **Antes del partido.** Las alertas van arriba: cuántos no habilitados tiene cada equipo. [HU-41](historias/06-disciplina-y-habilitacion.md#hu-41) · [HU-27](historias/05-partidos-y-legajo.md#hu-27) · [F-07](flujos/f-07-preparar-partido.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p2-planilla.webp" alt="Planilla de jugadores en el celular" width="340"> | **Planilla de jugadores** (celular). El delegado marca quién firmó; si firma un no habilitado, avisa. [HU-28](historias/05-partidos-y-legajo.md#hu-28) · [F-08](flujos/f-08-planilla.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p2-formulario.webp" alt="Formulario arbitral" width="340"> | **Formulario arbitral.** Terna, goles y tarjetas. El resultado se calcula solo. [HU-29](historias/05-partidos-y-legajo.md#hu-29) · [F-09](flujos/f-09-formulario-arbitral.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p2-revisar-sanciones.webp" alt="Sanciones sugeridas al guardar el formulario" width="340"> | **Sanciones sugeridas.** Al guardar, la app propone las suspensiones y el cuerpo neutral las confirma. [HU-33](historias/06-disciplina-y-habilitacion.md#hu-33) · [S-06](flujos/s-06-revisar-sanciones.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p2-legajo.webp" alt="Legajo de un partido jugado" width="340"> | **Legajo.** Todo el partido en una pantalla, con quién jugó sin estar habilitado. [HU-27](historias/05-partidos-y-legajo.md#hu-27) · [HU-32](historias/05-partidos-y-legajo.md#hu-32) · [F-07](flujos/f-07-preparar-partido.md) |
| <img src="../Demo/src/assets/tutorial/capturas/p2-pdf.webp" alt="PDF de los formularios del partido" width="340"> | **Formularios en PDF**, en blanco, para imprimir y firmar en la cancha. [HU-31](historias/05-partidos-y-legajo.md#hu-31) |

## Delegado

| | |
|---|---|
| <img src="../Demo/src/assets/tutorial/capturas/del-equipo.webp" alt="Mi equipo en el celular" width="260"> | **Mi equipo.** Su lista, con el estado de cada jugador y sus cuentas. [HU-12](historias/03-lista-de-buena-fe.md#hu-12) · [HU-57](historias/08-tesoreria.md#hu-57) · [F-05](flujos/f-05-listas.md) · [F-12](flujos/f-12-cuentas.md) |
| <img src="../Demo/src/assets/tutorial/capturas/del-rivales.webp" alt="Rivales en el celular" width="260"> | **Rivales.** Los demás equipos, empezando por el próximo rival. Ve quién no está habilitado, **sin el motivo**. [HU-16](historias/03-lista-de-buena-fe.md#hu-16) · [S-02](flujos/s-02-que-ve-cada-rol.md) |
| <img src="../Demo/src/assets/tutorial/capturas/cuentas.webp" alt="Cuentas del equipo" width="340"> | **Cuentas del equipo.** Lo que debe y lo que ya pagó. [HU-57](historias/08-tesoreria.md#hu-57) · [HU-58](historias/08-tesoreria.md#hu-58) · [F-12](flujos/f-12-cuentas.md) |

## Gestión del cuerpo neutral

| | |
|---|---|
| <img src="../Demo/src/assets/tutorial/capturas/sanciones.webp" alt="Historial de sanciones" width="340"> | **Sanciones.** Historial de consulta, por sanción, equipo o jugador. Se cargan desde la ficha del jugador y desde Equipos. [HU-34](historias/06-disciplina-y-habilitacion.md#hu-34) · [HU-38](historias/06-disciplina-y-habilitacion.md#hu-38) · [F-10](flujos/f-10-sancionar.md) |
| <img src="../Demo/src/assets/tutorial/capturas/pagos.webp" alt="Pagos: movimientos" width="340"> | **Pagos → Movimientos.** Cobros y pagos de la caja, con su rubro. [HU-53](historias/08-tesoreria.md#hu-53) · [HU-54](historias/08-tesoreria.md#hu-54) · [F-11](flujos/f-11-caja.md) |
| <img src="../Demo/src/assets/tutorial/capturas/cargos.webp" alt="Pagos: cargos" width="340"> | **Pagos → Cargos.** Lo que deben los equipos y sus jugadores; desde un cargo se registra su cobro. [HU-52](historias/08-tesoreria.md#hu-52) · [HU-53](historias/08-tesoreria.md#hu-53) · [S-10](flujos/s-10-cobrar-cargo.md) |
| <img src="../Demo/src/assets/tutorial/capturas/tabla.webp" alt="Tabla de posiciones" width="340"> | **Tabla y goleadores.** Salen solos del formulario arbitral. [HU-47](historias/07-resultados-y-estadisticas.md#hu-47) · [HU-48](historias/07-resultados-y-estadisticas.md#hu-48) · [F-15](flujos/f-15-tabla.md) |
| <img src="../Demo/src/assets/tutorial/capturas/temporada.webp" alt="Temporada con sus ruedas" width="340"> | **Temporada.** Ruedas, fechas y partidos cargados a mano. Arriba se elige qué temporada se ve. [HU-01](historias/01-temporada-y-fixture.md#hu-01) · [HU-04](historias/01-temporada-y-fixture.md#hu-04) · [F-13](flujos/f-13-temporada.md) |
| <img src="../Demo/src/assets/tutorial/capturas/programar.webp" alt="Programar un partido" width="340"> | **Programar un partido:** cancha, día y hora. [HU-02](historias/01-temporada-y-fixture.md#hu-02) · [F-06](flujos/f-06-programar.md) |
| <img src="../Demo/src/assets/tutorial/capturas/equipos.webp" alt="Equipos y canchas" width="340"> | **Equipos y canchas.** Alta, edición, multas y sanciones al cuerpo técnico. [HU-08](historias/02-equipos-y-usuarios.md#hu-08) · [HU-10](historias/02-equipos-y-usuarios.md#hu-10) · [HU-36](historias/06-disciplina-y-habilitacion.md#hu-36) · [F-14](flujos/f-14-equipos-usuarios.md) |
| <img src="../Demo/src/assets/tutorial/capturas/usuarios.webp" alt="Usuarios" width="340"> | **Usuarios.** Cuentas del cuerpo neutral y de los delegados. [HU-09](historias/02-equipos-y-usuarios.md#hu-09) · [F-14](flujos/f-14-equipos-usuarios.md) |

## En la demo, fuera del MVP

| | |
|---|---|
| <img src="../Demo/src/assets/tutorial/capturas/publico.webp" alt="Sitio público" width="340"> | **Sitio público.** Fixture, resultados, tabla y noticias, sin entrar. [HU-75](historias/10-datos-y-publicacion.md#hu-75) · [HU-76](historias/10-datos-y-publicacion.md#hu-76) · [F-16](flujos/f-16-sitio-publico.md) |
| <img src="../Demo/src/assets/tutorial/capturas/mvp.webp" alt="Panel MVP sobre el legajo" width="340"> | **Botón MVP.** Solo existe en la demo: numera sobre cada pantalla qué entra en el MVP y qué no. |

---

[← Datos](07-datos.md) · Siguiente: [Arquitectura →](09-arquitectura.md)
