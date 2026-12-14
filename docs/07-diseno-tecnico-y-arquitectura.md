# 07. Diseño técnico y arquitectura

Documento de referencia para implementar la demo. El [plan](../PLAN.md#alcance) define qué entra en la entrega y la [validación con la Liga](06-validacion-con-el-cliente.md) registra las decisiones que siguen abiertas.

## Arquitectura de la demo

La demo usa HTML, CSS y JavaScript puros, módulos ES y un enrutador por hash. Un servidor estático entrega los archivos sin paso de compilación, backend ni dependencias externas. La sesión simulada permite probar los [permisos previstos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) con el estado de ejemplo.

```mermaid
flowchart TD
    HOST["Servidor estático"] --> APP["Navegador: arranque y rutas"]
    APP --> UI["Pantallas por función"]
    UI --> SHARED["Componentes reutilizables y estilos"]
    UI --> SESSION["Sesión simulada y permisos"]
    UI --> DATA["Repositorios asíncronos"]
    UI --> DOMAIN["Reglas de dominio puras"]
    DATA --> STORAGE["localStorage y datos iniciales ficticios"]
```

### Estructura prevista

```
index.html                    # entrada a la demo
src/
├── main.js                   # arranque: sesión, layout y router
├── layout.js                 # header, buscador de jugador, menú lateral y barra inferior
├── layout-publico.js         # marco del sitio público, sin sesión
├── tutorial.js               # botón flotante que abre el tutorial
├── rutas.js                  # declaración de rutas
├── assets/                   # logo provisorio (C-24), documentos de la liga y tutorial/ (página con capturas)
├── styles/                   # estilos globales
│   ├── index.css             # solo @import de los demás CSS, en orden
│   ├── tokens.css            # única fuente de colores, espacios, tipografía, sombras, motion
│   ├── base.css              # reset, tipografía base, foco visible
│   ├── motion.css            # utilidades de animación + prefers-reduced-motion
│   └── layout.css            # header, pestañas, barra inferior mobile
├── core/                     # infraestructura y dominio
│   ├── html.js               # plantillas HTML
│   ├── router.js             # router por hash (#/fixture, #/partidos/par-01)
│   ├── formato.js            # fechas, montos (UYU), cédula
│   ├── descarga.js           # descarga de los PDF generados
│   ├── auth/                 # sesion.js (simulada), permisos.js
│   ├── domain/               # reglas de negocio PURAS, sin DOM (+ *.test.js)
│   │   ├── modelos.js        # @typedef JSDoc de todas las entidades
│   │   ├── habilitacion.js
│   │   ├── sanciones.js
│   │   ├── deuda.js
│   │   ├── tabla-posiciones.js
│   │   ├── fixture.js        # utilidades de fechas del fixture
│   │   └── cedula.js         # normalización y dígito verificador
│   ├── documentos/           # archivos PDF para imprimir, sin DOM ni dependencias (+ *.test.js)
│   │   ├── pdf.js            # texto, celdas y logo: lo comparten los documentos
│   │   ├── planilla-jugadores.js
│   │   ├── formulario-arbitral.js
│   │   └── formularios-partido.js  # los tres del partido en un solo PDF
│   └── data/                 # repositorios y persistencia
│       ├── almacen.js        # única puerta a localStorage; no hay "eliminar", solo "anular"
│       ├── habilitaciones.js # junta los datos y llama a la regla de dominio
│       └── seed/             # estado inicial ficticio (simulacion.js arma el legajo de los partidos)
├── shared/ui/                # componentes visuales reutilizables
│   ├── boton.js              # lógica del componente
│   ├── boton.css             # estilos del componente
│   └── …
└── features/                 # módulos por función
    ├── login/  inicio/  temporada/  equipos/  lista-buena-fe/  pases/  jugadores/
    ├── partidos/  tabla/  habilitaciones/  contabilidad/  usuarios/  documentos/
    ├── publico/              # sitio público, sin sesión: partidos, tabla y noticias (también en la app)
    │   (el fixture está en inicio/; las sanciones se cargan en jugadores/ y equipos/)
    └── <feature>/
        ├── <pantalla>.js     # lógica de pantalla
        └── <pantalla>.css    # estilos de pantalla
```

Los repositorios devuelven promesas para que las pantallas puedan usar la misma interfaz cuando cambie la persistencia. Consultá las [reglas de dependencias](../AGENTS.md#reglas-de-dependencias) para los límites entre capas y el [modelo del sistema](04-modelado-del-sistema.md) para las relaciones entre entidades.

### Almacenamiento de la demo

- Usar las [convenciones de identificadores, fechas y montos](../AGENTS.md#convenciones-de-código) al persistir y presentar datos.
- Guardar el monto generado y el parámetro aplicado en cada ejemplo contable. El historial de cambios sigue los [estados del modelo](04-modelado-del-sistema.md#estados-e-historial).
- La información queda en el navegador y en el origen donde se ejecuta la demo. Cada dispositivo tiene su juego de datos. Usar el reinicio de la demo para recuperar el conjunto ficticio inicial antes de una revisión.
- Publicar solo los archivos de ejecución y el conjunto de ejemplo. Para el material de origen, aplicar la [política de datos y privacidad](../AGENTS.md#datos-y-privacidad).

## Ejecución y verificación cuando exista la demo

1. Desde la raíz del repositorio, ejecutar las pruebas de reglas de dominio y de documentos con Node 20 o superior.

   ```sh
   node --test 'src/core/domain/*.test.js' 'src/core/documentos/*.test.js'
   ```

2. Iniciar el servidor local de desarrollo.

   ```sh
   python3 -m http.server 8080 --bind 127.0.0.1
   ```

3. Abrir `http://127.0.0.1:8080` y comprobar que carguen hojas de estilo, módulos, imágenes y rutas. Desde otra terminal, una comprobación básica es `curl -fsS http://127.0.0.1:8080/index.html > /dev/null`.
4. Ejecutar los casos disponibles del [guion de validación](06-validacion-con-el-cliente.md#escenarios-para-revisar) según los [criterios de accesibilidad y mobile](../AGENTS.md#accesibilidad-y-mobile). Revisar una recarga, el reinicio y los errores de permisos.
5. Una vez acordado el alojamiento en [D-01](../PLAN.md#decisiones-abiertas-del-equipo-internas), publicar los recursos de la demo y comprobar la URL de prueba, la navegación por hash y la carga de archivos. Registrar la versión mostrada a la Liga.

## Evolución al producto

El equipo de desarrollo implementará el producto con una interfaz en Angular, una API en Node.js con Fastify y una base de datos PostgreSQL. Las pantallas de la demo sirven como referencia para los flujos.

| En la demo | Uso previsto en Angular |
| --- | --- |
| Estilos globales | Reutilizar la base de tokens, estilos principales, animación y layout. |
| CSS de cada pantalla o componente | Trasladar los estilos en archivos por componente. |
| Funciones puras del dominio con JSDoc | Adaptarlas a TypeScript con sus pruebas. |
| Repositorios de datos | Sustituir la persistencia local por servicios que consulten el backend. |

### Esquema propuesto para el producto

```mermaid
flowchart LR
    USERS["Cuerpo neutral y delegados"] --> ANGULAR["Interfaz Angular"]
    ANGULAR --> SERVICE["API Fastify y dominio"]
    SERVICE --> DATABASE["Datos operativos en PostgreSQL"]
    SERVICE -.-> FILES["Adjuntos de acceso restringido (posible expansión)"]
    SERVICE --> IDENTITY["Identidad por definir"]
```

| Área | Decisión o controles por definir |
| --- | --- |
| API y reglas | Acordar contrato, versionado y validación de entradas. Probar en el servicio las [reglas de negocio](03-ingenieria-de-requisitos.md#reglas-de-negocio) que afectan habilitaciones, sanciones, saldos y correcciones. |
| Identidad y autorización | Elegir el mecanismo de autenticación y quién administra las cuentas. Aplicar en el servicio la [matriz de permisos](03-ingenieria-de-requisitos.md#permisos-de-consulta-de-la-demo) según el alcance aprobado para el producto. |
| Datos y adjuntos | Elegir la persistencia transaccional y el almacenamiento restringido de formularios, fotos y fallos. Guardar el vínculo con el registro, la fecha de efecto y el origen. Acordar retención, acceso y recuperación (C-22). |
| Integraciones | Confirmar si se requiere verificación institucional de participaciones externas, avisos o pagos. Precisar sistema de origen, autorización, alcance y tratamiento cuando no haya conectividad. |
| Entornos y despliegue | Designar responsables de desarrollo, prueba y producción. Acordar proveedor, control de acceso, secretos, actualizaciones y procedimiento de reversión. |
| Copias y recuperación | Definir frecuencia, conservación, pérdida máxima y tiempo de recuperación aceptables. Comprobar una restauración de datos y adjuntos con evidencia antes de operar en producción. |

### Diagrama de despliegue

El diagrama muestra nodos lógicos, sin un proveedor de infraestructura definido. El cliente es el navegador del celular o la computadora del usuario. Solo el servidor web recibe tráfico de Internet: termina HTTPS, entrega la build de Angular y reenvía `/api` a la API. La API y la base de datos quedan en una red privada, y la API aplica la matriz de permisos a los datos personales (Ley 18.331). El servidor web, la API y PostgreSQL pueden convivir en una misma máquina, cada uno en su contenedor.

En la primera versión solo se completan formularios: no se suben archivos ni imágenes. Por eso el almacenamiento de archivos aparece punteado, como posible expansión.

![Diagrama de despliegue del producto](diagramas/despliegue-producto.svg)

### Modelo físico de la base de datos

La base del producto es PostgreSQL 17. Los scripts están en [`database/`](../database/): tipos, tablas, índices, funciones, triggers y datos de prueba, más las consultas de la API en [`database/querys/`](../database/querys/) y los tipos para el cliente en [`database/types.ts`](../database/types.ts). El [modelo físico](diagramas/modelo-fisico-db.md) muestra las tablas, las columnas y las claves que crean esos scripts.

![Modelo físico de la base de datos](diagramas/modelo-fisico-db.svg)

## Migración y verificación de datos

1. **Inventariar.** Identificar qué temporadas, equipos y carpetas están cubiertos por planillas, escaneos y otros registros. Anotar el responsable de la fuente.
2. **Mapear.** Definir cómo se reconocen un jugador, su inscripción y un partido. Revisar si el número de lista cambia por temporada o club (C-05). Conservar el vínculo con documento, registro de origen y fecha.
3. **Ensayar.** Importar una muestra anonimizada que incluya partidos, tarjetas, sanciones y movimientos relacionados. Registrar faltantes, duplicados y conflictos con un identificador de prueba reproducible.
4. **Conciliar.** Comparar en la muestra cantidades de equipos, inscripciones y partidos por temporada, los resultados y goles de un conjunto representativo y, si aplica, saldos con sus comprobantes. Revisar casos con sanciones pendientes o correcciones históricas.
5. **Aprobar y ejecutar.** Acordar quién acepta excepciones y confirma los totales. Preparar una copia previa y ensayar la reversión antes de importar los registros que la Liga autorice. Revisar de nuevo totales, permisos y consulta de documentos al terminar. [Archivo histórico y fuentes por confirmar](../PLAN.md) · [Validación con el cliente](06-validacion-con-el-cliente.md)
