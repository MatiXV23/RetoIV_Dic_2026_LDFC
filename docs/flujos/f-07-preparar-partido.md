# F-07 · Preparar un partido

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** Tocar un partido en el Inicio: abre el legajo del partido · **MVP:** Sí

Antes de jugar, el legajo del partido muestra arriba las alertas: quién no está habilitado en cada equipo, si un equipo debe y si hay alguien del cuerpo técnico suspendido. Desde ahí se bajan los papeles ya armados.

**Historias:** [HU-27 · Consultar el legajo del partido](../historias/05-partidos-y-legajo.md#hu-27) · [HU-31 · Descargar los formularios en PDF](../historias/05-partidos-y-legajo.md#hu-31) · [HU-41 · Ver los no habilitados en el legajo](../historias/06-disciplina-y-habilitacion.md#hu-41) · [HU-43 · Ver un equipo no habilitado por deuda](../historias/06-disciplina-y-habilitacion.md#hu-43)

**Subflujos:** [S-01 · Calcular la habilitación](s-01-habilitacion.md) · [S-02 · Mostrar a cada rol lo que puede ver](s-02-que-ve-cada-rol.md)

[![Diagrama de flujo: Preparar un partido](diagramas/f-07-preparar-partido.svg)](diagramas/f-07-preparar-partido.svg)

<details>
<summary>Pasos y errores</summary>

1. Toca el partido en el Inicio. Se abre el legajo, con el enlace «Volver al fixture».
2. La app calcula la habilitación de los dos equipos para el día del partido ([S-01](s-01-habilitacion.md)) y la muestra según el rol ([S-02](s-02-que-ve-cada-rol.md)).
3. Arriba van las alertas: «{equipo}: N no habilitados» con el motivo de cada uno, «Equipo no habilitado» si hay deuda del equipo, «Cuerpo técnico suspendido» y «A tener en cuenta».
4. El cuerpo neutral toca «Descargar formularios»: un PDF con el formulario arbitral y las dos planillas con la lista de buena fe vigente. El delegado toca «Descargar planilla para firmar» y baja solo la de su equipo.

**Alternativas y errores**

- Si el partido está suspendido, el legajo solo muestra «Partido suspendido».
- El delegado ve el estado de los rivales sin el motivo: «Los motivos los ven su equipo y el cuerpo neutral.»

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p1-partido.webp" alt="Captura de la demo: Preparar un partido" width="560">

---

[← Todos los flujos](README.md)
