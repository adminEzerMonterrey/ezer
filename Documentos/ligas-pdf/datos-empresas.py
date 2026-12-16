# Fuente del PDF "Ligas de Empresas" (Documentos Guia/Ligas-empresas-EZER.pdf).
# Editar aquí y volver a correr: python3 hacer-pdf.py
AT = 'https://airtable.com/appZA6fc9TRQz2upb/'
CAL = 'https://calendly.com/voluntariadocorporativo-ezer/'
PANEL = 'https://ezer-eventos.vercel.app/panel/'
# (titulo, descripcion, liga, tipo) — tipo: 'tu' = la usa el equipo, 'empresa' = la recibe la empresa, 'admin' = solo administración
SECCIONES = [
  ('1 · Llega la empresa', 'Alta y primera reunión (pasos 0–2).', '#1A2E6C', [
    ('Dar de alta una empresa', 'Formulario E-0, cuando la empresa llega por teléfono o en persona.', 'https://hook.us2.make.com/r1fa6t8kfksk8str5djjr4d3rvl5a0rp', 'tu'),
    ('Agendar la 1ª reunión', 'Liga de Calendly que recibe la empresa.', CAL + 'empresa-1era-reunion', 'empresa'),
    ('Pipeline de Empresas', 'Todos los eventos y en qué fase va cada uno.', AT + 'pagCMGbQOCZzpFvek', 'tu'),
  ]),
  ('2 · Match y cotización', 'Asociaciones sugeridas y envío de la cotización (pasos 2–3).', '#177E89', [
    ('Hacer match', 'Revisar las asociaciones sugeridas y aprobar o rechazar.', AT + 'pag69RspO2zK3eDHe', 'tu'),
    ('Semáforo del match', 'Ver qué asociaciones ya respondieron al match.', AT + 'pagN7asdayHCUwx3N', 'tu'),
    ('Enviar cotización', 'Marcar la casilla para mandar cotización y convenio.', AT + 'pagdwFSPpCA0XJyAm', 'tu'),
    ('Agendar la 2ª reunión', 'Liga de Calendly que recibe la empresa con la cotización.', CAL + 'empresa-2nda-reunion', 'empresa'),
  ]),
  ('3 · Segunda reunión y pago', 'Datos fiscales, recibo y comprobante (pasos 4–8).', '#177E89', [
    ('Confirmar eventos · 2ª reunión', 'Confirmar qué eventos quiere la empresa.', AT + 'pag1NtTMbApC9psep', 'tu'),
    ('Datos de la segunda reunión', 'Capturar lo que se acordó en la 2ª reunión.', AT + 'pagKzXcHaazqENcSR', 'tu'),
    ('Datos fiscales recibidos', 'Ver qué empresas ya mandaron sus datos fiscales.', AT + 'pag0ZopEnnk5Gxoj1', 'tu'),
    ('Cobranza y comprobantes', 'Ver quién ya pagó y quién subió su comprobante.', AT + 'pagIuANfpnWl9lxkR', 'tu'),
    ('Confirmar pago', 'Marcar cuando el pago ya se vio en el banco.', AT + 'pagsH2VTdZ8KEOoaP', 'tu'),
    ('Datos fiscales por orden', 'Para hacer el recibo o la factura. Confidencial.', AT + 'pagYcH5Vuxyte4JiS', 'admin'),
  ]),
  ('4 · Preparar el evento', 'Asociación, ficha técnica, curso y logística (pasos 9–15).', '#E8401C', [
    ('Elegir asociación', 'Escoger la asociación para el evento.', AT + 'pagfkPo40HC36Xf3G', 'tu'),
    ('Folios #100+', 'Folios de los matches y los cursos.', AT + 'pagpAKPr1XjMCnGoi', 'tu'),
    ('Agendar la 3ª reunión (ficha técnica)', 'Liga de Calendly que recibe la empresa después de pagar.', CAL + 'empresa-3era-reunion', 'empresa'),
    ('Curso de sensibilización', 'Liga de Calendly para los voluntarios.', CAL + 'curso-sensibilizacion', 'empresa'),
    ('Logística y cierre del evento', 'Lugar, horario y quién acompaña ese día.', AT + 'paghsKCLgkCoFHaxk', 'tu'),
    ('Confirmar la jornada', 'Confirmar que la jornada sí se hace.', AT + 'pagpufkvpYirjSUZA', 'tu'),
  ]),
  ('5 · Después del evento', 'Cierre, impacto y feedback (pasos 16–20).', '#2E9B5F', [
    ('Cierre del evento', 'Anotar voluntarios y horas, y cerrar el evento.', AT + 'pagQhPu9OmMhegAtP', 'tu'),
    ('Feedback de los eventos', 'Ver las respuestas de empresa, asociación y voluntarios.', AT + 'pag6RH2M9EAHzMf2P', 'tu'),
  ]),
  ('Si algo sale distinto', 'Cancelaciones, sin asociación y correos equivocados.', '#9E2A10', [
    ('Cancelar evento', 'Cuando la empresa cancela o la asociación se baja.', AT + 'pagp4DSppqxMP1oQv', 'tu'),
    ('Buscar otra asociación', 'Eventos donde ninguna asociación hizo match.', AT + 'pagEulixSMWq9fss7', 'tu'),
    ('Corregir el correo de una empresa', 'Cuando un correo rebotó o está mal escrito.', 'https://hook.us2.make.com/n9755r9bj5qcnvq3poxvq2r8xsdn43hn?t=empresa', 'tu'),
  ]),
]
PANEL_LIGAS = [
  ('Panel de Empresas', 'En qué paso va cada evento y qué te toca hoy.', PANEL + 'empresas', 'tu'),
  ('Calendario', 'Eventos, cursos y reuniones del mes.', PANEL + 'calendario', 'tu'),
  ('Impacto', 'Horas, voluntarios y calificación del año.', PANEL + 'impacto', 'tu'),
  ('Cobranza', 'Qué está cotizado, por pagar y pagado.', PANEL + 'cobranza', 'admin'),
]
GUIAS = [
  ('Mapa del flujo (metro)', 'El camino en una hoja y los «¿Y si…?».', 'https://claude.ai/artifact/6pm7vH1xsApfmdXdULuqYA'),
  ('Guía de Empresas', 'Paso a paso con capturas.', 'https://claude.ai/artifact/58gx9BfxWkVZZwKj34WUBE'),
  ('Guía del equipo EZER', 'Los momentos en resumen.', 'https://claude.ai/artifact/19YFxTc36HkKfzYmKGb7KM'),
]
