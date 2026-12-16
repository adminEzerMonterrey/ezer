// Catálogo de los 21 pasos del flujo de Empresas (0–20) y la regla para saber
// en qué paso va un evento de Airtable (tabla Eventos tblpxjGTQuC3zS4U6).
//
// Regla: se revisa del paso 20 hacia atrás y gana el primer paso cuya "señal"
// ya está en el evento (una fecha, casilla o liga que Make llena al terminar
// ese paso). La Fase sirve de piso por si falta una señal.
// Ver Documentos/tabla-fases-pasos.md. Archivo con "_": Vercel no lo expone como ruta.
// Cada paso: n, nombre, etapa (0–4), espera (quién debe mover), siguiente, campoFecha, liga.

export const ETAPAS = [
  { n: 'Captación', pasos: '0–3' },
  { n: 'Cotización y pago', pasos: '4–9' },
  { n: 'Asociación y logística', pasos: '10–14' },
  { n: 'El evento', pasos: '15–18' },
  { n: 'Cierre', pasos: '19–20' },
];

const AT = 'https://airtable.com/appZA6fc9TRQz2upb/';

export const PASOS = [
  { n: 0, nombre: 'La empresa se registra', etapa: 0, espera: 'empresa', siguiente: 'Que la empresa agende la 1ª reunión.' },
  { n: 1, nombre: 'Agenda la 1ª reunión', etapa: 0, espera: 'equipo', siguiente: 'Tener la reunión y llenar el formulario de la 1ª reunión.', campoFecha: '🟦 Fecha de reunión' },
  { n: 2, nombre: 'Datos de la 1ª reunión', etapa: 0, espera: 'equipo', siguiente: 'Revisar el prematch y marcar Enviar cotización.', liga: AT + 'pag69RspO2zK3eDHe' },
  { n: 3, nombre: 'Cotización enviada', etapa: 0, espera: 'empresa', siguiente: 'Que la empresa agende la 2ª reunión.', campoFecha: '🟦 Fecha de cotizacion enviada' },
  { n: 4, nombre: '2ª reunión agendada', etapa: 1, espera: 'equipo', siguiente: 'Confirmar los eventos y marcar Generar orden VC.', campoFecha: '🟦 Fecha segunda reunion', liga: AT + 'pag1NtTMbApC9psep' },
  { n: 5, nombre: 'Evento confirmado y orden VC', etapa: 1, espera: 'empresa', siguiente: 'Que la empresa llene sus datos fiscales.' },
  { n: 6, nombre: 'Datos fiscales recibidos', etapa: 1, espera: 'admin', siguiente: 'Hacer el recibo y subirlo.', campoFecha: '🟦 Datos fiscales recibidos en' },
  { n: 7, nombre: 'Recibo subido', etapa: 1, espera: 'empresa', siguiente: 'Que la empresa pague y suba su comprobante.' },
  { n: 8, nombre: 'Comprobante de pago', etapa: 1, espera: 'equipo', siguiente: 'Revisar el banco y marcar Confirmar pago.', liga: AT + 'pagsH2VTdZ8KEOoaP' },
  { n: 9, nombre: 'Pago confirmado y match oficial', etapa: 1, espera: 'equipo', siguiente: 'Elegir la asociación.', campoFecha: '🟦 Fecha de pago confirmado', liga: AT + 'pagfkPo40HC36Xf3G' },
  { n: 10, nombre: 'Asociación elegida', etapa: 2, espera: 'empresa y asociación', siguiente: 'Que la empresa y la asociación agenden su reunión.', campoFecha: '🟦 Fecha de opciones enviadas' },
  { n: 11, nombre: '3ª reunión agendada', etapa: 2, espera: 'equipo', siguiente: 'Tener la reunión y llenar la ficha técnica.', campoFecha: '🟦 Fecha tercera reunion' },
  { n: 12, nombre: 'Ficha técnica generada', etapa: 2, espera: 'sistema', siguiente: 'Sale sola la invitación de calendario.', campoFecha: '🟦 Ficha tecnica enviada en' },
  { n: 13, nombre: 'Invitación de calendario', etapa: 2, espera: 'sistema', siguiente: 'Sale solo el recordatorio de materiales.' },
  { n: 14, nombre: 'Recordatorio de materiales', etapa: 2, espera: 'sistema', siguiente: 'Salen solos los recordatorios de 7, 3 y 1 días.' },
  { n: 15, nombre: 'Recordatorios 7, 3 y 1 días', etapa: 3, espera: 'equipo', siguiente: 'Elegir quién acompaña y llamar a la empresa.', campoFecha: '🟦 Fecha de recordatorios', liga: AT + 'pagpufkvpYirjSUZA' },
  { n: 16, nombre: 'Día del evento', etapa: 3, espera: 'equipo', siguiente: 'Deslindes, QR de la encuesta y fotos a la carpeta.', campoFecha: '🟩 Fecha confirmada', liga: AT + 'pagQhPu9OmMhegAtP' },
  { n: 17, nombre: 'Encuestas contestadas', etapa: 3, espera: 'equipo', siguiente: 'Subir las fotos y marcar Fotos listas.', liga: AT + 'pagQhPu9OmMhegAtP' },
  { n: 18, nombre: 'Fotos y agradecimiento', etapa: 3, espera: 'equipo', siguiente: 'Llenar voluntarios asistentes y horas.', campoFecha: '🟦 Feedback enviado en', liga: AT + 'pagQhPu9OmMhegAtP' },
  { n: 19, nombre: 'Cierre y reporte de impacto', etapa: 4, espera: 'sistema', siguiente: 'A los 5 meses sale sola la invitación a otra jornada.', campoFecha: '🟩 Fecha de cierre' },
  { n: 20, nombre: 'Invitación a otra jornada', etapa: 4, espera: 'empresa', siguiente: 'Si la empresa contesta, empieza otra vez en el paso 1.' },
];

export const lleno = (v) => {
  if (v === undefined || v === null || v === false || v === '' || v === 0) return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
};

/** Señal de cada paso: si ya está en el evento, el evento llegó a ese paso. Del 20 al 1. */
const SENALES = [
  [20, (e) => lleno(e['🟦 Reactivacion enviada'])],
  [19, (e) => lleno(e['🟩 Fecha de cierre'])],
  [18, (e) => lleno(e['🟦 Feedback enviado en'])],
  [17, (e) => lleno(e['🟦 Feedbacks recibidos'])],
  [16, (e) => lleno(e['🟦 Aviso del dia enviado'])],
  [15, (e) => lleno(e['🟦 Recordatorio 7d enviado']) || lleno(e['🟦 Recordatorio 3d enviado']) || lleno(e['🟦 Recordatorio 1d enviado'])],
  [14, (e) => lleno(e['🟦 Materiales recordatorio enviado'])],
  [13, (e) => lleno(e['🟦 Version calendario']) || lleno(e['🟦 Calendario enviado para'])],
  [12, (e) => lleno(e['🟦 Ficha técnica (PDF)']) || lleno(e['🟦 Ficha tecnica enviada en'])],
  [11, (e) => lleno(e['🟦 Fecha tercera reunion']) || lleno(e['🟦 Fecha reunion asociacion'])],
  [10, (e) => lleno(e['🟦 Fecha de opciones enviadas'])],
  [9, (e) => lleno(e['🟦 Fecha de pago confirmado'])],
  [8, (e) => lleno(e['🟩 Comprobante de pago']) || lleno(e['🟩 Comprobante recibido'])],
  [7, (e) => lleno(e['🟩 Recibo enviado a la empresa'])],
  [6, (e) => lleno(e['🟦 Datos fiscales recibidos en'])],
  [5, (e) => lleno(e['🟦 Órdenes'])],
  [4, (e) => lleno(e['🟦 Fecha segunda reunion'])],
  [3, (e) => lleno(e['🟦 Fecha de cotizacion enviada'])],
  [2, (e) => lleno(e['🟦 Cotizacion Doc ID'])],
  [1, (e) => lleno(e['🟦 Fecha de reunión'])],
];

/** Paso mínimo que garantiza cada Fase (por si Make no llenó una señal). */
export const PISO_POR_FASE = {
  '01 Contacto': 0,
  '02 Reunión': 1,
  '03 Captura de datos': 2,
  '04 Conectar asociación': 2,
  '05 Cotización enviada': 3,
  '06 Pago confirmado': 9,
  '07 Curso': 13,
  '08 Recordatorios': 15,
  '09 Evento realizado': 17,
  '10 Cerrado': 19,
};

/** { tipo: 'paso', paso } | { tipo: 'cancelado' } | { tipo: 'inactivo' } */
export function estadoDeEvento(e) {
  const fase = String(e['🟩 Fase'] ?? '');
  if (fase === 'Cancelado' || lleno(e['🟩 Cancelar evento']) || lleno(e['🟩 Cancela EZER'])) return { tipo: 'cancelado' };
  if (fase === 'Inactivo') return { tipo: 'inactivo' };
  const porSenal = SENALES.find(([, ok]) => ok(e))?.[0] ?? 0;
  const n = Math.max(porSenal, PISO_POR_FASE[fase] ?? 0);
  return { tipo: 'paso', paso: PASOS[n] };
}
