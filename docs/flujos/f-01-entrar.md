# F-01 · Entrar y moverse por la app

**Quién:** Cualquiera · **Dónde empieza:** Al abrir la app · **MVP:** Sí

Sin sesión se ve el sitio público. Al entrar se elige el rol, sin contraseña porque es una demo, y la app arma el menú de ese rol. Cerrar sesión vuelve al sitio público.

**Historias:** [HU-67 · Iniciar sesión](../historias/10-datos-y-publicacion.md#hu-67) · [HU-68 · Usar la app en el celular](../historias/10-datos-y-publicacion.md#hu-68)

[![Diagrama de flujo: Entrar y moverse por la app](diagramas/f-01-entrar.svg)](diagramas/f-01-entrar.svg)

<details>
<summary>Pasos y errores</summary>

1. La app busca una sesión guardada en el navegador. Si no hay, muestra el sitio público ([F-16](f-16-sitio-publico.md)).
2. La persona toca «Entrar» y elige «Entrar como cuerpo neutral», «Entrar como delegado» o «Entrar con otro usuario».
3. La app guarda la sesión, abre el Inicio y arma el menú del rol: el cuerpo neutral ve 10 secciones y el delegado 6 (Inicio, Mi equipo, Rivales, Tabla y goleadores, Documentos y Noticias). En el celular, las cuatro primeras van en la barra de abajo y el resto en «Más».
4. Desde el menú del usuario, arriba a la derecha, puede «Cerrar sesión» (vuelve al sitio público, sin pedir confirmación) o «Reiniciar demo».

**Alternativas y errores**

- «Reiniciar demo» pide confirmación («¿Reiniciar la demo?») y vuelve a los datos ficticios originales: «Listo: la demo volvió a los datos originales.»
- Si la persona abre una sección que su rol no puede ver: «No tenés acceso a esta sección», con el botón «Ir al inicio».
- Si el enlace no existe, la app vuelve al Inicio. Sin sesión, cualquier enlace de la app lleva al login y, al entrar, se va siempre al Inicio.

</details>

**En la demo**

<img src="../../Demo/src/assets/tutorial/capturas/publico.webp" alt="Captura de la demo: Entrar y moverse por la app" width="560">

---

[← Todos los flujos](README.md)
