// Los 8 pasos del flujo de Asociaciones y la regla para saber en cuál va cada una
// (tabla Organizaciones tblTGoIoCoRRr6dPf, Tipo = Asociación).
// Misma idea que _pasos.js: se revisa del 8 hacia atrás y gana la primera señal presente;
// la "Fase de asociación" sirve de piso.

const AT = 'https://airtable.com/appZA6fc9TRQz2upb/';

export const ETAPAS_ASOC = [
  { n: 'Llega la asociación', pasos: '1–3' },
  { n: 'Convenio', pasos: '4–5' },
  { n: 'Activa', pasos: '6–7' },
  { n: 'Su evento', pasos: '8' },
];

// Índice = número de paso (el 0 no se usa).
export const PASOS_ASOC = [
  null,
  { n: 1, nombre: 'Alta de la asociación', etapa: 0, espera: 'equipo', siguiente: 'Cambiar su fase a Asociación Sin Reunión para invitarla.', liga: AT + 'pag06YrND3XbeUgTZ' },
  { n: 2, nombre: 'Invitación a reunión', etapa: 0, espera: 'asociación', siguiente: 'Que la asociación agende la 1ª reunión. Si no contesta, le llega recordatorio a los 5 días.', campoFecha: '🟦 Fecha de promoción inicial enviada' },
  { n: 3, nombre: '1ª reunión agendada', etapa: 0, espera: 'equipo', siguiente: 'Tener la reunión y llenar el formulario de captura.', campoFecha: '🟦 Fecha de reunión' },
  { n: 4, nombre: 'Captura y convenio', etapa: 1, espera: 'equipo', siguiente: 'Revisar el convenio y marcar Convenio revisado.', campoFecha: '🟦 Reunion capturada en', liga: AT + 'pagEzfVOedpqr7bZM' },
  { n: 5, nombre: 'Convenio enviado', etapa: 1, espera: 'asociación', siguiente: 'Que regrese el convenio firmado; entonces marcar Convenio firmado.', liga: AT + 'pagTtO82BZpQjn5GD' },
  { n: 6, nombre: 'Asociación activa', etapa: 2, espera: 'equipo', siguiente: 'Llamarle para darle la bienvenida y marcar Enviar formulario de perfil.', liga: AT + 'pagzIFDko9Zi0k0g8' },
  { n: 7, nombre: 'Perfil de la asociación', etapa: 2, espera: 'asociación', siguiente: 'Que llene su perfil. Le llega un recordatorio a los 7 días.', campoFecha: '🟦 Perfil solicitado en' },
  { n: 8, nombre: 'Con empresa asignada', etapa: 3, espera: 'asociación', siguiente: 'Que agende la reunión de planeación con la empresa.', liga: AT + 'pagfkPo40HC36Xf3G' },
];

const lleno = (v) => {
  if (v === undefined || v === null || v === false || v === '' || v === 0) return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
};

const SENALES = [
  // Solo eventos en curso: los cancelados siguen ligados y no cuentan.
  [8, (o) => Number(o['🟦 Eventos activos'] || 0) > 0],
  [7, (o) => lleno(o['🟦 Perfil solicitado en']) || lleno(o['🟦 Perfil actualizado en'])],
  [6, (o) => lleno(o['🟩 Convenio firmado'])],
  [5, (o) => lleno(o['🟦 Convenio enviado (PDF procesado)'])],
  [4, (o) => lleno(o['🟦 Reunion capturada en'])],
  [3, (o) => lleno(o['🟦 Fecha de reunión'])],
  [2, (o) => lleno(o['🟦 Promoción inicial enviada']) || lleno(o['🟦 Fecha de promoción inicial enviada'])],
];

export const PISO_POR_FASE_ASOC = {
  'Asociación Sin Reunión': 1,
  'Reunión agendada': 3,
  'Reunión realizada': 4,
  'Convenio enviado': 5,
  'Asociación Registrada sin asignación de Empresa': 6,
  'Asociación registrada con empresa asignada': 8,
};

/**
 * { tipo: 'paso', paso, perfilListo } | { tipo: 'directorio' } | { tipo: 'inactivo' }
 * directorio = cargada del Directorio 2026 y todavía sin invitar (no recibe correos).
 */
export function estadoDeAsociacion(o) {
  const fase = String(o['🟩 Fase de asociación'] ?? '');
  if (fase === 'Sin respuesta') return { tipo: 'inactivo' };
  const porSenal = SENALES.find(([, ok]) => ok(o))?.[0] ?? 1;
  const n = Math.max(porSenal, PISO_POR_FASE_ASOC[fase] ?? 1);
  if (fase === 'Directorio por invitar' && n === 1) return { tipo: 'directorio' };
  const perfilListo = lleno(o['🟦 Perfil actualizado en']);
  let paso = PASOS_ASOC[n];
  // Ya llenó su perfil: no espera nada de ella, solo que una empresa la elija.
  if (n === 7 && perfilListo) {
    paso = { ...paso, espera: 'sistema', siguiente: 'Lista para el match: esperando que una empresa la elija.', campoFecha: '🟦 Perfil actualizado en' };
  }
  return { tipo: 'paso', paso, perfilListo };
}
