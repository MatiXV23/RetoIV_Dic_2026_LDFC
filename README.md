# RetoIV_Dic_2026_LDFC: gestión de la Liga Salteña de Fútbol Comercial

App web para gestionar la liga: temporadas, fixture, resultados, inscripciones de jugadores, sanciones, habilitaciones, pagos y alertas por partido.

> **Estado:** iteraciones 0 a 3 listas (login simulado, temporada, fixture, equipos, lista de buena fe, legajo del partido, tabla, sanciones, habilitaciones, pases, contabilidad e historial del jugador). Falta la iteración 4: inicio por rol y pulido.
>
> Para verla: `python3 -m http.server 8080` y abrir `http://localhost:8080`. Tests de dominio: `node --test 'src/core/domain/*.test.js'`.
>
> La **demo** se hace en HTML, CSS y JavaScript puros, sin dependencias. El **producto final** lo hará el equipo de desarrollo en Angular. Ver [PLAN.md](PLAN.md#decisiones-técnicas).

## Por dónde empezar

| Archivo | Para qué |
|---|---|
| [PLAN.md](PLAN.md) | Alcance del MVP, roles, modelo de datos, iteraciones y **lo que falta confirmar**. |
| [Relevamiento de la primera entrevista](docs/reuniones/2026-12-02-relevamiento-entrevista-1.md) | Requisitos, criterios de aceptación y preguntas para la próxima reunión. |
| [AGENTS.md](AGENTS.md) | Convenciones de código, estética, UX y trabajo en paralelo. Obligatorio para personas y agentes de IA. |
| [docs/](docs/README.md) | Reglamento, estatuto, planillas, branding y notas de reuniones. |
| [docs/principios-ux-animacion.md](docs/principios-ux-animacion.md) | Los 20 principios de UX y animación que sigue la app. |

## Cómo opinar sobre el plan

- Abrí un **issue** con la duda o la propuesta, o
- abrí una **PR** que modifique `PLAN.md`. Si cambia una suposición, actualizá la tabla "Pendiente de confirmar".

## Datos personales

El repo es público: **no subas datos reales** (cédulas, nombres, teléfonos). Ver [PLAN.md](PLAN.md#datos-personales-y-repo-público).
