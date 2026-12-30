import { online } from './net.js';
import { BRAND } from './brand.js';
import { quote, couponProblem, publicRates, rate4 } from './domain/quote.js';
import { transition, reservation, STATES } from './domain/operation.js';
import { can, isOpen, needsSupport, tripsKillSwitch, validCci } from './domain/rules.js';
import { BANKS } from './domain/config.js';

const KEY = 'casa-cambio-demo';
const VERSION = 2;
const H = 3600_000;
const D = 24 * H;

export const ROLES = {
  operador: 'Operador',
  tesoreria: 'Tesorería',
  cumplimiento: 'Cumplimiento',
  administrador: 'Administrador',
};

function seedOp(n, t, o) {
  const q = quote({ side: o.side, amount: o.usd, currency: 'USD', mid: o.mid ?? 3.742, spreadPips: 190 });
  const events = [{ state: 'registrada', at: t, actor: 'Cliente', reason: '' }];
  if (o.state !== 'registrada') events.push({ state: 'en_validacion', at: t + 6 * 60_000, actor: 'Cliente', reason: '' });
  if (['abonada', 'en_revision'].includes(o.state)) events.push({ state: o.state, at: t + 24 * 60_000, actor: 'R. Salas (Operador)', reason: o.reason ?? '' });
  return {
    code: `${BRAND.opPrefix}-${n}`, profileId: o.profileId, client: o.client, state: o.state, createdAt: t, reservedAt: t,
    quote: q, fromId: o.fromId, toId: o.toId, fromLabel: o.fromLabel, toLabel: o.toLabel, bankId: o.bankId, mode: 'inmediata',
    bankCode: o.bankCode ?? '', voucher: o.voucher ?? '', support: needsSupport(o.usd) ? 'Ahorros · contrato.pdf' : '', queued: false,
    receipt: o.state === 'abonada' ? `${o.profileId === 'empresa' ? 'F001' : 'B001'}-${String(n).slice(-6)}` : '', events,
  };
}

export function seed(t = Date.now()) {
  const p = { profileId: 'persona', client: 'Lucía Demo Quispe', fromId: 'c1', toId: 'c2', fromLabel: 'Banco Cumbre dólares ·· 4417', toLabel: 'Banco Litoral soles ·· 0932', bankId: 'CUM' };
  const e = { profileId: 'empresa', client: 'Textiles Ejemplo S.A.C.', fromId: 'c4', toId: 'c5', fromLabel: 'Banco Cumbre soles ·· 7701', toLabel: 'Banco Cumbre dólares ·· 7702', bankId: 'CUM' };
  return {
    version: VERSION, clockOffset: 0, schedule: 'open',
    mid: 3.742, refMid: 3.742, spreadPips: 190, paused: false,
    rateHistory: [3.731, 3.735, 3.729, 3.738, 3.744, 3.739, 3.742].map((mid, i) => ({ at: t - (6 - i) * H, mid })),
    session: { signedIn: false, profileId: 'persona', twoFactor: false, opRole: 'operador' },
    prefs: { correo: true, push: true, whatsapp: false },
    profiles: {
      persona: { id: 'persona', kind: 'persona', name: 'Lucía Demo Quispe', doc: 'DNI ·····678', status: 'activo', pep: false },
      empresa: { id: 'empresa', kind: 'empresa', name: 'Textiles Ejemplo S.A.C.', doc: 'RUC 20·······01', status: 'activo', pep: false },
    },
    accounts: [
      { id: 'c1', profileId: 'persona', alias: 'Ahorros dólares', bankId: 'CUM', currency: 'USD', last4: '4417' },
      { id: 'c2', profileId: 'persona', alias: 'Sueldo', bankId: 'LIT', currency: 'PEN', last4: '0932' },
      { id: 'c3', profileId: 'persona', alias: 'Ahorro interbancario', bankId: 'NEV', currency: 'USD', last4: '5120' },
      { id: 'c4', profileId: 'empresa', alias: 'Corriente soles', bankId: 'CUM', currency: 'PEN', last4: '7701' },
      { id: 'c5', profileId: 'empresa', alias: 'Corriente dólares', bankId: 'CUM', currency: 'USD', last4: '7702' },
    ],
    beneficiaries: [{ id: 'b1', profileId: 'persona', name: 'Mario Demo Rojas', bank: 'Banco Cumbre', relation: 'Familiar' }],
    ops: [
      seedOp(100241, t - 18 * 60_000, { ...e, side: 'buy', usd: 8200, state: 'en_validacion', bankCode: '00918273', voucher: 'constancia.pdf' }),
      seedOp(100238, t - 70 * 60_000, { ...p, side: 'sell', usd: 650, state: 'en_revision', bankCode: '00771240', voucher: 'voucher.jpg', reason: 'El monto recibido difiere en USD 50' }),
      seedOp(100197, t - 3 * D, { ...p, side: 'sell', usd: 1200, state: 'abonada', mid: 3.735, bankCode: '00661102', voucher: 'voucher.jpg' }),
      seedOp(100152, t - 9 * D, { ...e, side: 'buy', usd: 12500, state: 'abonada', mid: 3.729, bankCode: '00518820', voucher: 'transferencia.pdf' }),
      seedOp(100120, t - 16 * D, { ...p, side: 'sell', usd: 400, state: 'abonada', mid: 3.724, bankCode: '00440917', voucher: 'voucher.jpg' }),
    ],
    nextOp: 100242,
    coupons: [
      { code: 'BIENVENIDA', pips: 60, minUsd: 100, expiresAt: t + 60 * D, firstOnly: true, active: true },
      { code: 'MARTES30', pips: 30, minUsd: 200, expiresAt: t + 20 * D, firstOnly: false, active: true },
      { code: 'ANIV50', pips: 50, minUsd: 500, expiresAt: t - 2 * D, firstOnly: false, active: true },
    ],
    alerts: [{ id: 'a1', profileId: 'persona', kind: 'compra', target: 3.75, channel: 'push', firedAt: null }],
    notifications: [{ id: 'n1', profileId: 'persona', at: t - 3 * D, text: `Abonamos tu operación ${BRAND.opPrefix}-100197.`, read: true, channels: ['correo', 'push'] }],
    movements: [
      { id: 'm1', at: t - 10 * 60_000, bankId: 'CUM', currency: 'PEN', amount: quote({ side: 'buy', amount: 8200, currency: 'USD', mid: 3.742, spreadPips: 190 }).pen, ref: `${BRAND.opPrefix}-100241`, holder: 'TEXTILES EJEMPLO SAC', opCode: null },
      { id: 'm2', at: t - 62 * 60_000, bankId: 'CUM', currency: 'USD', amount: 600, ref: `${BRAND.opPrefix}-100238`, holder: 'LUCIA DEMO QUISPE', opCode: null },
      { id: 'm3', at: t - 95 * 60_000, bankId: 'LIT', currency: 'PEN', amount: 1500, ref: 'SIN REFERENCIA', holder: 'P DEMO TORRES', opCode: null },
    ],
    treasury: [
      { bankId: 'CUM', PEN: 412300, USD: 96800, minPEN: 150000, minUSD: 40000 },
      { bankId: 'LIT', PEN: 188450, USD: 31200, minPEN: 100000, minUSD: 30000 },
      { bankId: 'ALG', PEN: 74100, USD: 9400, minPEN: 50000, minUSD: 15000 },
      { bankId: 'MIR', PEN: 61900, USD: 18700, minPEN: 50000, minUSD: 15000 },
    ],
    kyc: [
      { id: 'k1', profileId: null, name: 'Pedro Demo Torres', kind: 'persona', reason: 'Posible coincidencia PEP', at: t - 5 * H, status: 'pendiente' },
      { id: 'k2', profileId: null, name: 'Importaciones Muestra E.I.R.L.', kind: 'empresa', reason: 'Vigencia de poder con más de 90 días', at: t - 26 * H, status: 'pendiente' },
    ],
    cases: [
      { id: 'PL-031', subject: 'Cliente demo 0442', signal: '6 operaciones de USD 4,900 en 5 días', at: t - 2 * D, status: 'abierto', note: '' },
      { id: 'PL-029', subject: 'Cliente demo 0398', signal: 'Volumen 8 veces mayor al declarado', at: t - 6 * D, status: 'abierto', note: '' },
    ],
    claims: [],
    audit: [{ at: t - 6 * H, actor: 'M. Prado (Tesorería)', action: 'Fijó el spread en 190 pips' }],
  };
}

let state = null;
const listeners = new Set();

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s?.version === VERSION && Array.isArray(s.ops) ? s : null;
  } catch {
    return null;
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* sin almacenamiento: la demo sigue en memoria */ }
}

export function getState() {
  if (!state) {
    state = read();
    if (!state) { state = seed(); save(); }
  }
  return state;
}
export const now = () => Date.now() + getState().clockOffset;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => fn(state));

/** Relee antes de escribir, para no pisar cambios hechos en otra pestaña. */
export function update(fn) {
  getState();
  const draft = structuredClone(read() ?? state);
  const result = fn(draft);
  state = draft;
  save();
  emit();
  return result;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    state = read() ?? seed();
    emit();
  });
}

// ---------- lecturas ----------
export const profile = (s = getState()) => s.profiles[s.session.profileId];
export const openNow = (s = getState()) => (s.schedule === 'auto' ? isOpen(now()) : s.schedule === 'open');
export const findOp = (code, s = getState()) => s.ops.find((o) => o.code === code);
export const bank = (id) => BANKS.find((b) => b.id === id);
export const accountLabel = (a) => `${bank(a.bankId).name} ${a.currency === 'USD' ? 'dólares' : 'soles'} ·· ${a.last4}`;
export const isFirstOp = (s = getState()) => !s.ops.some((o) => o.profileId === s.session.profileId && o.state !== 'anulada');
export const findCoupon = (code, s = getState()) => s.coupons.find((c) => c.code === String(code).trim().toUpperCase());
export function currentQuote({ side, amount, currency, couponCode, negotiatedPips }, s = getState()) {
  const args = { side, amount, currency, mid: s.mid, spreadPips: s.spreadPips, negotiatedPips };
  const plain = quote(args);
  const coupon = couponCode && findCoupon(couponCode, s);
  if (!plain.ok || !coupon || couponProblem(coupon, { usd: plain.usd, now: now(), isFirstOp: isFirstOp(s) })) return plain;
  return quote({ ...args, coupon });
}

// ---------- utilidades internas ----------
/** Sin conexión no se confirma nada: la tasa en pantalla puede estar vencida. */
function requireOnline() {
  if (!online()) throw new Error('Estás sin conexión. Conéctate para continuar.');
}
const uid = () => Math.random().toString(36).slice(2, 9);
const staff = (s) => `Demo (${ROLES[s.session.opRole]})`;
const log = (s, actor, action) => s.audit.unshift({ at: Date.now() + s.clockOffset, actor, action });
const t = (s) => Date.now() + s.clockOffset;
function notify(s, profileId, text, only) {
  const channels = only ?? Object.keys(s.prefs).filter((k) => s.prefs[k]);
  s.notifications.unshift({ id: uid(), profileId, at: t(s), text, read: false, channels });
}
function requireRole(s, action) {
  if (!can(s.session.opRole, action)) throw new Error(`El rol ${ROLES[s.session.opRole]} no tiene permiso para esta acción.`);
}
function replaceOp(s, code, fn) {
  const i = s.ops.findIndex((o) => o.code === code);
  if (i < 0) throw new Error('No encontramos esa operación.');
  s.ops[i] = fn(s.ops[i]);
  return s.ops[i];
}
function setMid(s, mid) {
  s.mid = rate4(mid);
  s.rateHistory.push({ at: t(s), mid: s.mid });
  s.rateHistory = s.rateHistory.slice(-40);
  if (tripsKillSwitch(s.refMid, s.mid)) {
    if (!s.paused) log(s, 'Sistema', `Pausó las cotizaciones: variación mayor a 1.5 % (${s.refMid} → ${s.mid})`);
    s.paused = true;
  } else if (!s.paused) s.refMid = s.mid;
  if (!s.paused) fireAlerts(s);
}
function fireAlerts(s) {
  const r = publicRates(s.mid, s.spreadPips);
  for (const a of s.alerts) {
    const hit = a.kind === 'compra' ? r.compra >= a.target : r.venta <= a.target;
    if (a.firedAt || !hit) continue;
    a.firedAt = t(s);
    notify(s, a.profileId, `La ${a.kind} llegó a ${r[a.kind].toFixed(4)}. Tu objetivo era ${a.target.toFixed(4)}.`, [a.channel]);
  }
}

export const actions = {
  reset() { state = seed(); save(); emit(); },
  signIn() { update((s) => { s.session.signedIn = true; }); },
  signOut() { update((s) => { s.session.signedIn = false; }); },
  switchProfile(id) { update((s) => { s.session.profileId = id; }); },
  setOpRole(role) { update((s) => { s.session.opRole = role; }); },
  setTwoFactor(on) { update((s) => { s.session.twoFactor = on; log(s, 'Cliente', on ? 'Activó 2FA' : 'Desactivó 2FA'); }); },
  setPref(k, on) { update((s) => { s.prefs[k] = on; }); },
  readNotifications() { update((s) => { s.notifications.forEach((n) => { if (n.profileId === s.session.profileId) n.read = true; }); }); },

  register({ kind, name, doc, pep, issue }) {
    return update((s) => {
      const review = pep || issue;
      Object.assign(s.profiles[kind], { name, doc, pep: Boolean(pep), status: review ? 'en revisión' : 'activo' });
      // Perfil nuevo: sin historial ni cuentas previas.
      s.ops = s.ops.filter((o) => o.profileId !== kind);
      s.accounts = s.accounts.filter((a) => a.profileId !== kind);
      s.alerts = s.alerts.filter((a) => a.profileId !== kind);
      s.beneficiaries = s.beneficiaries.filter((b) => b.profileId !== kind);
      s.notifications = s.notifications.filter((n) => n.profileId !== kind);
      s.kyc = s.kyc.filter((k) => k.profileId !== kind);
      s.session.signedIn = true;
      s.session.profileId = kind;
      if (review) s.kyc.unshift({ id: uid(), profileId: kind, name, kind, reason: issue || 'Declaró ser PEP', at: t(s), status: 'pendiente' });
      notify(s, kind, review ? 'Recibimos tus datos. Cumplimiento los está revisando.' : 'Tu cuenta está activa. Usa el cupón BIENVENIDA en tu primera operación.');
      log(s, 'Cliente', `Registró un perfil ${kind}`);
      return s.profiles[kind].status;
    });
  },

  addAccount({ alias, bankId, currency, cci }) {
    if (!alias.trim()) throw new Error('Ponle un alias a la cuenta.');
    if (!validCci(cci)) throw new Error('El CCI debe tener 20 dígitos.');
    return update((s) => {
      const last4 = cci.replace(/\D/g, '').slice(-4); // solo se guardan los 4 últimos dígitos
      const a = { id: uid(), profileId: s.session.profileId, alias: alias.trim(), bankId, currency, last4 };
      s.accounts.push(a);
      return a.id;
    });
  },
  removeAccount(id) { update((s) => { s.accounts = s.accounts.filter((a) => a.id !== id); }); },
  addBeneficiary({ name, bank: b, relation }) {
    if (!name.trim()) throw new Error('Escribe el nombre del beneficiario.');
    update((s) => { s.beneficiaries.push({ id: uid(), profileId: s.session.profileId, name: name.trim(), bank: b, relation }); });
  },

  createOp({ form, fromId, toId, mode, support }) {
    requireOnline();
    return update((s) => {
      if (s.paused) throw new Error('Las cotizaciones están en pausa. Inténtalo en unos minutos.');
      const p = s.profiles[s.session.profileId];
      if (!s.session.signedIn) throw new Error('Ingresa a tu cuenta para operar.');
      if (p.status !== 'activo') throw new Error('Tu perfil aún está en revisión.');
      const q = currentQuote(form, s);
      if (!q.ok) throw new Error('Ingresa un monto válido.');
      if (needsSupport(q.usd) && !support) throw new Error('Desde USD 5,000 necesitamos el sustento de fondos.');
      const from = s.accounts.find((a) => a.id === fromId && a.profileId === p.id && a.currency === q.send.currency);
      const to = s.accounts.find((a) => a.id === toId && a.profileId === p.id && a.currency === q.receive.currency);
      if (!from || !to) throw new Error('Elige la cuenta de origen y la de destino.');
      const at = t(s);
      const queued = !openNow(s);
      const op = {
        code: `${BRAND.opPrefix}-${s.nextOp++}`, profileId: p.id, client: p.name, state: 'registrada', createdAt: at, reservedAt: at,
        quote: q, form, fromId, toId, fromLabel: accountLabel(from), toLabel: accountLabel(to), bankId: from.bankId, mode,
        bankCode: '', voucher: '', support: support || '', queued, receipt: '',
        events: [{ state: 'registrada', at, actor: 'Cliente', reason: '' }],
      };
      s.ops.unshift(op);
      notify(s, p.id, `Reservamos tu tasa para ${op.code} por 15 minutos.`);
      return op.code;
    });
  },
  /** Cotización que se ofrecería hoy. Un cupón o tasa negociada se conserva si sigue vigente. */
  requoteFor(op, s = getState()) {
    const form = op.form ?? { side: op.quote.side, amount: op.quote.send.amount, currency: op.quote.send.currency };
    // La operación ya cuenta como iniciada, así que el cupón de bienvenida se evalúa sin ella.
    return currentQuote(form, { ...s, ops: s.ops.filter((o) => o.code !== op.code) });
  },
  acceptRequote(code, shownRate) {
    requireOnline();
    update((s) => {
      if (s.paused) throw new Error('Las cotizaciones están en pausa. Inténtalo en unos minutos.');
      const op = replaceOp(s, code, (o) => {
        if (reservation(o, t(s)).phase !== 'requote') throw new Error('Esta operación ya no se puede recotizar.');
        const q = actions.requoteFor(o, s);
        if (q.rate !== shownRate) throw new Error('La tasa volvió a cambiar. Revisa la nueva antes de aceptar.');
        return { ...o, quote: q, reservedAt: t(s), events: [...o.events, { state: 'registrada', at: t(s), actor: 'Cliente', reason: `Aceptó la nueva tasa ${q.rate.toFixed(4)}` }] };
      });
      notify(s, op.profileId, `Nueva tasa reservada para ${code}.`);
    });
  },
  submitTransfer(code, { bankCode, voucher }) {
    requireOnline();
    if (!bankCode.trim()) throw new Error('Escribe el código de operación del banco.');
    if (!voucher) throw new Error('Adjunta la constancia de tu transferencia.');
    update((s) => {
      const duplicated = s.ops.some((o) => o.code !== code && o.bankCode === bankCode.trim());
      if (duplicated) throw new Error('Ese código bancario ya se usó en otra operación.');
      const op = replaceOp(s, code, (o) => ({ ...transition(o, 'en_validacion', { now: t(s), actor: 'Cliente' }), bankCode: bankCode.trim(), voucher }));
      // Simula el ingreso que el banco reportaría.
      s.movements.unshift({ id: uid(), at: t(s), bankId: op.bankId, currency: op.quote.send.currency, amount: op.quote.send.amount, ref: code, holder: op.client.toUpperCase(), opCode: null });
      notify(s, op.profileId, `Recibimos tu constancia de ${code}. La estamos validando.`);
    });
  },
  cancelOp(code) {
    update((s) => { replaceOp(s, code, (o) => {
      if (o.state !== 'registrada') throw new Error('Ya registraste la transferencia. Escríbenos para anular.');
      return transition(o, 'anulada', { now: t(s), actor: 'Cliente', reason: 'Anulada por el cliente' });
    }); });
  },
  expireOps() {
    const due = (s) => s.ops.filter((o) => reservation(o, t(s)).phase === 'expired');
    if (!due(getState()).length) return;
    update((s) => due(s).forEach((o) => {
      replaceOp(s, o.code, (x) => transition(x, 'anulada', { now: t(s), actor: 'Sistema', reason: 'Reserva vencida sin transferencia registrada' }));
      notify(s, o.profileId, `Anulamos ${o.code}: la reserva venció.`);
    }));
  },

  addAlert({ kind, target, channel }) {
    if (!(target > 0)) throw new Error('Ingresa un precio objetivo válido.');
    update((s) => { s.alerts.unshift({ id: uid(), profileId: s.session.profileId, kind, target: rate4(target), channel, firedAt: null }); if (!s.paused) fireAlerts(s); });
  },
  removeAlert(id) { update((s) => { s.alerts = s.alerts.filter((a) => a.id !== id); }); },
  addClaim(claim) {
    return update((s) => {
      const code = `LR-${new Date(t(s)).getFullYear()}-${String(s.claims.length + 1).padStart(5, '0')}`;
      s.claims.unshift({ ...claim, code, at: t(s) });
      return code;
    });
  },

  // ---------- back-office ----------
  resolveOp(code, to, reason = '') {
    update((s) => {
      requireRole(s, 'validar');
      const op = replaceOp(s, code, (o) => transition(o, to, { now: t(s), actor: staff(s), reason }));
      if (to === 'abonada') {
        op.receipt = `${s.profiles[op.profileId]?.kind === 'empresa' ? 'F001' : 'B001'}-${op.code.split('-')[1]}`;
        const { send, receive } = op.quote;
        const inBox = s.treasury.find((x) => x.bankId === op.bankId) ?? s.treasury[0];
        const outBank = s.accounts.find((a) => a.id === op.toId)?.bankId;
        const outBox = s.treasury.find((x) => x.bankId === outBank) ?? s.treasury[0];
        inBox[send.currency] += send.amount;
        outBox[receive.currency] -= receive.amount;
      }
      const text = { abonada: `Abonamos tu operación ${code}.`, en_revision: `Tu operación ${code} está en revisión: ${reason}`, anulada: `Anulamos tu operación ${code}: ${reason}` }[to];
      notify(s, op.profileId, text);
      log(s, staff(s), `${STATES[to]} · ${code}${reason ? ` · ${reason}` : ''}`);
    });
  },
  matchMovement(id, code) {
    update((s) => {
      requireRole(s, 'validar');
      const m = s.movements.find((x) => x.id === id);
      if (m.opCode) throw new Error('Ese movimiento ya está conciliado.');
      m.opCode = code;
      log(s, staff(s), `Concilió un movimiento de ${bank(m.bankId).name} con ${code}`);
    });
  },
  setSpread(pips) {
    if (!Number.isInteger(pips) || pips < 100 || pips > 600) throw new Error('El spread debe ser un entero entre 100 y 600 pips.');
    update((s) => { requireRole(s, 'tasas'); s.spreadPips = pips; log(s, staff(s), `Fijó el spread en ${pips} pips`); if (!s.paused) fireAlerts(s); });
  },
  setPaused(paused) {
    update((s) => {
      requireRole(s, 'tasas');
      s.paused = paused;
      if (!paused) { s.refMid = s.mid; fireAlerts(s); }
      log(s, staff(s), paused ? 'Pausó las cotizaciones' : `Reactivó las cotizaciones con referencia ${s.mid}`);
    });
  },
  addCoupon({ code, pips, minUsd, days, firstOnly }) {
    code = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,15}$/.test(code)) throw new Error('El código debe tener entre 4 y 15 letras o números.');
    if (!Number.isInteger(pips) || pips < 1 || pips > 90) throw new Error('La mejora debe estar entre 1 y 90 pips.');
    if (!(minUsd >= 0) || !(days >= 1)) throw new Error('Revisa el monto mínimo y la vigencia.');
    update((s) => {
      requireRole(s, 'cupones');
      if (findCoupon(code, s)) throw new Error('Ya existe un cupón con ese código.');
      s.coupons.unshift({ code, pips, minUsd, firstOnly, active: true, expiresAt: t(s) + days * D });
      log(s, staff(s), `Creó el cupón ${code} (${pips} pips)`);
    });
  },
  toggleCoupon(code) {
    update((s) => { requireRole(s, 'cupones'); const c = findCoupon(code, s); c.active = !c.active; log(s, staff(s), `${c.active ? 'Activó' : 'Desactivó'} el cupón ${code}`); });
  },
  resolveKyc(id, approve) {
    update((s) => {
      requireRole(s, 'kyc');
      const k = s.kyc.find((x) => x.id === id);
      if (k.status !== 'pendiente') throw new Error('Este expediente ya se resolvió.');
      k.status = approve ? 'aprobado' : 'rechazado';
      if (k.profileId) {
        s.profiles[k.profileId].status = approve ? 'activo' : 'rechazado';
        notify(s, k.profileId, approve ? 'Tu perfil está activo. Ya puedes operar.' : 'No pudimos aprobar tu perfil. Escríbenos para revisarlo.');
      }
      log(s, staff(s), `Expediente ${k.status}: ${k.name}`);
    });
  },
  resolveCase(id, status, note) {
    if (!note.trim()) throw new Error('Escribe el sustento de la decisión.');
    update((s) => {
      requireRole(s, 'casos');
      const c = s.cases.find((x) => x.id === id);
      if (c.status !== 'abierto') throw new Error('Este caso ya se resolvió.');
      c.status = status; c.note = note.trim();
      log(s, staff(s), `Caso ${id}: ${status}`);
    });
  },

  // ---------- controles de demo ----------
  advance(minutes) { update((s) => { s.clockOffset += minutes * 60_000; }); actions.expireOps(); },
  moveRate(pct) { update((s) => setMid(s, s.mid * (1 + pct / 100))); },
  setSchedule(v) { update((s) => { s.schedule = v; }); },
};
