import { RESERVE_MS, REQUOTE_MS } from './config.js';

export const STATES = {
  registrada: 'Registrada',
  en_validacion: 'En validación',
  en_revision: 'En revisión',
  abonada: 'Abonada',
  anulada: 'Anulada',
};

const NEXT = {
  registrada: ['en_validacion', 'anulada'],
  en_validacion: ['abonada', 'en_revision', 'anulada'],
  en_revision: ['abonada', 'anulada'],
  abonada: [],
  anulada: [],
};

export const canTransition = (from, to) => (NEXT[from] ?? []).includes(to);

export function transition(op, to, { now, actor, reason = '' }) {
  if (!canTransition(op.state, to)) {
    throw new Error(`La operación ${op.code} ya está ${STATES[op.state].toLowerCase()}; no puede pasar a ${STATES[to].toLowerCase()}.`);
  }
  if (['anulada', 'en_revision'].includes(to) && !reason.trim()) throw new Error('Indica el motivo.');
  if (to === 'en_validacion' && reservation(op, now).phase !== 'active') {
    throw new Error('La reserva venció. Acepta la nueva tasa para continuar.');
  }
  return { ...op, state: to, events: [...op.events, { state: to, at: now, actor, reason }] };
}

/** active: tasa bloqueada · requote: puede recotizar · expired: se anula sola · stopped: ya no aplica */
export function reservation(op, now) {
  if (op.state !== 'registrada') return { phase: 'stopped', msLeft: 0 };
  const end = op.reservedAt + RESERVE_MS;
  if (now < end) return { phase: 'active', msLeft: end - now };
  if (now < end + REQUOTE_MS) return { phase: 'requote', msLeft: end + REQUOTE_MS - now };
  return { phase: 'expired', msLeft: 0 };
}
