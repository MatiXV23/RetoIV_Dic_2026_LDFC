# Documentos del proyecto

## Etapas del proyecto

| Etapa | Qué contiene | Estado |
| --- | --- | --- |
| [01. Relevamiento de información](01-relevamiento-de-informacion.md) | Contexto, necesidades, actores, fuentes e insumos faltantes. | Basado en la primera entrevista |
| [02. Análisis del negocio](02-analisis-del-negocio.md) | Procesos actuales, problemas y prioridades de mejora. | Para revisar con la Liga |
| [03. Ingeniería de requisitos](03-ingenieria-de-requisitos.md) | Catálogo funcional y no funcional, reglas y criterios de aceptación. | Reglas sujetas a validación |
| [Historias de usuario](historias-de-usuario.md) | Complementa la etapa 03: historias por grupo, con prioridad, si entran en el MVP y su estado en la demo. | Propuesta para revisar con la Liga |
| [04. Modelado del sistema](04-modelado-del-sistema.md) | [Flujo de datos](04-modelado-del-sistema.md#dfd-de-nivel-1), [casos de uso](04-modelado-del-sistema.md#diagrama-de-casos-de-uso), entidades, secuencia y [estados](04-modelado-del-sistema.md#estado-de-una-suspensión-deportiva). | Modelo conceptual |
| [05. Diseño funcional](05-diseno-funcional.md) | Navegación, flujos y bocetos para celular y escritorio. | Bocetos para revisión |
| [Flujos de la app](flujos-de-la-app.md) | Complementa la etapa 05: los flujos principales y los subflujos de la demo, con un diagrama de flujo cada uno. | Describe la demo actual |
| [06. Validación con el cliente](06-validacion-con-el-cliente.md) | Guion, casos, registro de correcciones y acta de alcance. | Aprobación pendiente |
| [07. Diseño técnico y arquitectura](07-diseno-tecnico-y-arquitectura.md) | Arquitectura de la demo, decisiones de producto, ejecución y migración. | Diseño técnico |

## Dónde actualizar cada dato

Usá la etapa de la tabla como referencia del tema. Para mencionarlo en otra página, enlazá a su sección. Esto también aplica a diagramas, tablas y ejemplos de validación.

- El [plan](../PLAN.md) registra los pendientes C-xx, las decisiones D-xx, los insumos por recibir y el orden de implementación.
- Las [notas de la entrevista](reuniones/2026-12-02-entrevista-1.md) quedan como registro histórico. Su [relevamiento](reuniones/2026-12-02-relevamiento-entrevista-1.md#fuente-y-trazabilidad) conserva la relación con la evidencia y las preguntas de seguimiento.
- [AGENTS.md](../AGENTS.md) define las convenciones de código, UX y privacidad del repositorio.

El criterio metodológico para la especificación, la trazabilidad y la revisión del alcance se tomó de la [presentación Ciclo de Vida del Software — Etapa Análisis](https://ferqueve.github.io/clases/ciclo.html).

## Fuentes y recursos

| Carpeta | Contenido | Estado |
|---|---|---|
| [Reglamento general (PDF)](../src/assets/documentos/reglamento-lsfc.pdf) | Reglamento de la liga, actualizado en marzo de 2026: listas, cupos, pases, habilitaciones y partidos. | ✅ Recibido |
| [`estatuto/`](estatuto/) | [Estatuto de la liga](estatuto/estatuto-lsfc.md), indexado por capítulo y artículo, con una referencia rápida de sanciones, multas, montos y plazos. | ✅ Agosto de 2025 |
| [`planillas/`](planillas/) | Planillas actuales (Excel), modelos de lista de buena fe, planilla de jugadores del partido, formulario arbitral y plantilla de cruces del fixture, **anonimizados**. | [Planilla de control 2026](planillas/2026-12-04-planilla-control-2026.md) recibida; faltan los modelos |
| [`branding/`](branding/) | Logo (SVG o PNG transparente, en versión blanca y circular naranja), `escudos/` de los equipos y `referencias/` con piezas de redes. | ⏳ Falta |
| [`reuniones/`](reuniones/) | [Notas de la primera entrevista](reuniones/2026-12-02-entrevista-1.md) y [relevamiento con preguntas](reuniones/2026-12-02-relevamiento-entrevista-1.md). Los archivos siguen el formato `AAAA-MM-DD-tema.md`, sin nombres de personas ni datos personales. | 1 entrevista |
| `_privado/` | Originales restringidos según la [política de privacidad](../AGENTS.md#datos-y-privacidad). | — |
| [`principios-ux-animacion.md`](principios-ux-animacion.md) | Principios de UX y animación que sigue la app. | ✅ |

## Al subir un documento

1. Revisá el documento según la [política de datos y privacidad](../AGENTS.md#datos-y-privacidad).
2. Si corresponde a un insumo pendiente, marcalo como recibido en la lista "Documentos que faltan" de [PLAN.md](../PLAN.md#documentos-que-faltan).
3. Si responde alguna duda `C-xx` del plan, actualizá esa fila.
