import { SUPPORT_USD, NEGOTIATE_USD, KILL_PCT, FEE_FREE_USD, FEES, INSTANT_LIMIT, BANKS } from './config.js';

export const needsSupport = (usd) => usd >= SUPPORT_USD;
export const canNegotiate = (usd) => usd > NEGOTIATE_USD;
export const tripsKillSwitch = (ref, mid) => Math.abs(mid - ref) / ref > KILL_PCT + 1e-9;
export const validCci = (s) => /^\d{20}$/.test(String(s).replace(/[\s-]/g, ''));

/** Horario en Lima (UTC-5, sin horario de verano): L–V 9–19 y sábado 9–13. */
export function isOpen(ms) {
  const lima = new Date(ms - 5 * 3600_000);
  const day = lima.getUTCDay();
  const hour = lima.getUTCHours();
  if (day === 0) return false;
  return hour >= 9 && hour < (day === 6 ? 13 : 19);
}

export function transferPlan({ bankId, currency, amount, usd, mode = 'inmediata' }) {
  const direct = BANKS.find((b) => b.id === bankId)?.direct ?? false;
  if (direct) return { kind: 'directa', fee: 0, payer: 'sin costo', parts: [amount] };
  const housePays = usd >= FEE_FREE_USD;
  const limit = INSTANT_LIMIT[currency];
  const parts = [];
  let rest = Math.round(amount * 100);
  while (mode === 'inmediata' && rest > limit * 100) {
    parts.push(limit);
    rest -= limit * 100;
  }
  parts.push(rest / 100);
  return { kind: mode, fee: housePays ? 0 : FEES[currency], payer: housePays ? 'la casa' : 'el cliente', parts };
}

const GRANTS = {
  operador: ['validar'],
  tesoreria: ['tasas', 'tesoreria'],
  cumplimiento: ['kyc', 'casos'],
  administrador: ['cupones'],
};
export const can = (role, action) => (GRANTS[role] ?? []).includes(action);
