## Qué cambia

<!-- Breve. Qué feature o zona toca. -->

## Zona

- [ ] Solo mi feature (`features/...`)
- [ ] Zona compartida (`index.html`, `main.js`, `rutas.js`, `styles/`, `core/`, `shared/`, `seed/`): avisé al equipo

## Checklist (ver AGENTS.md)

- [ ] `node --test 'src/core/domain/*.test.js'` pasa y la demo abre sin errores en consola
- [ ] Probado en 375 px y desktop, con rol cuerpo neutral y rol delegado
- [ ] Solo tokens (sin colores, espacios ni duraciones hardcodeados) y CSS en su archivo (global, `ui-` o `f-`)
- [ ] Animaciones según las reglas y probado con reduced motion
- [ ] Reglas de negocio en `core/domain` con tests
- [ ] Suposiciones marcadas con `TODO(C-xx)` y PLAN.md actualizado si corresponde
- [ ] Sin montos ni umbrales fijos en el código (salen de la temporada)
- [ ] Nada se borra: los registros se anulan con motivo
- [ ] Sin datos personales reales

## Capturas

<!-- Mobile y desktop si hay cambios visuales. -->
