# Demo

La demo navegable de la app: **[matixv23.github.io/RetoIV_Dic_2026_LDFC](https://matixv23.github.io/RetoIV_Dic_2026_LDFC/)**

Se publica sola: cada vez que algo llega a `main`, [un workflow](../.github/workflows/pages.yml) corre los tests y sube esta carpeta a GitHub Pages.

HTML, CSS y JavaScript con módulos ES, **sin dependencias ni compilación**. Los datos son ficticios (la temporada 2026 simulada partido a partido) y se guardan en el `localStorage` del navegador. «Reiniciar demo», en el menú del usuario, vuelve a los datos originales.

Hace más que el MVP: el botón **MVP** de cada pantalla marca qué entra. [Qué es el MVP →](../docs/02-mvp.md)

## Correrla

Desde esta carpeta, con cualquier servidor estático:

```bash
python3 -m http.server 8080
```

Y abrir <http://localhost:8080>. Abrir `index.html` con doble clic no funciona: los módulos ES necesitan un servidor.

## Tests

Las reglas de negocio tienen tests con `node:test` (Node 20 o superior):

```bash
node --test 'src/**/*.test.js'
```

## Cómo está organizada

```
index.html
src/
├── main.js, rutas.js         arranque y rutas (#/inicio, #/partidos/:id…)
├── layout.js                 header, buscador, menú lateral y barra de abajo
├── tutorial.js, mvp.js       los botones Tutorial y MVP (solo de la demo)
├── styles/tokens.css         colores, espacios, tipografía y animaciones
├── core/
│   ├── domain/               reglas de negocio, funciones puras con sus tests
│   ├── auth/permisos.js      todos los permisos en puede(usuario, acción, recurso)
│   ├── data/                 repositorios sobre localStorage; seed/ arma los datos ficticios
│   └── documentos/           los PDF de los formularios del partido
├── shared/ui/                componentes: una función que devuelve HTML + su CSS
├── features/<pantalla>/      una carpeta por pantalla: <pantalla>.js + <pantalla>.css
└── assets/                   logo, documentos de la liga y el tutorial con sus capturas
```

**Convenciones:** las pantallas exportan `render(contenedor, params)` y nunca leen `localStorage` directo; el HTML se arma con el template `html` de `core/html.js`, que escapa lo interpolado; los atributos de las entidades van en `snake_case`, como en la base; los supuestos sin confirmar se marcan con `TODO(C-xx)` ([pendientes](../docs/11-pendientes.md)).

Las piezas que conviene llevar al producto están en [Arquitectura](../docs/09-arquitectura.md#qué-reutilizar-de-la-demo).
