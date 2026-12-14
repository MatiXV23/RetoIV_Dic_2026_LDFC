# F-06 · Programar o suspender un partido

**Quién:** Cuerpo neutral · **Dónde empieza:** Inicio → tres puntos del partido · **MVP:** Sí

El cuerpo neutral fija cancha, día y hora de cada partido, o lo suspende. Programar cambia el «próximo partido» de los dos equipos, que es la fecha para la que se calcula la habilitación en el buscador, las listas y la ficha.

**Historias:** [HU-02 · Programar y suspender un partido](../historias/01-temporada-y-fixture.md#hu-02) · [HU-03 · Consultar el fixture](../historias/01-temporada-y-fixture.md#hu-03)

**Subflujos:** [S-05 · Validar la programación](s-05-validar-programacion.md)

[![Diagrama de flujo: Programar o suspender un partido](diagramas/f-06-programar.svg)](diagramas/f-06-programar.svg)

<details>
<summary>Pasos y errores</summary>

1. En el Inicio, toca los tres puntos del partido («Programar … vs …»). Solo aparecen en partidos sin jugar y en la temporada actual.
2. Para programar: elige «Cancha», «Día» y «Hora» (de 14:00 a 18:00) y toca «Guardar programación». La app valida ([S-05](s-05-validar-programacion.md)) y avisa «Programaste … vs …».
3. Para suspender: toca «Suspender partido» y confirma. El partido queda «Suspendido»: no descuenta fechas de sanción y se puede reprogramar después.

**Alternativas y errores**

- Si falta un dato, la hora está fuera de horario o la cancha ya tiene un partido a esa hora, la alerta «Revisá estos datos» dice qué corregir.
- Un partido jugado no se puede reprogramar ni suspender.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/programar.webp" alt="Captura de la demo: Programar o suspender un partido" width="560">

---

[← Todos los flujos](README.md)
