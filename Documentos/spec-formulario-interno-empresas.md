# Especificación — Formulario interno de captura (Empresas)

**Sprint 4 · tarea S4-1** · 15 preguntas en 5 secciones. Lo llena el equipo de EZER **después** de la reunión con la empresa.
Su envío dispara el escenario `E-4`, que genera la Cotización y el Convenio como Docs editables.

> Esta especificación existe para que la captura en Fillout sea mecánica: cada pregunta ya trae su
> tipo, sus opciones exactas y a qué campo de Airtable escribe. No hay que decidir nada sobre la
> marcha. **Las opciones de los campos de selección deben quedar idénticas** a las de Airtable, o el
> motor de match del Sprint 8 devolverá 0%.

---

## Campo oculto (obligatorio)

| Parámetro | Valor |
|---|---|
| `record_id` | ID del registro de **Eventos**. Llega en la URL, precargado por el correo interno. |

La liga que el equipo recibe tiene esta forma:
`https://forms.fillout.com/t/<ID-del-formulario>?record_id=recXXXXXXXXXXXXXX`

⚠️ `E-4` **valida este ID antes de tocar nada**. Es el patrón que resolvió el incidente de `A-4`,
donde un ID inválido apagaba el escenario completo.

---

## Sección 1 — El evento

Escribe en **Eventos** (`tblpxjGTQuC3zS4U6`).

| # | Pregunta | Tipo en Fillout | Campo destino |
|---|---|---|---|
| 1 | Nombre del evento | Texto corto | `Nombre del evento` |
| 2 | Fecha estimada del evento | Fecha | `Fecha estimada` |
| 3 | ¿En qué municipio será? | Desplegable · 51 opciones | `Municipio` |
| 4 | ¿Cuántos voluntarios asistirán? | Desplegable | `Número de asistentes` |
| 5 | Duración | Desplegable | `Duración` |
| 6 | Número de jornadas | Número entero | `Número de jornadas` |

**Opciones exactas — pregunta 4 (Número de asistentes):**
`1-5` · `6-10` · `11-15` · `16-20` · `21-25` · `26-30` · `31-40` · `41-50` · `51-75` · `76-100` · `Más de 100`

**Opciones exactas — pregunta 5 (Duración):**
`Jornada Matutina` · `Jornada Vespertina` · `Jornada Completa` · `Más de una jornada`

**Opciones — pregunta 3 (Municipio):** los 51 municipios de Nuevo León, tal como están en Airtable.
Se pueden copiar directo del campo `Municipio` de la tabla Eventos.

---

## Sección 2 — Para conectar con la asociación

Aquí se levantan las variables que alimentan el **motor de match** del Sprint 8. Escribe en **Eventos**.

| # | Pregunta | Tipo en Fillout | Campo destino |
|---|---|---|---|
| 7 | ¿A qué beneficiarios quieren apoyar? | Selección múltiple · 9 opciones | `Beneficiarios de interés` |
| 8 | ¿En qué meses pueden hacerlo? | Selección múltiple · 12 opciones | `Meses de interés` |

**Opciones exactas — pregunta 7:**
`Niños` · `Mujeres` · `Adultos Mayores` · `Educación` · `Discapacidad` · `Medio Ambiente` ·
`Comedores` · `Migrantes` · `Vivienda Digna`

**Opciones exactas — pregunta 8:** los doce meses, `Enero` a `Diciembre`.

> **Las otras dos variables del match ya se capturaron arriba:** el municipio (pregunta 3) y el
> número de voluntarios (pregunta 4). Son cuatro variables en total, no seis.

⚠️ **Ojo con el número de voluntarios.** La escala de Eventos (`1-5`, `6-10`, …) **no coincide** con
la de Organizaciones (`1-10`, `11-20`, …). El motor de match tendrá que convertir ambas a número
antes de compararlas — está anotado en la tarea del Sprint 7, no hay que resolverlo aquí.

---

## Sección 3 — El coordinador de la empresa

Quien va a coordinar el evento **por parte de la empresa**. Escribe en **Eventos**.

| # | Pregunta | Tipo en Fillout | Campo destino |
|---|---|---|---|
| 9 | Nombre del coordinador | Texto corto | `Coordinador empresa` |
| 10 | Correo del coordinador | Correo electrónico | `Correo coordinador` |
| 11 | Teléfono del coordinador | Teléfono | `Teléfono del coordinador` |

⚠️ **No es necesariamente quien llenó el registro en el sitio.** Suele registrarse alguien de
Recursos Humanos y coordinar otra persona. **A este correo se manda la cotización** y, más adelante,
los pasos a seguir tras confirmar el pago.

**Respaldo:** si el correo va vacío, `E-5` cae al correo del contacto que se registró. Conviene
marcar la pregunta como obligatoria para no depender de ese respaldo.

> **Por qué el coordinador NO se guarda como un Contacto más de la organización:** el campo
> `Correo del contacto principal` de Organizaciones es un *rollup* sobre todos sus contactos. Meter
> un segundo contacto haría que devolviera **dos correos**, y eso rompería el envío de `E-3` — es
> exactamente el problema que hoy tiene fallando a `A-2.1` en Asociaciones. Además el coordinador es
> **por evento**, no por empresa: la misma empresa puede hacer dos eventos con coordinadores
> distintos.

> **El coordinador de EZER es otra cosa** y se asigna aparte, ya planeado como tarea del Sprint 13.
> Este formulario solo captura el de la empresa.

---

## Sección 4 — Curso de sensibilización

| # | Pregunta | Tipo en Fillout | Campo destino |
|---|---|---|---|
| 12 | ¿Incluye curso de sensibilización? | Sí / No | `Incluye curso de sensibilización` (Eventos) |

Esta casilla decide, mucho más adelante, si el flujo manda la liga del curso o se salta esa etapa.
También debe reflejarse en el monto de la cotización.

---

## Sección 5 — Datos fiscales — ELIMINADA (12 de septiembre de 2026)

**Se quita del todo esta sección.** En la primera reunión no se levantan datos fiscales (RFC, Razón
social, Uso CFDI) — la empresa casi nunca los trae a la mano en ese momento. `E-4` ya no los escribe
en ningún lado ni sincroniza nada a Organizaciones por este camino.

**Dónde se capturan ahora:** una sola vez, en el Fillout de datos fiscales del Sprint 5 (`E-7`), ver
`Documentos/spec-formulario-fiscal-empresas.md`. Antes se pedían dos veces (aquí y en la etapa
fiscal); con este cambio se piden una sola vez.

**Impacto en las plantillas:** la Cotización y el Convenio de este formulario (`E-4`) ya no llevan
los marcadores `Razon_Social`, `RFC_Empresa` ni `Uso_CFDI` — hay que borrarlos a mano de los dos
Google Docs plantilla si siguen ahí como texto literal sin reemplazar.

---

## Sección 6 — Coordinador de EZER (pendiente de agregar)

**Falta agregar esta pregunta al formulario real.** Hoy el Responsable se asigna solo por turnos en
`E-1` (alternando Mia/Adri), pero quien realmente toma la reunión puede ser otra persona del equipo.

| # | Pregunta | Tipo en Fillout | Campo destino |
|---|---|---|---|
| 16 | ¿Quién de EZER estará a cargo de este evento? | Desplegable · opción única | `Responsable` (Eventos) |

**Opciones exactas (deben coincidir con Airtable):** `Mia` · `Adri` · `Ana Cris` · `Gabi`

Al enviarse, sobreescribe el `Responsable` asignado por turnos en `E-1` con quien el equipo confirme
en la reunión.

---

## Qué pasa al enviar el formulario

1. `E-4` valida el `record_id`. Si no existe, **no toca nada** y avisa al equipo.
2. Actualiza el Evento y la Organización con lo capturado.
3. Pasa el Evento a Fase **`03 Captura de datos`**.
4. Genera **dos Google Docs** desde plantilla: la Cotización y el Convenio EZER–Empresa.
5. Los mueve a la carpeta de Drive del evento y guarda sus ligas en Airtable.

**Candado de idempotencia:** si `Cotizacion Doc ID` ya tiene valor, `E-4` **no vuelve a generar** los
documentos. Reenviar el formulario actualiza los datos sin duplicar archivos.

---

## Campos que ya quedaron creados en Airtable (2 de septiembre)

Ninguno de estos existía; sin ellos `E-4` y `E-5` no se pueden construir.

| Campo | Tipo | Para qué |
|---|---|---|
| `Cotizacion Doc ID` | Texto | Candado de idempotencia de `E-4` |
| `Cotización (Doc editable)` | URL | Liga al Doc editable |
| `Convenio Empresa Doc ID` | Texto | Igual, para el convenio |
| `Convenio Empresa (Doc editable)` | URL | Liga al Doc editable |
| `Fecha de cotizacion enviada` | Fecha | **Candado contra doble envío** en `E-5` |
| `Cotizacion en proceso de envio` | Casilla | Candado temporal, patrón de `A-5` |
| `Cotización PDF` | URL | PDF que se adjunta al correo |
| `Convenio Empresa PDF` | URL | PDF que se adjunta al correo |

Los que Make **evalúa en filtros** van deliberadamente **sin acentos** — es la regla que salió de
D-017, donde los nombres acentuados rompían las expresiones y un buscador devolvía la tabla entera
ignorando su filtro.

---

## Resuelto el 2 de septiembre

**El coordinador de la empresa se captura en el formulario** (sección 3) y no es necesariamente
quien llenó el registro en el sitio. Se agregaron tres campos a Eventos: `Coordinador empresa`,
`Correo coordinador` y `Teléfono del coordinador`.

Con esto ya no queda nada pendiente de definir para construir `E-4`.
