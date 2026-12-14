# AGENTS.md: guía para personas y agentes que trabajan en este repo

Este archivo es la **fuente única de convenciones** del proyecto. Vale para personas y para agentes de IA (Claude Code, Codex, Copilot, Cursor, etc.). `CLAUDE.md` solo importa este archivo.

El objetivo es que la app parezca **hecha por una sola mano** aunque la hagan varias personas en paralelo.

## Antes de tocar algo

1. Leé el [plan de la demo](PLAN.md) para ubicar el alcance y las decisiones abiertas. Consultá la [ingeniería de requisitos](docs/03-ingenieria-de-requisitos.md) y el [modelo del sistema](docs/04-modelado-del-sistema.md) para trabajar sobre reglas y datos.
2. Leé [docs/principios-ux-animacion.md](docs/principios-ux-animacion.md). Las reglas de [Estética y UX](#estética-y-ux) de este archivo son su versión concreta.
3. Fijate en qué iteración y qué feature te toca (PLAN.md → Plan de iteraciones), y trabajá solo dentro de esa zona.

## Qué es el proyecto

Consultá el [alcance de la demo](PLAN.md#alcance) y la [arquitectura y transición al producto](docs/07-diseno-tecnico-y-arquitectura.md).

## Comandos

Seguí el [procedimiento para ejecutar y verificar la demo](docs/07-diseno-tecnico-y-arquitectura.md#ejecución-y-verificación-cuando-exista-la-demo).

## Estructura

El [árbol de archivos previsto](docs/07-diseno-tecnico-y-arquitectura.md#estructura-prevista) muestra dónde vive cada módulo. La [coordinación de cambios](#trabajo-en-paralelo) identifica las zonas compartidas.

### Reglas de dependencias

- `features/*` solo importa de `core/` y `shared/`. **Nunca** importa de otra feature.
- `shared/ui` no conoce el dominio: recibe datos por parámetro y devuelve HTML.
- `core/domain` es JavaScript puro: **sin DOM, sin `localStorage`, sin `fetch`**. Solo recibe datos y devuelve resultados, así se testea con Node.
- Las pantallas **nunca** leen `seed/` ni `localStorage` directo: usan los repositorios de `core/data`.

## Convenciones de código

**Lenguaje y módulos**
- JavaScript moderno con **módulos ES** (`import` y `export`), `"use strict"` implícito, sin `var`.
- Respetá el [stack de la demo](docs/07-diseno-tecnico-y-arquitectura.md#arquitectura-de-la-demo). Coordiná con el equipo antes de incorporar una dependencia, un framework o un recurso de CDN.

**Tipos y nombres**
- **Tipos con JSDoc:**
  - las entidades se declaran con `@typedef` en `core/domain/modelos.js`;
  - las funciones de dominio y de `shared/ui` documentan parámetros y retorno.
- **Nombres del dominio en español**, sin tildes ni ñ en identificadores. Ejemplos: `Jugador`, `Inscripcion`, `Sancion`, `anio`.
- **Atributos de las entidades en snake_case**, igual que en el [MER](docs/diagramas/mer-demo.md): `equipo_temporada_id`, `numero_lbf`, `monto_restante`. Vale para las propiedades de los `@typedef` de `core/domain/modelos.js`, incluidos los parámetros de la temporada, en todo el código y el seed. Variables, funciones y propiedades que no son de una entidad siguen en camelCase.
- Archivos en `kebab-case`: `lista-buena-fe.js`, `tabla-posiciones.css`.

**Pantallas**
- Cada pantalla exporta `render(contenedor, params)`. Esa función pinta el HTML y engancha los eventos con **delegación** (un listener en el contenedor). No hay `onclick` en el HTML.
- **Seguridad:** todo HTML se arma con el template tag `html` de `core/html.js`, que escapa lo interpolado. Nunca se arma `innerHTML` concatenando strings con datos.
- **Elementos nativos antes que JS propio:** `<dialog>` para modales, `popover` para menús, `<details>` para lo plegable, y validación nativa de formularios.

**Datos**
- IDs: `string`. En el seed los IDs son legibles y estables (`eq-01`, `jug-0001`, `par-r1-01-03`). Lo que se crea en runtime usa `crypto.randomUUID()`.
- Fechas: strings ISO en los modelos. Se formatean solo en la vista (`dd/mm/aaaa`, locale `es-UY`) con `core/formato.js`.
- Montos: `number` en UYU. Se muestran con `Intl.NumberFormat('es-UY', { style: 'currency', currency: 'UYU' })`, desde `core/formato.js`.

**Reglas transversales**
- Permisos: **centralizados** en `core/auth/permisos.js`, con una función tipo `puede(usuario, accion, recurso)`. Ninguna pantalla compara strings de rol.
- Reglas de negocio: se escriben como funciones puras en `core/domain`, **con tests** (`*.test.js` con `node:test`).
  - Centralizá el cálculo en `habilitacion.js`. Su contrato debe seguir la [regla de habilitación](docs/03-ingenieria-de-requisitos.md#regla-de-habilitación).
  - Aplicá la [matriz de permisos](docs/03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) también en el buscador, el legajo y las alertas.
- Implementá los [parámetros de temporada y la trazabilidad de cambios](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio) en las funciones de dominio.
- Suposiciones: si una regla depende de algo de la tabla "Pendiente de confirmar" de PLAN.md, se implementa la suposición documentada y se marca con `// TODO(C-xx): <qué falta confirmar>`.

### Reglas de CSS

La división tiene que poder copiarse a Angular sin desarmar nada.

- **Globales** (`src/styles/`):
  - solo tokens, reset y base, motion y layout general;
  - nada específico de una pantalla.
- **Por componente** (`shared/ui/<x>.css`):
  - todas sus clases empiezan con `ui-<x>` y usan BEM (`.ui-boton`, `.ui-boton--primario`, `.ui-boton__icono`);
  - no estilan nada fuera de su bloque.
- **Por pantalla** (`features/<f>/<pantalla>.css`):
  - todo va bajo la clase raíz de la pantalla (`.f-sanciones …`);
  - una pantalla **no** redefine estilos de un componente `ui-`: si necesita una variante, se agrega al componente en una PR aparte.
- **Valores:** solo variables de `tokens.css`. Sin `!important`, sin estilos inline, sin IDs como selectores.
- **Registro:** cada CSS nuevo se registra con una línea `@import` en `src/styles/index.css`, al final de su grupo. Es zona compartida: se agrega, no se reordena.

## Estética y UX

Todo lo visual sale de los **tokens** de `src/styles/tokens.css`.

- **Prohibido** escribir colores hex, `px` de espaciado, sombras o duraciones sueltas en un componente.
- Si falta un token, se agrega al archivo de tokens en una PR aparte.
- Los colores de marca salen de las piezas de la liga (C-24). Los códigos exactos están pendientes y cambiarlos tiene que ser editar un solo archivo.

### Identidad visual: minimalista, con el logo y poco más

La liga usa un logo blanco (un molinete de franjas con el texto "FUTBOL COMERCIAL") sobre **naranja**. En redes también usa **azul profundo**. Para la app, el pedido es: **simple de entender, minimalista, con el logo de la liga y no mucho más.**

**Fondo y color**
- Fondo claro, superficies blancas y mucho aire.
- **Un solo color de acento: el naranja.** Todo lo demás en grises neutros.

**El logo**
- Va arriba a la izquierda, en un header claro, y lleva al inicio.
- Usá la **versión circular naranja** (el logo blanco dentro del círculo naranja), que funciona sobre fondo claro.
- La **versión blanca** solo va sobre naranja o azul sólidos.
- El único momento "de marca" es la **pantalla de login**: fondo naranja con el logo blanco.

**Lo que NO se usa en la app**
- Gradientes, brillos, reflejos, texturas, fondos de foto.
- La tipografía condensada en mayúsculas de las piezas de redes.

Todo eso es estética de redes sociales; en la app la UI usa solo la fuente del sistema.

**Azul profundo:** uso mínimo. Solo como color de títulos (el de cada pantalla y los de sección) o de encabezados de tabla. Nunca como otro acento que compita con el naranja.

**Escudos de los equipos**
- Van chicos (24 a 32 px) al lado del nombre del equipo en fixture, tabla y legajo. Ayudan a reconocer los equipos (Jakob).
- Si falta el escudo: las iniciales del equipo en un círculo gris neutro.

**Tabla de posiciones:** mismo orden de columnas que usa la liga en sus piezas (posición, escudo, equipo, PJ, DIF, PTS). Columnas extra, como PG, PE, PP, GF y GC, se pueden mostrar en desktop.

**Contraste del naranja**
- El naranja del logo (`--color-brand`) tiene contraste **2,9:1** contra blanco, así que **no sirve para texto** ni para texto blanco encima.
- Se usa solo en superficies grandes o decorativas: el círculo del logo, el indicador de pestaña activa, la pantalla de login.
- Para botones y links está `--color-primary`, un naranja oscurecido con contraste 5,3:1 con texto blanco.

### Tokens base

Se implementan en la iteración 0.

| Grupo | Tokens |
|---|---|
| Color de marca | `--color-brand: #FF6600` (naranja del logo, medido; solo decorativo) · `--color-primary: #B84700` (mismo tono oscurecido, para botones y links; texto blanco encima) · `--color-primary-contrast: #FFFFFF` · `--color-brand-2: #0B0B6E` (azul marino, uso mínimo). El naranja está medido sobre la imagen del logo; el marino, el azul, el lila y el durazno salen de los documentos del equipo (el backlog de historias), para que la app y los documentos se vean iguales. Son **provisorios** hasta tener los códigos oficiales (C-24). |
| Color neutro | `--color-bg`, `--color-surface`, `--color-surface-2`, `--color-border`, `--color-text`, `--color-text-muted` (grises azulados, de la familia de los documentos; el gris de los documentos, `#8A8FAB`, no llega a AA y se oscurece a `#5E6283` para el texto) |
| Color de estado | `--color-success`, `--color-warning`, `--color-danger`, `--color-info` (el azul `#1717B0` de los documentos, con el lila `#EEF0FC` de fondo), cada uno con su variante `-soft` para fondos. El estado de "advertencia" no tiene que confundirse con el naranja de marca: usá ámbar o amarillo oscuro, siempre con ícono. |
| Espacio | Escala de 4 px: `--space-1` (4), `--space-2` (8), `--space-3` (12), `--space-4` (16), `--space-5` (24), `--space-6` (32), `--space-7` (48) |
| Tipografía | Fuente del sistema (`system-ui, …`) hasta tener branding. Escala: `--text-xs` (12), `--text-sm` (14), `--text-md` (16, base), `--text-lg` (18), `--text-xl` (22), `--text-2xl` (28). Números de tablas y resultados con `font-variant-numeric: tabular-nums`. |
| Radio | `--radius-sm` (6), `--radius-md` (10), `--radius-lg` (16), `--radius-full` |
| Elevación | `--shadow-1`, `--shadow-2`, `--shadow-3`, todas con **una misma fuente de luz** (desde arriba). Más elevación = más arriba en la jerarquía: card < dropdown < dialog. |
| Motion | `--dur-micro` 150ms · `--dur-overlay` 200ms · `--dur-panel` 250ms · `--dur-page` 300ms. `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` · `--ease-in: cubic-bezier(0.55, 0, 1, 0.45)` · `--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)` |
| Tamaños | `--hit-min: 44px` · breakpoints `600`, `900` y `1200` · ancho máximo de contenido `1200px` |
| Capas | `--z-nav`, `--z-dropdown`, `--z-dialog`, `--z-toast` |

### Componentes compartidos (`shared/ui`)

Cada componente es un par de archivos: `shared/ui/<x>.js` (una función que recibe datos y devuelve HTML) y `shared/ui/<x>.css` (sus estilos).

Antes de crear un componente, buscá si ya existe acá. Si necesitás algo genérico que no está, se agrega a `shared/ui` en una PR aparte. No se crean variantes locales dentro de una feature.

| Componente | Uso |
|---|---|
| `ui-boton` | Variantes `primario`, `secundario`, `fantasma` y `peligro`. **Un solo `primario` por pantalla.** |
| `ui-tarjeta` | Contenedor con elevación 1. |
| `ui-estado` | Badge de estado: habilitado, no habilitado, pendiente, sanción vigente o cumplida, con deuda. Siempre lleva **ícono + texto**, nunca solo color. |
| `ui-escudo` | Escudo del equipo (24 a 32 px) o, si falta, sus iniciales en un círculo neutro. |
| `ui-alerta` | Panel de alerta, por ejemplo los no habilitados de un partido. |
| `ui-lista-tabla` | Tabla en desktop y lista de filas en mobile (título, un dato destacado a la derecha y el resto debajo), con búsqueda arriba y orden por encabezado. Variante `compacta` para tablas cortas que siguen siendo tabla en mobile, como las posiciones. |
| `ui-partido` | Fila de un partido: local, hora o resultado y visitante, con los escudos junto al centro y el detalle (cancha, estado) debajo. Se usa en el fixture, el sitio público y la temporada. |
| `ui-plegable` | Tarjeta que se abre y se cierra, sobre `<details>`: las fechas del fixture y las secciones que se usan poco. |
| `ui-segmentos` | Control segmentado para elegir una entre pocas vistas de la misma pantalla (la rueda, cómo ver una lista). |
| `ui-chips` | Fichas de filtro arriba de una lista ("Todos", "Habilitados", "No habilitados"). |
| `ui-campo` | Label, control, ayuda y error. Todo input va dentro de uno. |
| `ui-input-cedula`, `ui-input-monto` | Inputs tolerantes (ver la ley de Postel más abajo). |
| `ui-dialogo`, `ui-menu` | Sobre elementos nativos: `<dialog>` y `popover`. |
| `ui-skeleton`, `ui-vacio`, `ui-toast` | Estados de carga, vacío y confirmación. |

### Reglas de animación

Salen de los principios 1 a 12 y del 20.

- **Qué se anima:** solo `transform` y `opacity`. Nunca `width`, `height`, `top` ni `left`.
- **Press:** botones y cards clickeables usan `transform: scale(0.97)` con `--dur-micro` (squash & stretch sutil).
- **Overlays** (dialog, menú, toast):
  - entran con opacidad + `scale(0.96 → 1)` o un desplazamiento corto, con `--ease-out`;
  - salen con `--ease-in`, en un ~75 % de la duración de entrada;
  - los dialogs oscurecen el fondo (staging).
- **Drawer o bottom sheet:** se permite un spring sutil (follow through). En ningún otro lado.
- **Listas:** stagger de 30 ms por ítem, como máximo 8 ítems, y **solo en la primera carga** de una pantalla.
- **Lo que NO se anima** (frecuencia de uso):
  - cambio de tab;
  - navegación del menú;
  - filtros, orden y paginación;
  - cualquier acción disparada por teclado.
- **Feedback de error:** un *shake* corto y único del campo, más el mensaje. **Éxito:** un check animado al guardar. Nada de confeti.
- **Loaders:** spinners y barras de progreso usan `linear`; todo lo demás usa easing.
- **Reduced motion:** `prefers-reduced-motion: reduce` apaga todas las animaciones (regla global en `motion.css`). No hay que repetirla en cada componente.

### Reglas de UX

Salen de los principios 13 a 19 y del pedido del cliente.

**Sencillez (pedido del cliente)**
- Aplicá el [mapa de navegación](docs/05-diseno-funcional.md#navegación).
- Cualquier dato tiene que estar a **2 o 3 toques** del inicio.
- Nada de menús anidados ni pantallas intermedias que no aportan.
- Las listas largas tienen búsqueda y filtros arriba, más paginación o scroll virtual. Nunca se cargan todos los ítems de golpe sin forma de filtrar.

**Fitts y áreas de toque**
- Todo lo tocable mide como mínimo `--hit-min` (44 × 44). Si el ícono es más chico, se agranda con padding o con `::before`.
- En mobile, la acción principal va abajo, al alcance del pulgar: botón ancho fijo al pie o en la barra inferior.
- Las acciones destructivas van separadas de las frecuentes y siempre piden confirmación.

**Hick**
- Una acción primaria por pantalla. Las secundarias van en un menú "Más".
- Los filtros avanzados van plegados.
- Los formularios largos se dividen en secciones o pasos.

**Miller (chunking)**
- Cédula como `1.234.567-8`, teléfono como `099 123 456`.
- Secciones de formulario de unos 5 campos como máximo.

**Doherty**
- Toda acción responde en menos de 400 ms.
- *Skeleton* en listas y detalles, nunca pantalla en blanco.
- *Optimistic UI* al guardar: se muestra el cambio enseguida y se revierte con un toast si falla.

**Postel**
- La cédula acepta `12345678`, `1.234.567-8` o `1234567-8`. Se normaliza a dígitos y se valida el dígito verificador.
- Los montos aceptan `1500`, `1.500` o `$ 1500`.
- Las fechas aceptan `1/12/2026` o `01-12-2026`.
- Se normaliza internamente y la salida se muestra siempre en el mismo formato.

**Jakob**
- La búsqueda (lupa) va arriba de cada lista.
- Las tablas se ordenan haciendo click en el encabezado.

**Staging**
- En un jugador, lo primero que se ve es su **estado de habilitación**.
- En un partido, las **alertas van arriba**, antes que cualquier otro dato.

### Accesibilidad y mobile

- **Mobile-first.** Probá cada pantalla a **375 px** de ancho y en desktop. Los delegados usan el celular en la cancha.
- Contraste AA. Foco siempre visible: nunca `outline: none` sin reemplazo.
- HTML semántico, `label` en todos los inputs, `aria-live` en los toasts.
- **El estado nunca se comunica solo con color:** siempre va ícono más texto.

### Textos (UI copy)

- Español rioplatense con **voseo**: "Inscribí", "Guardá", "Revisá la cédula".
- Los botones dicen qué hacen: "Inscribir jugador", "Cargar formulario arbitral". Nada de "Aceptar" ni "OK".
- Los errores dicen qué pasó y cómo seguir: "La cédula no es válida. Revisá el dígito verificador."
- Glosario fijo; usá siempre estos términos:

| Término | Cómo usarlo |
|---|---|
| **Cuerpo neutral** | El rol de la organización: presidente, vice, tesorero, secretario y vocales. No "admin" ni "interno". |
| **Delegado** | El responsable de un equipo ante la liga. |
| **Lista de buena fe** | La lista **anual** de jugadores de un equipo. |
| **Inscripción** | Un renglón de la lista de buena fe. No "fichaje" ni "alta". |
| **Número** | El número del jugador en la lista de buena fe (relación con el N° LSF en C-05). |
| **Cupo** | Primera, Oriundo o Juvenil. Quien no ocupa un cupo es **Libre**. |
| **Pase** | Cambio de equipo, entre temporadas o el **día de pases**. |
| **Descartado** | Jugador que jugó en la liga oficial durante la temporada. |
| **Habilitado / No habilitado** | — |
| **Sanción** | Con estado **vigente**, **cumplida** o **anulada**. |
| **Multa** | Sanción económica a un equipo. |
| **Temporada** | De abril a diciembre. |
| **Rueda** | Cada fase de la temporada (Apertura, Clausura, Liguilla). Cuántas hay y cómo se llaman se decide cada año. |
| **Apertura / Clausura** | Los nombres habituales de la primera y la segunda rueda. En pantalla va el nombre de la rueda, no "1.ª rueda" ni "2.ª rueda". |
| **Liguilla** | — |
| **Fecha** | La jornada. |
| **Partido** | — |
| **Cancha** | — |
| **Legajo del partido** | Todo lo de un partido en una pantalla. |
| **Planilla de jugadores** | La que firman los jugadores en cada partido; quien firma, jugó. |
| **Formulario arbitral** | No "bitácora". |
| **Terna** | Los tres árbitros. |
| **Cargo** | Lo que alguien debe. |
| **Movimiento** | Ingreso o egreso del tesorero. |
| **Deuda** | — |
| **UM** | Unidad monetaria de la liga. |
| **UR** | Unidad reajustable. |

## Trabajo en paralelo

El objetivo es que dos personas trabajen a la vez sin pisarse.

1. **Dueño por carpeta.**
   - Cada carpeta de `features/` tiene un dueño según PLAN.md → Plan de iteraciones.
   - Si tocás la feature de otro, coordinalo antes.
   - `index.html`, `src/main.js`, `src/rutas.js`, `src/styles/`, `core/`, `shared/` y `seed/` son **zona compartida**.
2. **Cambios en zona compartida:**
   - van en una PR **aparte, chica, que se mergea primero**, y se avisa al otro;
   - mejor si son **aditivos** (campo opcional nuevo, componente nuevo) que si modifican lo existente.
3. **Ramas:**
   - una por tarea, desde `main`: `feat/<feature>-<descripcion>`, `fix/...`, `docs/...`;
   - `main` siempre funciona: la demo abre sin errores en consola.
4. **PRs chicas** (ideal: menos de 400 líneas), una feature por PR. El otro la revisa. Se mergean con *squash*.
5. **Actualizá tu rama con `main` todos los días** (`git pull --rebase origin main`). Un conflicto chico hoy es mejor que uno grande el viernes.
6. **Rutas y estilos:** en la iteración 0 se registran **todas** las features en `src/rutas.js` (una línea cada una) y sus CSS en `src/styles/index.css`. Después cada persona trabaja solo dentro de su carpeta `features/<feature>/`.
7. **Datos semilla:** un archivo por entidad con IDs estables. Agregar datos se hace al final del archivo. No se reordena ni se reformatea.
8. **Formato:** respetá el `.editorconfig` (2 espacios, LF) y el estilo del archivo que tocás. No reformatees, renombres ni muevas archivos que no son parte de tu tarea.
9. **Dependencias:** seguí las [convenciones de código](#convenciones-de-código) antes de cambiar la configuración del proyecto.
10. **Commits:** Conventional Commits en español, por ejemplo `feat(sanciones): descontar fechas cumplidas` o `fix(jugadores): validar dígito de cédula`.

### Checklist antes de abrir una PR

- [ ] Comprobé la [ejecución y verificación](docs/07-diseno-tecnico-y-arquitectura.md#ejecución-y-verificación-cuando-exista-la-demo) y los [casos de validación aplicables](docs/06-validacion-con-el-cliente.md#escenarios-para-revisar).
- [ ] Revisé el cambio contra las [reglas de negocio](docs/03-ingenieria-de-requisitos.md#reglas-de-negocio), las [convenciones de código](#convenciones-de-código) y las [reglas de diseño](#estética-y-ux).
- [ ] Apliqué la [política de datos y privacidad](#datos-y-privacidad).

## Datos y privacidad

El repositorio es **público**. Las planillas reales tienen cédulas y datos personales, protegidos por la Ley 18.331 de Protección de Datos Personales. La Liga solicitó restringir el acceso a la información personal de los jugadores.

- Anonimizá las muestras antes de subirlas. Sustituí cédulas y nombres de jugadores, y omití los nombres de las personas entrevistadas.
- Guardá los originales en `docs/_privado/`, que Git ignora, o fuera del repositorio.
- Usá jugadores y datos personales ficticios en el seed. El uso de nombres públicos de equipos se rige por [D-05](PLAN.md#decisiones-abiertas-del-equipo-internas).

## Para agentes de IA

- Seguí todo lo anterior. Ante una duda entre "hacerlo rápido" y "hacerlo según estas reglas", ganan las reglas.
- **No inventes reglas de negocio.**
  - Si está en "Pendiente de confirmar", usá la suposición documentada y marcala con `TODO(C-xx)`.
  - Si no está, preguntá a la persona y proponé agregarla a la tabla.
- Quedate dentro de la carpeta de la feature de la tarea. Si hace falta tocar zona compartida, decilo y separalo en otro cambio.
- Seguí las [convenciones de código](#convenciones-de-código) para las dependencias. Limitá los cambios de configuración y formato a los archivos y decisiones que correspondan a la tarea.
- Usá funciones simples para las pantallas. El stack de la demo prescinde de ciclos de vida de componentes, inyección de dependencias y estado reactivo propio.
- Reutilizá `shared/ui` y los tokens. Antes de escribir CSS nuevo, buscá cómo se resolvió algo parecido en otra pantalla.
- Si cambia el alcance o se confirma algo, actualizá PLAN.md: la tabla de pendientes y el historial.
