import test from 'node:test';
import assert from 'node:assert/strict';
import { quote, couponProblem, publicRates } from '../docs/assets/js/domain/quote.js';
import { transition, reservation } from '../docs/assets/js/domain/operation.js';
import * as r from '../docs/assets/js/domain/rules.js';

const base = { mid: 3.742, spreadPips: 190 };
const MIN = 60_000;
const op = (state = 'registrada') => ({ code: 'X', state, reservedAt: 0, events: [] });
const ctx = { now: MIN, actor: 'op', reason: 'motivo' };

test('vender USD usa compra; comprar USD usa venta', () => {
  assert.deepEqual(publicRates(3.742, 190), { compra: 3.723, venta: 3.761 });
  const s = quote({ ...base, side: 'sell', amount: 100, currency: 'USD' });
  assert.equal(s.rate, 3.723);
  assert.deepEqual(s.receive, { currency: 'PEN', amount: 372.3 });
  const b = quote({ ...base, side: 'buy', amount: 100, currency: 'USD' });
  assert.equal(b.rate, 3.761);
  assert.deepEqual(b.send, { currency: 'PEN', amount: 376.1 });
});

test('cotiza desde soles en ambos sentidos', () => {
  assert.equal(quote({ ...base, side: 'sell', amount: 372.3, currency: 'PEN' }).usd, 100);
  assert.equal(quote({ ...base, side: 'buy', amount: 376.1, currency: 'PEN' }).usd, 100);
});

test('beneficios no acumulables: gana el mayor y siempre favorece al cliente', () => {
  const coupon = { code: 'HOLA', pips: 30 };
  const s = quote({ ...base, side: 'sell', amount: 1000, currency: 'USD', coupon });
  assert.equal(s.benefit.type, 'cupon');
  assert.equal(s.rate, 3.726);
  const b = quote({ ...base, side: 'buy', amount: 5000, currency: 'USD', coupon });
  assert.equal(b.benefit.type, 'tabla');
  assert.equal(b.rate, 3.7565);
  assert.equal(quote({ ...base, side: 'sell', amount: 5000, currency: 'USD', coupon, negotiatedPips: 60 }).benefit.type, 'negociada');
});

test('montos inválidos no cotizan', () => {
  for (const amount of [0, -1, NaN, Infinity, 0.0001]) assert.equal(quote({ ...base, side: 'sell', amount, currency: 'USD' }).ok, false);
});

test('condiciones del cupón', () => {
  const c = { code: 'A', active: true, expiresAt: 10, minUsd: 100, firstOnly: true, pips: 30 };
  assert.equal(couponProblem(c, { usd: 100, now: 5, isFirstOp: true }), null);
  assert.match(couponProblem(c, { usd: 100, now: 10, isFirstOp: true }), /vencido/);
  assert.match(couponProblem(c, { usd: 99, now: 5, isFirstOp: true }), /mínimo/);
  assert.match(couponProblem(c, { usd: 100, now: 5, isFirstOp: false }), /primera/);
  assert.match(couponProblem(undefined, { usd: 1, now: 1 }), /no existe/);
});

test('reserva: 15 min activa, 10 min para recotizar, luego vence', () => {
  assert.equal(reservation(op(), 15 * MIN - 1).phase, 'active');
  assert.equal(reservation(op(), 15 * MIN).phase, 'requote');
  assert.equal(reservation(op(), 25 * MIN).phase, 'expired');
  assert.equal(reservation(op('en_validacion'), 99 * MIN).phase, 'stopped');
});

test('transiciones', () => {
  const v = transition(op(), 'en_validacion', ctx);
  assert.equal(v.events.length, 1);
  assert.equal(transition(transition(v, 'en_revision', ctx), 'abonada', ctx).state, 'abonada');
  assert.throws(() => transition(op(), 'abonada', ctx));
  assert.throws(() => transition(op('abonada'), 'anulada', ctx));
  assert.throws(() => transition(v, 'anulada', { ...ctx, reason: ' ' }), /motivo/);
  assert.throws(() => transition(op(), 'en_validacion', { ...ctx, now: 16 * MIN }), /venció/);
});

test('umbrales', () => {
  assert.equal(r.needsSupport(4999.99), false);
  assert.equal(r.needsSupport(5000), true);
  assert.equal(r.canNegotiate(3000), false);
  assert.equal(r.canNegotiate(3000.01), true);
  assert.equal(r.tripsKillSwitch(4, 4.06), false);
  assert.equal(r.tripsKillSwitch(4, 4.061), true);
  assert.equal(r.tripsKillSwitch(4, 3.93), true);
});

test('horario de Lima', () => {
  const at = (s) => Date.parse(s + '-05:00');
  assert.equal(r.isOpen(at('2026-12-28T09:00:00')), true);
  assert.equal(r.isOpen(at('2026-12-28T19:00:00')), false);
  assert.equal(r.isOpen(at('2027-01-02T12:59:00')), true);
  assert.equal(r.isOpen(at('2027-01-02T13:00:00')), false);
  assert.equal(r.isOpen(at('2027-01-03T10:00:00')), false);
});

test('comisión y fraccionamiento interbancario', () => {
  assert.equal(r.transferPlan({ bankId: 'CUM', currency: 'PEN', amount: 90000, usd: 24000 }).parts.length, 1);
  const p = r.transferPlan({ bankId: 'OTR', currency: 'PEN', amount: 70000.55, usd: 18000 });
  assert.deepEqual(p.parts, [30000, 30000, 10000.55]);
  assert.equal(p.fee, 0);
  assert.equal(r.transferPlan({ bankId: 'OTR', currency: 'USD', amount: 500, usd: 500 }).fee, 2);
  assert.deepEqual(r.transferPlan({ bankId: 'OTR', currency: 'PEN', amount: 70000, usd: 18000, mode: 'diferida' }).parts, [70000]);
});

test('roles segregados y CCI', () => {
  assert.equal(r.can('operador', 'validar'), true);
  assert.equal(r.can('tesoreria', 'validar'), false);
  assert.equal(r.can('administrador', 'validar'), false);
  assert.equal(r.validCci('002 191 123456789012 34'), true);
  assert.equal(r.validCci('0021911234567890123'), false);
  assert.equal(r.validCci('00219112345678901234'), true);
});
