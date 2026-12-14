# F-08 · Cargar la planilla de jugadores

**Quién:** Delegado (su equipo) y cuerpo neutral (los dos) · **Dónde empieza:** Legajo del partido → «Cargar planilla de jugadores» · **MVP:** Sí

Después del partido se marca quién firmó la planilla: quien firma, jugó. Si firmó alguien que no estaba habilitado ese día, la app avisa, pero deja guardar: es la base de una protesta.

**Historias:** [HU-28 · Cargar la planilla de mi equipo](../historias/05-partidos-y-legajo.md#hu-28) · [HU-32 · Consultar lo registrado en mis partidos](../historias/05-partidos-y-legajo.md#hu-32)

**Subflujos:** [S-01 · Calcular la habilitación](s-01-habilitacion.md)

[![Diagrama de flujo: Cargar la planilla de jugadores](diagramas/f-08-planilla.svg)](diagramas/f-08-planilla.svg)

<details>
<summary>Pasos y errores</summary>

1. En el legajo toca «Cargar planilla de jugadores» (o «Corregir planilla» si ya está). Se puede también con el partido ya jugado.
2. La app muestra la lista de buena fe de ese día con el estado de cada jugador ([S-01](s-01-habilitacion.md)).
3. Marca a los que firmaron (con el buscador «Buscar por nombre o N°») y completa técnico, ayudante y delegado.
4. Si marca a un no habilitado, la fila dice «Firmó sin estar habilitado: …» y el resumen avisa «Revisá la planilla: si jugaron sin estar habilitados, el rival puede protestar.»
5. Toca «Guardar planilla». La app la guarda (la anterior queda como versión) y avisa «Planilla de … guardada», o «…, con N jugadores no habilitados».

**Alternativas y errores**

- Sin ningún jugador marcado: «Marcá al menos un jugador que firmó la planilla.»

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p2-planilla.webp" alt="Captura de la demo: Cargar la planilla de jugadores" width="560">

---

[← Todos los flujos](README.md)
