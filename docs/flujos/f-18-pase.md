# F-18 · Registrar un pase

**Quién:** Cuerpo neutral y delegado · **Dónde empieza:** «Pases» (la ruta existe, pero está fuera del menú) · **MVP:** No

Fuera del MVP: en la primera temporada no hay de dónde pasar. Cambia a un jugador de equipo entre temporadas o el día de pases. El pase se aplica al guardarlo, sin un paso de aprobación (también cuando lo «solicita» el delegado).

**Historias:** [HU-22 · Registrar un pase](../historias/04-pases.md#hu-22) · [HU-23 · Controlar el período de pases](../historias/04-pases.md#hu-23) · [HU-24 · Anular un pase](../historias/04-pases.md#hu-24) · [HU-25 · Solicitar un pase](../historias/04-pases.md#hu-25)

**Subflujos:** [S-04 · Generar un cargo](s-04-generar-cargo.md) · [S-11 · Anular un registro](s-11-anular.md)

[![Diagrama de flujo: Registrar un pase](diagramas/f-18-pase.svg)](diagramas/f-18-pase.svg)

<details>
<summary>Pasos y errores</summary>

1. El cuerpo neutral toca «Registrar pase»: fecha, jugador, equipo de destino y montos. El delegado toca «Solicitar pase»: el destino es su equipo y la fecha es hoy.
2. La app revisa el período: antes del inicio de la temporada es «entre temporadas»; el día de pases (01/08 en la demo), «día de pases»; fuera de eso, cerrado.
3. Revisa las reglas: que no esté ya en ese equipo, que no esté descartado, que el día de pases sea libre y el equipo no haya sumado 3, los cupos y que el destino no esté de baja.
4. Si pasa, inscribe al jugador en el destino (conserva la cédula y la foto validadas; pide de nuevo la firma), genera los cargos ([S-04](s-04-generar-cargo.md)) y da de baja la inscripción de origen («Baja por pase»).
5. «Pase registrado. Se generó lo que hay que pagar; falta la firma en el nuevo equipo.»

**Alternativas y errores**

- «No es período de pases.», «El jugador ya está en la lista de buena fe de ese equipo.», «Está descartado por jugar en la liga oficial…», «El equipo ya sumó 3 jugadores el día de pases, que es el máximo.»
- El cuerpo neutral puede anular un pase desde «Ver detalle» ([S-11](s-11-anular.md)): se anulan el pase, la inscripción de destino y sus cargos, y se restaura la de origen.

</details>

---

[← Todos los flujos](README.md)
