# S-02 · Mostrar a cada rol lo que puede ver

**Quién:** Sistema · **Dónde empieza:** Antes de mostrar los datos de un jugador o de un equipo · **MVP:** Sí

La liga pidió restringir los datos personales (Ley 18.331). Las sanciones son públicas, pero los motivos de habilitación, la cédula y la deuda solo los ven el equipo del jugador y el cuerpo neutral. Los permisos están en un solo lugar (`core/auth/permisos.js`).

**Historias:** [HU-16 · Consultar a los rivales](../historias/03-lista-de-buena-fe.md#hu-16) · [HU-39 · Buscar a un jugador](../historias/06-disciplina-y-habilitacion.md#hu-39)

**Lo usan:** [F-02 · Saber si un jugador puede jugar](f-02-puede-jugar.md) · [F-05 · Revisar las listas de buena fe](f-05-listas.md) · [F-07 · Preparar un partido](f-07-preparar-partido.md)

[![Diagrama de flujo: Mostrar a cada rol lo que puede ver](diagramas/s-02-que-ve-cada-rol.svg)](diagramas/s-02-que-ve-cada-rol.svg)

<details>
<summary>Pasos</summary>

1. Si quien mira es del cuerpo neutral, ve todo.
2. Si es delegado y el jugador es de su equipo, ve todo lo de su equipo.
3. Si es delegado de otro equipo, ve nombre, número, «Habilitado» o «No habilitado» y las sanciones vigentes.
4. La app oculta los motivos («Los motivos los ven su equipo y el cuerpo neutral.»), la cédula, la deuda y los avisos de «en capilla».

</details>

---

[← Todos los flujos](README.md)
