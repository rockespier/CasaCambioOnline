import { PIP, TIERS, COMPARATOR } from './config.js';

const round = (n, d) => Number(Math.round(Number(n + 'e' + d)) + 'e-' + d);
export const cents = (n) => round(Number(n.toFixed(6)), 2);
export const rate4 = (n) => round(Number(n.toFixed(8)), 4);

/** Tasas públicas: el cliente vende USD a "compra" y compra USD a "venta". */
export function publicRates(mid, spreadPips) {
  return { compra: rate4(mid - spreadPips * PIP), venta: rate4(mid + spreadPips * PIP) };
}

export function tierFor(usd) {
  return TIERS.filter((t) => usd >= t.from).at(-1);
}

export function couponProblem(coupon, { usd, now, isFirstOp }) {
  if (!coupon || !coupon.active) return 'El cupón no existe o está inactivo.';
  if (coupon.expiresAt <= now) return 'El cupón está vencido.';
  if (coupon.firstOnly && !isFirstOp) return 'Este cupón solo vale para tu primera operación.';
  if (usd < coupon.minUsd) return `Este cupón requiere un mínimo de USD ${coupon.minUsd}.`;
  return null;
}

/** Los beneficios no se acumulan: gana el de más pips. */
export function bestBenefit({ usd, coupon, negotiatedPips = 0 }) {
  const options = [
    { type: 'tabla', label: 'Tasa preferencial por monto', pips: tierFor(usd).pips },
    coupon && { type: 'cupon', label: `Cupón ${coupon.code}`, pips: coupon.pips },
    negotiatedPips > 0 && { type: 'negociada', label: 'Tasa negociada', pips: negotiatedPips },
  ].filter((o) => o && o.pips > 0);
  return options.sort((a, b) => b.pips - a.pips)[0] ?? null;
}

/** Soles que el cliente gana o deja de pagar frente a la tasa de un banco. */
export const savingsVs = (bank, { side, usd, rate }) => cents(Math.max(0, usd * (side === 'sell' ? rate - bank.compra : bank.venta - rate)));

export function quote({ side, amount, currency, mid, spreadPips, coupon = null, negotiatedPips = 0 }) {
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false };
  const rates = publicRates(mid, spreadPips);
  const baseRate = side === 'sell' ? rates.compra : rates.venta;
  // Con un monto en soles, el tramo se decide con la tasa base para que no oscile.
  const usdForTier = currency === 'USD' ? amount : amount / baseRate;
  const benefit = bestBenefit({ usd: usdForTier, coupon, negotiatedPips });
  const delta = (benefit?.pips ?? 0) * PIP;
  const rate = rate4(side === 'sell' ? baseRate + delta : baseRate - delta);
  const usd = currency === 'USD' ? cents(amount) : cents(amount / rate);
  const pen = currency === 'PEN' ? cents(amount) : cents(amount * rate);
  if (usd <= 0 || pen <= 0) return { ok: false };
  const inUsd = { currency: 'USD', amount: usd };
  const inPen = { currency: 'PEN', amount: pen };
  const savings = cents(COMPARATOR.reduce((t, b) => t + savingsVs(b, { side, usd, rate }), 0) / COMPARATOR.length);
  return {
    ok: true, side, usd, pen, rate, baseRate, benefit, savings,
    send: side === 'sell' ? inUsd : inPen,
    receive: side === 'sell' ? inPen : inUsd,
  };
}
