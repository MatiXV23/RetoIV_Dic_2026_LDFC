# S-08 · Descontar las fechas de una suspensión

**Quién:** Sistema · **Dónde empieza:** Al calcular la habilitación o mostrar una sanción · **MVP:** Sí

No hay un proceso que corra cada semana: las fechas pendientes se calculan cada vez. Cada partido jugado del equipo después de la sanción descuenta una fecha; los suspendidos y las fechas libres no cuentan (TODO C-12: falta confirmar si lo pendiente pasa a la temporada siguiente).

**Historias:** [HU-35 · Descontar las fechas cumplidas](../historias/06-disciplina-y-habilitacion.md#hu-35)

**Lo usan:** [F-10 · Sancionar](f-10-sancionar.md) · [S-01 · Calcular la habilitación](s-01-habilitacion.md)

[![Diagrama de flujo: Descontar las fechas de una suspensión](diagramas/s-08-descontar-fechas.svg)](diagramas/s-08-descontar-fechas.svg)

<details>
<summary>Pasos</summary>

1. Toma los partidos del equipo posteriores a la sanción y anteriores a la fecha consultada.
2. Por cada partido jugado, descuenta una fecha. Un partido suspendido o una fecha libre no cuentan.
3. Si le quedan fechas, la sanción está vigente («le quedan N fechas») y el jugador no está habilitado.
4. Si no le quedan, la sanción queda cumplida. En el partido en que cumple la última, la app avisa «Cumple su última fecha de sanción en este partido.»

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p2-suspendido.webp" alt="Captura de la demo: Descontar las fechas de una suspensión" width="560">

---

[← Todos los flujos](README.md)
