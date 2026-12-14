# 10. Guía de diseño

[← Arquitectura](09-arquitectura.md) · Siguiente: [Pendientes con la liga →](11-pendientes.md)

La liga pidió una app **simple de entender, minimalista, con el logo y no mucho más**. Todos los valores salen de [`tokens.css`](../Demo/src/styles/tokens.css): ningún componente escribe colores, espacios ni duraciones sueltas.

## Identidad

- Fondo claro, superficies blancas y mucho aire. **Un solo color de acento: el naranja.** El resto, grises neutros.
- Logo arriba a la izquierda, versión **circular naranja**. La blanca solo va sobre naranja (la pantalla de login). [Archivos del logo](branding/provisorio/) (provisorios). [C-24](11-pendientes.md#c-24)
- Nada de gradientes, brillos, texturas ni la tipografía de las piezas de redes. Fuente del sistema.
- Escudos de los equipos chicos (24 a 32 px) junto al nombre; si falta, las iniciales en un círculo gris.

| Token | Color | Para qué |
|---|---|---|
| `--color-brand` | `#FF6600` | Naranja del logo. **Solo decorativo**: 2,9:1 contra blanco, no sirve para texto. |
| `--color-primary` | `#B84700` | Botones y links, con texto blanco (5,3:1). |
| `--color-brand-2` | `#0B0B6E` | Azul marino, solo en títulos y encabezados de tabla. |
| `--color-text` / `--color-text-muted` | `#2B2D42` / `#5E6283` | Texto. |
| `--color-success` · `--color-warning` · `--color-danger` · `--color-info` | `#1E7A3E` · `#8A5A00` · `#B42318` · `#1717B0` | Estados, cada uno con su fondo `-soft`. |

**Espacios** en escala de 4 px (`--space-1` a `--space-7`) · **Texto** de 12 a 28 px (`--text-xs` a `--text-2xl`) · **Radios** 6, 10 y 16 px · **Sombras** `--shadow-1` a `--shadow-3`, una sola fuente de luz.

## Componentes

Cada componente de [`Demo/src/shared/ui/`](../Demo/src/shared/ui/) es una función que recibe datos y devuelve HTML, más su CSS. En Angular, uno por componente.

| Componente | Uso |
|---|---|
| `boton` | Primario, secundario, fantasma y peligro. **Un solo primario por pantalla.** |
| `estado` | Habilitado, no habilitado, sanción, deuda. **Siempre ícono + texto**, nunca solo color. |
| `partido` | Fila de un partido: local, hora o resultado y visitante, con los escudos. |
| `lista-tabla` | Tabla en escritorio y lista de filas en el celular, con búsqueda y orden por columna. |
| `alerta` | Panel de aviso, como los no habilitados de un partido. |
| `escudo` · `chips` · `segmentos` · `plegable` | Escudo o iniciales · filtros arriba de una lista · elegir entre pocas vistas · secciones que se abren. |
| `campo` · `input-cedula` · `input-monto` | Label, control, ayuda y error. Los inputs aceptan formatos variados. |
| `dialogo` · `menu` · `toast` · `skeleton` · `vacio` | Sobre elementos nativos (`<dialog>`, `popover`). Carga, vacío y confirmación. |

## Reglas de UX

- **Celular primero.** Cada pantalla se prueba a 375 px. La acción principal va abajo, al alcance del pulgar.
- **2 o 3 toques** a cualquier dato. Sin menús anidados ni pantallas intermedias.
- **Lo importante primero:** en un jugador, su estado de habilitación; en un partido, las alertas.
- **Áreas de toque** de 44 × 44 px como mínimo.
- **Listas largas** con búsqueda y filtros arriba; las tablas se ordenan tocando el encabezado.
- **Respuesta en menos de 400 ms.** *Skeleton* al cargar; al guardar, se muestra el cambio enseguida y se revierte con un aviso si falla.
- **Formatos tolerantes:** la cédula acepta `12345678`, `1.234.567-8` o `1234567-8`; los montos, `1500`, `1.500` o `$ 1500`. Se muestran siempre igual: cédula `1.234.567-8`, montos en pesos uruguayos, fechas `dd/mm/aaaa`.
- **Acciones destructivas** separadas de las frecuentes y con confirmación.
- **Accesibilidad:** contraste AA, foco siempre visible, `label` en todos los inputs.

### Animación

- Solo `transform` y `opacity`. Botones: `scale(0.97)` al tocar. Diálogos y menús entran en 200 ms y salen más rápido.
- No se anima lo frecuente: cambiar de pestaña, filtrar, ordenar, navegar el menú.
- Error: un *shake* corto del campo y el mensaje. Éxito: un check. Nada de confeti.
- `prefers-reduced-motion` apaga todo.

## Textos

Español rioplatense con **voseo**: «Inscribí», «Guardá», «Revisá la cédula». Los botones dicen qué hacen («Inscribir jugador», no «Aceptar»). Los errores dicen qué pasó y cómo seguir: «La cédula no es válida. Revisá el dígito verificador.»

### Glosario

| Término | Significado |
|---|---|
| **Cuerpo neutral** | El rol de la organización: presidente, vice, tesorero, secretario y vocales. No «admin». |
| **Delegado** | El responsable de un equipo ante la liga. |
| **Lista de buena fe** | La lista **anual** de jugadores de un equipo. |
| **Inscripción** | Un renglón de la lista de buena fe. No «fichaje» ni «alta». |
| **Número** | El número del jugador en la lista de buena fe. |
| **Cupo** | Primera, Oriundo o Juvenil. Quien no ocupa cupo es **Libre**. |
| **Pase** | Cambio de equipo, entre temporadas o el día de pases. |
| **Descartado** | Jugador que jugó en la liga oficial durante la temporada. |
| **Temporada** · **Rueda** · **Fecha** | De abril a diciembre · cada fase (Apertura, Clausura, Liguilla) · cada jornada. |
| **Legajo del partido** | Todo lo de un partido en una pantalla. |
| **Planilla de jugadores** | La que firman los jugadores en cada partido: quien firma, jugó. |
| **Formulario arbitral** | Lo que completa la terna. No «bitácora». |
| **Terna** | Los tres árbitros. |
| **Sanción** | Vigente, cumplida o anulada. Una **multa** es una sanción económica a un equipo. |
| **Cargo** · **Movimiento** · **Deuda** | Lo que alguien debe · un ingreso o egreso de la caja · lo que falta pagar. |
| **UM** · **UR** | Unidad monetaria de la liga · unidad reajustable. |

---

[← Arquitectura](09-arquitectura.md) · Siguiente: [Pendientes con la liga →](11-pendientes.md)
