// Prueba local de api/panel.js sin red: Airtable y Supabase simulados.
// Correr con: node --test api/_pasos.test.js api/panel.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.AIRTABLE_TOKEN = 'prueba';
process.env.VITE_SUPABASE_URL = 'https://x.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'anon';
process.env.PANEL_EMAILS = 'equipo@ezer.org.mx,admin@ezer.org.mx';
process.env.ADMIN_EMAILS = 'admin@ezer.org.mx';
let correoSesion = 'equipo@ezer.org.mx';

const EVENTOS = [
  { id: 'recAAAAAAAAAAAAA1', createdTime: '2026-12-01T00:00:00Z', fields: {
    '🟦 Evento': 'Día del Niño', '🟦 Empresa': 'Cementos', '🟩 Organización': ['recORG0000000001'],
    '🟩 Fase': '05 Cotización enviada', '🟦 Fecha de cotizacion enviada': '2026-12-01', '🟦 Fecha segunda reunion': '2026-12-03',
    '🟦 Órdenes': ['recX'], '🟦 Datos fiscales recibidos en': '2026-12-04', '🟩 Recibo enviado a la empresa': true,
    '🟩 Comprobante de pago': [{ url: 'secreto' }],
    '🟩 Fecha estimada': '2026-12-20', '🟦 Fecha': '20/12/2026', '🟦 Horario del evento': '9:00 a 13:00', '🟩 Lugar del evento': 'Casa Hogar',
    '🟦 Fecha segunda reunion': '2026-12-03T16:30:00.000Z', '🟦 Fecha del curso': '2027-01-05T15:00:00.000Z' } },
  { id: 'recAAAAAAAAAAAAA2', createdTime: '2026-12-01T00:00:00Z', fields: {
    '🟦 Evento': 'Posada', '🟦 Empresa': 'Cementos', '🟩 Organización': ['recORG0000000001'], '🟩 Fase': 'Cancelado', '🟩 Fecha estimada': '2026-12-10', '🟦 Fecha': '10/12/2026' } },
  { id: 'recAAAAAAAAAAAAA3', createdTime: '2026-12-01T00:00:00Z', fields: {
    '🟦 Evento': 'Prueba · ZZ D15', '🟦 Empresa': 'ZZ D15 Empresa Prueba', '🟩 Fase': '02 Reunión' } },
];
const ORGS = [{ id: 'recORG0000000009', createdTime: '2026-12-10T00:00:00Z', fields: { '🟩 Nombre': 'Nueva SA' } }];

const ASOCS = [
  { id: 'recASO00000000001', createdTime: '2026-12-01T00:00:00Z', fields: { '🟩 Nombre': 'Casa Hogar', '🟩 Fase de asociación': 'Convenio enviado', '🟦 Convenio enviado (PDF procesado)': true,
    '🟦 Eventos (como Asociación)': ['recAAAAAAAAAAAAA1'], '🟦 Eventos donde se bajo': ['recAAAAAAAAAAAAA2'],
    '🟩 Sector de apoyo': ['Niños'], '🟦 ID carpeta Drive': 'abc' } },
  { id: 'recASO0000000002', createdTime: '2026-12-01T00:00:00Z', fields: { '🟩 Nombre': 'Banco de Ropa', '🟩 Fase de asociación': 'Directorio por invitar' } },
  { id: 'recASO0000000003', createdTime: '2026-12-01T00:00:00Z', fields: { '🟩 Nombre': 'Albergue', '🟩 Fase de asociación': 'Sin respuesta' } },
  { id: 'recASO0000000004', createdTime: '2026-12-01T00:00:00Z', fields: { '🟩 Nombre': 'Comedor', '🟩 Fase de asociación': 'Asociación Sin Reunión', '🟦 ⚠️ Contacto con problema': true } },
];
let consultasAirtable = 0;
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.includes('api.airtable.com')) consultasAirtable++;
  if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: 'u1', email: correoSesion, aud: 'authenticated' }), { status: 200 });
  // Como Airtable real: el endpoint de un registro no acepta fields[] (422).
  if (/tbl\w+\/rec\w+\?.*fields/.test(decodeURIComponent(u))) return new Response('{"error":"INVALID_REQUEST"}', { status: 422 });
  const rid = decodeURIComponent(u).match(/RECORD_ID\(\)='(rec\w+)'/);
  if (rid) return Response.json({ records: [...EVENTOS, ...ASOCS].filter((e) => e.id === rid[1]) });
  if (u.includes('tblTGoIoCoRRr6dPf') && decodeURIComponent(u).includes("='Asociación'")) return Response.json({ records: ASOCS });
  if (u.includes('tblTGoIoCoRRr6dPf')) return Response.json({ records: ORGS });
  if (u.includes('tblpxjGTQuC3zS4U6')) return Response.json({ records: EVENTOS });
  throw new Error('fetch inesperado ' + u);
};

const { default: handler } = await import('./panel.js');

function llamar(query, auth = 'Bearer tok') {
  return new Promise((resolve) => {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; },
      json(b) { resolve({ code: this.code, body: b }); }, end() { resolve({ code: this.code }); } };
    handler({ method: 'GET', query, headers: auth ? { authorization: auth } : {} }, res);
  });
}

test('sin sesión regresa 401', async () => {
  assert.equal((await llamar({}, '')).code, 401);
});

test('tablero: calcula pasos, oculta pruebas y cancelados, incluye empresas sin evento', async () => {
  const { code, body } = await llamar({ vista: 'tablero' });
  assert.equal(code, 200);
  const nombres = body.tarjetas.map((t) => `${t.empresa}:${t.paso}`).sort();
  assert.deepEqual(nombres, ['Cementos:8', 'Nueva SA:0']);
  const c = body.tarjetas.find((t) => t.empresa === 'Cementos');
  assert.equal(c.espera, 'equipo');
  assert.ok(['verde', 'amarillo', 'rojo'].includes(c.color));
  assert.ok(!JSON.stringify(body).includes('secreto'), 'no debe regresar el comprobante');
});

test('tablero con pruebas=1 y cancelados=1 muestra todo', async () => {
  const { body } = await llamar({ vista: 'tablero', pruebas: '1', cancelados: '1' });
  assert.equal(body.tarjetas.length, 4);
});

test('ficha: línea de tiempo y otros eventos de la empresa', async () => {
  const { code, body } = await llamar({ vista: 'ficha', id: 'recAAAAAAAAAAAAA1' });
  assert.equal(code, 200);
  assert.equal(body.linea.length, 21);
  assert.equal(body.linea.filter((p) => p.estado === 'hecho').length, 8);
  assert.equal(body.linea[8].estado, 'actual');
  assert.deepEqual(body.otros.map((o) => o.estado), ['cancelado']);
});

test('ficha con id inválido o inexistente', async () => {
  assert.equal((await llamar({ vista: 'ficha', id: 'x' })).code, 400);
  assert.equal((await llamar({ vista: 'ficha', id: 'recZZZZZZZZZZZZZ9' })).code, 404);
});

test('asociaciones: pasos, resumen del directorio y aviso de correo con problema', async () => {
  const { code, body } = await llamar({ vista: 'asociaciones' });
  assert.equal(code, 200);
  assert.deepEqual(body.resumen, { directorio: 1, sinRespuesta: 1 });
  assert.deepEqual(body.tarjetas.map((t) => `${t.empresa}:${t.paso}`).sort(), ['Casa Hogar:5', 'Comedor:1']);
  const c = body.tarjetas.find((t) => t.empresa === 'Comedor');
  assert.equal(c.color, 'rojo');
  assert.equal(c.espera, 'equipo');
});

test('ficha de asociación: camino, convenio, perfil y eventos', async () => {
  const { code, body } = await llamar({ vista: 'fichaAsociacion', id: 'recASO00000000001' });
  assert.equal(code, 200);
  assert.equal(body.linea.length, 8);
  assert.equal(body.linea[4].estado, 'actual');
  assert.deepEqual(body.convenio, { revisado: false, enviado: true, firmado: false });
  assert.deepEqual(body.perfil.datos, [{ nombre: 'Sector de apoyo', valor: 'Niños' }]);
  assert.deepEqual(body.eventos.map((e) => `${e.evento}:${e.estado}`).sort(), ['Día del Niño:activo', 'Posada:se bajó']);
  assert.ok(body.documentos.some((d) => d.url.endsWith('/abc')));
  assert.equal((await llamar({ vista: 'fichaAsociacion', id: 'recZZZZZZZZZZZZZ9' })).code, 404);
});

test('calendario: eventos y reuniones del mes, hora de Monterrey, sin cancelados', async () => {
  const { code, body } = await llamar({ vista: 'calendario', mes: '2026-12' });
  assert.equal(code, 200);
  assert.equal(body.mes, '2026-12');
  assert.deepEqual(body.items.map((i) => [i.tipo, i.dia]), [['reunion', '2026-12-03'], ['evento', '2026-12-20']]);
  assert.equal(body.items[0].hora, '10:30');
  assert.equal(body.items[1].confirmado, false);
  const conCancelados = await llamar({ vista: 'calendario', mes: '2026-12', cancelados: '1' });
  assert.ok(conCancelados.body.items.some((i) => i.cancelado && i.dia === '2026-12-10'));
  const enero = await llamar({ vista: 'calendario', mes: '2027-01' });
  assert.deepEqual(enero.body.items.map((i) => i.tipo), ['curso']);
});

test('cobranza: columna, semáforo y totales; nunca regresa el comprobante', async () => {
  const { cobroDeEvento } = await import('./panel.js');
  const hoy = new Date('2026-12-16T18:00:00Z').getTime();
  const ev = (f) => ({ id: 'recCOB00000000001', fields: { '🟦 Empresa': 'X', '🟩 Monto': 1000, ...f } });
  assert.equal(cobroDeEvento(ev({}), hoy), null);
  const c1 = cobroDeEvento(ev({ '🟦 Fecha de cotizacion enviada': '2026-12-12' }), hoy);
  assert.deepEqual([c1.columna, c1.dias, c1.color], ['cotizada', 4, 'verde']);
  const c2 = cobroDeEvento(ev({ '🟦 Fecha de cotizacion enviada': '2026-11-20', '🟦 Datos fiscales recibidos en': '2026-11-25', '🟩 Recibo enviado a la empresa': true }), hoy);
  assert.deepEqual([c2.columna, c2.dias, c2.color], ['porPagar', 21, 'rojo']);
  const c3 = cobroDeEvento(ev({ '🟦 Fecha de cotizacion enviada': '2026-12-01', '🟩 Comprobante recibido': true }), hoy);
  assert.deepEqual([c3.columna, c3.color, Boolean(c3.liga)], ['porVerificar', 'rojo', true]);
  const c4 = cobroDeEvento(ev({ '🟦 Fecha de cotizacion enviada': '2026-12-01', '🟦 Fecha de pago confirmado': '2026-12-10', '🟦 Monto total cotizacion': 56000 }), hoy);
  assert.deepEqual([c4.columna, c4.texto, c4.monto], ['pagado', 'Pagado', 56000]);

  assert.equal((await llamar({ vista: 'cobranza', anio: '2026' })).code, 403);
  assert.equal((await llamar({ vista: 'permisos' })).body.cobranza, false);
  correoSesion = 'admin@ezer.org.mx';
  assert.equal((await llamar({ vista: 'permisos' })).body.cobranza, true);
  const { code, body } = await llamar({ vista: 'cobranza', anio: '2026' });
  correoSesion = 'equipo@ezer.org.mx';
  assert.equal(code, 200);
  assert.deepEqual(body.tarjetas.map((t) => [t.empresa, t.columna]), [['Cementos', 'porVerificar']]);
  assert.equal(body.totales.porVerificar.cuantos, 1);
  assert.ok(!JSON.stringify(body).includes('secreto'));
});

test('impacto: solo realizados del año, totales, calificación pesada y faltantes', async () => {
  const { resumenImpacto } = await import('./panel.js');
  const r = (id, f) => ({ id, fields: { '🟦 Empresa': 'Cementos', '🟦 Asociación': ['Casa Hogar'], ...f } });
  const regs = [
    r('recI1', { '🟩 Fase': '10 Cerrado', '🟩 Fecha estimada': '2026-03-10', '🟦 Fecha': '10/3/2026', '🟩 Voluntarios asistentes': 20, '🟦 Horas de voluntariado': 80, '🟦 Calificacion promedio': 5, '🟦 Feedbacks recibidos': 3 }),
    r('recI2', { '🟩 Fase': '09 Evento realizado', '🟩 Fecha estimada': '2026-03-25', '🟦 Fecha': '25/3/2026', '🟩 Voluntarios asistentes': 10, '🟩 Horas por voluntario': 4, '🟦 Calificacion promedio': 3, '🟦 Feedbacks recibidos': 1, '🟦 Empresa': 'Banco' }),
    r('recI3', { '🟩 Fase': '09 Evento realizado', '🟩 Fecha estimada': '2026-07-01', '🟦 Fecha': '1/7/2026' }),
    r('recI4', { '🟩 Fase': '10 Cerrado', '🟩 Fecha estimada': '2025-12-01', '🟦 Fecha': '1/12/2025', '🟩 Voluntarios asistentes': 99 }),
    r('recI5', { '🟩 Fase': '08 Recordatorios', '🟩 Fecha estimada': '2026-05-01', '🟦 Fecha': '1/5/2026', '🟩 Voluntarios asistentes': 50 }),
  ];
  const x = resumenImpacto(regs, '2026');
  assert.deepEqual([x.totales.eventos, x.totales.voluntarios, x.totales.horas, x.totales.empresas], [3, 30, 120, 2]);
  assert.equal(x.totales.calificacion, 4.5);
  assert.deepEqual([x.meses[2].eventos, x.meses[2].horas], [2, 120]);
  assert.deepEqual(x.sinCapturar.map((e) => e.id), ['recI3']);
  assert.equal(x.porEmpresa[0].nombre, 'Cementos');
  const { code } = await llamar({ vista: 'impacto', anio: '2026' });
  assert.equal(code, 200);
});

test('caché: la 2ª consulta no va a Airtable; fresco=1 sí (si la caché tiene 5 s o más)', async () => {
  const realNow = Date.now;
  let ahora = realNow() + 10 * 60 * 1000; // caché vencida
  Date.now = () => ahora;
  try {
    await llamar({ vista: 'calendario', mes: '2026-12' });
    const antes = consultasAirtable;
    await llamar({ vista: 'calendario', mes: '2026-12' });
    assert.equal(consultasAirtable, antes, 'usa la caché');
    await llamar({ vista: 'calendario', mes: '2026-12', fresco: '1' });
    assert.equal(consultasAirtable, antes, 'menos de 5 s: no vuelve a pedir');
    ahora += 6000;
    await llamar({ vista: 'calendario', mes: '2026-12', fresco: '1' });
    assert.equal(consultasAirtable, antes + 1, 'fresco: vuelve a pedir');
  } finally {
    Date.now = realNow;
  }
});
