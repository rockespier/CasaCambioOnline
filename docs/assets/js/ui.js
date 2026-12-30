import { BRAND } from './brand.js';
import { getState, subscribe, actions, profile, now } from './store.js';
import { STATES } from './domain/operation.js';
import { mountDemoBar } from './demo-bar.js';
import { mountPwa } from './pwa.js';
import { BANK_LOGOS } from './bank-logos.js';
import { ICON } from './icons.js';

// ---------- plantillas con escape ----------
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const out = (v) => (v == null || v === false || v === true ? '' : v instanceof Safe ? v.s : Array.isArray(v) ? v.map(out).join('') : esc(v));
export const h = (parts, ...vals) => new Safe(parts.reduce((acc, p, i) => acc + out(vals[i - 1]) + p));
export const raw = (s) => new Safe(s);
export const put = (el, tpl) => { el.innerHTML = String(tpl); };
export const $ = (sel, root = document) => root.querySelector(sel);

// ---------- formatos ----------
const nf = (d) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const num = (n, d = 2) => nf(d).format(n);
export const money = ({ currency, amount }) => `${currency === 'USD' ? 'US$' : 'S/'} ${num(amount)}`;
export const rate = (n) => n.toFixed(4);
const df = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Lima' });
export const date = (ms) => df.format(ms);
const tf = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'America/Lima' });
export const time = (ms) => tf.format(ms);
export const bankName = (b) => h`<span class="bank">${raw(BANK_LOGOS[b.id])}<span>${b.name}</span></span>`;
export const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

const TONE = { registrada: ['info', '○'], en_validacion: ['info', '◐'], en_revision: ['warn', '!'], abonada: ['ok', '✓'], anulada: ['bad', '×'] };
export const stateTag = (st) => h`<span class="tag ${TONE[st][0]}"><span aria-hidden="true">${TONE[st][1]}</span>${STATES[st]}</span>`;
export const statusTag = (s) => {
  const [tone, sign] = { activo: ['ok', '✓'], aprobado: ['ok', '✓'], pendiente: ['warn', '!'], abierto: ['warn', '!'], 'en revisión': ['warn', '!'], rechazado: ['bad', '×'] }[s] ?? ['', '•'];
  return h`<span class="tag ${tone}"><span aria-hidden="true">${sign}</span>${s[0].toUpperCase() + s.slice(1)}</span>`;
};
export const timeline = (op) => h`<ol class="timeline">${op.events.map((e) => h`<li><strong>${STATES[e.state]}</strong> <span class="muted small">${date(e.at)} · ${e.actor}</span>${e.reason && h`<br><span class="small">${e.reason}</span>`}</li>`)}</ol>`;

// ---------- avisos y diálogos ----------
export function toast(text, bad = false) {
  let box = $('.toasts');
  if (!box) {
    box = Object.assign(document.createElement('div'), { className: 'toasts' });
    box.setAttribute('role', 'status');
    document.body.append(box);
  }
  // Si hay un diálogo modal abierto, el aviso debe vivir dentro para ser visible.
  ($('dialog[open]') ?? document.body).append(box);
  const el = Object.assign(document.createElement('div'), { className: `toast${bad ? ' bad' : ''}`, textContent: text });
  box.append(el);
  setTimeout(() => el.remove(), bad ? 7000 : 4500);
}
/** Ejecuta una acción y muestra el error de negocio, si lo hay. */
export function attempt(fn, okText) {
  try {
    const r = fn();
    if (okText) toast(okText);
    return { ok: true, value: r };
  } catch (e) {
    toast(e.message, true);
    return { ok: false };
  }
}
/** Abre un diálogo. `onSubmit(FormData, dialog)` devuelve false para mantenerlo abierto. */
export function openDialog(title, body, onSubmit) {
  const d = document.createElement('dialog');
  d.setAttribute('aria-labelledby', 'dlg-title');
  put(d, h`<form method="dialog" class="stack" novalidate><div class="row between"><h2 id="dlg-title">${title}</h2><button class="btn text" type="button" data-close>Cerrar</button></div>${body}</form>`);
  document.body.append(d);
  d.addEventListener('close', () => { const t = $('.toasts', d); if (t) document.body.append(t); d.remove(); });
  d.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) d.close(); });
  $('form', d).addEventListener('submit', (e) => {
    e.preventDefault();
    if (onSubmit?.(new FormData(e.target, e.submitter), d) !== false) d.close();
  });
  d.showModal();
  return d;
}
/** Delegación de clics: data-act="nombre" */
export function onAct(root, map) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && root.contains(b) && map[b.dataset.act]) map[b.dataset.act](b.dataset, b);
  });
}
const painted = new WeakMap();
/** Vuelve a pintar conservando el foco en elementos con id o data-act. */
export function repaint(el, tpl) {
  // Si nada cambió no se toca el DOM: repintar entre mousedown y mouseup perdería el clic.
  const html = String(tpl);
  if (painted.get(el) === html) return;
  painted.set(el, html);
  const a = document.activeElement;
  const key = a && el.contains(a) ? (a.id ? `#${CSS.escape(a.id)}` : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}` : null) : null;
  el.innerHTML = html;
  if (key) $(key, el)?.focus({ preventScroll: true });
}
export const fileName = (input) => input?.files?.[0]?.name ?? '';

// ---------- marco de página ----------
const LINKS = {
  cliente: [['index.html', 'Tasas'], ['operar.html', 'Cambiar'], ['panel.html', 'Mi panel'], ['ayuda.html', 'Ayuda']],
  interno: [['backoffice.html', 'Back-office'], ['guia.html', 'Guía']],
};
const DOCK = [['index.html', 'Inicio', 'home'], ['operar.html', 'Cambiar', 'swap'], ['panel.html', 'Mi panel', 'list'], ['ayuda.html', 'Ayuda', 'help']];
export function mountShell({ active, area = 'cliente' }) {
  document.body.classList.toggle('wide', area === 'interno');
  document.body.classList.toggle('has-dock', area === 'cliente');
  const head = document.createElement('div');
  head.style.display = 'contents';
  document.body.prepend(head);
  const foot = Object.assign(document.createElement('footer'), { className: 'foot' });
  put(foot, h`<div class="wrap row between"><div><strong>${BRAND.name}</strong><p>${BRAND.legal}<br>RUC ${BRAND.ruc}. Datos ficticios.</p></div><nav class="row" aria-label="Pie de página"><a href="ayuda.html#reclamos">Libro de reclamaciones</a><a href="ayuda.html">Centro de ayuda</a><a href="guia.html">Guía de la demo</a></nav></div>`);
  document.body.append(foot);
  const dock = Object.assign(document.createElement('nav'), { className: 'dock' });
  dock.setAttribute('aria-label', 'Accesos');
  if (area === 'cliente') {
    document.body.append(dock);
    // Un solo canal de contacto flotante.
    if (active !== 'ayuda.html') document.body.append(Object.assign(document.createElement('a'), { className: 'contact', href: 'ayuda.html#chat', innerHTML: `${ICON.chat}<span>Escríbenos</span>` }));
  }
  const paint = () => {
    const s = getState();
    const me = profile(s);
    const unread = s.notifications.filter((n) => n.profileId === me.id && !n.read).length;
    repaint(head, h`<a class="skip" href="#main">Ir al contenido</a>
      <div class="notice">Prototipo: datos ficticios, no transfieras dinero.</div>
      <header class="top"><div class="wrap">
        <a class="logo" href="index.html">${raw(BRAND.logo)}${BRAND.name}</a>
        <nav class="nav" id="nav" aria-label="Principal">
          ${LINKS[area].map(([href, text]) => h`<a class="page-link" href="${href}"${href === active && raw(' aria-current="page"')}>${text}${href === 'panel.html' && s.session.signedIn && unread > 0 && h` <span class="count">${unread}<span class="sr"> avisos sin leer</span></span>`}</a>`)}
          ${area === 'cliente' && (s.session.signedIn
            ? h`<label class="sr" for="who">Perfil activo</label><select id="who">${Object.values(s.profiles).map((p) => h`<option value="${p.id}"${p.id === me.id && raw(' selected')}>${p.name}</option>`)}</select><button class="btn text" id="out">Salir</button>`
            : h`<a href="login.html">Ingresar</a><a class="btn alt signup" href="registro.html">Crear cuenta</a>`)}
        </nav></div></header>`);
    if (area === 'cliente') repaint(dock, h`${DOCK.map(([href, text, icon]) => h`<a href="${href}"${href === active && raw(' aria-current="page"')}>${raw(ICON[icon])}<span>${text}</span>${href === 'panel.html' && s.session.signedIn && unread > 0 && h`<span class="count">${unread}<span class="sr"> avisos sin leer</span></span>`}</a>`)}`);
  };
  head.addEventListener('click', (e) => {
    if (e.target.id === 'out') { actions.signOut(); location.href = 'index.html'; }
  });
  head.addEventListener('change', (e) => { if (e.target.id === 'who') { actions.switchProfile(e.target.value); toast(`Ahora operas como ${profile().name}.`); } });
  // Avisos nuevos, también si llegan desde otra pestaña.
  let seen = new Set(getState().notifications.map((n) => n.id));
  subscribe((s) => {
    paint();
    if (area === 'cliente' && !document.hidden) s.notifications.filter((n) => !seen.has(n.id) && n.profileId === s.session.profileId).slice(0, 3).forEach((n) => toast(n.text));
    seen = new Set(s.notifications.map((n) => n.id));
  });
  paint();
  mountDemoBar();
  mountPwa();
  setInterval(() => actions.expireOps(), 1000);
}
export { now };
