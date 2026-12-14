# S-05 · Validar la programación

**Quién:** Sistema · **Dónde empieza:** Al guardar la cancha, el día y la hora de un partido · **MVP:** Sí

Se usa al programar desde el Inicio y al agregar o editar un partido en Temporada. Revisa en orden y junta los errores en la alerta «Revisá estos datos».

**Historias:** [HU-02 · Programar y suspender un partido](../historias/01-temporada-y-fixture.md#hu-02)

**Lo usan:** [F-06 · Programar o suspender un partido](f-06-programar.md) · [F-13 · Armar la temporada](f-13-temporada.md)

[![Diagrama de flujo: Validar la programación](diagramas/s-05-validar-programacion.svg)](diagramas/s-05-validar-programacion.svg)

<details>
<summary>Pasos y errores</summary>

1. El partido no se jugó: «El partido ya se jugó: no se puede reprogramar.»
2. Están la cancha, el día y la hora: «Elegí una cancha.», «Elegí el día.», «Completá la hora.»
3. La hora está entre las 14:00 y las 18:00 (las 18:00 en punto no): «Los partidos se juegan entre las 14:00 y las 18:00.»
4. La cancha no tiene otro partido ese día a la misma hora (sin contar los suspendidos): «{Cancha} ya tiene un partido a las HH:MM ese día.»

**Alternativas y errores**

- La app no controla que un equipo juegue dos veces el mismo día.

</details>

---

[← Todos los flujos](README.md)
