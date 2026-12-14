<p align="center">
  <img src="docs/branding/provisorio/logo-circular.svg" alt="Logo de Fútbol Comercial" width="96">
</p>

<h1 align="center">Gestión de la Liga Salteña de Fútbol Comercial</h1>

<p align="center">
  Análisis y propuesta de una app para que la liga sepa <b>quién puede jugar</b> y tenga <b>los papeles de cada partido</b> en un solo lugar.<br>
  <a href="https://matixv23.github.io/RetoIV_Dic_2026_LDFC/Demo/"><b>Abrir la demo →</b></a>
</p>

---

## Quiénes somos

**Equipo de análisis:** Brahian Nuñez · Matias Perez · Candela Carbone · Luis Cartagena · Mateo Kusminsky · Leandro Pereira

**Profesor:** Nicolás Zunini

Hicimos el relevamiento con la liga, el análisis y una demo navegable. Este repositorio es lo que le entregamos al **equipo de desarrollo** para construir el MVP.

## La liga

La **Liga Salteña de Fútbol Comercial** tiene unos 40 años. Nació con equipos de comercios de Salto y hoy también juegan grupos de amigos: **12 equipos, unos 700 jugadores**, una temporada de abril a diciembre y varias canchas. La organiza un **cuerpo neutral** (presidente, tesorero, secretario y vocales) y cada equipo tiene un **delegado**. Hoy todo se lleva en papel, planillas y WhatsApp. [Más sobre la liga →](docs/01-la-liga.md)

## Los dos problemas

En la entrevista aparecieron dos problemas que se llevan la mayor parte del trabajo a mano. El MVP existe para resolverlos.

<table>
<tr>
<td width="50%" valign="top">

### 1. ¿Este jugador puede jugar?

**Hoy:** se cruzan a mano la lista de buena fe, las planillas de cada partido, las tarjetas, las sanciones y las deudas.

**Con la app:** escribís el nombre y ves si está habilitado para el partido y, si no, **por qué**.

<img src="Demo/src/assets/tutorial/capturas/portada-1.webp" alt="Buscador: el jugador no está habilitado porque debe la inscripción">

[Regla de habilitación](docs/05-reglas-de-negocio.md#habilitación) · [F-02 · Saber si un jugador puede jugar](docs/flujos/f-02-puede-jugar.md)

</td>
<td width="50%" valign="top">

### 2. Los papeles de un partido

**Hoy:** las planillas firmadas y el formulario arbitral son papel. Ante una protesta hay que buscarlos y volver a pasarlos.

**Con la app:** abrís el partido y está todo junto: quién firmó, goles, tarjetas, terna y si jugó alguien no habilitado.

<img src="Demo/src/assets/tutorial/capturas/portada-2.webp" alt="Legajo de un partido: firmó un jugador que no estaba habilitado">

[Legajo del partido](docs/historias/05-partidos-y-legajo.md) · [F-09 · Cargar el formulario arbitral](docs/flujos/f-09-formulario-arbitral.md)

</td>
</tr>
</table>

## La demo

**[matixv23.github.io/RetoIV_Dic_2026_LDFC/Demo](https://matixv23.github.io/RetoIV_Dic_2026_LDFC/Demo/)**

<img src="docs/capturas/inicio-escritorio.webp" alt="Inicio de la demo en escritorio, con el fixture" width="100%">

- Entrás como **cuerpo neutral** o como **delegado** con un toque, sin contraseña.
- Los datos son **ficticios** (temporada 2026 simulada) y quedan en tu navegador. «Reiniciar demo» vuelve al inicio.
- En cada pantalla, el botón **Tutorial** explica cómo usarla y el botón **MVP** marca qué de lo que ves entra en el MVP y qué no.
- La demo hace **más que el MVP**: sirve para mostrar el alcance completo. Lo que hay que construir está en [el MVP](docs/02-mvp.md).

[Cómo correrla en tu máquina](Demo/README.md)

## El MVP en pocas líneas

- **41 de 78 historias de usuario**, las imprescindibles y las importantes. [Ver el MVP →](docs/02-mvp.md)
- Dos roles: **cuerpo neutral** (gestiona todo) y **delegado** (su equipo y lo que necesita de los rivales).
- Stack: **Angular**, API en **Node.js con Fastify** y **PostgreSQL 17**. La base ya está en [`database/`](database/).

## Documentación

| | Documento | Qué tiene |
|---|---|---|
| 1 | [La liga](docs/01-la-liga.md) | Cómo trabaja hoy, quién usa la app y los problemas que hay que resolver. |
| 2 | [El MVP](docs/02-mvp.md) | Qué entra y qué no, roles, permisos y menú. |
| 3 | [Historias de usuario](docs/historias/README.md) | Las 78 historias en 10 épicas, con criterios de aceptación. |
| 4 | [Flujos de la app](docs/flujos/README.md) | 19 flujos y 12 subflujos, cada uno con su diagrama. |
| 5 | [Reglas de negocio](docs/05-reglas-de-negocio.md) | Habilitación, inscripción, sanciones, pagos y tabla. |
| 6 | [Modelo del sistema](docs/06-modelo-del-sistema.md) | Casos de uso, contexto y diagramas de los procesos. |
| 7 | [Datos](docs/07-datos.md) | Modelo entidad-relación y modelo físico de la base. |
| 8 | [Pantallas](docs/08-pantallas.md) | Capturas de la demo, pantalla por pantalla. |
| 9 | [Arquitectura](docs/09-arquitectura.md) | Stack, despliegue y qué reutilizar de la demo. |
| 10 | [Guía de diseño](docs/10-guia-de-diseno.md) | Colores, componentes, reglas de UX y glosario. |
| 11 | [Pendientes con la liga](docs/11-pendientes.md) | Lo que falta confirmar y qué supone la demo mientras tanto. |

## Qué hay en el repositorio

| Carpeta | Contenido |
|---|---|
| [`docs/`](docs/) | La documentación de arriba, los diagramas y las [fuentes](docs/01-la-liga.md#fuentes): estatuto, entrevista y planilla de control. |
| [`Demo/`](Demo/) | La demo navegable: HTML, CSS y JavaScript sin dependencias. |
| [`database/`](database/) | Scripts de PostgreSQL 17 y las consultas de la API. |
| [`pdf-generator/`](pdf-generator/) | Genera en PDF las planillas y el formulario arbitral de un partido. |

## Datos personales

El repositorio es **público**. Los jugadores, las cédulas y los resultados de la demo son **inventados**. Las planillas reales tienen datos protegidos por la Ley 18.331: lo que está en [`docs/fuentes/`](docs/fuentes/) se anonimizó antes de subirlo, y los originales no se suben.
