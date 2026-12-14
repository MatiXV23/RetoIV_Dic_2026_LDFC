# F-13 · Armar la temporada

**Quién:** Cuerpo neutral · **Dónde empieza:** «Temporada» · **MVP:** En parte

Se crea la temporada y se cargan a mano sus ruedas, fechas y partidos: los cruces se sortean fuera del sistema, como hasta ahora. También se ajustan las fechas clave y los valores de la UM y la UR.

**Historias:** [HU-01 · Crear la temporada y cargar su formato](../historias/01-temporada-y-fixture.md#hu-01) · [HU-05 · Fijar las fechas clave](../historias/01-temporada-y-fixture.md#hu-05) · [HU-04 · Elegir la temporada que se consulta](../historias/01-temporada-y-fixture.md#hu-04) · [HU-55 · Cargar el valor de la UM y la UR](../historias/08-tesoreria.md#hu-55)

**Subflujos:** [S-05 · Validar la programación](s-05-validar-programacion.md) · [S-11 · Anular un registro](s-11-anular.md) · [S-12 · Elegir la temporada que se está viendo](s-12-temporada-en-vista.md)

[![Diagrama de flujo: Armar la temporada](diagramas/f-13-temporada.svg)](diagramas/f-13-temporada.svg)

<details>
<summary>Pasos y errores</summary>

1. Si la temporada no existe, toca «Crear temporada»: «Año», «Traer los equipos de …» y fechas clave propuestas. La app copia los parámetros y los equipos (pendientes de asamblea) y la deja en vista: «Creaste la temporada. Ahora agregale las ruedas.»
2. Si existe, la elige en «Temporada que estás viendo» ([S-12](s-12-temporada-en-vista.md)).
3. «Agregar rueda»: nombre (Apertura, Clausura, Liguilla) y «Cómo cuenta» (suma en la tabla o va aparte).
4. «Agregar fecha»: número y día previsto (sugiere el siguiente, 7 días después).
5. «Agregar partido»: local y visitante (solo equipos libres en esa fecha) y, si ya se sabe, cancha, día y hora ([S-05](s-05-validar-programacion.md)). «Agregar y cargar otro» sigue con el próximo.
6. Si hace falta, «Editar fechas» (inicio, fin, día de pases, inicio de la Liguilla) y «Cambiar UM y UR» (valor y desde qué día vale).

**Alternativas y errores**

- «{Equipo} ya tiene un partido en esta fecha.», «El local y el visitante tienen que ser equipos distintos.», «La rueda ya tiene una fecha N. Usá otro número.»
- Ruedas, fechas y partidos se quitan desde su formulario ([S-11](s-11-anular.md)). Lo que ya se jugó o tiene planilla no se cambia ni se quita.
- Las temporadas anteriores son solo de consulta.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/temporada.webp" alt="Captura de la demo: Armar la temporada" width="560">

---

[← Todos los flujos](README.md)
