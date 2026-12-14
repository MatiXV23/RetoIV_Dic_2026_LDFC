# pdfGenerator

Genera en PDF los formularios en blanco de un partido, listos para imprimir y completar a mano.

| Archivo | Para qué |
|---|---|
| `pdfGenerator.js` / `pdfGenerator.ts` | Lo mismo en JavaScript y en TypeScript. **Copiá solo uno** a tu proyecto. |
| `ejemplo.js` | Uso mínimo de las dos funciones. Probalo con `node ejemplo.js`. |

## Requisitos

- No hay que instalar nada: no tiene dependencias.
- **Navegador:** cualquiera actual, con módulos ES (`<script type="module">` o Angular, Vite, etc.).
- **Node:** 22 o superior. En versiones anteriores, agregá `"type": "module"` a tu `package.json`.

## Uso

```js
generarPlanillaJugadores(num_fecha, nombre_equipo, es_local, jugadores)
generarFormularioArbitral(num_fecha, rueda, nombre_local, nombre_visitante)
```

- Las dos devuelven el PDF como `Uint8Array`.
- `num_fecha` tiene que ser un entero; si no, tiran un `TypeError`.
- Cada jugador es `{ numero_lbf, nombre, apellido }` (`JugadorPlanilla`), donde `numero_lbf` es el número de la lista de buena fe, igual que en la tabla `inscripcion`. Se ordenan solos por ese número.
- Hasta 49 jugadores entran en una hoja. Con más, la planilla sigue en otra.

### Botón de descarga (navegador)

```js
boton.addEventListener("click", () => {
  const pdf = generarPlanillaJugadores(3, "Equipo Uno", true, jugadores);
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "planilla-fecha-3-equipo-uno.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
});
```

### Desde la API (Fastify)

```js
reply.type("application/pdf").send(Buffer.from(pdf));
```

## Recomendaciones

- **Texto del botón:** que diga qué baja, por ejemplo "Descargar planilla para firmar".
- **Cuándo mostrarlo:** solo si ya hay un equipo o un partido elegido, y si el partido no se jugó.
- **Nombre del archivo:** incluí la fecha y el equipo, para no confundir las planillas.
- **Permisos:** la función no los controla. Revisá antes quién puede bajar la lista de cada equipo.
- **Impresión:** hoja oficio (216 × 356 mm), a tamaño real. En A4, elegí "Ajustar a la página".
- **Logo:** es una versión provisoria. Se cambia en `dibujarLogo`.
