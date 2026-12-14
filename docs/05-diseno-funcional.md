# 05. Diseño funcional

Borrador para revisar la navegación, la jerarquía y los formularios de la demo. Los bocetos de baja fidelidad representan pantallas propuestas con datos ficticios. La referencia visual y de interacción es [AGENTS.md](../AGENTS.md#estética-y-ux).

## Navegación

Las pestañas agrupan los accesos de uso frecuente. El buscador permanece visible en el encabezado y devuelve el estado para el partido o la fecha seleccionados. Acepta nombre o número, y cédula dentro de los permisos del perfil.

Menú implementado en la demo (acordado con la Liga el 04/12/2026):

| Pestaña | Quién la ve | Contenido |
| --- | --- | --- |
| Inicio | Todos | El fixture, con la próxima fecha primero. Cada partido abre su legajo; el cuerpo neutral lo programa o suspende desde los tres puntos. |
| Listas de buena fe | Cuerpo neutral | Lista de un equipo o de todos, con la habilitación y la sanción de cada jugador. Inscripción y «Validar lista». |
| Mi equipo | Delegado | La lista de su equipo: inscribir y presentar documentación. |
| Rivales | Delegado | Las listas de los demás equipos (nombre, número, habilitación y sanción), empezando por el próximo rival. |
| Tabla | Todos | Posiciones y goleadores de la temporada o de cada rueda. |
| Pagos | Cuerpo neutral | Cobros (flecha verde) y pagos (flecha roja). Un cobro puede cancelar lo que debe un equipo. Vista de cargos: lo que se debe, con alta de un cargo a mano. |
| Sanciones | Cuerpo neutral | Historial de solo consulta de todas las temporadas: cada sanción, el total por equipo y el total por jugador, con filtros. |
| Temporada, Equipos y canchas, Usuarios | Cuerpo neutral | Temporada que se está viendo, con sus ruedas, fechas, partidos y parámetros. Alta, edición y baja de equipos (con sus multas y sanciones al cuerpo técnico). Cuentas. |
| Documentos | Todos | Estatuto y reglamento en PDF, para ver y descargar. |
| Noticias | Todos | Las mismas noticias del sitio público. El cuerpo neutral publica nuevas. No entran en el MVP. |
| Sitio público: Partidos | Cualquiera, sin sesión | Próxima fecha, últimos resultados y todas las fechas por rueda. No abre el legajo. |
| Sitio público: Noticias | Cualquiera, sin sesión | Las de ejemplo y las que publica el cuerpo neutral. No entran en el MVP. |

Las sanciones de jugadores y el fallo del Tribunal se cargan en la ficha del jugador. Pases queda oculto por ahora.

En escritorio se usa un menú lateral. En mobile se conserva el nombre y orden de las pestañas en la barra inferior. Las [reglas de UX](../AGENTS.md#reglas-de-ux) fijan la profundidad de navegación y la [matriz de permisos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) determina qué acciones y datos se muestran.

## Bocetos para revisar

### Inicio del delegado en un celular

```text
┌────────────────────────────────────────┐
│ Liga Comercial         Club Norte      │
│ [ Buscar jugador                ]      │
├────────────────────────────────────────┤
│ Próximo partido                        │
│ Club Norte – Club Río                  │
│ Jornada 8 · Sábado, 14:00 · Cancha 1   │
│ ! 2 jugadores no habilitados           │
│ [ Ver legajo del partido ]             │
│                                        │
│ Mi equipo                              │
│ Lista de buena fe        Deuda         │
├────────────────────────────────────────┤
│ Inicio  Fixture  Jugadores  Tabla  Más │
└────────────────────────────────────────┘
```

El resumen inicial prioriza las tareas que el delegado puede resolver antes del encuentro.

### Legajo en un celular

```text
┌───────────────────────────────────┐
│ ‹ Fixture          Jornada 8      │
│ Club Norte – Club Río             │
│ Sábado, 14:00 · Cancha 1          │
├───────────────────────────────────┤
│ Habilitación para este partido    │
│ Club Norte · 2 no habilitados     │
│ N.º 12 · Falta firma              │
│ Club Río · Ver estados            │
├───────────────────────────────────┤
│ [ Planilla local ]                │
│ [ Planilla visitante ]            │
│ [ Formulario arbitral ]           │
│ Resultado · Pendiente de registro │
├───────────────────────────────────┤
│ [ Cargar planilla de mi equipo ]  │
└───────────────────────────────────┘
```

El partido y su fecha quedan visibles sobre las alertas. La acción principal cambia según el perfil y el estado del legajo. Los motivos y campos visibles siguen la [política de alertas](03-ingenieria-de-requisitos.md#alertas-por-partido).

### Consulta de habilitación y lista de buena fe

```text
┌────────────────────────────────────┐
│ Jugadores · Club Norte             │
│ [ Buscar por nombre o número     ] │
│ Partido [ Jornada 8           ▾ ]  │
│ Estado  [ Todos               ▾ ]  │
├────────────────────────────────────┤
│ N.º 12 · Jugador de ejemplo        │
│ No habilitado · Falta firma        │
│ [ Ver detalle e historial ]        │
├────────────────────────────────────┤
│ [ Inscribir jugador ]              │
└────────────────────────────────────┘
```

Desde el detalle se entiende qué control falta, desde cuándo rige el estado y cuál es el siguiente paso.

### Vista de escritorio del cuerpo neutral

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ Liga Comercial        [ Buscar jugador ]            Cuerpo neutral        │
├───────────────┬───────────────────────────────────────────────────────────┤
│ Inicio        │ Legajo · Club Norte – Club Río · Jornada 8                │
│ Fixture       │ Alertas de habilitación por equipo                        │
│ Jugadores     ├─────────────────────────────┬─────────────────────────────┤
│ Tabla         │ Planillas de equipos        │ Formulario arbitral         │
│ Más           │ Local · Visitante           │ Goles · Tarjetas · Terna    │
│               │                             │ [ Cargar formulario ]       │
│               ├─────────────────────────────┴─────────────────────────────┤
│               │ Resultado registrado          [ Ver en tabla ]            │
└───────────────┴───────────────────────────────────────────────────────────┘
```

La tabla sigue las [convenciones visuales de la Liga](../AGENTS.md#identidad-visual-minimalista-con-el-logo-y-poco-más).

## Flujos y respuesta de la interfaz

Estas rutas resumen la interacción en pantalla. Cada flujo, con sus pasos, sus errores y su diagrama, está en [flujos de la app](flujos-de-la-app.md). El [catálogo de casos de uso](04-modelado-del-sistema.md#casos-de-uso) contiene los actores y pasos del proceso.

| Tarea | Recorrido | Resultado y recuperación |
| --- | --- | --- |
| Inscribir y consultar ([F-03](flujos-de-la-app.md#f-03-inscribir-un-jugador)) | Mi equipo o Listas de buena fe → Inscribir jugador → estado en la lista de buena fe. | Mostrar qué control falta y quién puede resolverlo. Conservar la carga al corregir un campo inválido o si falla el guardado. |
| Cargar una planilla ([F-08](flujos-de-la-app.md#f-08-cargar-la-planilla-de-jugadores)) | Inicio → partido (legajo) → Cargar planilla de jugadores. | Mantener visible la fecha del encuentro al seleccionar firmantes. Ordenar los avisos debajo de la selección. |
| Registrar tarjetas y resultado ([F-09](flujos-de-la-app.md#f-09-cargar-el-formulario-arbitral)) | Inicio → partido (legajo) → Cargar formulario arbitral. | Confirmar el registro, señalar los cambios derivados y permitir volver al legajo. Si existe una discrepancia, indicar que debe revisarse antes de usar el resultado como oficial. |
| Consultar deuda propia ([F-12](flujos-de-la-app.md#f-12-consultar-las-cuentas-del-equipo)) | Mi equipo → Cuentas del equipo. | Mostrar cargos y pagos autorizados con su fecha. Usar un mensaje específico si falta información para calcular el saldo. |
| Reprogramar ([F-06](flujos-de-la-app.md#f-06-programar-o-suspender-un-partido)) | Inicio → tres puntos del partido → Programar. | Mostrar la fecha anterior y la nueva, los datos que faltan y el resultado del guardado antes de volver al fixture. |

El estado vacío distingue ausencia de registros de un error de lectura. En un fallo de guardado se preserva lo ingresado y se ofrece reintentar. Al abrir una pantalla restringida se muestra el motivo permitido y un camino para volver. Los textos de confirmación nombran la acción completa.

## Criterios de revisión

Comprobá que la búsqueda, las alertas y la acción principal se alcancen desde los bocetos y después en la demo. Para medidas, teclado, contraste y preferencias de movimiento, seguí las [convenciones de accesibilidad](../AGENTS.md#accesibilidad-y-mobile) y las [reglas de animación](../AGENTS.md#reglas-de-animación). Los ejercicios con ambos perfiles y el registro de observaciones se encuentran en la [validación con la Liga](06-validacion-con-el-cliente.md#escenarios-para-revisar).
