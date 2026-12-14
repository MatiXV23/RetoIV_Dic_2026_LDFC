# F-02 · Saber si un jugador puede jugar

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** «Buscar jugador», arriba en todas las pantallas · **MVP:** Sí

Es el primer problema de la entrevista. Se escribe el nombre, el número o la cédula y la app dice enseguida si el jugador está habilitado para el próximo partido de su equipo y, si no, por qué. En la ficha se puede consultar cualquier otro día, para reconstruir una protesta.

**Historias:** [HU-39 · Buscar a un jugador](../historias/06-disciplina-y-habilitacion.md#hu-39) · [HU-40 · Calcular la habilitación](../historias/06-disciplina-y-habilitacion.md#hu-40) · [HU-42 · Reconstruir la habilitación a una fecha](../historias/06-disciplina-y-habilitacion.md#hu-42) · [HU-17 · Consultar la ficha del jugador](../historias/03-lista-de-buena-fe.md#hu-17)

**Subflujos:** [S-01 · Calcular la habilitación](s-01-habilitacion.md) · [S-02 · Mostrar a cada rol lo que puede ver](s-02-que-ve-cada-rol.md)

[![Diagrama de flujo: Saber si un jugador puede jugar](diagramas/f-02-puede-jugar.svg)](diagramas/f-02-puede-jugar.svg)

<details>
<summary>Pasos y errores</summary>

1. Escribe en «Buscar jugador»: de 1 a 3 dígitos busca el número; 4 dígitos o más, la cédula; si no, el nombre y el apellido.
2. La app busca en la temporada actual y calcula la habilitación de cada resultado para el próximo partido de su equipo, o para hoy si no tiene ([S-01](s-01-habilitacion.md)).
3. Cada resultado muestra «Habilitado» o «No habilitado» con el primer motivo, filtrado según el rol ([S-02](s-02-que-ve-cada-rol.md)).
4. Al tocar un resultado se abre la ficha del jugador: lo primero es el estado, con todos los motivos y los avisos («Tiene N amarillas: una más y suspende»).
5. En «Consultar otra fecha o temporada» elige la temporada y el día y toca «Consultar estado»: la app recalcula para ese día.

**Alternativas y errores**

- Sin resultados: «No encontramos jugadores con … Probá con el apellido o el número.» Con más de 8: «Mostrando X de Y. Escribí más para afinar.»
- El delegado solo puede buscar por cédula a los jugadores de su equipo.
- Día mal escrito: «Revisá la fecha. Usá por ejemplo 1/12/2026.»

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p1-habilitado.webp" alt="Captura de la demo: Saber si un jugador puede jugar" width="560">

---

[← Todos los flujos](README.md)
