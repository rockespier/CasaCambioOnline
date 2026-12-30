import { mountShell, h, raw, $, repaint, attempt, openDialog, bankName, onAct, money, rate, date, stateTag, statusTag, timeline } from '../ui.js';
import { getState, subscribe, actions, profile, findOp, accountLabel, bank } from '../store.js';
import { accountDialog } from '../account-dialog.js';
import { canNotify, askNotifications } from '../pwa.js';
import { downloadReceipt } from '../receipt.js';
import { STATES } from '../domain/operation.js';
import { BANKS } from '../domain/config.js';

const main = $('#main');
const NAV = [['operaciones', 'Operaciones'], ['cuentas', 'Cuentas'], ['beneficiarios', 'Beneficiarios'], ['alertas', 'Alertas de tasa'], ['avisos', 'Avisos'], ['perfil', 'Perfil y seguridad']];
const CH = { correo: 'correo', push: 'push', whatsapp: 'WhatsApp' };
let filter = '';
const own = (list) => list.filter((x) => x.profileId === profile().id);

const pushState = () => (!canNotify() ? h`<p class="small muted">Este navegador no admite avisos push. En iPhone, instala primero la web app.</p>`
  : Notification.permission === 'granted' ? h`<p class="small muted">Los avisos push están activos en este dispositivo.</p>`
  : Notification.permission === 'denied' ? h`<p class="small muted">Bloqueaste los avisos push. Actívalos en los permisos del navegador.</p>`
  : h`<div><button class="btn alt sm" data-act="push">Permitir push en este dispositivo</button></div>`);

const VIEWS = {
  operaciones(s) {
    const all = own(s.ops);
    const ops = all.filter((o) => !filter || o.state === filter);
    const saved = all.filter((o) => o.state === 'abonada').reduce((t, o) => t + o.quote.savings, 0);
    return h`<div class="row between"><h1>Operaciones</h1><a class="btn" href="operar.html">Nuevo cambio</a></div>
      ${saved > 0 && h`<p>Llevas ahorrados <strong class="num">${money({ currency: 'PEN', amount: saved })}</strong> frente al promedio de los bancos.</p>`}
      <div class="panel"><div style="max-width:240px;margin-bottom:8px"><label for="filter">Estado</label><select id="filter"><option value="">Todos</option>${Object.entries(STATES).map(([k, v]) => h`<option value="${k}"${k === filter && raw(' selected')}>${v}</option>`)}</select></div>
      ${ops.length ? h`<div class="table"><table class="cards"><thead><tr><th>Operación</th><th>Fecha</th><th class="right">Enviaste</th><th class="right">Tasa</th><th class="right">Recibes</th><th>Estado</th></tr></thead><tbody>
        ${ops.map((o) => h`<tr><td data-l="Operación"><a class="num" href="#op/${o.code}">${o.code}</a></td><td data-l="Fecha" class="num">${date(o.createdAt)}</td><td data-l="Enviaste" class="right num">${money(o.quote.send)}</td><td data-l="Tasa" class="right num">${rate(o.quote.rate)}</td><td data-l="Recibes" class="right num">${money(o.quote.receive)}</td><td data-l="Estado">${stateTag(o.state)}</td></tr>`)}</tbody></table></div>`
        : h`<div class="empty"><p>${filter ? 'No tienes operaciones en este estado.' : 'Aún no tienes operaciones.'}</p>${!filter && h`<a class="btn" href="operar.html">Hacer mi primer cambio</a>`}</div>`}</div>`;
  },
  op(s, code) {
    const o = own(s.ops).find((x) => x.code === code);
    if (!o) return h`<h1>No encontramos esa operación</h1><p><a href="#operaciones">Volver a operaciones</a></p>`;
    return h`<p><a href="#operaciones">Volver a operaciones</a></p><div class="row"><h1 class="num">${o.code}</h1>${stateTag(o.state)}</div><div class="split">
      <div class="panel"><h2 style="margin-bottom:16px">Seguimiento</h2>${timeline(o)}</div>
      <div class="panel stack"><dl class="facts"><dt>Enviaste</dt><dd class="num">${money(o.quote.send)}</dd><dt>Tasa</dt><dd class="num">${rate(o.quote.rate)}</dd><dt>Beneficio</dt><dd>${o.quote.benefit ? `${o.quote.benefit.label}, ${o.quote.benefit.pips} pips` : 'Ninguno'}</dd><dt>Recibes</dt><dd class="num">${money(o.quote.receive)}</dd><dt>Desde</dt><dd>${o.fromLabel}</dd><dt>Hacia</dt><dd>${o.toLabel}</dd>${o.voucher && h`<dt>Constancia</dt><dd>${o.voucher}</dd>`}${o.receipt && h`<dt>${o.receipt[0] === 'F' ? 'Factura' : 'Boleta'}</dt><dd class="num">${o.receipt}</dd>`}</dl>
      ${o.receipt && h`<button class="btn block" data-act="receipt" data-id="${o.code}">Descargar comprobante</button>`}
      ${o.state === 'registrada' && h`<a class="btn block" href="operar.html?op=${o.code}">Continuar operación</a>`}
      <a class="btn alt block" href="ayuda.html#chat">Pedir ayuda</a></div></div>`;
  },
  cuentas(s) {
    const list = own(s.accounts);
    return h`<div class="row between"><h1>Cuentas</h1><button class="btn" data-act="account">Agregar cuenta</button></div><p class="muted">Solo puedes usar cuentas a tu nombre.</p>
      <div class="panel">${list.length ? h`<ul class="list">${list.map((a) => h`<li><div class="stack-sm"><strong>${a.alias}</strong>${bankName(bank(a.bankId))}<span class="muted">${a.currency === 'USD' ? 'Dólares' : 'Soles'} ·· ${a.last4} · ${bank(a.bankId).direct ? 'Transferencia directa' : 'Interbancaria'}</span></div><button class="btn text sm" data-act="delAccount" data-id="${a.id}">Quitar<span class="sr"> ${a.alias}</span></button></li>`)}</ul>` : h`<p class="empty">Agrega una cuenta en soles y otra en dólares para operar.</p>`}</div>`;
  },
  beneficiarios(s) {
    const list = own(s.beneficiaries);
    return h`<div class="row between"><h1>Beneficiarios</h1><button class="btn" data-act="benef">Agregar beneficiario</button></div>
      <p class="callout">En el MVP solo se guardan. Enviar el abono a terceros se habilita en la fase 2, con verificación adicional.</p>
      <div class="panel">${list.length ? h`<ul class="list">${list.map((b) => h`<li><div><strong>${b.name}</strong><br><span class="muted">${b.bank} · ${b.relation}</span></div><span class="tag">Fase 2</span></li>`)}</ul>` : h`<p class="empty">Aún no guardas beneficiarios.</p>`}</div>`;
  },
  alertas(s) {
    const list = own(s.alerts);
    return h`<div class="row between"><h1>Alertas de tasa</h1><button class="btn" data-act="alert">Crear alerta</button></div><p class="muted">Te avisamos una vez cuando la tasa llegue a tu objetivo.</p>
      <div class="panel">${list.length ? h`<ul class="list">${list.map((a) => h`<li><div><strong>${a.kind === 'compra' ? 'Compra desde' : 'Venta hasta'} <span class="num">${rate(a.target)}</span></strong><br><span class="muted">${a.firedAt ? `Avisada el ${date(a.firedAt)}` : 'Esperando'} · por ${CH[a.channel]}</span></div><button class="btn text sm" data-act="delAlert" data-id="${a.id}">Quitar<span class="sr"> alerta ${rate(a.target)}</span></button></li>`)}</ul>` : h`<p class="empty">Crea una alerta para no estar pendiente de la tasa.</p>`}</div>`;
  },
  avisos(s) {
    const list = own(s.notifications);
    return h`<div class="row between"><h1>Avisos</h1>${list.some((n) => !n.read) && h`<button class="btn alt" data-act="read">Marcar como leídos</button>`}</div>
      <div class="panel">${list.length ? h`<ul class="list">${list.map((n) => h`<li><div>${n.read ? n.text : h`<strong>${n.text}</strong>`}<br><span class="muted small">${date(n.at)} · ${n.channels.length ? `Enviado por ${n.channels.map((c) => CH[c]).join(', ')} (simulado)` : 'Solo en el panel'}</span></div>${!n.read && h`<span class="tag info">Nuevo</span>`}</li>`)}</ul>` : h`<p class="empty">Aquí verás los avisos de tus operaciones.</p>`}</div>`;
  },
  perfil(s) {
    const p = profile(s);
    const sw = (k, label, on) => h`<label class="check"><input type="checkbox" id="${k}"${on && raw(' checked')}><span>${label}</span></label>`;
    return h`<h1>Perfil y seguridad</h1><div class="panel stack"><h2>${p.name}</h2><div>${statusTag(p.status)}</div><dl class="facts"><dt>Tipo</dt><dd>${p.kind === 'empresa' ? 'Empresa' : 'Persona'}</dd><dt>Documento</dt><dd>${p.doc}</dd><dt>Declaración PEP</dt><dd>${p.pep ? 'Sí' : 'No'}</dd></dl><p class="small muted">Cambia de perfil desde el menú superior.</p></div>
      <div class="panel stack"><h2>Verificación en dos pasos</h2><p>Pide un código de tu app de autenticación al ingresar.</p>${sw('twofa', 'Activar verificación en dos pasos', s.session.twoFactor)}</div>
      <div class="panel stack"><h2>Avisos de operaciones</h2>${sw('pref-correo', 'Correo', s.prefs.correo)}${sw('pref-push', 'Push', s.prefs.push)}${sw('pref-whatsapp', 'WhatsApp', s.prefs.whatsapp)}${pushState()}</div>
      <div class="panel stack"><h2>En este dispositivo</h2><p>Instala la web app para abrirla desde tu pantalla de inicio.</p><div class="row"><button class="btn alt" data-install>Instalar</button><button class="btn text" data-act="out">Cerrar sesión</button></div></div>`;
  },
};

let lastHash = null;
function render() {
  const s = getState();
  if (!s.session.signedIn) {
    repaint(main, h`<div class="narrow page stack"><h1>Ingresa para ver tu panel</h1><p>Aquí verás tus operaciones, cuentas y alertas.</p><a class="btn" href="login.html?next=panel.html">Ingresar</a></div>`);
    return;
  }
  const [view, id] = location.hash.slice(1).split('/');
  const key = VIEWS[view] ? view : 'operaciones';
  const p = profile(s);
  const unread = own(s.notifications).filter((n) => !n.read).length;
  repaint(main, h`<div class="wrap page shell"><nav class="side" aria-label="Panel">${NAV.map(([k, t]) => h`<a href="#${k}"${(k === key || (key === 'op' && k === 'operaciones')) && raw(' aria-current="page"')}>${t}${k === 'avisos' && unread > 0 && h`<span class="count">${unread}</span>`}</a>`)}</nav>
    <div class="stack">${p.status !== 'activo' && h`<p class="callout warn">Tu perfil está ${p.status}. Podrás operar cuando Cumplimiento lo apruebe.</p>`}${VIEWS[key](s, id)}</div></div>`);
  if (lastHash !== null && lastHash !== location.hash) { const t = $('h1', main); t.tabIndex = -1; t.focus({ preventScroll: true }); scrollTo(0, 0); }
  lastHash = location.hash;
}
onAct(main, {
  account: () => accountDialog(),
  push: () => askNotifications().then(render),
  out: () => { actions.signOut(); location.href = 'index.html'; },
  delAccount: ({ id }) => attempt(() => actions.removeAccount(id), 'Quitamos la cuenta.'),
  delAlert: ({ id }) => attempt(() => actions.removeAlert(id), 'Quitamos la alerta.'),
  read: () => actions.readNotifications(),
  receipt: ({ id }) => downloadReceipt(findOp(id)),
  benef: () => openDialog('Agregar beneficiario', h`<div><label for="bn">Nombre completo</label><input id="bn" name="name"></div><div><label for="bb">Banco</label><select id="bb" name="bank">${BANKS.map((b) => h`<option>${b.name}</option>`)}</select></div><div><label for="br">Relación</label><select id="br" name="relation"><option>Familiar</option><option>Proveedor</option><option>Otro</option></select></div><div class="actions"><button class="btn">Guardar beneficiario</button></div>`, (f) => attempt(() => actions.addBeneficiary(Object.fromEntries(f)), 'Beneficiario guardado.').ok),
  alert: () => openDialog('Crear alerta', h`<div><label for="ak">Quiero que me avisen cuando</label><select id="ak" name="kind"><option value="compra">La compra suba hasta</option><option value="venta">La venta baje hasta</option></select></div><div><label for="at">Precio objetivo (S/)</label><input id="at" name="target" inputmode="decimal" placeholder="3.7300"></div><div><label for="ac">Canal</label><select id="ac" name="channel"><option value="push">Push</option><option value="correo">Correo</option><option value="whatsapp">WhatsApp</option></select></div><div class="actions"><button class="btn">Crear alerta</button></div>`, (f) => attempt(() => actions.addAlert({ kind: f.get('kind'), channel: f.get('channel'), target: Number(f.get('target')) }), 'Alerta creada.').ok),
});
main.addEventListener('change', ({ target: el }) => {
  if (el.id === 'filter') { filter = el.value; render(); }
  if (el.id === 'twofa') attempt(() => actions.setTwoFactor(el.checked), el.checked ? 'Activaste la verificación en dos pasos.' : 'Desactivaste la verificación en dos pasos.');
  if (el.id.startsWith('pref-')) actions.setPref(el.id.slice(5), el.checked);
});
mountShell({ active: 'panel.html' });
render();
subscribe(render);
addEventListener('hashchange', render);
