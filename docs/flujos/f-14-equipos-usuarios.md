# F-14 · Gestionar equipos, canchas y usuarios

**Quién:** Cuerpo neutral · **Dónde empieza:** «Equipos y canchas» y «Usuarios» · **MVP:** En parte

El cuerpo neutral da de alta los equipos de la temporada (nuevos o de otra temporada), las canchas y los usuarios que entran a la app. Nada se borra: un equipo se da de baja y conserva su historia.

**Historias:** [HU-08 · Gestionar los equipos de la temporada](../historias/02-equipos-y-usuarios.md#hu-08) · [HU-10 · Registrar las canchas](../historias/02-equipos-y-usuarios.md#hu-10) · [HU-11 · Registrar el ingreso de un equipo nuevo](../historias/02-equipos-y-usuarios.md#hu-11) · [HU-09 · Administrar los usuarios](../historias/02-equipos-y-usuarios.md#hu-09)

[![Diagrama de flujo: Gestionar equipos, canchas y usuarios](diagramas/f-14-equipos-usuarios.svg)](diagramas/f-14-equipos-usuarios.svg)

<details>
<summary>Pasos y errores</summary>

1. Equipos: «Agregar equipo» → «Equipo nuevo» (nombre e iniciales) o uno de otra temporada, y su estado («Activo» o «Pendiente de asamblea»).
2. Canchas: «Agregar cancha» o «Renombrar».
3. Usuarios: «Crear usuario» → «Nombre y apellido», «Rol» y, según el rol, «Equipo» (delegado) o «Cargo» (cuerpo neutral). «Ya puede entrar desde el login de la demo.»
4. La app guarda y avisa: «Agregaste a … a la temporada», «Agregaste la cancha …», «Creaste el usuario de …».
5. Dar de baja un equipo: tres puntos → «Dar de baja» con motivo. No puede inscribir jugadores ni recibir pases; se conservan sus partidos, su lista, sus sanciones y su deuda. Se revierte con «Volver a sumar a la temporada».

**Alternativas y errores**

- Nombre repetido: «Ya hay un equipo que se llama “…”. Usá otro nombre.» (lo mismo con las canchas). Iniciales: «Escribí las iniciales, hasta 4 letras.»
- Desde las opciones del equipo también se edita («Editar datos del equipo») y se sanciona ([F-10](f-10-sancionar.md)).

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/equipos.webp" alt="Captura de la demo: Gestionar equipos, canchas y usuarios" width="560">

---

[← Todos los flujos](README.md)
