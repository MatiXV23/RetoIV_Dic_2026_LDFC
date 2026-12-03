# Logo provisorio (recreación ajustada)

Estos SVG son una **recreación** del logo de Fútbol Comercial. La geometría se ajustó midiendo [la imagen original](../referencias/logo-circular-original.jpg): el isotipo coincide en un ~95 % píxel a píxel. **No son el archivo oficial.** Cuando la liga entregue el vectorial original, se reemplazan y se borra esta carpeta (C-24 en PLAN.md).

| Archivo | Contenido |
|---|---|
| `isotipo-circular.svg` | Molinete dentro del círculo naranja. |
| `isotipo-blanco.svg` | Molinete blanco con fondo transparente. |
| `logo-blanco.svg` | Molinete y texto "FUTBOL COMERCIAL" sobre fondo transparente. |
| `logo-circular.svg` | Molinete y texto dentro del círculo naranja, con las proporciones del original. |

El uso por pantalla y los colores de la app están en [identidad visual y tokens](../../../AGENTS.md#estética-y-ux).

## Cómo está construido

**Isotipo**
- 7 aspas iguales, giradas 360/7°, con 3 franjas paralelas cada una.
- El extremo exterior de cada franja es un arco del mismo círculo, así que entre todas forman un círculo. El interior se corta en paralelo a la primera franja del aspa siguiente, y deja un canal del mismo ancho que el espacio entre franjas.
- Son trazados exactos (líneas y arcos), sin máscaras ni recortes, así que escalan sin problema.

**Texto**
- "FUTBOL" va liviano y "COMERCIAL" en seminegrita. Las dos líneas están justificadas al ancho del isotipo (`textLength`), así que conservan el ancho aunque cambie la fuente.
- La fuente del original parece **Century Gothic**. Si no está instalada, se usa Montserrat, Avenir Next o Arial, en ese orden.

## Diferencias que quedan

- **El texto no está convertido a trazos:** se ve un poco distinto según las fuentes de cada máquina. Por eso, en la app conviene usar el **isotipo**, que no depende de fuentes, y escribir el nombre de la liga en HTML.
- **No tiene el efecto de brillo** del original, a propósito: la app es minimalista.

## Cómo regenerarlos

Los parámetros medidos están al principio de `generar.py`. Para regenerarlos, corré desde esta carpeta:

```bash
python3 generar.py .
```
