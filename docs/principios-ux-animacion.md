# 20 principios de UX y animación

## Parte 1: los 12 principios de la animación aplicados a interfaces

### 1. Squash & stretch (aplastar y estirar)

**Qué es:** un objeto se deforma al moverse o al impactar. Se aplasta cuando choca y se estira cuando acelera, pero conserva su volumen. Eso le da peso, elasticidad y sensación de material.

**En UI:** un botón que se comprime apenas al presionarlo (`scale(0.97)`), el indicador de un toggle que se alarga mientras se desliza, un ícono que rebota un poco al aparecer.

**Ojo:** la deformación tiene que ser sutil. Si es exagerada, la interfaz se ve caricaturesca.

```css
button:active { transform: scale(0.97); }
```

### 2. Anticipation (anticipación o wind-up)

**Qué es:** un movimiento previo, normalmente en dirección contraria, que prepara al espectador para la acción principal. Por ejemplo, el personaje que se agacha antes de saltar.

**En UI:** un elemento que retrocede unos píxeles antes de salir disparado, un botón que se hunde antes de disparar la acción, un *long press* que muestra progreso antes de confirmar. Le avisa al usuario qué va a pasar y evita sorpresas.

### 3. Staging (puesta en escena y foco)

**Qué es:** presentar cada idea de forma que no haya dudas de qué es lo importante y dirigir la mirada del espectador hacia ahí.

**En UI:** modales con el fondo oscurecido o desenfocado, animar solo el elemento relevante, evitar que varias cosas se muevan a la vez, usar una jerarquía visual clara. Si todo se mueve, nada destaca.

### 4. Pose to pose (de pose a pose)

**Qué es:** en la animación clásica se dibujan primero las poses clave (*keyframes*) y después los cuadros intermedios. La alternativa es animar todo de corrido (*straight ahead*).

**En UI:** es cómo funcionan las transiciones modernas. Se diseñan los estados (inicial, intermedios, final) y el motor interpola: `transition` y `@keyframes` en CSS, Framer Motion, Animated en React Native, etc. Conviene pensar primero en los estados y después en cómo se pasa de uno a otro.

### 5. Follow through & overlapping action (continuidad y acción superpuesta)

**Qué es:** algunas partes de un objeto siguen moviéndose después de que el cuerpo se detiene (el pelo, la ropa), y cada parte se mueve a un ritmo distinto.

**En UI:** un panel que se pasa un poquito de su posición final y vuelve (*overshoot* o *spring*), los ítems de una lista que entran escalonados (*stagger*), el contenido de una card que llega una fracción de segundo después que la card.

### 6. Slow in & slow out (aceleración y desaceleración)

**Qué es:** en el mundo real nada arranca ni frena de golpe. Los objetos aceleran y desaceleran, y el movimiento lineal se ve mecánico.

**En UI:** usar curvas de *easing*:

- `ease-out` para elementos que entran (arrancan rápido y frenan suave). Es la opción por defecto más segura.
- `ease-in` para elementos que salen.
- `ease-in-out` para elementos que se mueven dentro de la pantalla.
- `linear` solo para movimientos continuos, como spinners o barras de progreso.

```css
.panel { transition: transform 250ms cubic-bezier(0.23, 1, 0.32, 1); }
```

### 7. Arcs (movimiento en arcos)

**Qué es:** los movimientos naturales siguen trayectorias curvas, no líneas rectas.

**En UI:** un producto que vuela en curva hacia el carrito, un FAB que despliega sus opciones en abanico, un elemento arrastrado hacia la papelera. Se consigue animando X e Y con *easings* distintos, o con `offset-path` en CSS.

### 8. Secondary action (acción secundaria)

**Qué es:** una acción que acompaña y enriquece a la principal sin robarle protagonismo.

**En UI:** al enviar un mensaje, la burbuja sube (acción principal) y aparece el check de enviado (acción secundaria). Al dar *like*, el corazón se llena y suelta unas partículas. La acción secundaria refuerza a la principal y no tiene que distraer.

### 9. Snappy timing (timing ágil)

**Qué es:** la duración de una animación define su peso y su personalidad. Lo lento se siente pesado; lo rápido, liviano.

**En UI:** las animaciones de interfaz tienen que ser rápidas para que la app no se sienta lenta. Como referencia:

| Tipo | Duración aproximada |
|---|---|
| Micro-interacciones (hover, press, toggle) | 100–200 ms |
| Dropdowns, tooltips, popovers | 150–250 ms |
| Modales, paneles, drawers | 200–300 ms |
| Transiciones de pantalla grandes | 300–500 ms |

Por regla general, ninguna animación debería trancar al usuario.

### 10. Exaggerated feedback (exageración)

**Qué es:** exagerar el movimiento para que la acción se lea con claridad. No se trata de deformar la realidad, sino de hacerla más evidente.

**En UI:** un *shake* del input cuando la contraseña es incorrecta, el rebote al llegar al final del scroll (*rubber banding*), el confeti al completar una tarea importante. El feedback tiene que notarse, pero hay que reservar lo más llamativo para los momentos que lo merecen.

### 11. Solid drawing (dibujo sólido en 3D)

**Qué es:** dibujar las formas con volumen, peso y perspectiva, como objetos tridimensionales y no como figuras planas.

**En UI:** una profundidad coherente en toda la interfaz. Sombras consistentes con una misma fuente de luz, niveles de elevación claros (lo que está "más arriba" tapa a lo de abajo), `perspective` en las transformaciones 3D (por ejemplo, el giro de una card) y capas que comunican jerarquía.

### 12. Overall appeal (atractivo general)

**Qué es:** el carisma que hace que el público quiera seguir mirando a un personaje.

**En UI:** la personalidad y el pulido del producto en su conjunto: coherencia visual, detalles cuidados, microinteracciones agradables, ilustraciones y tono propios. Además, por el efecto estética-usabilidad, una interfaz atractiva se percibe como más fácil de usar y más confiable.

## Parte 2: leyes de UX

### 13. Fitts's law (ley de Fitts)

**Qué es:** el tiempo que lleva alcanzar un objetivo depende de la distancia hasta él y de su tamaño: `T = a + b · log₂(D/W + 1)`. Cuanto más grande y más cerca, más rápido.

**En UI:**

- Las acciones principales van en botones grandes.
- Las acciones frecuentes van cerca de donde ya está el cursor o el pulgar (zona inferior en mobile).
- Los bordes y esquinas de la pantalla son objetivos "infinitos", porque el cursor no puede pasarse (por eso el menú de macOS está pegado arriba).
- Los menús contextuales aparecen junto al cursor.
- Las acciones destructivas conviene alejarlas de las frecuentes.

### 14. Bigger hit areas (áreas de toque más grandes)

**Qué es:** un corolario directo de Fitts. El área que responde al click o al toque puede (y suele deber) ser más grande que el elemento que se ve.

**En UI:** tamaños mínimos de referencia:

| Fuente | Mínimo |
|---|---|
| Apple HIG | 44 × 44 pt |
| Material Design | 48 × 48 dp |
| WCAG 2.2 (AA, criterio 2.5.8) | 24 × 24 px |
| WCAG 2.2 (AAA, criterio 2.5.5) | 44 × 44 px |

Técnicas: padding generoso, un `label` que envuelve al checkbox o un pseudo-elemento que agranda el área sin cambiar el diseño:

```css
.icon-btn { position: relative; }
.icon-btn::before {
  content: "";
  position: absolute;
  inset: -12px; /* agranda el área clickeable 12px hacia cada lado */
}
```

### 15. Hick's law (ley de Hick)

**Qué es:** el tiempo que tarda una persona en decidir crece con la cantidad y la complejidad de las opciones disponibles (de forma logarítmica).

**En UI:**

- Reducir las opciones visibles a las necesarias.
- Agrupar y categorizar.
- Usar *progressive disclosure*: mostrar lo avanzado solo cuando hace falta.
- Destacar la opción recomendada (por ejemplo, el plan "más popular").
- Dividir los procesos largos en pasos (onboarding, checkout).

### 16. Miller's law (ley de Miller)

**Qué es:** una persona promedio puede retener alrededor de 7 (± 2) elementos en la memoria de trabajo. Investigaciones posteriores sugieren que el número real anda más cerca de 4.

**En UI:** el aprendizaje útil es el *chunking*, agrupar información en bloques fáciles de procesar: un teléfono como `099 123 456`, una tarjeta como `4242 4242 4242 4242`, formularios divididos en secciones. No hay que tomarla como una regla rígida de "máximo 7 ítems en un menú", porque los menús se leen, no se memorizan.

### 17. Doherty threshold (umbral de Doherty)

**Qué es:** la productividad y el *engagement* aumentan cuando el sistema responde en menos de 400 ms, porque ninguna de las dos partes (persona y computadora) queda esperando a la otra. Viene de un estudio de IBM de 1982 (Doherty y Thadani).

**En UI:**

- *Optimistic UI*: mostrar el resultado antes de que confirme el servidor (por ejemplo, el *like* se marca enseguida).
- *Skeleton screens* en lugar de pantallas en blanco.
- Indicadores de progreso para esperas largas.
- Animaciones que "rellenan" una espera inevitable y hacen que se perciba más corta.

### 18. Postel's law (ley de Postel)

**Qué es:** también llamada principio de robustez: "sé conservador en lo que hacés y liberal en lo que aceptás". Nace en las especificaciones de TCP (Jon Postel).

**En UI:**

- Aceptar inputs en distintos formatos: un teléfono con o sin espacios, una fecha como `1/12/2026` o `01-12-2026`, un email con mayúsculas.
- Normalizar internamente en lugar de rechazar.
- Devolver salidas consistentes y predecibles.
- Ser tolerante con los errores comunes y dar mensajes claros cuando hay que rechazar algo.

### 19. Jakob's law (ley de Jakob)

**Qué es:** los usuarios pasan la mayor parte de su tiempo en *otros* sitios y apps, así que esperan que el tuyo funcione igual que los que ya conocen (Jakob Nielsen).

**En UI:** respetar las convenciones:

- El logo arriba a la izquierda lleva al inicio.
- El carrito va arriba a la derecha.
- La lupa significa búsqueda.
- Deslizar para eliminar, tirar hacia abajo para refrescar.
- Usar los patrones nativos de iOS y Android en cada plataforma.

Conviene innovar donde aporta valor real y no en lo básico, donde la familiaridad gana.

### 20. Frequency of use (frecuencia de uso)

**Qué es:** cuánto se anima una interacción tiene que depender de cuán seguido se usa. Una animación que encanta la primera vez molesta a la vez número cien.

**En UI:**

- Las acciones que se repiten muchas veces por día (cambiar de tab, abrir un menú, la *command palette*, atajos de teclado) tienen que tener animación mínima o directamente nula.
- Las acciones disparadas por teclado, en general, no se animan: quien usa atajos busca velocidad.
- Las animaciones expresivas se reservan para momentos poco frecuentes: onboarding, primer uso, logros, estados vacíos.
- En la misma línea, respetar `prefers-reduced-motion` para quien pidió menos movimiento en su sistema:

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```
