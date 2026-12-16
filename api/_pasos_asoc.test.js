// Correr con: node --test api/_pasos_asoc.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoDeAsociacion, PASOS_ASOC } from './_pasos_asoc.js';

const paso = (o) => {
  const s = estadoDeAsociacion(o);
  return s.tipo === 'paso' ? s.paso.n : s.tipo;
};

test('8 pasos numerados 1–8', () => {
  PASOS_ASOC.slice(1).forEach((p, i) => assert.equal(p.n, i + 1));
});

test('cada paso se detecta al acumular señales', () => {
  const casos = [
    [1, { '🟩 Fase de asociación': 'Asociación Sin Reunión' }],
    [2, { '🟦 Promoción inicial enviada': true }],
    [3, { '🟦 Fecha de reunión': '2026-12-01T16:00:00Z' }],
    [4, { '🟦 Reunion capturada en': '2026-12-01' }],
    [5, { '🟦 Convenio enviado (PDF procesado)': true }],
    [6, { '🟩 Convenio firmado': true }],
    [7, { '🟦 Perfil solicitado en': '2026-12-03' }],
    [8, { '🟦 Eventos activos': 1 }],
  ];
  let o = {};
  for (const [n, s] of casos) {
    o = { ...o, ...s };
    assert.equal(paso(o), n, `esperaba paso ${n}`);
  }
});

test('directorio por invitar y sin respuesta', () => {
  assert.equal(paso({ '🟩 Fase de asociación': 'Directorio por invitar' }), 'directorio');
  assert.equal(paso({ '🟩 Fase de asociación': 'Sin respuesta', '🟦 Fecha de reunión': 'x' }), 'inactivo');
  // Del directorio pero ya le pidieron perfil: sí cuenta como paso 7.
  assert.equal(paso({ '🟩 Fase de asociación': 'Directorio por invitar', '🟦 Perfil solicitado en': 'x' }), 7);
});

test('perfil llenado: espera al match, no a la asociación', () => {
  const s = estadoDeAsociacion({ '🟦 Perfil solicitado en': 'x', '🟦 Perfil actualizado en': 'y' });
  assert.equal(s.paso.n, 7);
  assert.equal(s.paso.espera, 'sistema');
});

test('un evento cancelado ligado no la pone con empresa', () => {
  assert.equal(paso({ '🟩 Fase de asociación': 'Asociación Registrada sin asignación de Empresa', '🟦 Eventos (como Asociación)': ['recE'], '🟦 Eventos activos': 0 }), 6);
});

test('la fase sirve de piso', () => {
  assert.equal(paso({ '🟩 Fase de asociación': 'Asociación registrada con empresa asignada' }), 8);
  assert.equal(paso({ '🟩 Fase de asociación': 'Convenio enviado' }), 5);
});
