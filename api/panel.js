// Panel de Empresas: datos de solo lectura desde Airtable (base Voluntariado Corporativo).
//
//   GET /api/panel?vista=tablero            → una tarjeta por evento + empresas sin evento (paso 0)
//   GET /api/panel?vista=ficha&id=recXXXX   → un evento con su línea de tiempo y documentos
//   GET /api/panel?vista=asociaciones       → una tarjeta por asociación (pasos 1–8)
//   GET /api/panel?vista=fichaAsociacion&id=recXXXX → una asociación con su camino, convenio, perfil y eventos
//   GET /api/panel?vista=calendario&mes=2026-12 → eventos, cursos y reuniones del mes
//   GET /api/panel?vista=cobranza&anio=2026   → eventos cotizados por estado de cobro, con totales
//   GET /api/panel?vista=impacto&anio=2026    → voluntarios, horas, calificación por mes, empresa y asociación
//   GET /api/panel?vista=permisos             → { cobranza: true|false } para mostrar u ocultar la pestaña
//   Cualquiera + &fresco=1 → ignora la caché de 30 s (botón Actualizar)
//   Opcional: &pruebas=1 incluye registros ZZ / DEMO; &cancelados=1 incluye cancelados e inactivos.
//
// Requiere sesión de Supabase (mismo login que /admin). Nunca lee datos fiscales.
import { createClient } from '@supabase/supabase-js';
import { applyCors } from './_utils.js';
import { PASOS, ETAPAS, estadoDeEvento, lleno } from './_pasos.js';
import { PASOS_ASOC, ETAPAS_ASOC, estadoDeAsociacion } from './_pasos_asoc.js';

const BASE = 'appZA6fc9TRQz2upb';
const T_EVENTOS = 'tblpxjGTQuC3zS4U6';
const T_ORGS = 'tblTGoIoCoRRr6dPf';
const CACHE_MS = 30 * 1000;
// Con ?fresco=1 (botón Actualizar) se ignora la caché, salvo que tenga menos de 5 s: así varios clics seguidos no saturan Airtable.
const FRESCO_MIN_MS = 5 * 1000;

// Semáforo (provisional, en días hábiles): pendiente de confirmar con el equipo.
const AMARILLO = 5;
const ROJO = 10;
const ROJO_SI_ESPERA_EQUIPO = 3;

// Campos que usa la regla de pasos (api/_pasos.js) + los que se muestran.
const CAMPOS_PASO = [
  '🟩 Fase', '🟩 Cancelar evento', '🟩 Cancela EZER',
  '🟦 Reactivacion enviada', '🟩 Fecha de cierre', '🟦 Feedback enviado en', '🟦 Feedbacks recibidos',
  '🟦 Aviso del dia enviado', '🟦 Recordatorio 7d enviado', '🟦 Recordatorio 3d enviado', '🟦 Recordatorio 1d enviado',
  '🟦 Materiales recordatorio enviado', '🟦 Version calendario', '🟦 Calendario enviado para',
  '🟦 Ficha técnica (PDF)', '🟦 Ficha tecnica enviada en', '🟦 Fecha tercera reunion', '🟦 Fecha reunion asociacion',
  '🟦 Fecha de opciones enviadas', '🟦 Fecha de pago confirmado', '🟩 Comprobante recibido',
  '🟩 Recibo enviado a la empresa', '🟦 Datos fiscales recibidos en', '🟦 Órdenes', '🟦 Fecha segunda reunion',
  '🟦 Fecha de cotizacion enviada', '🟦 Cotizacion Doc ID', '🟦 Fecha de reunión',
  '🟦 Fecha de recordatorios', '🟩 Fecha confirmada',
];
const CAMPOS_TARJETA = ['🟦 Evento', '🟦 Empresa', '🟩 Organización', '🟩 Responsable', '🟩 Fecha confirmada', '🟩 Fecha estimada'];
const CAMPOS_FICHA = [
  '🟦 Folio cotizacion', '🟦 Asociación', '🟩 Monto', '🟦 Monto total cotizacion', '🟦 Horario del evento',
  '🟩 Lugar del evento', '🟩 Acompanante EZER', '🟦 Contacto', '🟦 Teléfono del contacto', '🟩 Motivo de cancelacion',
  '🟦 Cotización PDF', '🟦 Convenio Empresa PDF', '🟦 Carpeta de fotos', '🟦 Calificacion promedio',
  '🟩 Voluntarios asistentes', '🟦 Horas de voluntariado',
];
const CAMPOS_ASOC = [
  '🟩 Nombre', '🟩 Fase de asociación', '🟦 Folio', '🟩 Municipio', '🟦 Empresa vinculada',
  '🟦 Eventos activos', '🟦 Perfil solicitado en', '🟦 Perfil actualizado en', '🟩 Convenio firmado',
  '🟦 Convenio enviado (PDF procesado)', '🟦 Reunion capturada en', '🟦 Fecha de reunión',
  '🟦 Promoción inicial enviada', '🟦 Fecha de promoción inicial enviada', '🟦 ⚠️ Contacto con problema',
];
// El comprobante se pide solo para saber si existe; nunca se regresa el archivo.
const CAMPO_COMPROBANTE = '🟩 Comprobante de pago';

// ---------- Sesión ----------

const correosPermitidos = () =>
  (process.env.PANEL_EMAILS || process.env.ADMIN_EMAILS || '')
    .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

// Cobranza: solo admin. COBRANZA_EMAILS si existe; si no, ADMIN_EMAILS. Lista vacía = nadie.
const correosCobranza = () =>
  (process.env.COBRANZA_EMAILS || process.env.ADMIN_EMAILS || '')
    .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const veCobranza = (user) => correosCobranza().includes(String(user?.email || '').toLowerCase());

async function usuarioDeSesion(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return { error: 401, message: 'Inicia sesión para ver el panel.' };
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) return { error: 500, message: 'Falta configurar Supabase en el servidor.' };
  const { data, error } = await createClient(url, anon, { auth: { persistSession: false } }).auth.getUser(token);
  if (error || !data?.user) return { error: 401, message: 'Tu sesión venció. Vuelve a entrar.' };
  const lista = correosPermitidos();
  if (lista.length && !lista.includes((data.user.email || '').toLowerCase())) {
    return { error: 403, message: 'Esta cuenta no tiene acceso al panel.' };
  }
  return { user: data.user };
}

// ---------- Airtable ----------

async function airtable(tabla, params) {
  const token = process.env.AIRTABLE_TOKEN;
  if (!token) throw new Error('Falta AIRTABLE_TOKEN en el servidor.');
  const registros = [];
  let offset;
  do {
    const qs = new URLSearchParams(params);
    if (offset) qs.set('offset', offset);
    const r = await fetch(`https://api.airtable.com/v0/${BASE}/${tabla}?${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) throw new Error(`Airtable respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    registros.push(...j.records);
    offset = j.offset;
  } while (offset);
  return registros;
}

const conCampos = (campos, extra = {}) => {
  const p = new URLSearchParams(extra);
  campos.forEach((c) => p.append('fields[]', c));
  return p;
};

async function registro(tabla, id, campos) {
  // El endpoint de un solo registro no acepta fields[] (Airtable responde 422): se busca por RECORD_ID().
  if (!/^rec[A-Za-z0-9]{14}$/.test(id)) return null;
  const r = await airtable(tabla, conCampos(campos, { filterByFormula: `RECORD_ID()='${id}'`, maxRecords: '1' }));
  return r[0] || null;
}

let cache = { t: 0, eventos: null, orgs: null };
async function datosTablero() {
  if (cache.eventos && Date.now() - cache.t < CACHE_MS) return cache;
  const [eventos, orgs] = await Promise.all([
    airtable(T_EVENTOS, conCampos([...CAMPOS_PASO, ...CAMPOS_TARJETA, CAMPO_COMPROBANTE])),
    airtable(T_ORGS, conCampos(['🟩 Nombre'], {
      filterByFormula: "AND({🟩 Tipo}='Empresa', LEN(ARRAYJOIN({🟦 Eventos (como Empresa)}))=0)",
    })),
  ]);
  cache = { t: Date.now(), eventos, orgs };
  return cache;
}

let cacheAsoc = { t: 0, orgs: null };
async function datosAsociaciones() {
  if (cacheAsoc.orgs && Date.now() - cacheAsoc.t < CACHE_MS) return cacheAsoc;
  const orgs = await airtable(T_ORGS, conCampos(CAMPOS_ASOC, { filterByFormula: "{🟩 Tipo}='Asociación'" }));
  cacheAsoc = { t: Date.now(), orgs };
  return cacheAsoc;
}

// ---------- Semáforo ----------

function diasHabiles(desde, hasta = new Date()) {
  const d = new Date(desde);
  if (Number.isNaN(d.getTime()) || d > hasta) return 0;
  let n = 0;
  for (const x = new Date(d); x < hasta; x.setDate(x.getDate() + 1)) {
    const dia = x.getDay();
    if (dia !== 0 && dia !== 6) n++;
  }
  return Math.max(0, n - 1);
}

// '🟦 Fecha' en Airtable es texto 'D/M/YYYY' (para las páginas simples): aquí se leen las fechas reales.
const fechaEvento = (c) => c['🟩 Fecha confirmada'] || c['🟩 Fecha estimada'] || null;
const primero = (v) => (Array.isArray(v) ? v[0] : v);

function semaforo(paso, campos, creado) {
  const fecha = (paso.campoFecha && campos[paso.campoFecha]) || creado;
  const dias = diasHabiles(fecha);
  const rojo = paso.espera === 'equipo' || paso.espera === 'admin' ? ROJO_SI_ESPERA_EQUIPO : ROJO;
  if (paso.espera === 'sistema') return { dias, color: 'verde', texto: 'A tiempo' };
  if (dias >= rojo) return { dias, color: 'rojo', texto: 'Atrasado' };
  if (dias >= AMARILLO) return { dias, color: 'amarillo', texto: 'Revisar' };
  return { dias, color: 'verde', texto: 'A tiempo' };
}

// ---------- Armado ----------

const esPrueba = (nombre = '') => /^(ZZ|DEMO)\b/i.test(String(nombre).trim()) || /· ?(ZZ|DEMO)\b/i.test(nombre);

function tarjeta(r) {
  const c = r.fields;
  const estado = estadoDeEvento({ ...c, '🟩 Comprobante de pago': c[CAMPO_COMPROBANTE] });
  const base = {
    id: r.id,
    tipo: 'evento',
    empresa: c['🟦 Empresa'] || primero(c['🟦 Empresa nombre']) || 'Sin empresa',
    evento: c['🟦 Evento'] || '',
    responsable: c['🟩 Responsable'] || null,
    fechaEvento: fechaEvento(c),
  };
  if (estado.tipo !== 'paso') return { ...base, estado: estado.tipo };
  const p = estado.paso;
  return {
    ...base,
    estado: 'activo',
    paso: p.n, nombrePaso: p.nombre, etapa: p.etapa, espera: p.espera, siguiente: p.siguiente,
    liga: p.liga || null,
    ...semaforo(p, c, r.createdTime),
  };
}

function tarjetaSinEvento(o) {
  const p = PASOS[0];
  return {
    id: o.id, tipo: 'empresa', empresa: o.fields['🟩 Nombre'] || 'Sin nombre', evento: '',
    responsable: null, fechaEvento: null, estado: 'activo',
    paso: 0, nombrePaso: p.nombre, etapa: 0, espera: p.espera, siguiente: p.siguiente, liga: null,
    ...semaforo(p, {}, o.createdTime),
  };
}

async function vistaTablero(q) {
  const { eventos, orgs } = await datosTablero();
  let tarjetas = [...eventos.map(tarjeta), ...orgs.map(tarjetaSinEvento)];
  if (q.pruebas !== '1') tarjetas = tarjetas.filter((t) => !esPrueba(t.empresa) && !esPrueba(t.evento));
  if (q.cancelados !== '1') tarjetas = tarjetas.filter((t) => t.estado === 'activo');
  return { actualizado: new Date(cache.t).toISOString(), etapas: ETAPAS, pasos: PASOS, tarjetas };
}

function tarjetaAsociacion(o) {
  const c = o.fields;
  const estado = estadoDeAsociacion(c);
  const base = {
    id: o.id, tipo: 'asociacion', empresa: c['🟩 Nombre'] || 'Sin nombre',
    evento: [c['🟦 Folio'], c['🟩 Municipio']].filter(Boolean).join(' · '),
    responsable: null, fechaEvento: null,
    empresaVinculada: primero(c['🟦 Empresa vinculada']) || null,
    problemaContacto: Boolean(c['🟦 ⚠️ Contacto con problema']),
  };
  if (estado.tipo !== 'paso') return { ...base, estado: estado.tipo };
  const p = estado.paso;
  const t = {
    ...base, estado: 'activo', paso: p.n, nombrePaso: p.nombre, etapa: p.etapa, espera: p.espera,
    siguiente: p.siguiente, liga: p.liga || null, ...semaforo(p, c, o.createdTime),
  };
  if (t.problemaContacto) Object.assign(t, { color: 'rojo', texto: 'Correo con problema', espera: 'equipo',
    siguiente: 'Su correo rebotó o falta el contacto: corregirlo.', liga: 'https://airtable.com/appZA6fc9TRQz2upb/pagFco8VOaVSENSyS' });
  return t;
}

async function vistaAsociaciones(q) {
  const { orgs } = await datosAsociaciones();
  let tarjetas = orgs.map(tarjetaAsociacion);
  if (q.pruebas !== '1') tarjetas = tarjetas.filter((t) => !esPrueba(t.empresa));
  const directorio = tarjetas.filter((t) => t.estado === 'directorio').length;
  const sinRespuesta = tarjetas.filter((t) => t.estado === 'inactivo').length;
  if (q.cancelados !== '1') tarjetas = tarjetas.filter((t) => t.estado === 'activo');
  return {
    actualizado: new Date(cacheAsoc.t).toISOString(), etapas: ETAPAS_ASOC,
    pasos: PASOS_ASOC.map((p) => p && { n: p.n, nombre: p.nombre, etapa: p.etapa }),
    resumen: { directorio, sinRespuesta }, tarjetas,
  };
}

const CAMPOS_FICHA_ASOC = [
  ...CAMPOS_ASOC, '🟦 Eventos (como Asociación)', '🟦 Eventos donde se bajo', '🟩 Dirección', '🟩 Colonia',
  '🟩 Teléfono de la institución', '🟦 Nombre del contacto principal', '🟦 Correo del contacto principal',
  '🟦 Convenio PDF', '🟦 Convenio (Doc editable)', '🟩 Convenio revisado', '🟦 ID carpeta Drive',
  '🟩 Sector de apoyo', '🟩 Eventos de interés', '🟩 Tipo de asistencia', '🟩 Voluntarios que puede recibir',
  '🟩 Días disponibles', '🟩 Meses disponibles', '🟩 Horarios disponibles', '🟩 Notas adicionales',
  '🟩 Accesibilidad', '🟩 Cuota que solicita',
];

async function vistaFichaAsociacion(id) {
  const r = await registro(T_ORGS, id, CAMPOS_FICHA_ASOC);
  if (!r) return null;
  const c = r.fields;
  const t = tarjetaAsociacion(r);
  const fechas = {
    2: c['🟦 Fecha de promoción inicial enviada'], 3: c['🟦 Fecha de reunión'], 4: c['🟦 Reunion capturada en'],
    7: c['🟦 Perfil solicitado en'],
  };
  const linea = PASOS_ASOC.slice(1).map((p) => ({
    n: p.n, nombre: p.nombre, etapa: p.etapa,
    estado: t.estado !== 'activo' ? 'pendiente' : p.n < t.paso ? 'hecho' : p.n === t.paso ? 'actual' : 'pendiente',
    fecha: fechas[p.n] || null,
  }));

  // Eventos donde participa (o se bajó), con el paso de cada uno.
  const bajo = new Set(c['🟦 Eventos donde se bajo'] || []);
  const ids = new Set([...(c['🟦 Eventos (como Asociación)'] || []), ...bajo]);
  let eventos = [];
  if (ids.size) {
    const { eventos: todos } = await datosTablero();
    eventos = todos.filter((e) => ids.has(e.id)).map(tarjeta)
      .map(({ id: eid, evento, empresa, estado, paso, nombrePaso, fechaEvento }) => ({
        id: eid, evento, empresa, paso, nombrePaso, fechaEvento,
        estado: bajo.has(eid) ? 'se bajó' : estado,
      }));
  }

  const lista = (v) => (Array.isArray(v) ? v.join(', ') : v) || null;
  const carpeta = c['🟦 ID carpeta Drive'];
  const cuota = c['🟩 Cuota que solicita'];
  return {
    ...t,
    fase: c['🟩 Fase de asociación'] || null,
    contacto: primero(c['🟦 Nombre del contacto principal']) || null,
    correo: primero(c['🟦 Correo del contacto principal']) || null,
    telefono: c['🟩 Teléfono de la institución'] || null,
    direccion: [c['🟩 Dirección'], c['🟩 Colonia'], c['🟩 Municipio']].filter(Boolean).join(', ') || null,
    convenio: {
      revisado: Boolean(c['🟩 Convenio revisado']),
      enviado: Boolean(c['🟦 Convenio enviado (PDF procesado)']),
      firmado: Boolean(c['🟩 Convenio firmado']),
    },
    perfil: {
      llenado: c['🟦 Perfil actualizado en'] || null,
      datos: [
        ['Sector de apoyo', lista(c['🟩 Sector de apoyo'])],
        ['Eventos de interés', lista(c['🟩 Eventos de interés'])],
        ['Tipo de ayuda', lista(c['🟩 Tipo de asistencia'])],
        ['Voluntarios que puede recibir', c['🟩 Voluntarios que puede recibir'] || null],
        ['Días', lista(c['🟩 Días disponibles'])],
        ['Meses', lista(c['🟩 Meses disponibles'])],
        ['Horarios', lista(c['🟩 Horarios disponibles'])],
        ['Accesibilidad', lista(c['🟩 Accesibilidad'])],
        ['Cuota que solicita', cuota != null ? `$${Number(cuota).toLocaleString('es-MX')}` : null],
      ].filter(([, v]) => v).map(([nombre, valor]) => ({ nombre, valor })),
    },
    notas: c['🟩 Notas adicionales'] || null,
    documentos: [
      ['Convenio (PDF)', c['🟦 Convenio PDF']],
      ['Convenio (para editar)', c['🟦 Convenio (Doc editable)']],
      ['Carpeta en Drive', carpeta ? `https://drive.google.com/drive/folders/${carpeta}` : null],
    ].filter(([, u]) => u).map(([nombre, url]) => ({ nombre, url })),
    linea,
    eventos,
  };
}

async function vistaFicha(id) {
  const r = await registro(T_EVENTOS, id, [...CAMPOS_PASO, ...CAMPOS_TARJETA, ...CAMPOS_FICHA, CAMPO_COMPROBANTE]);
  if (!r) return null;
  const c = r.fields;
  const t = tarjeta(r);
  const fechaDe = (p) => (p.campoFecha && c[p.campoFecha]) || null;
  const linea = PASOS.map((p) => ({
    n: p.n, nombre: p.nombre, etapa: p.etapa,
    estado: t.estado !== 'activo' ? 'pendiente' : p.n < t.paso ? 'hecho' : p.n === t.paso ? 'actual' : 'pendiente',
    fecha: fechaDe(p),
  }));

  // Otros eventos de la misma empresa (solo nombre y paso).
  const orgId = primero(c['🟩 Organización']);
  let otros = [];
  if (orgId) {
    const { eventos } = await datosTablero();
    otros = eventos
      .filter((e) => e.id !== id && primero(e.fields['🟩 Organización']) === orgId)
      .map(tarjeta)
      .map(({ id: oid, evento, estado, paso, nombrePaso }) => ({ id: oid, evento, estado, paso, nombrePaso }));
  }

  return {
    ...t,
    folio: c['🟦 Folio cotizacion'] || null,
    asociacion: c['🟦 Asociación'] || null,
    monto: c['🟦 Monto total cotizacion'] ?? c['🟩 Monto'] ?? null,
    pagoConfirmado: c['🟦 Fecha de pago confirmado'] || null,
    horario: c['🟦 Horario del evento'] || null,
    lugar: c['🟩 Lugar del evento'] || null,
    acompanante: c['🟩 Acompanante EZER'] || null,
    contacto: c['🟦 Contacto'] || null,
    telefono: c['🟦 Teléfono del contacto'] || null,
    motivoCancelacion: c['🟩 Motivo de cancelacion'] || null,
    impacto: {
      voluntarios: c['🟩 Voluntarios asistentes'] ?? null,
      horas: c['🟦 Horas de voluntariado'] ?? null,
      calificacion: c['🟦 Calificacion promedio'] ?? null,
    },
    documentos: [
      ['Cotización', c['🟦 Cotización PDF']],
      ['Convenio', c['🟦 Convenio Empresa PDF']],
      ['Ficha técnica', c['🟦 Ficha técnica (PDF)']],
      ['Carpeta de fotos', c['🟦 Carpeta de fotos']],
    ].filter(([, u]) => u).map(([nombre, url]) => ({ nombre, url })),
    linea,
    otros,
  };
}

// ---------- Handler ----------

// ---------- Calendario ----------

const CAMPOS_CAL = [
  '🟦 Evento', '🟦 Empresa', '🟩 Fase', '🟩 Responsable', '🟩 Fecha confirmada', '🟩 Fecha estimada',
  '🟦 Horario del evento', '🟩 Lugar del evento', '🟩 Acompanante EZER', '🟦 Asociación',
  '🟦 Fecha del curso', '🟩 Lugar del curso', '🟦 Fecha de reunión', '🟦 Fecha segunda reunion',
  '🟦 Fecha tercera reunion', '🟦 Fecha reunion asociacion', '🟩 Cancelar evento', '🟩 Cancela EZER',
];
const ZONA = 'America/Monterrey';
// dateTime de Airtable (UTC) → { dia: 'YYYY-MM-DD', hora: '9:30' } en hora de Monterrey.
function enMonterrey(iso) {
  if (!iso) return null;
  if (iso.length === 10) return { dia: iso, hora: null };
  const d = new Date(iso);
  const dia = d.toLocaleDateString('en-CA', { timeZone: ZONA });
  const hora = d.toLocaleTimeString('es-MX', { timeZone: ZONA, hour: 'numeric', minute: '2-digit', hour12: false });
  return { dia, hora };
}

let cacheCal = { t: 0, eventos: null };
async function datosCalendario() {
  if (cacheCal.eventos && Date.now() - cacheCal.t < CACHE_MS) return cacheCal;
  const eventos = await airtable(T_EVENTOS, conCampos(CAMPOS_CAL, { filterByFormula: "NOT({🟩 Fase}='Inactivo')" }));
  cacheCal = { t: Date.now(), eventos };
  return cacheCal;
}

export function itemsDeEvento(r) {
  const c = r.fields;
  const cancelado = c['🟩 Fase'] === 'Cancelado' || Boolean(c['🟩 Cancelar evento']) || Boolean(c['🟩 Cancela EZER']);
  const base = {
    eventoId: r.id, empresa: c['🟦 Empresa'] || 'Sin empresa', evento: c['🟦 Evento'] || '',
    responsable: c['🟩 Responsable'] || null, cancelado,
  };
  const items = [];
  const fecha = fechaEvento(c);
  if (fecha) {
    items.push({ ...base, tipo: 'evento', dia: String(fecha).slice(0, 10), hora: c['🟦 Horario del evento'] || null,
      confirmado: Boolean(c['🟩 Fecha confirmada']), lugar: c['🟩 Lugar del evento'] || null,
      asociacion: primero(c['🟦 Asociación']) || null, acompanante: c['🟩 Acompanante EZER'] || null });
  }
  const curso = enMonterrey(c['🟦 Fecha del curso']);
  if (curso) items.push({ ...base, tipo: 'curso', ...curso, lugar: c['🟩 Lugar del curso'] || null });
  for (const [campo, nombre] of [
    ['🟦 Fecha de reunión', '1ª reunión con la empresa'],
    ['🟦 Fecha segunda reunion', '2ª reunión con la empresa'],
    ['🟦 Fecha tercera reunion', '3ª reunión con la empresa'],
    ['🟦 Fecha reunion asociacion', 'Reunión con la asociación'],
  ]) {
    const f = enMonterrey(c[campo]);
    if (f) items.push({ ...base, tipo: 'reunion', nombre, ...f });
  }
  return items;
}

async function vistaCalendario(q) {
  const mes = /^\d{4}-\d{2}$/.test(q.mes || '') ? q.mes : new Date().toLocaleDateString('en-CA', { timeZone: ZONA }).slice(0, 7);
  const { eventos, t } = await datosCalendario();
  let items = eventos.flatMap(itemsDeEvento).filter((i) => i.dia.startsWith(mes));
  if (q.pruebas !== '1') items = items.filter((i) => !esPrueba(i.empresa) && !esPrueba(i.evento));
  if (q.cancelados !== '1') items = items.filter((i) => !i.cancelado);
  const minutos = (h) => { const m = String(h || '').match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : 24 * 60; };
  items.sort((a, b) => a.dia.localeCompare(b.dia) || minutos(a.hora) - minutos(b.hora));
  return { actualizado: new Date(t).toISOString(), mes, items };
}

// ---------- Cobranza ----------
// Solo fechas y casillas del cobro; nunca datos fiscales ni el archivo del comprobante.

const CAMPOS_COBRO = [
  '🟦 Evento', '🟦 Empresa', '🟩 Fase', '🟩 Responsable', '🟩 Fecha confirmada', '🟩 Fecha estimada', '🟦 Folio cotizacion',
  '🟩 Monto', '🟦 Monto total cotizacion', '🟦 Fecha de cotizacion enviada', '🟦 Datos fiscales recibidos en',
  '🟩 Recibo enviado a la empresa', '🟩 Comprobante recibido', '🟦 Fecha de pago confirmado',
  '🟩 Cancelar evento', '🟩 Cancela EZER', '🟦 Cotización PDF',
];
const LIGA_VERIFICAR = 'https://airtable.com/appZA6fc9TRQz2upb/pagsH2VTdZ8KEOoaP';
export const COLUMNAS_COBRO = [
  { id: 'cotizada', nombre: 'Cotización enviada', espera: 'Esperando datos fiscales de la empresa' },
  { id: 'porPagar', nombre: 'Por pagar', espera: 'Esperando el pago de la empresa' },
  { id: 'porVerificar', nombre: 'Por verificar', espera: 'Le toca al equipo: revisar el banco y marcar Confirmar pago' },
  { id: 'pagado', nombre: 'Pagado', espera: 'Listo' },
];
const diasDesde = (f, hoy = Date.now()) => (f ? Math.max(0, Math.floor((hoy - new Date(String(f).slice(0, 10) + 'T12:00:00Z')) / 864e5)) : null);

export function cobroDeEvento(r, hoy = Date.now()) {
  const c = r.fields;
  const enviada = c['🟦 Fecha de cotizacion enviada'];
  if (!enviada) return null;
  const cancelado = c['🟩 Fase'] === 'Cancelado' || Boolean(c['🟩 Cancelar evento']) || Boolean(c['🟩 Cancela EZER']);
  const pagado = c['🟦 Fecha de pago confirmado'];
  const comprobante = lleno(c[CAMPO_COMPROBANTE]) || Boolean(c['🟩 Comprobante recibido']);
  const columna = pagado ? 'pagado' : comprobante ? 'porVerificar' : (c['🟩 Recibo enviado a la empresa'] || c['🟦 Datos fiscales recibidos en']) ? 'porPagar' : 'cotizada';
  const desde = columna === 'pagado' ? pagado : columna === 'porPagar' ? (c['🟦 Datos fiscales recibidos en'] || enviada) : enviada;
  const dias = diasDesde(desde, hoy);
  // Semáforo en días naturales: al equipo le toca rápido; a la empresa se le da más margen.
  let color = 'verde';
  if (columna === 'porVerificar') color = dias >= 3 ? 'rojo' : dias >= 1 ? 'amarillo' : 'verde';
  else if (columna !== 'pagado') color = dias >= 15 ? 'rojo' : dias >= 7 ? 'amarillo' : 'verde';
  const monto = c['🟦 Monto total cotizacion'] ?? c['🟩 Monto'] ?? null;
  return {
    id: r.id, empresa: c['🟦 Empresa'] || 'Sin empresa', evento: c['🟦 Evento'] || '',
    folio: c['🟦 Folio cotizacion'] || null, responsable: c['🟩 Responsable'] || null,
    fechaEvento: fechaEvento(c), monto: typeof monto === 'number' ? monto : Number(monto) || null,
    columna, cotizadaEl: enviada, pagadoEl: pagado || null, dias, color, cancelado,
    texto: columna === 'pagado' ? 'Pagado' : color === 'rojo' ? 'Atrasado' : color === 'amarillo' ? 'Revisar' : 'A tiempo',
    cotizacionPdf: c['🟦 Cotización PDF'] || null,
    liga: columna === 'porVerificar' ? LIGA_VERIFICAR : null,
  };
}

let cacheCobro = { t: 0, eventos: null };
async function vistaCobranza(q) {
  if (!cacheCobro.eventos || Date.now() - cacheCobro.t >= CACHE_MS) {
    const eventos = await airtable(T_EVENTOS, conCampos([...CAMPOS_COBRO, CAMPO_COMPROBANTE], {
      filterByFormula: "NOT({🟦 Fecha de cotizacion enviada}='')",
    }));
    cacheCobro = { t: Date.now(), eventos };
  }
  let tarjetas = cacheCobro.eventos.map((r) => cobroDeEvento(r)).filter(Boolean);
  if (q.pruebas !== '1') tarjetas = tarjetas.filter((t) => !esPrueba(t.empresa) && !esPrueba(t.evento));
  if (q.cancelados !== '1') tarjetas = tarjetas.filter((t) => !t.cancelado);
  const anio = /^\d{4}$/.test(q.anio || '') ? q.anio : new Date().toLocaleDateString('en-CA', { timeZone: ZONA }).slice(0, 4);
  // Pagados: solo los del año elegido, para que la columna no crezca sin fin.
  tarjetas = tarjetas.filter((t) => t.columna !== 'pagado' || String(t.pagadoEl).startsWith(anio));
  const totales = Object.fromEntries(COLUMNAS_COBRO.map((col) => {
    const l = tarjetas.filter((t) => t.columna === col.id);
    return [col.id, { cuantos: l.length, monto: l.reduce((a, t) => a + (t.monto || 0), 0) }];
  }));
  return { actualizado: new Date(cacheCobro.t).toISOString(), anio, columnas: COLUMNAS_COBRO, totales, tarjetas };
}

// ---------- Impacto ----------

const CAMPOS_IMPACTO = [
  '🟦 Evento', '🟦 Empresa', '🟦 Asociación', '🟩 Fase', '🟩 Fecha confirmada', '🟩 Fecha estimada', '🟩 Fecha de cierre',
  '🟩 Voluntarios asistentes', '🟩 Horas por voluntario', '🟦 Horas de voluntariado', '🟩 Beneficiarios atendidos',
  '🟦 Calificacion promedio', '🟦 Feedbacks recibidos', '🟩 Cancelar evento', '🟩 Cancela EZER',
];
const FASES_REALIZADO = ['09 Evento realizado', '10 Cerrado'];
const num = (v) => { const n = Number(Array.isArray(v) ? v[0] : v); return Number.isFinite(n) ? n : null; };

export function resumenImpacto(registros, anio) {
  const eventos = registros
    .filter((r) => FASES_REALIZADO.includes(r.fields['🟩 Fase']) && !r.fields['🟩 Cancelar evento'] && !r.fields['🟩 Cancela EZER'])
    .map((r) => {
      const c = r.fields;
      const voluntarios = num(c['🟩 Voluntarios asistentes']);
      return {
        id: r.id, empresa: c['🟦 Empresa'] || 'Sin empresa', evento: c['🟦 Evento'] || '',
        asociacion: primero(c['🟦 Asociación']) || null,
        dia: String(fechaEvento(c) || c['🟩 Fecha de cierre'] || '').slice(0, 10),
        cerrado: c['🟩 Fase'] === '10 Cerrado',
        voluntarios, horas: num(c['🟦 Horas de voluntariado']) ?? (voluntarios != null && num(c['🟩 Horas por voluntario']) != null ? voluntarios * num(c['🟩 Horas por voluntario']) : null),
        beneficiarios: num(c['🟩 Beneficiarios atendidos']),
        calificacion: num(c['🟦 Calificacion promedio']), feedbacks: num(c['🟦 Feedbacks recibidos']) || 0,
      };
    })
    .filter((e) => e.dia.startsWith(anio));

  const suma = (l, k) => l.reduce((a, e) => a + (e[k] || 0), 0);
  // Calificación: promedio de los eventos que tienen, pesado por cuántos feedbacks tuvo cada uno.
  const promedio = (l) => {
    const con = l.filter((e) => e.calificacion != null);
    const peso = con.reduce((a, e) => a + (e.feedbacks || 1), 0);
    return peso ? Math.round((con.reduce((a, e) => a + e.calificacion * (e.feedbacks || 1), 0) / peso) * 10) / 10 : null;
  };
  const agrupar = (clave) => {
    const m = new Map();
    eventos.forEach((e) => { const k = e[clave]; if (k) m.set(k, [...(m.get(k) || []), e]); });
    return [...m].map(([nombre, l]) => ({ nombre, eventos: l.length, voluntarios: suma(l, 'voluntarios'), horas: suma(l, 'horas'), calificacion: promedio(l) }))
      .sort((a, b) => b.horas - a.horas || b.eventos - a.eventos);
  };
  const meses = Array.from({ length: 12 }, (_, i) => {
    const l = eventos.filter((e) => e.dia.slice(5, 7) === String(i + 1).padStart(2, '0'));
    return { mes: i + 1, eventos: l.length, voluntarios: suma(l, 'voluntarios'), horas: suma(l, 'horas') };
  });
  return {
    anio,
    totales: {
      eventos: eventos.length, voluntarios: suma(eventos, 'voluntarios'), horas: suma(eventos, 'horas'),
      beneficiarios: suma(eventos, 'beneficiarios'), calificacion: promedio(eventos),
      empresas: new Set(eventos.map((e) => e.empresa)).size, asociaciones: new Set(eventos.map((e) => e.asociacion).filter(Boolean)).size,
    },
    meses, porEmpresa: agrupar('empresa'), porAsociacion: agrupar('asociacion'),
    // Realizados a los que les falta capturar voluntarios u horas: el reporte sale incompleto sin eso.
    sinCapturar: eventos.filter((e) => e.voluntarios == null || e.horas == null)
      .map(({ id, empresa, evento, dia }) => ({ id, empresa, evento, dia })),
  };
}

let cacheImpacto = { t: 0, eventos: null };
async function vistaImpacto(q) {
  if (!cacheImpacto.eventos || Date.now() - cacheImpacto.t >= CACHE_MS) {
    const eventos = await airtable(T_EVENTOS, conCampos(CAMPOS_IMPACTO, {
      filterByFormula: "OR({🟩 Fase}='09 Evento realizado', {🟩 Fase}='10 Cerrado')",
    }));
    cacheImpacto = { t: Date.now(), eventos };
  }
  const anio = /^\d{4}$/.test(q.anio || '') ? q.anio : new Date().toLocaleDateString('en-CA', { timeZone: ZONA }).slice(0, 4);
  let regs = cacheImpacto.eventos;
  if (q.pruebas !== '1') regs = regs.filter((r) => !esPrueba(r.fields['🟦 Empresa']) && !esPrueba(r.fields['🟦 Evento']));
  return { actualizado: new Date(cacheImpacto.t).toISOString(), ...resumenImpacto(regs, anio) };
}

const q0 = (req) => req.query || {};
function olvidarCaches() {
  for (const c of [cache, cacheAsoc, cacheCal, cacheCobro, cacheImpacto]) {
    if (Date.now() - c.t >= FRESCO_MIN_MS) c.t = 0;
  }
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET,OPTIONS')) return;
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method Not Allowed' });

  try {
    const s = await usuarioDeSesion(req);
    if (s.error) return res.status(s.error).json({ message: s.message });

    res.setHeader('Cache-Control', 'private, no-store');
    if (q0(req).fresco === '1') olvidarCaches();
    const q = req.query || {};
    if (q.vista === 'ficha') {
      if (!/^rec[A-Za-z0-9]{14}$/.test(q.id || '')) return res.status(400).json({ message: 'Falta el evento.' });
      const ficha = await vistaFicha(q.id);
      return ficha ? res.status(200).json(ficha) : res.status(404).json({ message: 'No encontramos ese evento.' });
    }
    if (q.vista === 'fichaAsociacion') {
      if (!/^rec[A-Za-z0-9]{14}$/.test(q.id || '')) return res.status(400).json({ message: 'Falta la asociación.' });
      const ficha = await vistaFichaAsociacion(q.id);
      return ficha ? res.status(200).json(ficha) : res.status(404).json({ message: 'No encontramos esa asociación.' });
    }
    if (q.vista === 'impacto') return res.status(200).json(await vistaImpacto(q));
    if (q.vista === 'permisos') return res.status(200).json({ cobranza: veCobranza(s.user) });
    if (q.vista === 'cobranza') {
      if (!veCobranza(s.user)) return res.status(403).json({ message: 'La cobranza solo la ve la cuenta de administración.' });
      return res.status(200).json(await vistaCobranza(q));
    }
    if (q.vista === 'calendario') return res.status(200).json(await vistaCalendario(q));
    if (q.vista === 'asociaciones') return res.status(200).json(await vistaAsociaciones(q));
    return res.status(200).json(await vistaTablero(q));
  } catch (e) {
    console.error('[panel]', e);
    const m = String(e?.message || '');
    let causa = 'error desconocido';
    if (m.includes('Falta AIRTABLE_TOKEN')) causa = 'falta AIRTABLE_TOKEN en Vercel';
    else if (/respondió 401/.test(m)) causa = 'Airtable rechazó el token (401: inválido o vencido)';
    else if (/respondió 403/.test(m)) causa = 'el token no tiene permiso de lectura o acceso a la base (403)';
    else if (/UNKNOWN_FIELD_NAME/.test(m)) causa = 'un campo cambió de nombre en Airtable: ' + (m.match(/"([^"]+)"/)?.[1] || '');
    else if (/respondió 429/.test(m)) causa = 'demasiadas consultas (429)';
    else if (/respondió \d+/.test(m)) causa = m.slice(0, 160);
    return res.status(502).json({ message: `No pudimos leer Airtable (${causa}).` });
  }
}
