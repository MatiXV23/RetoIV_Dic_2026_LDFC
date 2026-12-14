# 9. Arquitectura

[← Pantallas](08-pantallas.md) · Siguiente: [Guía de diseño →](10-guia-de-diseno.md)

## Stack del producto

```mermaid
flowchart LR
    U["Cuerpo neutral y delegados<br>(celular o computadora)"] -->|HTTPS| W["Servidor web<br>build de Angular"]
    W -->|/api| A["API<br>Node.js + Fastify"]
    A --> DB[("PostgreSQL 17")]
    A -.-> F["Archivos<br>(posible expansión)"]
```

| Capa | Tecnología | Punto de partida |
|---|---|---|
| Interfaz | **Angular** | Las [pantallas de la demo](08-pantallas.md) y la [guía de diseño](10-guia-de-diseno.md). |
| API | **Node.js con Fastify** | Las consultas de [`database/querys/`](../database/querys/), una por operación, y los tipos de [`database/types.ts`](../database/types.ts). |
| Base de datos | **PostgreSQL 17** | Los scripts de [`database/`](../database/) y el [modelo físico](07-datos.md). |
| PDF de los formularios | Sin dependencias | [`pdf-generator/`](../pdf-generator/), en JavaScript o TypeScript. |

## Despliegue

Solo el servidor web recibe tráfico de Internet: termina HTTPS, entrega la build de Angular y reenvía `/api` a la API. La API y la base quedan en una red privada. Los tres pueden convivir en una máquina, cada uno en su contenedor. En el MVP no se suben archivos, por eso el almacenamiento aparece punteado.

[![Diagrama de despliegue](diagramas/despliegue-producto.svg)](diagramas/despliegue-producto.svg)

## Qué reutilizar de la demo

La demo es HTML, CSS y JavaScript sin dependencias, con los datos en el navegador. No se migra tal cual, pero varias piezas pasan casi directo:

| En la demo | En el producto |
|---|---|
| [`core/domain/`](../Demo/src/core/domain/): reglas de negocio como funciones puras, **con tests** | Portarlas a TypeScript en la API con sus tests. Ahí está la [habilitación](05-reglas-de-negocio.md#habilitación), las sanciones, la deuda y la tabla. |
| [`core/auth/permisos.js`](../Demo/src/core/auth/permisos.js): todos los permisos en una función `puede(usuario, acción, recurso)` | El mismo criterio en la API: ninguna pantalla compara roles. |
| [`styles/tokens.css`](../Demo/src/styles/tokens.css): colores, espacios, tipografía y animaciones | Copiarlo como estilos globales de Angular. |
| [`shared/ui/`](../Demo/src/shared/ui/): componentes con su CSS | Un componente de Angular por cada uno. |
| [`core/data/`](../Demo/src/core/data/): repositorios que devuelven promesas | Servicios de Angular que llaman a la API. |

Cómo está organizada la demo: [`Demo/README.md`](../Demo/README.md).

## Por definir

| Tema | Qué falta |
|---|---|
| Identidad | Quién administra las cuentas y cómo se recupera una contraseña. |
| Entornos | Proveedor, responsables de desarrollo, prueba y producción, secretos. |
| Respaldos | Frecuencia y prueba de restauración antes de operar. El historial es lo que la liga más teme perder ([PE-1](01-la-liga.md#pe-1)). |
| Migración | Importar la [planilla de control 2026](fuentes/planilla-control-2026.md): mapear jugadores, inscripciones y partidos, ensayar con una muestra y conciliar totales. [C-22](11-pendientes.md#c-22), [C-25](11-pendientes.md#c-25) |

---

[← Pantallas](08-pantallas.md) · Siguiente: [Guía de diseño →](10-guia-de-diseno.md)
