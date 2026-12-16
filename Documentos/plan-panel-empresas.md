# Plan: Panel de Empresas (vistas 1 y 2)

Fecha: 15-dic-2026. Objetivo: un panel con login en la página donde el equipo ve, de un vistazo, en qué paso (0–20) va cada empresa, y puede abrir la ficha de cada una. Las ligas de estas vistas llenan la columna **Proceso** de `Documentos Guia/Pasos-Flujo-EZER.xlsx`.

## Decisiones

| Tema | Decisión | Por qué |
|---|---|---|
| Unidad que se muestra | **Un evento = una tarjeta** (tabla Eventos `tblpxjGTQuC3zS4U6`), con el nombre de la empresa grande | El paso vive en el evento (`🟩 Fase`); una empresa puede tener varios eventos en pasos distintos |
| Paso 0–1 (empresa sin evento) | Tarjetas desde Organizaciones (empresa sin eventos) | Antes de la 1ª reunión todavía no hay evento |
| Login | El mismo de Admin (Supabase) + lista `ADMIN_EMAILS` / nueva `PANEL_EMAILS` | Ya existe y está probado (`api/admin-events.js` valida el token con `auth.getUser`) |
| Datos | Solo lectura, desde una función nueva `api/panel.js` con `AIRTABLE_TOKEN` (solo lectura) | La llave nunca llega al navegador |
| Acciones | Botón a la página de Airtable de cada paso (las del Excel) | Las casillas disparan Make; no se reconstruye nada |
| Caché | 2 minutos en la función | Límite de 5 consultas/seg de Airtable |
| Datos fiscales | **No se leen** en estas vistas | Son solo para sistemas@ y admin@ |
| Diseño | Letra base 18 px, colores siempre con texto, máximo 5 datos por tarjeta | El equipo son señoras de ~70 años |

## Tarea 0 — Insumos (antes de programar)

1. Leer las opciones del campo `🟩 Fase` (`fldMjAvIuvWu3DMx1`) con `get_table_schema` y hacer la tabla **Fase → Paso**. Las fases no son 1 a 1 con los 20 pasos (ej. fase 06 cubre pasos 10–12), así que el paso se afina con fechas y casillas:
   - 3 vs 4: `Fecha segunda reunion` vacía o no
   - 7 vs 8: `Comprobante de pago` vacío o no
   - 10 vs 11: `Fecha tercera reunion`
   - 12 vs 13: `Ficha técnica (PDF)`
   - 15–18: comparar `Fecha confirmada` con hoy, `Carpeta de fotos`, `Fecha de cierre`
2. Decidir los días para amarillo/rojo por paso (propuesta: amarillo > 5 días hábiles, rojo > 10; pasos "👆 Requiere clic" en rojo desde el día 3).
3. Crear en Airtable un token personal **solo lectura** a la base `appZA6fc9TRQz2upb` y ponerlo en Vercel como `AIRTABLE_TOKEN`.

Listo cuando: la tabla Fase → Paso está en `src/app/panel/pasos.ts` y revisada por Ethan.

## Tarea 1 — Catálogo de pasos (`src/app/panel/pasos.ts`)

- Los 21 pasos (0–20): número, nombre, etapa (Captación, Cotización y pago, Asociación y logística, El evento, Cierre), tipo (⚡/🕘/👆), qué hace el equipo y la liga de Airtable. Copiado del Excel para que haya una sola verdad.
- Función `pasoDeEvento(evento)` con las reglas de la Tarea 0.
- Pruebas: un caso por cada paso con datos de ejemplo (`pasos.test.ts`).

## Tarea 2 — Función `api/panel.js`

- `GET /api/panel?vista=tablero` → lista de tarjetas: `{id, empresa, evento, paso, etapa, diasEnPaso, color, responsable, fechaEvento, ligaAccion}`.
- `GET /api/panel?vista=ficha&id=rec…` → el evento con sus pasos fechados, asociación, folio, monto, si pagó, ligas a Cotización PDF, Convenio Empresa PDF, Ficha técnica PDF, Carpeta de fotos.
- Valida el token de Supabase igual que `admin-events.js` (reusar el código en `_utils.js`), CORS con `applyCors(req, res, 'GET,OPTIONS')`.
- Pide solo los campos necesarios (`fields[]`) y excluye cancelados (`Cancelar evento`, `Cancela EZER`) salvo con `?incluirCancelados=1`.
- Excluye registros de prueba cuyo nombre empiece con `ZZ`.

Listo cuando: con `vercel dev` las dos llamadas regresan datos reales y sin token regresan 401.

## Tarea 3 — Vista 1: Tablero (`/panel/empresas`)

- Cinco columnas por etapa; cada tarjeta: empresa, evento, "Paso 7/20 · Recibo subido", días en el paso, etiqueta de color con texto ("A tiempo", "Revisar", "Atrasado").
- Filtros arriba: **Me toca** (solo pasos 👆), responsable, buscar por nombre.
- URL filtrable: `/panel/empresas?paso=8`, `?etapa=2`. **Estas son las ligas de la columna Proceso.**
- En celular: las etapas pasan a pestañas.
- Botón en cada tarjeta: "Hacer este paso en Airtable" (liga del Excel) y clic en la tarjeta abre la ficha.

## Tarea 4 — Vista 2: Ficha (`/panel/empresas/:eventoId`)

- Encabezado: empresa, evento, folio, responsable, paso actual con su etiqueta.
- Línea de tiempo vertical de los 21 pasos: hecho (✓ y fecha), actual (resaltado, con "Qué hace el equipo" y botón), pendiente (gris).
- Caja de datos: asociación asignada, monto, pago confirmado (fecha), fecha del evento.
- Caja de documentos: cotización, convenio, ficha técnica, carpeta de fotos (solo los que existan).
- Otros eventos de la misma empresa, con liga a su ficha.

## Tarea 5 — Login y rutas

- Rutas nuevas en `src/app/App.tsx` con `lazy()`: `/panel/empresas` y `/panel/empresas/:id`.
- Componente `PanelGuard` que reusa la sesión de Supabase de `Admin.tsx`; sin sesión muestra el mismo formulario de login.
- Enlace "Panel" en Admin y viceversa.

## Tarea 6 — Excel y guías

- Llenar la columna **Proceso** de la hoja Empresas con `https://<dominio>/panel/empresas?paso=N` (pasos 0–20).
- Agregar el panel a la hoja **Guías** y a `Ligas-empresas-EZER.pdf`.
- Corregir de paso la liga rota "Revisar asociaciones" (`pagILLGGdaH4kTm2p`) en el PDF.

## Tarea 7 — Prueba y entrega

- Prueba con un registro `ZZ` recorriendo los pasos 0–20 (con escenarios encendidos solo durante la prueba y apagados al terminar).
- Revisar en celular y con letra grande.
- Commit + push a `main` (se despliega solo).
- Probar con Ana Cris: ¿encuentra en menos de 1 minuto qué le toca hoy?

## Fuera de este plan

Vistas 3–7 (Asociaciones, ficha de asociación, calendario, cobranza, impacto), editar datos desde el panel y notificaciones.

## Estimado

| Tarea | Horas |
|---|---|
| 0 Insumos | 2 |
| 1 Catálogo de pasos | 3 |
| 2 Función API | 4 |
| 3 Tablero | 6 |
| 4 Ficha | 5 |
| 5 Login y rutas | 2 |
| 6 Excel y guías | 1 |
| 7 Prueba | 3 |
| **Total** | **26 h** (~1.5 semanas a 18 h/semana) |
