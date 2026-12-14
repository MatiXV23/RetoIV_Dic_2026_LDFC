# S-03 · Validar una inscripción

**Quién:** Sistema · **Dónde empieza:** Al tocar «Inscribir jugador» · **MVP:** En parte

Antes de guardar una inscripción, la app revisa las reglas en orden y frena en la primera que no se cumple, con un mensaje que dice qué pasó y cómo seguir.

**Historias:** [HU-12 · Inscribir a un jugador](../historias/03-lista-de-buena-fe.md#hu-12) · [HU-18 · Controlar cupos, pena externa y plazo](../historias/03-lista-de-buena-fe.md#hu-18)

**Lo usan:** [F-03 · Inscribir un jugador](f-03-inscribir.md)

[![Diagrama de flujo: Validar una inscripción](diagramas/s-03-validar-inscripcion.svg)](diagramas/s-03-validar-inscripcion.svg)

<details>
<summary>Pasos</summary>

1. El equipo no está de baja: «El equipo está de baja en la temporada: no puede inscribir jugadores.»
2. La cédula es válida (dígito verificador): «La cédula no es válida. Revisá el dígito verificador.»
3. Todavía no empezó la Liguilla: «Las inscripciones cerraron el dd/mm/aaaa, al empezar la Liguilla.»
4. La pena en otra liga es menor a 10 partidos: «Tiene una pena de N partidos: con 10 o más no se puede inscribir.»
5. Hay lugar en el cupo (3 de Primera, más 1 si el equipo es nuevo; 3 de Oriundo; 3 de Juvenil, con fecha de nacimiento): «El equipo ya usó sus 3 lugares de Primera.»
6. No está en la lista de otro equipo esta temporada: «Ya está en la lista de buena fe de un equipo esta temporada. Para cambiar de equipo, hacé un pase.»

</details>

---

[← Todos los flujos](README.md)
