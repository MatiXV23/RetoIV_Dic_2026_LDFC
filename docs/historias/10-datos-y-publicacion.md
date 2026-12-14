# Datos, administración y publicación

El acceso al sistema, el uso en el celular, la conservación del historial y el sitio público.

**12 historias**, 2 en el MVP. [← Todas las historias](README.md)

| Historia | Prioridad | MVP | Flujos |
|---|---|---|---|
| [HU-67 · Iniciar sesión](#hu-67) | Imprescindible | ✅ | [F-01](../flujos/f-01-entrar.md) |
| [HU-68 · Usar la app en el celular](#hu-68) | Importante | ✅ | [F-01](../flujos/f-01-entrar.md) |
| [HU-69 · Respaldar los datos](#hu-69) | Posterior | — | — |
| [HU-70 · Auditar los cambios](#hu-70) | Posterior | — | — |
| [HU-71 · Consultar el estatuto y el reglamento](#hu-71) | Posterior | — | [F-19](../flujos/f-19-documentos.md) |
| [HU-72 · Importar las planillas anteriores](#hu-72) | Posterior | — | — |
| [HU-73 · Asociar la normativa a la temporada](#hu-73) | Posterior | — | — |
| [HU-74 · Exportar los datos](#hu-74) | Posterior | — | — |
| [HU-75 · Ver el fixture y los resultados sin entrar](#hu-75) | Posterior | — | [F-16](../flujos/f-16-sitio-publico.md) |
| [HU-76 · Ver la tabla y los goleadores sin entrar](#hu-76) | Posterior | — | [F-15](../flujos/f-15-tabla.md), [F-16](../flujos/f-16-sitio-publico.md) |
| [HU-77 · Publicar noticias](#hu-77) | Posterior | — | [F-17](../flujos/f-17-noticias.md) |
| [HU-78 · Ver la ficha de cada club](#hu-78) | Posterior | — | — |

<a id="hu-67"></a><a id="acc-01"></a>

## HU-67 · Iniciar sesión

Imprescindible · **Entra en el MVP** · Flujos: [F-01 · Entrar y moverse por la app](../flujos/f-01-entrar.md)

> Como **integrante del cuerpo neutral o delegado**, quiero entrar con mi usuario y una contraseña, para que solo la gente autorizada vea los datos de los jugadores.

- **Dado que** no inicié sesión, **cuando** entro a la app, **entonces** solo veo el sitio público.
- **Dado que** entro con mi usuario y mi contraseña, **cuando** se abre la app, **entonces** veo solo las pantallas de mi rol.
- **Dado que** cierro sesión, **cuando** termina, **entonces** vuelvo al sitio público.

**Después del MVP:** Recuperar la contraseña por correo.  
**Resuelve:** [PE-7](../01-la-liga.md#pe-7)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `ACC-01`

<a id="hu-68"></a><a id="acc-06"></a>

## HU-68 · Usar la app en el celular

Importante · **Entra en el MVP** · Flujos: [F-01 · Entrar y moverse por la app](../flujos/f-01-entrar.md)

> Como **delegado**, quiero usar la app en el celular con el mismo menú, para cargar y consultar desde la cancha.

- **Dado que** uso un celular de 375 px de ancho, **cuando** abro cualquier pantalla, **entonces** funciona con el mismo menú.
- **Dado que** estoy en la cancha, **cuando** busco la acción principal, **entonces** está al alcance del pulgar.

**Resuelve:** [PE-7](../01-la-liga.md#pe-7)  
Código en la demo: `ACC-06`

<a id="hu-69"></a><a id="acc-05"></a>

## HU-69 · Respaldar los datos

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero copias de respaldo automáticas de los datos, para no volver a perder el historial.

- **Dado que** la app guarda datos todos los días, **cuando** llega la hora del respaldo, **entonces** se hace una copia sin que nadie intervenga.

**Resuelve:** [PE-1](../01-la-liga.md#pe-1)  
Código en la demo: `ACC-05`

<a id="hu-70"></a><a id="his-01"></a>

## HU-70 · Auditar los cambios

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero que nada se borre y que lo anulado quede con el motivo, quién y cuándo, para conservar el historial como exige el estatuto.

- **Dado que** se anula un dato, **cuando** consulto el historial, **entonces** sigue ahí con el motivo, quién y cuándo.
- **Dado que** cambia una inscripción, una sanción, un cargo, un movimiento, una rueda, una fecha o un partido, **cuando** consulto la auditoría, **entonces** veo quién lo cambió y cuándo.

**Resuelve:** [PE-1](../01-la-liga.md#pe-1)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `HIS-01`

<a id="hu-71"></a><a id="his-03"></a>

## HU-71 · Consultar el estatuto y el reglamento

Posterior · Fuera del MVP · Flujos: [F-19 · Consultar el estatuto y el reglamento](../flujos/f-19-documentos.md)

> Como **integrante del cuerpo neutral o delegado**, quiero ver y descargar el estatuto y el reglamento vigentes, para consultarlos sin pedirlos.

- **Dado que** abro Documentos, **cuando** elijo el estatuto o el reglamento, **entonces** lo veo y lo puedo descargar.

**Resuelve:** [PE-2](../01-la-liga.md#pe-2)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `HIS-03`

<a id="hu-72"></a><a id="his-04"></a>

## HU-72 · Importar las planillas anteriores

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero importar las temporadas anteriores desde las planillas, con un informe de faltantes y duplicados, para no perder los 3 años que hay.

- **Dado que** tengo las planillas de las temporadas anteriores, **cuando** las importo, **entonces** recibo un informe de faltantes y duplicados.

**Resuelve:** [PE-1](../01-la-liga.md#pe-1)  
**Por confirmar:** [C-22](../11-pendientes.md#c-22), [C-25](../11-pendientes.md#c-25)  
**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `HIS-04`

<a id="hu-73"></a><a id="his-05"></a>

## HU-73 · Asociar la normativa a la temporada

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero asociar cada temporada con la versión del reglamento que la rige, para saber qué regla se aplicó.

- **Dado que** una temporada tiene asociada su versión del reglamento, **cuando** consulto esa temporada, **entonces** sé qué versión la regía.

**Por confirmar:** [C-26](../11-pendientes.md#c-26)  
**Caso de uso:** [CU-01](../06-modelo-del-sistema.md#cu-01) · Código en la demo: `HIS-05`

<a id="hu-74"></a><a id="his-06"></a>

## HU-74 · Exportar los datos

Posterior · Fuera del MVP

> Como **integrante del cuerpo neutral**, quiero exportar las listas, las sanciones y los movimientos a Excel, para trabajarlos fuera de la app.

- **Dado que** necesito trabajar fuera de la app, **cuando** exporto las listas, las sanciones o los movimientos, **entonces** obtengo un archivo de Excel.

**Caso de uso:** [CU-09](../06-modelo-del-sistema.md#cu-09) · Código en la demo: `HIS-06`

<a id="hu-75"></a><a id="pub-01"></a>

## HU-75 · Ver el fixture y los resultados sin entrar

Posterior · Fuera del MVP · Flujos: [F-16 · Seguir la liga sin entrar](../flujos/f-16-sitio-publico.md)

> Como **hincha**, quiero ver el fixture y los resultados sin entrar, para seguir el campeonato.

- **Dado que** no inicié sesión, **cuando** abro el sitio público, **entonces** veo el fixture y los resultados, sin datos personales.

**Caso de uso:** [CU-11](../06-modelo-del-sistema.md#cu-11) · Código en la demo: `PUB-01`

<a id="hu-76"></a><a id="pub-02"></a>

## HU-76 · Ver la tabla y los goleadores sin entrar

Posterior · Fuera del MVP · Flujos: [F-15 · Consultar la tabla y los goleadores](../flujos/f-15-tabla.md), [F-16 · Seguir la liga sin entrar](../flujos/f-16-sitio-publico.md)

> Como **hincha**, quiero ver la tabla y los goleadores sin entrar, para saber cómo va cada equipo.

- **Dado que** no inicié sesión, **cuando** abro la tabla del sitio, **entonces** veo las posiciones y los goleadores.

**Caso de uso:** [CU-11](../06-modelo-del-sistema.md#cu-11) · Código en la demo: `PUB-02`

<a id="hu-77"></a><a id="pub-03"></a>

## HU-77 · Publicar noticias

Posterior · Fuera del MVP · Flujos: [F-17 · Leer y publicar noticias](../flujos/f-17-noticias.md)

> Como **integrante del cuerpo neutral**, quiero publicar noticias en el sitio, para que la gente se entere de lo que hace la liga.

- **Dado que** escribo una noticia, **cuando** la publico, **entonces** aparece en el sitio público y en la app.
- **Dado que** entré a la app, con cualquier rol, **cuando** abro Noticias en el menú, **entonces** veo las mismas noticias que el sitio público.

**Caso de uso:** [CU-11](../06-modelo-del-sistema.md#cu-11) · Código en la demo: `PUB-03`

<a id="hu-78"></a><a id="pub-04"></a>

## HU-78 · Ver la ficha de cada club

Posterior · Fuera del MVP

> Como **hincha**, quiero ver la ficha de cada club con su escudo y sus redes, para conocer a los equipos.

- **Dado que** abro un club en el sitio, **cuando** se carga su ficha, **entonces** veo su escudo y sus redes.

**Caso de uso:** [CU-11](../06-modelo-del-sistema.md#cu-11) · Código en la demo: `PUB-04`

---

[← Protestas y fallos](09-protestas-y-fallos.md) · [Índice](README.md)
