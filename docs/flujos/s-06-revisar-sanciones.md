# S-06 · Revisar las sanciones sugeridas

**Quién:** Cuerpo neutral y sistema · **Dónde empieza:** Al guardar el formulario arbitral, si las tarjetas generan sanciones · **MVP:** Sí

La app propone las sanciones que salen del estatuto (art. 70 y 71) y el cuerpo neutral decide: confirma, cambia o descarta cada una. La Liguilla cuenta aparte.

**Historias:** [HU-33 · Confirmar las sanciones sugeridas](../historias/06-disciplina-y-habilitacion.md#hu-33)

**Subflujos:** [S-04 · Generar un cargo](s-04-generar-cargo.md)

**Lo usan:** [F-09 · Cargar el formulario arbitral](f-09-formulario-arbitral.md) · [S-07 · Corregir el formulario arbitral](s-07-corregir-formulario.md)

[![Diagrama de flujo: Revisar las sanciones sugeridas](diagramas/s-06-revisar-sanciones.svg)](diagramas/s-06-revisar-sanciones.svg)

<details>
<summary>Pasos y errores</summary>

1. La app cuenta las tarjetas de la misma competencia y propone: por cada roja, 1 fecha «hasta el fallo del Tribunal de Penas»; cada 5 amarillas (2 en la Liguilla), 1 fecha; cada 5 expulsados del equipo (3 en la Liguilla), una multa de 2 UM que se duplica si reincide.
2. Se abre «Revisá las sanciones» con cada sanción tildada.
3. Para confirmar, la deja tildada; para cambiar, edita «Fechas de suspensión» o «Monto (UM)»; para descartar, la destilda.
4. Toca «Guardar formulario». Si una fecha es menor a 1 o un monto no es mayor que 0, la app pide revisarlo.
5. La app crea las sanciones tildadas; cada multa genera su cargo ([S-04](s-04-generar-cargo.md)).

**Alternativas y errores**

- «Volver al formulario» cierra la revisión sin guardar nada.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/p2-revisar-sanciones.webp" alt="Captura de la demo: Revisar las sanciones sugeridas" width="560">

---

[← Todos los flujos](README.md)
