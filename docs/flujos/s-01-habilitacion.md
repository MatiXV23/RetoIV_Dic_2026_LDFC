# S-01 · Calcular la habilitación

**Quién:** Sistema · **Dónde empieza:** Cada vez que se muestra el estado de un jugador · **MVP:** Sí

Aplica la [regla de habilitación](../05-reglas-de-negocio.md#habilitación) para una fecha. Junta todos los motivos, salvo que el jugador no esté en la lista: ahí corta. Nada queda guardado: se calcula cada vez, así que un cobro o una validación se ven enseguida.

**Historias:** [HU-40 · Calcular la habilitación](../historias/06-disciplina-y-habilitacion.md#hu-40) · [HU-42 · Reconstruir la habilitación a una fecha](../historias/06-disciplina-y-habilitacion.md#hu-42) · [HU-43 · Ver un equipo no habilitado por deuda](../historias/06-disciplina-y-habilitacion.md#hu-43) · [HU-35 · Descontar las fechas cumplidas](../historias/06-disciplina-y-habilitacion.md#hu-35)

**Subflujos:** [S-08 · Descontar las fechas de una suspensión](s-08-descontar-fechas.md)

**Lo usan:** [F-02 · Saber si un jugador puede jugar](f-02-puede-jugar.md) · [F-04 · Presentar y validar la documentación](f-04-documentacion.md) · [F-05 · Revisar las listas de buena fe](f-05-listas.md) · [F-07 · Preparar un partido](f-07-preparar-partido.md) · [F-08 · Cargar la planilla de jugadores](f-08-planilla.md)

[![Diagrama de flujo: Calcular la habilitación](diagramas/s-01-habilitacion.svg)](diagramas/s-01-habilitacion.svg)

<details>
<summary>Pasos</summary>

1. Elige la fecha: el día que se consulta, o el del próximo partido programado del equipo, o hoy si no tiene.
2. Si no está en la lista de buena fe ese día: «No está en la lista de buena fe del equipo.» y termina.
3. Revisa si se inscribió después, si se dio de baja, si tiene pena en otra liga y si está descartado («Descartado: jugó en la liga oficial esta temporada.»).
4. Revisa la documentación validada antes de esa fecha: «Falta validar la cédula vigente.», «Falta la foto.», «Falta la firma.»
5. Revisa las suspensiones con fechas pendientes ([S-08](s-08-descontar-fechas.md)): «Sanción: le quedan N fechas de M.»
6. Revisa la deuda a esa fecha: «Debe inscripción ($ 450).» y «El equipo tiene deuda: …».
7. Sin motivos, «Habilitado»; con alguno, «No habilitado» con todos. Agrega los avisos, que no inhabilitan: «Tiene N amarillas: una más y suspende.», «Cumple su última fecha de sanción en este partido.»

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p1-ficha.webp" alt="Captura de la demo: Calcular la habilitación" width="560">

---

[← Todos los flujos](README.md)
