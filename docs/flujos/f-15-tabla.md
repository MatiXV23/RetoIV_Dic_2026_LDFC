# F-15 · Consultar la tabla y los goleadores

**Quién:** Cualquiera · **Dónde empieza:** «Tabla y goleadores» o, sin sesión, «Tabla» en el sitio público · **MVP:** En parte

Nada se carga a mano: la tabla, los goleadores y el fair play salen de los partidos jugados y de los formularios arbitrales, y se recalculan cada vez que se abren.

**Historias:** [HU-47 · Consultar la tabla de posiciones](../historias/07-resultados-y-estadisticas.md#hu-47) · [HU-48 · Consultar los goleadores](../historias/07-resultados-y-estadisticas.md#hu-48) · [HU-49 · Aplicar los desempates](../historias/07-resultados-y-estadisticas.md#hu-49) · [HU-50 · Consultar el fair play](../historias/07-resultados-y-estadisticas.md#hu-50) · [HU-76 · Ver la tabla y los goleadores sin entrar](../historias/10-datos-y-publicacion.md#hu-76)

**Subflujos:** [S-12 · Elegir la temporada que se está viendo](s-12-temporada-en-vista.md)

[![Diagrama de flujo: Consultar la tabla y los goleadores](diagramas/f-15-tabla.svg)](diagramas/f-15-tabla.svg)

<details>
<summary>Pasos y errores</summary>

1. Con sesión abre «Tabla y goleadores»; sin sesión, «Tabla» en el sitio público.
2. La app cuenta los partidos jugados y los eventos de los formularios.
3. Ordena por puntos, diferencia de gol y goles a favor. Es un orden provisorio: el desempate oficial lo define el reglamento (art. 83, C-27).
4. En la app se elige «Temporada» (todas las ruedas, sin la Liguilla) o una rueda, y se ven posiciones (con PG, PE, PP, GF y GC en la computadora), goleadores y fair play.
5. En el sitio público se ven posiciones (PJ, DIF, PTS) y los 10 primeros goleadores.

**Alternativas y errores**

- La temporada que se muestra es la que está en vista ([S-12](s-12-temporada-en-vista.md)).

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/tabla.webp" alt="Captura de la demo: Consultar la tabla y los goleadores" width="560">

---

[← Todos los flujos](README.md)
