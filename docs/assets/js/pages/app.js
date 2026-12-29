import { mountShell, h, put, raw, $, repaint, attempt, money, rate, clock, date, stateTag, statusTag, timeline, now } from '../ui.js';
import { getState, subscribe, actions, profile, findOp, accountLabel } from '../store.js';
import { mountQuoter } from '../quoter.js';
import { reservation } from '../domain/operation.js';
import { needsSupport } from '../domain/rules.js';

const TABS = [['cambiar', 'Cambiar'], ['ops', 'Operaciones'], ['alertas', 'Alertas'], ['perfil', 'Perfil']];
let unlocked = false;
let tab = 'cambiar';
let code = null;
let q = null;
let quoter = null;
let sig = '';
let seen = new Set(getState().notifications.map((n) => n.id));

put($('#main'), h`<div class="wrap page phone-stage"><div class="stack-lg"><div class="stack"><h1>La misma operación, desde el celular</h1><p class="prose">La app iOS y Android comparte cuentas, tasas y operaciones con la web. Aquí puedes probarla dentro de un marco de teléfono.</p></div>
  <div class="stack"><h2>Qué probar</h2><ol class="prose"><li>Ingresa con el rostro simulado.</li><li>Reserva una tasa y adjunta la constancia desde la cámara.</li><li>Abre el <a href="backoffice.html" target="_blank">back-office en otra pestaña</a> y abona la operación.</li><li>Vuelve aquí y verás el aviso push.</li></ol></div>
  <p class="callout">Es una representación en web. Aún no existe una app instalable.</p></div>
  <section class="phone" id="phone" aria-label="Simulación de la app"></section></div>`);
const phone = $('#phone');

const mineOps = (s) => s.ops.filter((o) => o.profileId === profile(s).id);
function body(s) {
  const p = profile(s);
  if (tab === 'cambiar' && code) {
    const o = findOp(code, s);
    if (!o || o.profileId !== p.id) { code = null; return body(s); }
    const res = reservation(o, now());
    const back = h`<button class="btn text sm" data-act="new">Nuevo cambio</button>`;
    if (o.state !== 'registrada') return h`<div class="stack"><h2>${money(o.quote.receive)}</h2><div>${stateTag(o.state)}</div><p class="muted">${o.toLabel}</p>${timeline(o)}${back}</div>`;
    if (res.phase !== 'active') { const f = actions.requoteFor(o, s); return h`<div class="stack"><h2>Tu reserva venció</h2><p>Nueva tasa: <strong class="num">${rate(f.rate)}</strong>. Recibirías ${money(f.receive)}.</p><button class="btn block" data-act="accept" data-rate="${f.rate}"${s.paused && raw(' disabled')}>Aceptar la nueva tasa</button><button class="btn alt block" data-act="cancel">Anular operación</button></div>`; }
    return h`<div class="stack"><h2>Transfiere ${money(o.quote.send)}</h2><p class="timer" id="ptimer" role="timer">${clock(res.msLeft)}</p><dl class="facts"><dt>Desde</dt><dd>${o.fromLabel}</dd><dt>Concepto</dt><dd class="num">${o.code}</dd><dt>Recibes</dt><dd class="num">${money(o.quote.receive)}</dd></dl><p class="callout warn small">Demo: no transfieras dinero.</p><button class="btn block" data-act="camera">Fotografiar constancia</button><button class="btn alt block" data-act="gallery">Elegir de la galería</button><button class="btn text sm" data-act="cancel">Anular operación</button></div>`;
  }
  if (tab === 'ops') { const l = mineOps(s); return h`<h2>Operaciones</h2>${l.length ? h`<ul class="list">${l.map((o) => h`<li><div><button class="btn text sm" style="padding-left:0" data-act="see" data-id="${o.code}">${o.code}</button><br><span class="num">${money(o.quote.receive)}</span></div>${stateTag(o.state)}</li>`)}</ul>` : h`<p class="empty">Aún no tienes operaciones.</p>`}`; }
  if (tab === 'alertas') { const l = s.notifications.filter((n) => n.profileId === p.id); return h`<h2>Avisos</h2><ul class="list">${l.map((n) => h`<li><div>${n.text}<br><span class="muted small">${date(n.at)}</span></div></li>`)}</ul><p><a href="panel.html#alertas">Configurar alertas de tasa</a></p>`; }
  return h`<div class="stack"><h2>${p.name}</h2><div>${statusTag(p.status)}</div><p>${p.doc}</p><button class="btn alt block" data-act="swap">Cambiar a perfil ${p.kind === 'persona' ? 'empresa' : 'personal'}</button><button class="btn alt block" data-act="lock">Bloquear app</button></div>`;
}
function summary() {
  const s = getState();
  const box = $('#psum');
  if (!box || !q) return;
  const p = profile(s);
  const pick = (c) => s.accounts.find((a) => a.profileId === p.id && a.currency === c);
  const from = q.ok && pick(q.send.currency);
  const to = q.ok && pick(q.receive.currency);
  const why = p.status !== 'activo' ? `Tu perfil está ${p.status}.` : q.ok && (!from || !to) ? 'Agrega tus cuentas desde el panel web.' : '';
  repaint(box, h`${q.ok && from && to && h`<dl class="facts" style="margin:16px 0"><dt>Desde</dt><dd>${accountLabel(from)}</dd><dt>Hacia</dt><dd>${accountLabel(to)}</dd></dl>`}${q.ok && needsSupport(q.usd) && h`<p class="callout warn small" style="margin-bottom:12px">Adjuntaremos un sustento de ejemplo por superar US$ 5,000.</p>`}${why && h`<p class="error">${why}</p>`}<button class="btn block" id="pgo" data-act="create" data-from="${from?.id ?? ''}" data-to="${to?.id ?? ''}"${(!q.ok || why || s.paused) && raw(' disabled')}>Reservar tasa</button>`);
}
function render() {
  const s = getState();
  if (!unlocked) {
    if (sig !== 'lock') { sig = 'lock'; repaint(phone, h`<div class="lock"><div class="face"><svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M20 22v6M44 22v6M32 24v12h-4M22 44c6 6 14 6 20 0"/></svg></div><p>Hola. Usa tu rostro para ingresar.</p><button class="btn" data-act="unlock">Ingresar con rostro (simulado)</button></div>`); }
    return;
  }
  const o = code && findOp(code, s);
  const next = JSON.stringify([tab, code, o && [o.state, o.reservedAt, reservation(o, now()).phase], profile(s), tab !== 'cambiar' && [s.notifications.length, s.ops.map((x) => x.state)], code && [s.mid, s.paused, s.spreadPips]]);
  if (next === sig) { summary(); return; }
  sig = next;
  const quoting = tab === 'cambiar' && !code;
  repaint(phone, h`<div class="phone-top"><span>${{ cambiar: 'Cambiar', ops: 'Operaciones', alertas: 'Alertas', perfil: 'Perfil' }[tab]}</span><span class="small">${profile(s).kind === 'empresa' ? 'Empresa' : 'Personal'}</span></div>
    <div class="phone-body" tabindex="0" role="region" aria-label="Contenido de la app">${quoting ? h`<div class="quoter" id="pq"></div><div id="psum"></div>` : body(s)}</div>
    <div class="tabs">${TABS.map(([k, t]) => h`<button data-act="tab" data-id="${k}"${k === tab && raw(' aria-current="page"')}>${t}</button>`)}</div>`);
  if (quoting && !$('#pq').firstChild) quoter = mountQuoter($('#pq'), { onChange: (_, quote) => { q = quote; summary(); } });
}
function push(text) {
  $('.push', phone)?.remove();
  const el = Object.assign(document.createElement('div'), { className: 'push', textContent: text });
  el.setAttribute('role', 'status');
  phone.append(el);
  setTimeout(() => el.remove(), 6000);
}
const send = (voucher) => attempt(() => actions.submitTransfer(code, { bankCode: String(now()).slice(-8), voucher }));
const acts = {
  unlock: () => { unlocked = true; actions.signIn(); render(); },
  lock: () => { unlocked = false; render(); },
  tab: ({ id }) => { tab = id; render(); },
  new: () => { code = null; render(); },
  see: ({ id }) => { code = id; tab = 'cambiar'; render(); },
  swap: () => { code = null; actions.switchProfile(profile().id === 'persona' ? 'empresa' : 'persona'); },
  create: ({ from, to }) => { const r = attempt(() => actions.createOp({ form: quoter.draft, fromId: from, toId: to, mode: 'inmediata', support: needsSupport(q.usd) ? 'Ahorros · sustento-ejemplo.pdf' : '' })); if (r.ok) { code = r.value; render(); } },
  camera: () => send('foto-constancia.jpg'),
  gallery: () => send('galeria-constancia.jpg'),
  accept: ({ rate: r }) => attempt(() => actions.acceptRequote(code, Number(r))),
  cancel: () => attempt(() => actions.cancelOp(code)),
};
phone.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) acts[b.dataset.act]?.(b.dataset); });
mountShell({ active: 'app.html' });
render();
subscribe((s) => {
  render();
  const fresh = s.notifications.filter((n) => !seen.has(n.id) && n.profileId === s.session.profileId && n.channels.includes('push'));
  seen = new Set(s.notifications.map((n) => n.id));
  if (unlocked && fresh[0]) push(fresh[0].text);
});
setInterval(() => { const o = code && findOp(code); if (!o) return; render(); const t = $('#ptimer'); if (t) t.textContent = clock(reservation(o, now()).msLeft); }, 500);
