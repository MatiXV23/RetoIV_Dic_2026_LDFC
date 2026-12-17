# Demo Angular

Clon funcional y visual de [`Demo/`](../Demo/) construido con **Angular 22** (componentes *standalone*, detección de cambios *zoneless*, Signals, flujo de control nativo `@if`/`@for`, rutas con *hash* `withHashLocation()` y tests en **Vitest**).

Comparte los mismos datos ficticios determinísticos (temporada 2026 simulada partido a partido y temporada 2025 histórica), las mismas reglas de negocio y el mismo sistema de diseño (`tokens.css`). Los cambios se guardan en el `localStorage` del navegador; «Reiniciar demo», en el menú de usuario, vuelve a los datos originales.

## Requisitos

- Node.js 20 o superior (probado con Node 24)
- npm 11

## Correrla en desarrollo

```bash
npm install
npm start
```

Abrir <http://localhost:4200>.

## Build de producción

```bash
npm run build
```

Genera la build estática lista para publicar (incluyendo GitHub Pages gracias al hash routing) en `dist/demo-angular/browser/`.

## Tests

Incluye los 166 tests unitarios y de integración migrados de la demo original (dominio, generadores de PDF y repositorios de datos) más el test base de la aplicación, ejecutados con **Vitest**:

```bash
npm test -- --watch=false
```

## Cómo está organizada

```text
public/assets/                 logo, documentos PDF, ilustraciones y tutorial con capturas
src/
├── styles/                    tokens.css, base.css, motion.css y layout.css
└── app/
    ├── app.ts, app.config.ts  arranque zoneless, hash routing, inicializador de sesión y título
    ├── app.routes.ts          rutas con carga diferida (lazy loading) y guards funcionales
    ├── core/
    │   ├── domain/            modelos TypeScript estrictos y reglas de negocio puras (+ .spec.ts)
    │   ├── auth/              permisos centralizados en puede(usuario, acción, recurso), SesionService y guards
    │   ├── data/              repositorios sobre localStorage + seed determinístico (+ .spec.ts)
    │   ├── documentos/        generadores de PDF sin dependencias (+ .spec.ts)
    │   ├── formato.ts         formato es-UY (fechas, montos, cédula) y lectura tolerante
    │   └── descarga.ts        descarga de PDFs generados en el navegador
    ├── shared/ui/             20 componentes standalone reutilizables + ToastService y DialogoService
    ├── layout/                AppLayout, PublicoLayout, metadatos de rutas, Tutorial y panel MVP
    └── features/<pantalla>/   una carpeta por pantalla con carga diferida (<pantalla>.ts + <pantalla>.css)
```

## Convenciones de mantenibilidad y escalabilidad

- **Permisos centralizados**: ninguna pantalla compara strings de rol; todas consultan `puede(usuario, acción, recurso)` o `equipoDelUsuario(usuario)` en `core/auth/permisos.ts`.
- **Aislamiento de persistencia**: ninguna pantalla ni componente UI accede a `localStorage` directo; todo pasa por `core/data/`.
- **Tokens únicos**: todos los colores, espacios, tipografías y animaciones salen de `src/styles/tokens.css`.
- **Dominio puro**: las reglas de negocio en `core/domain/` no dependen de Angular ni del DOM y mantienen los atributos en `snake_case` alineados con `database/`.
- **Angular moderno**: *standalone components*, `ChangeDetectionStrategy.OnPush`, `inject()`, Signals (`signal`, `computed`, `effect`, `input`, `output`, `model`), rutas lazy y guards funcionales.
