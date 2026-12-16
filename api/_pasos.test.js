// Correr con: node --test api/_pasos.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoDeEvento, PASOS } from './_pasos.js';

const paso = (e) => {
  const s = estadoDeEvento(e);
  return s.tipo === 'paso' ? s.paso.n : s.tipo;
};

test('hay 21 pasos numerados 0–20', () => {
  assert.equal(PASOS.length, 21);
  PASOS.forEach((p, i) => assert.equal(p.n, i));
});

// Un evento que va acumulando señales, como en la vida real.
const casos = [
  [0, { '🟩 Fase': '01 Contacto' }],
  [1, { '🟦 Fecha de reunión': '2026-12-01T16:00:00Z' }],
  [2, { '🟦 Cotizacion Doc ID': 'doc' }],
  [3, { '🟦 Fecha de cotizacion enviada': '2026-12-02' }],
  [4, { '🟦 Fecha segunda reunion': '2026-12-05T16:00:00Z' }],
  [5, { '🟦 Órdenes': ['recA'] }],
  [6, { '🟦 Datos fiscales recibidos en': '2026-12-06' }],
  [7, { '🟩 Recibo enviado a la empresa': true }],
  [8, { '🟩 Comprobante de pago': [{ url: 'x' }] }],
  [9, { '🟦 Fecha de pago confirmado': '2026-12-08' }],
  [10, { '🟦 Fecha de opciones enviadas': '2026-12-08' }],
  [11, { '🟦 Fecha tercera reunion': '2026-12-10T16:00:00Z' }],
  [12, { '🟦 Ficha técnica (PDF)': 'https://drive' }],
  [13, { '🟦 Version calendario': 1 }],
  [14, { '🟦 Materiales recordatorio enviado': true }],
  [15, { '🟦 Recordatorio 7d enviado': true }],
  [16, { '🟦 Aviso del dia enviado': true }],
  [17, { '🟦 Feedbacks recibidos': 2 }],
  [18, { '🟦 Feedback enviado en': '2026-12-20' }],
  [19, { '🟩 Fecha de cierre': '2026-12-21' }],
  [20, { '🟦 Reactivacion enviada': true }],
];

test('cada paso se detecta al acumular señales', () => {
  let acumulado = {};
  for (const [n, senal] of casos) {
    acumulado = { ...acumulado, ...senal };
    assert.equal(paso(acumulado), n, `esperaba paso ${n}`);
  }
});

test('la Fase sirve de piso si falta la señal', () => {
  assert.equal(paso({ '🟩 Fase': '06 Pago confirmado' }), 9);
  assert.equal(paso({ '🟩 Fase': '10 Cerrado' }), 19);
});

test('una casilla vacía no cuenta (false, 0, [])', () => {
  assert.equal(paso({ '🟦 Reactivacion enviada': false, '🟦 Feedbacks recibidos': 0, '🟦 Órdenes': [] }), 0);
});

test('cancelados e inactivos no tienen paso', () => {
  assert.equal(paso({ '🟩 Fase': 'Cancelado' }), 'cancelado');
  assert.equal(paso({ '🟩 Cancela EZER': true, '🟦 Fecha de pago confirmado': '2026-12-08' }), 'cancelado');
  assert.equal(paso({ '🟩 Fase': 'Inactivo' }), 'inactivo');
});
