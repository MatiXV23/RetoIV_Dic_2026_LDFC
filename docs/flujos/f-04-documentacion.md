# F-04 · Presentar y validar la documentación

**Quién:** Delegado presenta, cuerpo neutral valida · **Dónde empieza:** Tres puntos del jugador en la lista → «Documentación de …» · **MVP:** En parte

La documentación tiene dos pasos: el delegado avisa lo que entregó y el cuerpo neutral lo valida. Solo la validación, con su fecha, cuenta para la habilitación: los días anteriores el jugador sigue figurando no habilitado, lo que sirve para una protesta.

**Historias:** [HU-13 · Avisar la documentación entregada](../historias/03-lista-de-buena-fe.md#hu-13) · [HU-14 · Validar la documentación](../historias/03-lista-de-buena-fe.md#hu-14) · [HU-19 · Marcar a un descartado](../historias/03-lista-de-buena-fe.md#hu-19)

**Subflujos:** [S-01 · Calcular la habilitación](s-01-habilitacion.md)

[![Diagrama de flujo: Presentar y validar la documentación](diagramas/f-04-documentacion.svg)](diagramas/f-04-documentacion.svg)

<details>
<summary>Pasos y errores</summary>

1. El delegado abre «Documentación del jugador», marca lo que entrega (cédula vigente, foto, firma) y toca «Presentar documentación»: «Queda pendiente de validación por la liga.» No cambia la habilitación.
2. El cuerpo neutral ve en la lista del equipo «N documentos para validar».
3. Puede validar toda la lista con «Validar lista (N)», que valida solo lo presentado, o un jugador por vez: marca cédula, foto y firma y toca «Guardar validación».
4. Si el jugador jugó en la liga oficial, lo marca como descartado (pide confirmar: no va a estar habilitado el resto de la temporada).
5. La app guarda cada documento con la fecha de hoy y recalcula la habilitación ([S-01](s-01-habilitacion.md)): «… quedó habilitado para el dd/mm» o «… sigue no habilitado: {motivo}».

**Alternativas y errores**

- Lo ya presentado no se puede «despresentar». El cuerpo neutral sí puede desmarcar una validación.
- El cuerpo neutral puede validar un documento aunque el delegado no lo haya presentado.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p1-documentacion.webp" alt="Captura de la demo: Presentar y validar la documentación" width="560">

---

[← Todos los flujos](README.md)
