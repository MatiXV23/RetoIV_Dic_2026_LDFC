# F-05 · Revisar las listas de buena fe

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** «Listas de buena fe» (cuerpo neutral), «Mi equipo» o «Rivales» (delegado) · **MVP:** En parte

Una misma pantalla con tres vistas. El cuerpo neutral ve la lista de un equipo o de todos. El delegado ve su equipo con todo el detalle y a los rivales solo con lo público, empezando por el próximo rival.

**Historias:** [HU-15 · Consultar las listas con la habilitación](../historias/03-lista-de-buena-fe.md#hu-15) · [HU-16 · Consultar a los rivales](../historias/03-lista-de-buena-fe.md#hu-16) · [HU-20 · Dar de baja a un jugador](../historias/03-lista-de-buena-fe.md#hu-20)

**Subflujos:** [S-01 · Calcular la habilitación](s-01-habilitacion.md) · [S-02 · Mostrar a cada rol lo que puede ver](s-02-que-ve-cada-rol.md) · [S-12 · Elegir la temporada que se está viendo](s-12-temporada-en-vista.md)

[![Diagrama de flujo: Revisar las listas de buena fe](diagramas/f-05-listas.svg)](diagramas/f-05-listas.svg)

<details>
<summary>Pasos y errores</summary>

1. El cuerpo neutral abre «Listas de buena fe» y elige un equipo o «Todos los equipos». El delegado abre «Mi equipo» (con la tarjeta «Cuentas del equipo») o «Rivales» (arranca en el próximo rival).
2. La app calcula la habilitación de cada jugador para el próximo partido de su equipo ([S-01](s-01-habilitacion.md)) y muestra lo que cada rol puede ver ([S-02](s-02-que-ve-cada-rol.md)).
3. La lista muestra N°, jugador, habilitación (con el primer motivo) y sanción («Suspendido: le quedan N fechas», «En capilla: una amarilla más»).
4. Busca por nombre, número o cédula y filtra con «Todos», «Habilitados», «No habilitados» o «Bajas». Las columnas se ordenan con un toque.
5. Toca un jugador para abrir su ficha ([F-02](f-02-puede-jugar.md)).

**Alternativas y errores**

- Desde la lista de un equipo salen otros flujos: «Inscribir jugador» ([F-03](f-03-inscribir.md)), «Validar lista» y la documentación ([F-04](f-04-documentacion.md)) y «Descargar planilla para firmar».
- Si el equipo del delegado no juega la temporada: «Tu equipo no participa en la …».

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p1-lista.webp" alt="Captura de la demo: Revisar las listas de buena fe" width="560">

---

[← Todos los flujos](README.md)
