# F-16 · Seguir la liga sin entrar

**Quién:** Hincha (sin sesión) · **Dónde empieza:** Al abrir la app sin sesión · **MVP:** No

Sin entrar se ve el fixture, los resultados, la tabla y las noticias. Nunca se muestran jugadores, listas, habilitaciones, sanciones ni deudas. Todo el sitio queda fuera del MVP, salvo el botón para entrar.

**Historias:** [HU-75 · Ver el fixture y los resultados sin entrar](../historias/10-datos-y-publicacion.md#hu-75) · [HU-76 · Ver la tabla y los goleadores sin entrar](../historias/10-datos-y-publicacion.md#hu-76)

[![Diagrama de flujo: Seguir la liga sin entrar](diagramas/f-16-sitio-publico.svg)](diagramas/f-16-sitio-publico.svg)

<details>
<summary>Pasos y errores</summary>

1. La app muestra «Fixture y resultados»: elige la «Temporada» y ve la «Próxima fecha», los «Últimos resultados» y «Todas las fechas» por rueda.
2. En el menú del sitio puede ir a «Tabla» ([F-15](f-15-tabla.md)) o a «Noticias» ([F-17](f-17-noticias.md)).
3. Con «Entrar» pasa al login ([F-01](f-01-entrar.md)).

**Alternativas y errores**

- Los partidos sin programar dicen «Día, hora y cancha a confirmar». El sitio no abre el legajo.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/publico-tabla.webp" alt="Captura de la demo: Seguir la liga sin entrar" width="560">

---

[← Todos los flujos](README.md)
