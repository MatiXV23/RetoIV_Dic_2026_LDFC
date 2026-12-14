# F-03 · Inscribir un jugador

**Quién:** Delegado (su equipo) y cuerpo neutral · **Dónde empieza:** «Mi equipo» o «Listas de buena fe» con un equipo elegido → «Inscribir jugador» · **MVP:** En parte

Agrega un renglón a la lista de buena fe. El número se asigna solo y se genera el cargo de la inscripción. El jugador queda inscripto pero **no habilitado** hasta que se valide su documentación ([F-04](f-04-documentacion.md)) y se pague la inscripción ([F-11](f-11-caja.md)).

**Historias:** [HU-12 · Inscribir a un jugador](../historias/03-lista-de-buena-fe.md#hu-12) · [HU-18 · Controlar cupos, pena externa y plazo](../historias/03-lista-de-buena-fe.md#hu-18) · [HU-52 · Generar los cargos](../historias/08-tesoreria.md#hu-52)

**Subflujos:** [S-03 · Validar una inscripción](s-03-validar-inscripcion.md) · [S-04 · Generar un cargo](s-04-generar-cargo.md)

[![Diagrama de flujo: Inscribir un jugador](diagramas/f-03-inscribir.svg)](diagramas/f-03-inscribir.svg)

<details>
<summary>Pasos y errores</summary>

1. Toca «Inscribir jugador». El botón está si hay un equipo elegido, el equipo no está de baja y la temporada no es anterior.
2. Escribe la cédula como quiera (12345678 o 1.234.567-8) y toca «Buscar». Si ya jugó en la liga, la app reutiliza sus datos; si no, pide «Nombre», «Apellido» y «Fecha de nacimiento».
3. Elige el «Cupo» (Libre, Primera, Oriundo o Juvenil, con los lugares usados) y, si corresponde, «Viene de» y «Pena en otra liga».
4. Si es del cuerpo neutral, fija el «Monto de la inscripción» (sugerido $ 450) y, si viene de otro equipo, el «Monto del pase». El delegado no ve montos: se aplica el de la temporada.
5. Toca «Inscribir jugador». La app valida ([S-03](s-03-validar-inscripcion.md)), crea la inscripción con el número siguiente y los documentos sin validar, y genera los cargos ([S-04](s-04-generar-cargo.md)).
6. Aviso final: «Inscribiste a … con el N° …», con el cargo que se generó.

**Alternativas y errores**

- Si no pasa la validación, el error aparece en el campo (cédula, pena) o en la alerta «No se pudo inscribir», y la persona corrige sin perder lo cargado.
- Si ya está en otro equipo esta temporada, hay que hacer un pase ([F-18](f-18-pase.md)).

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/inscribir.webp" alt="Captura de la demo: Inscribir un jugador" width="560">

---

[← Todos los flujos](README.md)
