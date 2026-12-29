import { currentQuote, getState, subscribe, findCoupon, isFirstOp, now } from './store.js';
import { couponProblem, publicRates } from './domain/quote.js';
import { h, put, $, num, money, rate } from './ui.js';

const KEY = 'casa-cambio-cotizacion';
const DEFAULT = { side: 'sell', amount: 1000, currency: 'USD', couponCode: '', negotiatedPips: 0 };

export function loadDraft() {
  try { return { ...DEFAULT, ...JSON.parse(sessionStorage.getItem(KEY)) }; } catch { return { ...DEFAULT }; }
}
export function saveDraft(d) { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch { /* en memoria */ } }

/** Acepta "1,000.50" y "1000.50". */
export function parseAmount(s) {
  const clean = s.trim().replace(/,(?=\d{3}(\D|$))/g, '');
  return /^\d{1,9}(\.\d{0,2})?$/.test(clean) ? Number(clean) : NaN;
}

export function mountQuoter(el, { onChange = () => {}, coupon = false, cta = '' } = {}) {
  let draft = loadDraft();
  const id = (n) => `${el.id}-${n}`;
  put(el, h`
    <div class="seg" role="group" aria-label="Tipo de cambio">
      <button type="button" data-side="sell">Vendo dólares<small class="num" data-r="compra"></small></button>
      <button type="button" data-side="buy">Compro dólares<small class="num" data-r="venta"></small></button>
    </div>
    <div class="amount"><label for="${id('send')}">Envías</label><input id="${id('send')}" data-f="send" inputmode="decimal" autocomplete="off" aria-describedby="${id('err')}"><span data-c="send"></span></div>
    <div class="amount"><label for="${id('get')}">Recibes</label><input id="${id('get')}" data-f="receive" inputmode="decimal" autocomplete="off" aria-describedby="${id('err')}"><span data-c="receive"></span></div>
    <p class="error" id="${id('err')}" role="alert" style="margin-top:8px"></p>
    <div data-out aria-live="polite"></div>
    ${coupon && h`<div style="margin-top:16px"><label for="${id('cp')}">Cupón (opcional)</label><div class="row" style="flex-wrap:nowrap"><input id="${id('cp')}" data-coupon autocomplete="off" placeholder="BIENVENIDA"><button type="button" class="btn alt" data-apply>Aplicar</button></div><p class="hint" data-cpmsg role="status"></p></div>`}
    ${cta && h`<button type="button" class="btn block" style="margin-top:20px" data-cta>${cta}</button>`}`);
  const cur = (f) => ((draft.side === 'sell') === (f === 'send') ? 'USD' : 'PEN');
  const field = (f) => $(`[data-f=${f}]`, el);
  const couponMsg = (q) => {
    const box = $('[data-cpmsg]', el);
    if (!box) return;
    if (!draft.couponCode) { box.textContent = 'Los beneficios no se acumulan: aplicamos el mejor.'; return; }
    const problem = couponProblem(findCoupon(draft.couponCode), { usd: q.usd ?? 0, now: now(), isFirstOp: isFirstOp() });
    box.textContent = problem ?? (q.benefit?.type === 'cupon' ? `Cupón aplicado: ${q.benefit.pips} pips a tu favor.` : `No usamos el cupón: ya tienes un beneficio mayor (${q.benefit?.label.toLowerCase()}).`);
  };
  function refresh(typing) {
    const s = getState();
    const r = publicRates(s.mid, s.spreadPips);
    const q = currentQuote(draft, s);
    for (const b of el.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', b.dataset.side === draft.side);
    $('[data-r=compra]', el).textContent = `Compra ${rate(r.compra)}`;
    $('[data-r=venta]', el).textContent = `Venta ${rate(r.venta)}`;
    for (const f of ['send', 'receive']) {
      $(`[data-c=${f}]`, el).textContent = cur(f) === 'USD' ? 'Dólares' : 'Soles';
      if (f !== typing) field(f).value = q.ok ? num(q[f].amount) : '';
    }
    $(`#${id('err')}`).textContent = s.paused ? 'Pausamos las cotizaciones por una variación fuerte del mercado. Vuelve en unos minutos.' : q.ok ? '' : 'Ingresa un monto mayor que cero, con máximo 2 decimales.';
    put($('[data-out]', el), q.ok && !s.paused ? h`
      <div class="q-rate"><span>Tasa aplicada</span><strong class="num">${rate(q.rate)}</strong></div>
      ${q.benefit && h`<p class="small muted">${q.benefit.label}: ${q.benefit.pips} pips a tu favor</p>`}
      ${q.savings > 0 && h`<p class="callout ok saving">Ahorras <strong class="num">${money({ currency: 'PEN', amount: q.savings })}</strong> frente al Banco A</p>`}` : h``);
    couponMsg(q);
    const btn = $('[data-cta]', el);
    if (btn) btn.disabled = !q.ok || s.paused;
    onChange(draft, q);
  }
  const set = (patch, typing) => {
    draft = { ...draft, negotiatedPips: 0, ...patch };
    saveDraft(draft);
    refresh(typing);
  };
  el.addEventListener('click', (e) => {
    const side = e.target.closest('[data-side]')?.dataset.side;
    if (side && side !== draft.side) set({ side });
    if (e.target.closest('[data-apply]')) set({ couponCode: $('[data-coupon]', el).value.trim().toUpperCase(), negotiatedPips: draft.negotiatedPips });
    if (e.target.closest('[data-cta]')) location.href = 'operar.html';
  });
  el.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    if (f) set({ currency: cur(f), amount: parseAmount(e.target.value) }, f);
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-coupon]')) { e.preventDefault(); $('[data-apply]', el).click(); } });
  el.addEventListener('focusout', (e) => { if (e.target.dataset.f && currentQuote(draft).ok) refresh(); });
  if (coupon) $('[data-coupon]', el).value = draft.couponCode;
  const stop = subscribe(() => { if (el.isConnected) refresh(document.activeElement?.dataset?.f); else stop(); });
  refresh();
  return { set, get draft() { return draft; } };
}
