# AGENTS.md: guía para personas y agentes que trabajan en este repo

Este archivo es la **fuente única de convenciones** del proyecto. Vale para personas y para agentes de IA (Claude Code, Codex, Copilot, Cursor, etc.). `CLAUDE.md` solo importa este archivo.

El objetivo es que la app parezca **hecha por una sola mano** aunque la hagan varias personas en paralelo.

## Antes de tocar algo

1. Leé [PLAN.md](PLAN.md): alcance, roles, modelo de datos y, sobre todo, la tabla **"Pendiente de confirmar"**.
2. Leé [docs/principios-ux-animacion.md](docs/principios-ux-animacion.md). Las reglas de [Estética y UX](#estética-y-ux) de este archivo son su versión concreta.
3. Fijate en qué iteración y qué feature te toca (PLAN.md → Plan de iteraciones), y trabajá solo dentro de esa zona.

## Qué es el proyecto

Una **demo solo front-end** para gestionar la Liga Salteña de Fútbol Comercial: temporadas, fixture, legajo digital de partidos, lista de buena fe, pases, sanciones, habilitaciones, contabilidad y alertas por partido.

- **Stack: HTML, CSS y JavaScript puros** (módulos ES). Sin frameworks, sin dependencias y sin paso de build.
- No hay backend. Los datos son ficticios y se guardan en memoria y en `localStorage`.
- Hay dos roles: **cuerpo neutral** (acceso total) y **delegado** (su equipo más información pública de los demás, sin datos personales ni deudas ajenas).
- El cliente pidió algo **muy sencillo**: pestañas, pocos pasos, nada rebuscado. Ante la duda, la opción más simple gana.

### Demo en JS, producto en Angular

La demo sirve para validar con el cliente qué hace la app y cómo se ve. **El producto final lo hace el equipo de desarrollo en Angular.** Por eso:

**Lo que sí se cuida, porque se reutiliza tal cual**
- **El CSS**, dividido igual que en Angular: estilos globales (tokens, base, motion, layout) y **un archivo CSS por componente o pantalla**.
- **Las reglas de dominio** (`core/domain`): funciones puras, documentadas con JSDoc y con tests. Pasan casi sin cambios a TypeScript.

**Lo que no se hace: el trabajo del equipo de Angular**
- Nada de mini-frameworks propios: sin sistema de componentes, sin inyección de dependencias, sin estado reactivo casero, sin imitar la sintaxis de Angular.
- Las pantallas son **funciones simples que devuelven HTML** y escuchan eventos. El código de pantalla es descartable; el CSS y el dominio no.

## Comandos

No hay nada que instalar. Hace falta un servidor estático, porque los módulos ES no funcionan abriendo el archivo directo:

```bash
python3 -m http.server 8080
```

Y abrir `http://localhost:8080`. Para los tests de las reglas de dominio, con Node 20 o superior y el runner nativo de Node, sin dependencias:

```bash
node --test 'src/core/domain/*.test.js'
```

## Estructura

```
index.html                    # ZONA COMPARTIDA: carga src/styles/index.css y src/main.js
src/
├── main.js                   # arranque: sesión, layout y router
├── layout.js                 # ZONA COMPARTIDA: header, buscador de jugador, menú lateral y barra inferior
├── rutas.js                  # ZONA COMPARTIDA: una línea por feature (se arma en iteración 0)
├── assets/                   # logo provisorio (C-24)
├── styles/                   # ZONA COMPARTIDA: estilos globales
│   ├── index.css             # solo @import de los demás CSS, en orden
│   ├── tokens.css            # única fuente de colores, espacios, tipografía, sombras, motion
│   ├── base.css              # reset, tipografía base, foco visible
│   ├── motion.css            # utilidades de animación + prefers-reduced-motion
│   └── layout.css            # header, pestañas, barra inferior mobile
├── core/                     # ZONA COMPARTIDA
│   ├── html.js               # template tag html`` que ESCAPA lo interpolado
│   ├── router.js             # router por hash (#/fixture, #/partidos/par-01)
│   ├── formato.js            # fechas, montos (UYU), cédula
│   ├── auth/                 # sesion.js (simulada), permisos.js
│   ├── domain/               # reglas de negocio PURAS, sin DOM (+ *.test.js)
│   │   ├── modelos.js        # @typedef JSDoc de todas las entidades
│   │   ├── habilitacion.js
│   │   ├── sanciones.js
│   │   ├── deuda.js
│   │   ├── tabla-posiciones.js
│   │   ├── fixture.js        # cruces por posición (plantilla supuesta, C-02)
│   │   └── cedula.js         # normalización y dígito verificador
│   └── data/                 # repositorios: funciones async sobre localStorage
│       ├── almacen.js        # única puerta a localStorage; no hay "eliminar", solo "anular"
│       ├── habilitaciones.js # junta los datos y llama a la regla de dominio (no la reimplementa)
│       └── seed/             # datos ficticios, UN archivo por entidad (simulacion.js arma el legajo de los partidos)
├── shared/ui/                # ZONA COMPARTIDA: componentes visuales reutilizables
│   ├── boton.js              # función que devuelve el HTML del componente
│   ├── boton.css             # sus estilos, solo con clases .ui-boton…
│   └── …
└── features/                 # una carpeta por feature; cada una es de quien la tiene asignada
    ├── login/  inicio/  temporada/  equipos/  lista-buena-fe/  pases/  jugadores/
    ├── partidos/  tabla/  sanciones/  habilitaciones/  contabilidad/  usuarios/   (el fixture está dentro de inicio/)
    └── <feature>/
        ├── <pantalla>.js     # export function render(contenedor, params)
        └── <pantalla>.css    # estilos de esa pantalla, bajo la clase raíz .f-<feature>
```

**Cómo se pasa a Angular** (es solo una guía; la migración la hace el equipo de desarrollo):

| En la demo | En Angular |
|---|---|
| `styles/tokens.css`, `base.css`, `motion.css` | Estilos globales del proyecto. |
| `shared/ui/<x>.css` y `features/<f>/<pantalla>.css` | El CSS de cada componente. |
| `core/domain/*.js` con JSDoc | Archivos `.ts` con los mismos nombres. |
| `core/data/*.js` | Los servicios que hablen con el backend. |

### Reglas de dependencias

- `features/*` solo importa de `core/` y `shared/`. **Nunca** importa de otra feature.
- `shared/ui` no conoce el dominio: recibe datos por parámetro y devuelve HTML.
- `core/domain` es JavaScript puro: **sin DOM, sin `localStorage`, sin `fetch`**. Solo recibe datos y devuelve resultados, así se testea con Node.
- Las pantallas **nunca** leen `seed/` ni `localStorage` directo: usan los repositorios de `core/data`.
  - Los repositorios devuelven **Promesas** aunque hoy lean `localStorage`. Así, cuando haya backend, cambia solo su implementación.

## Convenciones de código

**Lenguaje y módulos**
- JavaScript moderno con **módulos ES** (`import` y `export`), `"use strict"` implícito, sin `var`.
- Sin dependencias externas ni CDNs. Si algo parece necesitar una librería, se habla primero.

**Tipos y nombres**
- **Tipos con JSDoc:**
  - las entidades se declaran con `@typedef` en `core/domain/modelos.js`;
  - las funciones de dominio y de `shared/ui` documentan parámetros y retorno.
  - Esto reemplaza a TypeScript en la demo y facilita el pasaje.
- **Nombres del dominio en español**, sin tildes ni ñ en identificadores. Ejemplos: `Jugador`, `Inscripcion`, `Sancion`, `numeroLsf`, `anio`.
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
  - La habilitación se calcula **solo** en `habilitacion.js`. Si otra pantalla la necesita, llama a esa función; no la reimplementa.
  - Siempre recibe la **fecha o el partido** y usa los datos vigentes en ese momento. Ante una protesta hay que saber si el jugador estaba habilitado ese día.
  - En búsquedas, legajos y alertas, el delegado ve el estado permitido del rival. Los motivos privados de deuda o documentación se filtran según C-18 y C-21.
- **Parámetros por temporada:** montos (inscripción, pase, UM, confirmación), umbrales de tarjetas, escala de multas y plazos viven en la `Temporada`. **Nunca** se escriben fijos en el código, porque el reglamento cambia cada año.
- **Nada se borra:** ni sanciones, ni movimientos, ni inscripciones, ni partidos.
  - Los registros se **anulan** con motivo, responsable y fecha, y siguen visibles en el historial.
  - Es un requisito del estatuto (conservar el historial) y del cliente (transparencia).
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

**Azul profundo:** uso mínimo. Solo como color de títulos de sección o de encabezados de tabla, si hace falta un segundo color. Nunca como otro acento que compita con el naranja.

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
| Color de marca | `--color-brand: #FF6600` (naranja del logo, medido; solo decorativo) · `--color-primary: #B84700` (mismo tono oscurecido, para botones y links; texto blanco encima) · `--color-primary-contrast: #FFFFFF` · `--color-brand-2: #0B2A7A` (azul profundo, uso mínimo). El naranja está medido sobre la imagen del logo y el azul está tomado a ojo. Son **provisorios** hasta tener los códigos oficiales (C-24). |
| Color neutro | `--color-bg`, `--color-surface`, `--color-surface-2`, `--color-border`, `--color-text`, `--color-text-muted` (grises fríos) |
| Color de estado | `--color-success`, `--color-warning`, `--color-danger`, `--color-info`, cada uno con su variante `-soft` para fondos. El estado de "advertencia" no tiene que confundirse con el naranja de marca: usá ámbar o amarillo oscuro, siempre con ícono. |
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
| `ui-lista-tabla` | Tabla en desktop y lista de cards en mobile, con búsqueda arriba y orden por encabezado. |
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
- La navegación es plana, por **pestañas**.
- Cualquier dato tiene que estar a **2 o 3 toques** del inicio.
- Nada de menús anidados ni pantallas intermedias que no aportan.
- El **buscador de jugador** (nombre, cédula o número) está siempre visible. Muestra el estado de habilitación en el mismo resultado, sin tener que entrar al detalle.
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
- El logo arriba a la izquierda lleva al inicio.
- Menú lateral en desktop y barra inferior en mobile, con 5 ítems como máximo.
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
| **Cupo** | Primera, Oriundo o Juvenil. |
| **Pase** | Cambio de equipo, entre temporadas o el **día de pases**. |
| **Descartado** | Jugador que jugó en la liga oficial durante la temporada. |
| **Habilitado / No habilitado** | — |
| **Sanción** | Con estado **vigente**, **cumplida** o **anulada**. |
| **Multa** | Sanción económica a un equipo. |
| **Temporada** | De abril a diciembre. |
| **Rueda** | Primera rueda y segunda rueda. |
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
9. **Sin dependencias:** no se agregan librerías, frameworks, CDNs ni `package.json` sin acordarlo antes.
10. **Commits:** Conventional Commits en español, por ejemplo `feat(sanciones): descontar fechas cumplidas` o `fix(jugadores): validar dígito de cédula`.

### Checklist antes de abrir una PR

- [ ] `node --test 'src/core/domain/*.test.js'` pasa y la demo abre sin errores en consola.
- [ ] Probado en 375 px y en desktop, con los **dos roles** (cuerpo neutral y delegado).
- [ ] Sin montos ni umbrales fijos en el código: salen de los parámetros de la temporada.
- [ ] Nada se borra: los registros se anulan con motivo.
- [ ] Sin colores, espacios ni duraciones hardcodeados; todo con tokens.
- [ ] Animaciones según las reglas, y probado con *reduced motion*.
- [ ] Reglas nuevas de negocio en `core/domain` con tests.
- [ ] Suposiciones marcadas con `TODO(C-xx)`. Si apareció una nueva duda, se agregó a la tabla de PLAN.md.
- [ ] Sin datos personales reales.

## Datos y privacidad

El repo es **público**.

- No se suben cédulas, nombres ni datos reales: se anonimizan antes.
- Los originales van en `docs/_privado/` (ignorado por git) o fuera del repo.
- En el seed, los jugadores y los datos personales son siempre ficticios. Los nombres de los equipos reales sí se pueden usar (PLAN.md, D-05).

## Para agentes de IA

- Seguí todo lo anterior. Ante una duda entre "hacerlo rápido" y "hacerlo según estas reglas", ganan las reglas.
- **No inventes reglas de negocio.**
  - Si está en "Pendiente de confirmar", usá la suposición documentada y marcala con `TODO(C-xx)`.
  - Si no está, preguntá a la persona y proponé agregarla a la tabla.
- Quedate dentro de la carpeta de la feature de la tarea. Si hace falta tocar zona compartida, decilo y separalo en otro cambio.
- No agregues dependencias ni frameworks, no cambies la configuración del proyecto y no reformatees archivos sin que te lo pidan.
- No construyas abstracciones que imiten un framework (componentes con ciclo de vida, inyección de dependencias, estado reactivo propio). La demo es simple a propósito: el producto en Angular lo hace el equipo de desarrollo.
- Reutilizá `shared/ui` y los tokens. Antes de escribir CSS nuevo, buscá cómo se resolvió algo parecido en otra pantalla.
- Si cambia el alcance o se confirma algo, actualizá PLAN.md: la tabla de pendientes y el historial.
