# 11. Pendientes con la liga

[← Guía de diseño](10-guia-de-diseno.md) · [Inicio](../README.md)

Lo que la liga todavía no confirmó. Mientras tanto, la demo y el MVP usan el **supuesto** de cada fila. En el código de la demo, cada supuesto está marcado con `TODO(C-xx)`; conviene hacer lo mismo en el producto para encontrarlos cuando la liga responda.

✅ confirmado · 🟡 se sabe una parte · ⏳ sin información

| ID | Tema | Supuesto actual | |
|---|---|---|---|
| <a id="c-01"></a>C-01 | Formato de la temporada | Ruedas, fechas y partidos se cargan a mano cada año. Cada rueda dice si suma en la tabla; en 2026 suman Apertura y Clausura y la Liguilla va aparte. Falta cómo se clasifica a la Liguilla. | 🟡 |
| <a id="c-02"></a>C-02 | Sorteo del fixture | El cuerpo neutral sortea los cruces fuera de la app y los carga a mano. | 🟡 |
| <a id="c-03"></a>C-03 | Datos del jugador | Nombre, cédula y fecha de nacimiento (solo para Juvenil). Falta si hacen falta datos de contacto. | 🟡 |
| <a id="c-04"></a>C-04 | Cupos | Primera hasta 3 (4 si el equipo es nuevo), Oriundo hasta 3, Juvenil hasta 3 (reglamento, art. 13 a 19 y 23). Falta cómo se acredita un juvenil y el recambio de Primera. | 🟡 |
| <a id="c-05"></a>C-05 | Número de lista y N.º LSF | Se usa el número de la lista de buena fe. Falta su relación con el N.º LSF y cuál se conserva entre temporadas. | ⏳ |
| <a id="c-06"></a>C-06 | Habilitación | Las [6 condiciones](05-reglas-de-negocio.md#habilitación), a la fecha del partido. Falta qué pasa si se corrige algo de un partido ya jugado. | 🟡 |
| <a id="c-07"></a>C-07 | Documentación | La liga valida cédula, foto y firma; no se exige el carné emitido. | 🟡 |
| <a id="c-08"></a>C-08 | Pases | Período especial después del Apertura: hasta 3 pases por club y solo jugadores libres (art. 20 bis). | 🟡 |
| <a id="c-09"></a>C-09 | Plazo de inscripción | Se inscribe hasta el inicio de la Liguilla. Falta quién autoriza un alta tardía. | 🟡 |
| <a id="c-10"></a>C-10 | Pena externa | No se inscribe con una pena de 10 partidos o más (art. 34). Falta con qué se acredita. | 🟡 |
| <a id="c-11"></a>C-11 | Amarillas y rojas | 5 amarillas = 1 fecha (2 en la Liguilla); la roja vuelve a cero las amarillas; la pena de la roja la fija el Tribunal (estatuto, art. 70 y 71). | ✅ |
| <a id="c-12"></a>C-12 | Cumplimiento de sanciones | Se descuenta una fecha por partido jugado por el equipo; la pena pendiente pasa a la temporada siguiente (art. 80). Falta aplazamientos y fechas libres. | 🟡 |
| <a id="c-13"></a>C-13 | Formularios del partido | El cuerpo neutral carga y corrige el formulario arbitral. Falta quién valida y cómo se resuelven discrepancias. | 🟡 |
| <a id="c-14"></a>C-14 | Montos | Inscripción ¼ UM, pase ¼ UM más la inscripción, pase especial ½ UM, protesta 1 UM. Una deuda en UM o UR se paga al valor del día del pago. | 🟡 |
| <a id="c-15"></a>C-15 | Deuda y habilitación | Un equipo con deudas o multas impagas no juega. Falta vencimientos y pagos parciales. | 🟡 |
| <a id="c-16"></a>C-16 | Lista y planillas | La lista de buena fe es anual; las planillas son por partido. | ✅ |
| <a id="c-17"></a>C-17 | Quién carga cada formulario | El delegado carga la planilla de su equipo; el cuerpo neutral, el formulario arbitral y las correcciones. | 🟡 |
| <a id="c-18"></a>C-18 | Qué ve cada delegado | De otros equipos, solo nombre, número, habilitación y sanción. | 🟡 |
| <a id="c-19"></a>C-19 | Multas por rojas | Cada 5 expulsados, 2 UM que se duplican si reincide; en la Liguilla, cada 3 (estatuto, art. 70). | ✅ |
| <a id="c-20"></a>C-20 | Protestas | 1 UM, descargo en 48 horas y fallo en 14 días (estatuto, art. 73 a 75). Fuera del MVP. | 🟡 |
| <a id="c-21"></a>C-21 | Transparencia económica | El delegado ve el estado de cuenta de su equipo y un resumen de la liga por rubro. Los rubros son provisorios. | 🟡 |
| <a id="c-22"></a>C-22 | Archivo histórico | Falta definir qué se conserva, quién lo custodia y por cuánto tiempo. | 🟡 |
| <a id="c-23"></a>C-23 | Equipos nuevos | El equipo nuevo queda «pendiente de asamblea». Ingreso de 5 UM (estatuto, art. 6). | 🟡 |
| <a id="c-24"></a>C-24 | Logo y colores | Logo [recreado](branding/provisorio/) y colores medidos. Falta el vectorial oficial, los códigos de color y los escudos. | 🟡 |
| <a id="c-25"></a>C-25 | Planillas actuales | La [planilla de control 2026](fuentes/planilla-control-2026.md) es la fuente de migración. Hay que conciliar identificadores y faltantes. | 🟡 |
| <a id="c-26"></a>C-26 | Normativa | Rigen el estatuto de agosto de 2025 y el reglamento de marzo de 2026. Falta el Código de Penas de OFI. | 🟡 |
| <a id="c-27"></a>C-27 | Tabla | Victoria 3, empate 1. Desempate por diferencia de gol hasta confirmar el art. 83 del reglamento. | 🟡 |
| <a id="c-28"></a>C-28 | Equipo que se retira | Se conserva lo cargado y el cuerpo neutral ajusta a mano los partidos pendientes. | 🟡 |

## Documentos que faltan

- Código de Penas de OFI, con su vigencia.
- Tabla oficial de aranceles y multas, y el criterio de desempate.
- Logo oficial en vectorial y los escudos de los clubes.
- Un partido real completo (dos planillas y el formulario arbitral), anonimizado, para comparar con lo que se publica.

---

[← Guía de diseño](10-guia-de-diseno.md) · [Inicio](../README.md)
