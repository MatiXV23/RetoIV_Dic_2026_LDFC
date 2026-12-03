# 02. Análisis del negocio

## Procesos actuales

| Proceso | Cómo se realiza hoy | Problema observado o por revisar |
| --- | --- | --- |
| Inicio de temporada | Los clubes existentes confirman su participación y el ingreso de un club nuevo pasa por la asamblea. | El orden de cobros y aprobaciones requiere confirmación (C-23). |
| Inscripciones y pases | Los delegados presentan la lista de buena fe y tramitan los pases. Se verifica la vigencia de la cédula al inscribir y se gestionan foto para el carné, firma y pago. | Los formularios y las verificaciones pueden quedar en registros separados. El cierre de altas y los aranceles difieren entre fuentes (C-09, C-14). |
| Programación | Se sortean posiciones sobre cruces preparados, se acuerdan cancha, horario y terna y se comunica la jornada por WhatsApp. | Hace falta consultar la última programación y recuperar cambios de fecha o cancha. |
| Partido y legajo | Los actores completan los formularios del encuentro y la Liga transcribe participantes y eventos. El recorrido se muestra en el [diagrama de partido](#recorrido-actual-de-un-partido). | Para reconstruir un hecho se revisan papeles y se vuelven a ingresar datos en planillas. |
| Disciplina y habilitación | Se cruzan las planillas de participación con tarjetas y sanciones para consultar si alguien podía jugar en una fecha. | Es una revisión manual que se vuelve más compleja con aplazamientos, correcciones y suspensiones que pasan de temporada. |
| Resultados y estadísticas | Se registran resultados, se calculan posiciones y parte de la información se difunde por redes. | La entrevista menciona diferencias entre el control interno y las cifras publicadas. |
| Cobros, gastos y deuda | Tesorería administra cobros, recibos y gastos de organización. Los delegados solicitan los movimientos a Secretaría o Tesorería. | Explicar el saldo exige cruzar registros. Queda pendiente acordar el detalle que corresponde a cada perfil. |
| Protestas e historial | Se presenta un escrito con pruebas, se recibe el descargo y el órgano arbitral falla. Secretaría escanea y archiva documentos. | Recuperar antecedentes exige revisar varias fuentes. Los plazos y el efecto exacto de un fallo requieren confirmación (C-20). |

[Tramos de la entrevista](reuniones/2026-12-02-relevamiento-entrevista-1.md#fuente-y-trazabilidad) · [Pendientes del plan](../PLAN.md#pendiente-de-confirmar)

## Recorrido actual de un partido

```mermaid
flowchart LR
    A["Cuerpo neutral programa el partido"] --> B["Delegados reciben cancha y horario"]
    B --> C["Delegados y árbitros completan tres formularios"]
    C --> D["Liga transcribe participantes y eventos"]
    D --> E["Planillas de tarjetas y sanciones"]
    D --> F["Planillas de resultados y posiciones"]
    E --> G["Liga consulta la habilitación para otra fecha"]
    F --> H["Liga comunica resultados y posiciones"]
    C --> I["Secretaría recupera los formularios si se presenta una protesta"]
```

El [caso de uso del legajo](04-modelado-del-sistema.md#cu-05-completar-legajo-y-derivar-estadísticas) describe cómo se propone trasladar este recorrido al sistema.

## Orden de mejora

1. **Legajo y habilitación.** Atender primero la consulta previa al partido y la búsqueda de antecedentes del encuentro. Son los problemas que más trabajo manual generan.
2. **Resultados consistentes.** Resolver junto con el legajo el desajuste entre los datos de partido y los reportes publicados.
3. **Continuidad entre temporadas.** Hacer demostrable la consulta histórica en la demo e inventariar los registros antes de planificar la migración.
4. **Transparencia.** Confirmar con la Liga qué información económica y deportiva compartir y cómo ampliar la solución para protestas y publicación.

Estas prioridades orientan los [requisitos y criterios de aceptación](03-ingenieria-de-requisitos.md#requisitos-funcionales). La selección de funcionalidades de la demo queda en el [alcance del plan](../PLAN.md#alcance). Los ejercicios para comprobar las mejoras se encuentran en [Validación con el cliente](06-validacion-con-el-cliente.md#escenarios-para-revisar).
