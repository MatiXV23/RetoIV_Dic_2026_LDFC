# S-12 · Elegir la temporada que se está viendo

**Quién:** Cuerpo neutral · **Dónde empieza:** Temporada → «Temporada que estás viendo» · **MVP:** Sí

Para consultar temporadas anteriores sin cambiar de pantalla. La temporada elegida vale para Inicio, Listas, Tabla y Equipos hasta recargar la página; Pagos, Sanciones y el buscador siguen en la actual.

**Historias:** [HU-04 · Elegir la temporada que se consulta](../historias/01-temporada-y-fixture.md#hu-04)

**Lo usan:** [F-05 · Revisar las listas de buena fe](f-05-listas.md) · [F-13 · Armar la temporada](f-13-temporada.md) · [F-15 · Consultar la tabla y los goleadores](f-15-tabla.md)

[![Diagrama de flujo: Elegir la temporada que se está viendo](diagramas/s-12-temporada-en-vista.svg)](diagramas/s-12-temporada-en-vista.svg)

<details>
<summary>Pasos</summary>

1. En Temporada elige otra en «Temporada que estás viendo».
2. La app la deja en vista. Si es anterior a la actual, queda solo para consultar: se ocultan inscribir, programar, cargar planillas y formularios, y validar.
3. Inicio, Listas, Tabla y Equipos muestran esa temporada con el aviso «Estás viendo la …».
4. «Volver a la actual» deja todo como antes.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/temporada.webp" alt="Captura de la demo: Elegir la temporada que se está viendo" width="560">

---

[← Todos los flujos](README.md)
