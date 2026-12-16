# Tabla Fase → Paso (panel de Empresas)

Fecha: 15-dic-2026. Código: `src/app/panel/pasos.ts` (pruebas en `pasos.test.ts`).

## Cómo se calcula el paso

1. Si la Fase es **Cancelado**, o está marcada **Cancelar evento** o **Cancela EZER** → no tiene paso, sale como *Cancelado*.
2. Si la Fase es **Inactivo** → sale como *Inactivo*.
3. Si no, se revisa del paso 20 hacia atrás: **gana el primer paso cuya señal ya está en el evento**.
4. La Fase es el piso: si una señal no se llenó, el evento no puede quedar más atrás de lo que dice su Fase.

## Señal de cada paso

| Paso | Nombre | Se sabe que llegó porque… (campo en Eventos) | Fase en la que suele estar | Quién debe mover |
|---|---|---|---|---|
| 0 | La empresa se registra | Existe el evento | 01 Contacto | Empresa |
| 1 | Agenda la 1ª reunión | `Fecha de reunión` | 01 / 02 | Equipo |
| 2 | Datos de la 1ª reunión | `Cotizacion Doc ID` (E-4 creó la cotización) | 03 / 04 | Equipo |
| 3 | Cotización enviada | `Fecha de cotizacion enviada` | 05 | Empresa |
| 4 | 2ª reunión agendada | `Fecha segunda reunion` | 05 | Equipo |
| 5 | Evento confirmado y orden VC | `Órdenes` tiene una orden | 05 | Empresa |
| 6 | Datos fiscales recibidos | `Datos fiscales recibidos en` | 05 | Admin |
| 7 | Recibo subido | `Recibo enviado a la empresa` | 05 | Empresa |
| 8 | Comprobante de pago | `Comprobante de pago` o `Comprobante recibido` | 05 | Equipo |
| 9 | Pago confirmado y match oficial | `Fecha de pago confirmado` | 06 | Equipo |
| 10 | Asociación elegida | `Fecha de opciones enviadas` | 06 | Empresa y asociación |
| 11 | 3ª reunión agendada | `Fecha tercera reunion` o `Fecha reunion asociacion` | 06 | Equipo |
| 12 | Ficha técnica generada | `Ficha técnica (PDF)` o `Ficha tecnica enviada en` | 06 → 07 | Sistema |
| 13 | Invitación de calendario | `Version calendario` o `Calendario enviado para` | 07 | Sistema |
| 14 | Recordatorio de materiales | `Materiales recordatorio enviado` | 07 | Sistema |
| 15 | Recordatorios 7, 3 y 1 días | `Recordatorio 7d/3d/1d enviado` | 08 | Equipo |
| 16 | Día del evento | `Aviso del dia enviado` | 08 | Equipo |
| 17 | Encuestas contestadas | `Feedbacks recibidos` > 0 | 09 | Equipo |
| 18 | Fotos y agradecimiento | `Feedback enviado en` | 09 | Equipo |
| 19 | Cierre y reporte de impacto | `Fecha de cierre` | 10 | Sistema |
| 20 | Invitación a otra jornada | `Reactivacion enviada` | 10 | Empresa |

## Piso por Fase

| Fase | Paso mínimo |
|---|---|
| 01 Contacto | 0 |
| 02 Reunión | 1 |
| 03 Captura de datos | 2 |
| 04 Conectar asociación | 2 |
| 05 Cotización enviada | 3 |
| 06 Pago confirmado | 9 |
| 07 Curso | 13 |
| 08 Recordatorios | 15 |
| 09 Evento realizado | 17 |
| 10 Cerrado | 19 |

## Revisión con datos reales (15-dic)

Hay 34 eventos; 30 están cancelados. Los 4 restantes salen así:

| Evento | Fase | Paso calculado |
|---|---|---|
| Pintemos la casa (Prueba Manual Industrias) | 10 Cerrado | 19 Cierre y reporte de impacto |
| ZZ E2E 13oct | 10 Cerrado | 20 Invitación a otra jornada |
| ZZ D06 Empresa Prueba | 06 Pago confirmado | 11 3ª reunión agendada |
| ZZ D15 Empresa Prueba | 02 Reunión | 1 Agenda la 1ª reunión |

## Dudas para Ethan

1. **Paso 10:** se usa `Fecha de opciones enviadas` (la llena E-12). ¿Sigue llenándola E-12 en el flujo actual?
2. **Paso 12:** la Fase pasa de 06 a 07 al generar la ficha; ¿se queda así?
3. **Pasos 17 y 18:** si nadie contesta la encuesta, E-22 sale solo a los 2 días y el evento salta del 16 al 18. ¿Está bien?
