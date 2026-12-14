# 1. La liga

[← Inicio](../README.md) · Siguiente: [El MVP →](02-mvp.md)

## En números

| | |
|---|---|
| **Antigüedad** | Unos 40 años. Nació con equipos de comercios de Salto; hoy también juegan grupos de amigos. |
| **Equipos y jugadores** | 12 equipos y unos 700 jugadores. No hay tope por equipo: uno inscribió 65. |
| **Temporada** | De abril a diciembre. Las ruedas (Apertura, Clausura, Liguilla) **se deciden cada año**. |
| **Canchas** | Arsenal (2), Vaimaca (2), Universitario y Ferrocarril. |
| **Historial** | Solo quedan unos 3 años de registros. El estatuto exige conservarlo. |

## Quién usa la app

| Rol | Quiénes son | Qué hace |
|---|---|---|
| **Cuerpo neutral** | Presidente, vice, tesorero, secretario y vocales. Todos con el mismo acceso. | Arma la temporada, valida inscripciones, carga el formulario arbitral, sanciona y lleva la caja. |
| **Delegado** | El responsable de cada equipo ante la liga. Puede haber varios por equipo. | Inscribe a sus jugadores, carga la planilla de su equipo y consulta quién puede jugar. |
| **Público** | Cualquiera, sin entrar. | Ve el fixture y los resultados. Queda **fuera del MVP**. |

Los datos personales de los jugadores quedan restringidos: un delegado no ve la cédula ni los motivos de los jugadores de otro equipo. [Permisos →](02-mvp.md#roles-y-permisos)

## Cómo trabaja hoy

```mermaid
flowchart LR
    A["Cuerpo neutral programa<br>el partido"] --> B["Se avisa por<br>WhatsApp"]
    B --> C["Delegados y árbitros<br>completan 3 formularios<br>en papel"]
    C --> D["La liga los pasa<br>a planillas"]
    D --> E["Tarjetas y<br>sanciones"]
    D --> F["Resultados y<br>tabla"]
    E --> G["Antes de cada fecha:<br>¿quién puede jugar?<br>(se cruza todo a mano)"]
    C --> H["Ante una protesta:<br>buscar los papeles"]
```

| Proceso | Hoy | Problema |
|---|---|---|
| Inscripción | El delegado presenta la **lista de buena fe**; la liga revisa cédula, foto, firma y pago. | Los controles quedan en registros separados. |
| Programación | Se sortean los cruces en papel y se avisa cancha, día y hora por WhatsApp. | Cuesta saber cuál es la última programación. |
| Partido | Cada equipo firma su **planilla de jugadores** y la terna completa el **formulario arbitral**. | Es papel: para reconstruir un partido hay que buscarlo y volver a pasarlo. |
| Habilitación | Se cruzan planillas, tarjetas, sanciones y deudas. | Es manual y se complica con suspensiones, aplazamientos y pases. |
| Tesorería | El tesorero lleva cobros y gastos; los delegados piden su estado de cuenta. | Explicar un saldo exige cruzar registros. |

## Los problemas

Cada historia de usuario dice a cuál de estos problemas responde. Los dos primeros son **el centro del MVP**.

| ID | Problema | Qué pidió la liga |
|---|---|---|
| <a id="pe-5"></a>**PE-5** | **Habilitación** | Saber si un jugador puede jugar sin búsquedas manuales. Un equipo con deuda no juega. → [Disciplina y habilitación](historias/06-disciplina-y-habilitacion.md) |
| <a id="pe-3"></a>**PE-3** | **Documentación de los partidos** | Hoy es papel. Hay que consultarla rápido ante una protesta o para verificar una habilitación. *«Es lo más importante.»* → [Partidos y legajo](historias/05-partidos-y-legajo.md) |
| <a id="pe-1"></a>**PE-1** | **Historial** | Se perdió y hoy hay solo 3 años. Lo quieren guardar para siempre. |
| <a id="pe-2"></a>**PE-2** | **Transparencia** | Que los equipos vean su documentación y en qué se gasta la plata. → [Tesorería](historias/08-tesoreria.md) |
| <a id="pe-6"></a>**PE-6** | **Estadísticas** | Ordenar la tabla y los goleadores. → [Resultados y estadísticas](historias/07-resultados-y-estadisticas.md) |
| <a id="pe-7"></a>**PE-7** | **Condiciones de uso** | Datos personales restringidos y una app sencilla, que se use desde el celular en la cancha. |

## Fuentes

| Fuente | Qué es |
|---|---|
| [Entrevista del 02/12/2026](fuentes/entrevista-2026-12-02.md) | Notas de la entrevista con la liga. |
| [Estatuto](fuentes/estatuto-lsfc.md) | Estatuto vigente (agosto de 2025), indexado por artículo. Sanciones, multas y protestas. |
| [Reglamento general (PDF)](../Demo/src/assets/documentos/reglamento-lsfc.pdf) | Marzo de 2026. Lista de buena fe, cupos, pases y partidos. |
| [Planilla de control 2026](fuentes/planilla-control-2026.md) | Cómo lleva hoy la liga la temporada, con el [Excel anonimizado](fuentes/planilla-control-2026-anonimizada.xlsx). Es la base para migrar datos. |
| [Formularios del partido (PDF)](fuentes/formularios-del-partido.pdf) | Las planillas y el formulario arbitral en papel, recreados. |

---

[← Inicio](../README.md) · Siguiente: [El MVP →](02-mvp.md)
