import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
mem.set('casa-cambio-demo', '{corrupto');
const { getState, actions, findOp, update } = await import('../docs/assets/js/store.js');

const form = { side: 'sell', amount: 500, currency: 'USD' };
const create = (extra = {}) => actions.createOp({ form, fromId: 'c1', toId: 'c2', mode: 'inmediata', ...extra });
const send = (code, bankCode = 'B1') => actions.submitTransfer(code, { bankCode, voucher: 'v.jpg' });
let first = true;
beforeEach(() => { if (!first) { actions.reset(); actions.signIn(); } first = false; });

test('almacenamiento corrupto vuelve a la semilla', () => { assert.ok(getState().ops.length); });

test('flujo completo hasta comprobante; no se aprueba dos veces', () => {
  const code = create();
  send(code);
  actions.resolveOp(code, 'abonada');
  assert.equal(findOp(code).state, 'abonada');
  assert.match(findOp(code).receipt, /^B001-/);
  assert.throws(() => actions.resolveOp(code, 'abonada'), /ya está abonada/);
});

test('un error no deja cambios a medias', () => {
  const before = JSON.stringify(getState());
  assert.throws(() => create({ form: { ...form, amount: 0 } }));
  assert.equal(JSON.stringify(getState()), before);
});

test('reserva vencida: bloquea, recotiza y luego anula', () => {
  const code = create();
  update((s) => { s.clockOffset += 16 * 60_000; });
  assert.throws(() => send(code), /venció/);
  const q = actions.requoteFor(findOp(code));
  assert.throws(() => actions.acceptRequote(code, q.rate + 1), /volvió a cambiar/);
  actions.acceptRequote(code, q.rate);
  actions.advance(26);
  assert.equal(findOp(code).state, 'anulada');
});

test('kill-switch pausa y tesorería reactiva', () => {
  actions.moveRate(2);
  assert.equal(getState().paused, true);
  assert.throws(() => create(), /pausa/);
  assert.throws(() => actions.setPaused(false), /permiso/);
  actions.setOpRole('tesoreria');
  actions.setPaused(false);
  assert.ok(create());
  const code = getState().ops[0].code;
  send(code);
  assert.throws(() => actions.resolveOp(code, 'abonada'), /permiso/);
});

test('sustento desde USD 5.000 y código bancario único', () => {
  assert.throws(() => create({ form: { ...form, amount: 5000 } }), /sustento/);
  send(create(), 'Z9');
  assert.throws(() => send(create(), 'Z9'), /ya se usó/);
});

test('PEP queda en revisión y no opera hasta la aprobación', () => {
  assert.equal(actions.register({ kind: 'persona', name: 'A', doc: 'DNI', pep: true }), 'en revisión');
  assert.throws(() => create(), /revisión/);
  actions.setOpRole('cumplimiento');
  actions.resolveKyc(getState().kyc[0].id, true);
  assert.equal(getState().profiles.persona.status, 'activo');
});

test('la alerta se dispara una sola vez', () => {
  const fired = () => getState().notifications.filter((n) => /Tu objetivo/.test(n.text)).length;
  actions.moveRate(1);
  actions.moveRate(0.1);
  assert.equal(fired(), 1);
});
