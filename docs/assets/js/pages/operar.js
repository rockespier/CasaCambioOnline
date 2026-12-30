import { mountShell, h, put, raw, $, attempt, toast, money, num, rate, clock, stateTag, timeline, openDialog, fileName, now } from '../ui.js';
import { getState, subscribe, actions, profile, findOp, accountLabel, bank, openNow } from '../store.js';
import { mountQuoter } from '../quoter.js';
import { accountDialog } from '../account-dialog.js';
import { reservation } from '../domain/operation.js';
import { needsSupport, canNegotiate, transferPlan } from '../domain/rules.js';
import { tierFor } from '../domain/quote.js';
import { online } from '../net.js';
import { BRAND } from '../brand.js';

const main = $('#main');
const ui = { from: '', to: '', mode: 'inmediata', source: 'Ahorros', support: '', bankCode: '', voucher: '' };
let code = new URLSearchParams(location.search).get('op');
let signature = '';
let q = null;
let quoter = null;

const progress = (n) => h`<ol class="progress">${['Cotiza y elige cuentas', 'Transfiere', 'Recibe tu abono'].map((t, i) => h`<li class="${i < n ? 'done' : ''}"${i === n && raw(' aria-current="step"')}>${t}</li>`)}</ol>`;
const mine = (cur) => getState().accounts.filter((a) => a.profileId === profile().id && a.currency === cur);

// ---------- paso 1 ----------
function stepQuote() {
  put(main, h`<div class="wrap page"><h1>Cambia tus dólares</h1>${progress(0)}<div class="split">
    <div class="stack"><div class="quoter panel" id="q"></div><div id="nego"></div></div><div class="panel stack" id="detail"></div></div></div>`);
  signature = '';
  quoter = mountQuoter($('#q'), { coupon: true, onChange: (draft, quote) => { q = quote; detail(draft); } });
}
function detail(draft) {
  const s = getState();
  const box = $('#detail');
  if (!box) return;
  const p = profile(s);
  const usd = q.ok ? q.usd : 0;
  const sendCur = draft.side === 'sell' ? 'USD' : 'PEN';
  const froms = mine(sendCur);
  const tos = mine(sendCur === 'USD' ? 'PEN' : 'USD');
  if (!froms.some((a) => a.id === ui.from)) ui.from = froms[0]?.id ?? '';
  if (!tos.some((a) => a.id === ui.to)) ui.to = tos[0]?.id ?? '';
  const from = froms.find((a) => a.id === ui.from);
  const plan = q.ok && from ? transferPlan({ bankId: from.bankId, currency: sendCur, amount: q.send.amount, usd, mode: ui.mode }) : null;
  const sig = JSON.stringify([p.id, p.status, s.session.signedIn, draft.side, froms, tos, ui, needsSupport(usd), canNegotiate(usd), openNow(s), s.paused, online(), q.ok && [q.rate, q.send, q.receive]]);
  if (sig === signature) return;
  signature = sig;
  put($('#nego'), canNegotiate(usd) && !s.paused ? h`<div class="callout row between"><span>Tu monto permite negociar la tasa.</span><button class="btn alt sm" data-act="nego">Negociar por chat</button></div>` : h``);
  if (!s.session.signedIn) {
    put(box, h`<h2>Ingresa para reservar</h2><p>Guardamos tu cotización. Necesitas una cuenta verificada para operar.</p><div class="actions"><a class="btn" href="login.html?next=operar.html">Ingresar</a><a class="btn alt" href="registro.html">Crear cuenta</a></div>`);
    return;
  }
  if (p.status !== 'activo') {
    put(box, h`<h2>Tu perfil está ${p.status}</h2><p>Podrás operar cuando Cumplimiento lo apruebe. Te avisaremos.</p><a class="btn alt" href="panel.html">Ir a mi panel</a>`);
    return;
  }
  const select = (id, label, list, val) => h`<div><label for="${id}">${label}</label>${list.length ? h`<select id="${id}">${list.map((a) => h`<option value="${a.id}"${a.id === val && raw(' selected')}>${a.alias} (${accountLabel(a)})</option>`)}</select>` : h`<p class="small">No tienes una cuenta en esta moneda.</p>`}</div>`;
  const focus = document.activeElement?.id;
  put(box, h`<h2>Tus cuentas</h2>
    ${select('from', 'Envías desde', froms, ui.from)}${select('to', 'Recibes en', tos, ui.to)}
    <button class="btn text sm" data-act="account">Agregar cuenta</button>
    ${plan && plan.kind !== 'directa' && h`<div><label for="mode">Tipo de transferencia interbancaria</label><select id="mode"><option value="inmediata">Inmediata</option><option value="diferida"${ui.mode === 'diferida' && raw(' selected')}>Diferida</option></select><p class="hint">Comisión: ${plan.fee ? `${money({ currency: sendCur, amount: plan.fee })}, a tu cargo en tu banco` : 'la asumimos nosotros'}.${plan.parts.length > 1 && ` La dividirás en ${plan.parts.length} transferencias.`}</p></div>`}
    ${needsSupport(usd) && h`<div class="callout warn stack"><p><strong>Sustento de fondos.</strong> Lo pedimos desde US$ 5,000.</p>
      <div><label for="source">Origen de los fondos</label><select id="source">${['Ahorros', 'Venta de bienes', 'Ingresos del negocio', 'Préstamo'].map((o) => h`<option${o === ui.source && raw(' selected')}>${o}</option>`)}</select></div>
      <div><label for="support">Documento</label><input type="file" id="support" accept="image/*,.pdf">${ui.support ? h`<p class="small">Listo: ${ui.support}</p>` : h`<button class="btn alt sm" data-act="supportDemo" style="margin-top:8px">Usar archivo de ejemplo</button>`}</div></div>`}
    ${q.ok && h`<dl class="facts"><dt>Envías</dt><dd class="num">${money(q.send)}</dd><dt>Tasa</dt><dd class="num">${rate(q.rate)}</dd><dt>Recibes</dt><dd class="num"><strong>${money(q.receive)}</strong></dd></dl>`}
    ${!openNow(s) && h`<p class="callout warn">Estamos fuera de horario. Tu operación quedará en cola y la validaremos al abrir.</p>`}
    <button class="btn block" data-act="create"${(!q.ok || s.paused || !online() || !froms.length || !tos.length) && raw(' disabled')}>Reservar esta tasa por 15 minutos</button>`);
  if (focus && ['from', 'to', 'mode', 'source'].includes(focus)) $(`#${focus}`)?.focus();
}
function negotiate() {
  const usd = q.usd;
  const best = tierFor(usd).pips + 15;
  let step = 0;
  const d = openDialog('Negocia tu tasa', h`<div class="chat" id="chat" role="log" aria-live="polite"><p>Hola, soy Renzo, de la mesa de cambio (simulado). Quieres cambiar US$ ${num(usd)}. ¿Qué mejora buscas?</p></div>
    <div id="offer"></div><div class="row" style="flex-wrap:nowrap"><input name="msg" aria-label="Mensaje" autocomplete="off" placeholder="Escribe tu propuesta"><button class="btn">Enviar</button></div>`, (f, dlg) => {
    const text = f.get('msg').trim();
    if (!text) return false;
    $('#chat').append(Object.assign(document.createElement('p'), { className: 'me', textContent: text }));
    $('[name=msg]', dlg).value = '';
    const reply = step++ ? 'Es la mejor tasa que puedo darte por este monto.' : `Puedo mejorarte ${best} pips sobre la tasa pública. Reemplaza a cualquier otro beneficio menor.`;
    $('#chat').append(Object.assign(document.createElement('p'), { textContent: reply }));
    $('#chat').scrollTop = 1e6;
    put($('#offer'), h`<button type="button" class="btn alt block" data-take>Aceptar mejora de ${best} pips</button>`);
    return false;
  });
  d.addEventListener('click', (e) => { if (e.target.matches('[data-take]')) { quoter.set({ negotiatedPips: best }); d.close(); toast('Aplicamos la tasa negociada.'); } });
}

// ---------- pasos 2 y 3 ----------
function stepOp() {
  const op = findOp(code);
  if (!op || op.profileId !== profile().id || !getState().session.signedIn) {
    signature = 'none';
    put(main, h`<div class="narrow page stack"><h1>No encontramos esa operación</h1><p>Puede ser de otro perfil o de una demo reiniciada.</p><div class="actions"><a class="btn" href="operar.html">Nueva operación</a><a class="btn alt" href="panel.html">Ir a mi panel</a></div></div>`);
    return;
  }
  const res = reservation(op, now());
  const fresh = res.phase === 'requote' ? actions.requoteFor(op) : null;
  const sig = JSON.stringify([op.code, op.state, op.reservedAt, res.phase, fresh?.rate, getState().paused, ui.voucher]);
  if (sig === signature) return;
  signature = sig;
  if (op.state !== 'registrada') return tracking(op);
  if (res.phase !== 'active') return requote(op, fresh);
  const plan = transferPlan({ bankId: op.bankId, currency: op.quote.send.currency, amount: op.quote.send.amount, usd: op.quote.usd, mode: op.mode });
  const b = bank(op.bankId);
  const line = (label, value) => h`<div class="copyline"><div><span>${label}</span><strong>${value}</strong></div><button class="btn text sm" data-act="copy" data-v="${value}">Copiar<span class="sr"> ${label}</span></button></div>`;
  put(main, h`<div class="wrap page"><h1>Transfiere ${money(op.quote.send)}</h1>${progress(1)}<div class="split">
    <div class="stack"><div class="panel"><h2>Datos para la transferencia</h2><p class="muted small" style="margin-bottom:8px">Cuenta ficticia. No transfieras dinero.</p>
      ${line('Titular', BRAND.legal)}${line('RUC', BRAND.ruc)}${line(plan.kind === 'directa' ? `Cuenta ${b.name}` : 'CCI', plan.kind === 'directa' ? '000-0000000-0-00' : '000-000-000000000000-00')}${line('Código en el concepto', op.code)}
      ${plan.parts.map((x, i) => line(plan.parts.length > 1 ? `Transferencia ${i + 1} de ${plan.parts.length}` : 'Monto exacto', money({ currency: op.quote.send.currency, amount: x })))}
      <p class="small" style="margin-top:12px">Transferencia ${plan.kind}. Comisión: ${plan.fee ? `${money({ currency: op.quote.send.currency, amount: plan.fee })}, a tu cargo` : plan.kind === 'directa' ? 'sin costo' : 'la asumimos nosotros'}. Transfiere solo desde tu cuenta ${op.fromLabel}.</p></div>
      <form class="panel stack" id="send" novalidate><h2>Avísanos cuando transfieras</h2>
        <div><label for="bankCode">Código de operación del banco</label><input id="bankCode" autocomplete="off" maxlength="20" value="${ui.bankCode}"></div>
        <div><label for="voucher">Constancia</label><input type="file" id="voucher" accept="image/*,.pdf" aria-describedby="vh"><p class="hint" id="vh">Foto o PDF. En el celular puedes tomar la foto al momento.</p>${ui.voucher && h`<p class="small">Listo: ${ui.voucher}</p>`}</div>
        <button type="button" class="btn text sm" data-act="voucherDemo">Completar con datos de ejemplo</button>
        <button class="btn block">Enviar constancia</button></form></div>
    <aside class="panel stack"><p>Tasa reservada <strong class="num">${rate(op.quote.rate)}</strong></p><p class="timer" id="timer" role="timer">${clock(res.msLeft)}</p><p class="muted small">Envía la constancia antes de que termine el tiempo.</p>
      <dl class="facts"><dt>Operación</dt><dd class="num">${op.code}</dd><dt>Recibes</dt><dd class="num">${money(op.quote.receive)}</dd><dt>En</dt><dd>${op.toLabel}</dd></dl>
      ${op.queued && h`<p class="callout warn">En cola: la validaremos al abrir.</p>`}<button class="btn text sm" data-act="cancel">Anular operación</button></aside></div></div>`);
}
function requote(op, fresh) {
  const paused = getState().paused;
  put(main, h`<div class="narrow page stack"><h1>Tu reserva venció</h1><p>${paused ? 'Pausamos las cotizaciones por una variación fuerte del mercado. Aún no puedes reservar otra tasa.' : 'Si aún no transferiste, puedes aceptar la tasa actual por otros 15 minutos.'}</p>
    ${!paused && h`<div class="panel"><div class="table"><table><thead><tr><th></th><th class="right">Antes</th><th class="right">Ahora</th></tr></thead><tbody>
      <tr><td>Tasa</td><td class="right num">${rate(op.quote.rate)}</td><td class="right num"><strong>${rate(fresh.rate)}</strong></td></tr>
      <tr><td>Envías</td><td class="right num">${money(op.quote.send)}</td><td class="right num">${money(fresh.send)}</td></tr>
      <tr><td>Recibes</td><td class="right num">${money(op.quote.receive)}</td><td class="right num"><strong>${money(fresh.receive)}</strong></td></tr></tbody></table></div></div>`}
    <p class="muted">Sin respuesta, la operación se anulará en <strong class="num" id="timer"></strong>.</p>
    <div class="actions">${!paused && h`<button class="btn" data-act="accept" data-rate="${fresh.rate}">Aceptar la nueva tasa</button>`}<button class="btn alt" data-act="cancel">Anular operación</button></div>
    <p class="small">¿Ya transferiste? <a href="ayuda.html#chat">Escríbenos por chat</a> antes de aceptar.</p></div>`);
  tick();
}
const HEAD = { en_validacion: ['Estamos validando tu transferencia', 'Te avisaremos cuando abonemos a tu cuenta.'], en_revision: ['Tu operación está en revisión', 'Necesitamos confirmar un dato. Te escribiremos pronto.'], abonada: ['Abonamos tu cambio', 'El dinero ya está en tu cuenta.'], anulada: ['Operación anulada', 'No haremos ningún abono por esta operación.'] };
function tracking(op) {
  const dest = getState().accounts.find((a) => a.id === op.toId);
  put(main, h`<div class="wrap page"><div aria-live="polite"><h1>${HEAD[op.state][0]}</h1><p class="muted">${HEAD[op.state][1]}</p></div>${progress(op.state === 'abonada' ? 3 : 2)}<div class="split">
    <div class="panel"><h2 style="margin-bottom:16px">Seguimiento</h2>${timeline(op)}</div>
    <aside class="panel stack"><div>${stateTag(op.state)}</div><dl class="facts"><dt>Operación</dt><dd class="num">${op.code}</dd><dt>Enviaste</dt><dd class="num">${money(op.quote.send)}</dd><dt>Tasa</dt><dd class="num">${rate(op.quote.rate)}</dd><dt>Recibes</dt><dd class="num">${money(op.quote.receive)}</dd><dt>En</dt><dd>${op.toLabel}</dd>${['en_validacion', 'en_revision'].includes(op.state) && dest && h`<dt>Tiempo estimado</dt><dd>${op.queued ? 'Al abrir la atención' : bank(dest.bankId).sla}</dd>`}</dl>
    <a class="btn block" href="panel.html#op/${op.code}">${op.receipt ? 'Ver comprobante' : 'Ver en mi panel'}</a>${op.state === 'en_validacion' && h`<p class="callout small">Para seguir la demo, abre el <a href="backoffice.html">back-office</a> y abona esta operación.</p>`}</aside></div></div>`);
}

function tick() {
  const el = $('#timer');
  const op = code && findOp(code);
  if (el && op) el.textContent = clock(reservation(op, now()).msLeft);
}
function render() { if (code) stepOp(); else if (!$('#q')) stepQuote(); }

const acts = {
  account: () => accountDialog(),
  nego: negotiate,
  supportDemo: () => { ui.support = 'sustento-ejemplo.pdf'; detail(quoter.draft); },
  create: () => {
    const { value, ok } = attempt(() => actions.createOp({ form: quoter.draft, fromId: ui.from, toId: ui.to, mode: ui.mode, support: ui.support && `${ui.source} · ${ui.support}` }));
    if (!ok) return;
    code = value;
    history.pushState(null, '', `?op=${code}`);
    ui.bankCode = ''; ui.voucher = ''; ui.support = '';
    render();
    scrollTo(0, 0);
  },
  copy: (d) => navigator.clipboard?.writeText(d.v).then(() => toast('Copiado.'), () => toast('No se pudo copiar.', true)),
  voucherDemo: () => { ui.bankCode = String(now()).slice(-8); ui.voucher = 'constancia-ejemplo.pdf'; signature = ''; render(); },
  accept: (d) => attempt(() => actions.acceptRequote(code, Number(d.rate)), 'Reservamos la nueva tasa por 15 minutos.'),
  cancel: () => openDialog('¿Anular la operación?', h`<p>Si ya transferiste, no la anules: escríbenos por chat.</p><div class="actions"><button class="btn danger">Anular operación</button><button type="button" class="btn alt" data-close>Conservar</button></div>`, () => { attempt(() => actions.cancelOp(code)); }),
};
main.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) acts[b.dataset.act]?.(b.dataset); });
main.addEventListener('input', (e) => { if (e.target.id === 'bankCode') ui.bankCode = e.target.value; });
main.addEventListener('change', (e) => {
  const k = { from: 'from', to: 'to', mode: 'mode', source: 'source' }[e.target.id];
  if (k) { ui[k] = e.target.value; detail(quoter.draft); }
  if (e.target.id === 'support') { ui.support = fileName(e.target); detail(quoter.draft); }
  if (e.target.id === 'voucher') { ui.voucher = fileName(e.target); stepOp(); }
});
main.addEventListener('submit', (e) => { if (e.target.id !== 'send') return; e.preventDefault(); if (attempt(() => actions.submitTransfer(code, ui)).ok) scrollTo(0, 0); });
addEventListener('popstate', () => { code = new URLSearchParams(location.search).get('op'); signature = ''; put(main, h``); render(); });

mountShell({ active: 'operar.html' });
render();
subscribe(render);
setInterval(() => { if (code) { stepOp(); tick(); } }, 500);
