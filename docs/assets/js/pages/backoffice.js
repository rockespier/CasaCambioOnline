import { mountShell, bankName, h, raw, $, repaint, attempt, openDialog, onAct, money, num, rate, date, stateTag, statusTag, timeline, now } from '../ui.js';
import { getState, subscribe, actions, findOp, bank, ROLES } from '../store.js';
import { can, needsSupport } from '../domain/rules.js';
import { publicRates } from '../domain/quote.js';

const main = $('#main');
const NAV = [['cola', 'Validación'], ['conciliacion', 'Conciliación'], ['tesoreria', 'Tesorería'], ['tasas', 'Tasas'], ['cupones', 'Cupones'], ['expedientes', 'Clientes (KYC/KYB)'], ['casos', 'Casos PLAFT'], ['roles', 'Roles'], ['auditoria', 'Auditoría']];
const pending = (s) => s.ops.filter((o) => ['en_validacion', 'en_revision'].includes(o.state));
const allowed = (a) => can(getState().session.opRole, a);
const off = (a) => !allowed(a) && raw(' disabled');
const needRole = (a, role) => !allowed(a) && h`<p class="callout warn">Solo lectura. Cambia al rol ${role} para actuar.</p>`;
const movementFor = (s, op) => s.movements.find((m) => m.opCode === op.code) ?? s.movements.find((m) => m.ref === op.code);
const same = (a, b) => Math.abs(a - b) < 0.005;

const VIEWS = {
  cola(s) {
    const list = pending(s).sort((a, b) => a.createdAt - b.createdAt);
    const done = s.ops.filter((o) => ['abonada', 'anulada'].includes(o.state)).slice(0, 6);
    const table = (ops, wait) => h`<div class="table"><table class="cards"><thead><tr><th>Operación</th><th>Cliente</th><th class="right">Recibimos</th><th class="right">Abonamos</th><th>${wait ? 'Espera' : 'Fecha'}</th><th>Estado</th><th></th></tr></thead><tbody>${ops.map((o) => h`<tr><td data-l="Operación" class="num">${o.code}</td><td data-l="Cliente">${o.client}</td><td data-l="Recibimos" class="right num">${money(o.quote.send)}</td><td data-l="Abonamos" class="right num">${money(o.quote.receive)}</td><td data-l="${wait ? 'Espera' : 'Fecha'}" class="num">${wait ? `${Math.floor((now() - o.createdAt) / 60000)} min` : date(o.createdAt)}</td><td data-l="Estado">${stateTag(o.state)}${o.queued && h` <span class="tag">En cola</span>`}</td><td class="right"><button class="btn sm ${wait ? '' : 'alt'}" data-act="open" data-id="${o.code}">${wait ? 'Revisar' : 'Ver'}<span class="sr"> ${o.code}</span></button></td></tr>`)}</tbody></table></div>`;
    return h`<h1>Validación de operaciones</h1>${needRole('validar', 'Operador')}
      <div class="panel">${list.length ? table(list, true) : h`<p class="empty">No hay operaciones por validar.</p>`}</div>
      <h2>Últimas cerradas</h2><div class="panel">${table(done, false)}</div>`;
  },
  conciliacion(s) {
    const open = pending(s);
    return h`<h1>Conciliación bancaria</h1><p class="muted prose">Cruza cada ingreso con una operación por código, monto y titular.</p>${needRole('validar', 'Operador')}
      <div class="panel table"><table class="cards"><thead><tr><th>Ingreso</th><th>Referencia</th><th>Titular</th><th class="right">Monto</th><th>Resultado</th><th></th></tr></thead><tbody>${s.movements.map((m) => {
      const op = findOp(m.opCode ?? m.ref, s);
      const ok = op && same(op.quote.send.amount, m.amount) && op.quote.send.currency === m.currency;
      return h`<tr><td data-l="Ingreso">${bankName(bank(m.bankId))}<span class="muted small">${date(m.at)}</span></td><td data-l="Referencia" class="num">${m.ref}</td><td data-l="Titular" class="small">${m.holder}</td><td data-l="Monto" class="right num">${money(m)}</td>
        <td data-l="Resultado">${m.opCode ? h`<span class="tag ok">✓ Conciliado</span>` : ok ? h`<span class="tag info">Coincide todo</span>` : op ? h`<span class="tag warn">! Difiere el monto</span>` : h`<span class="tag bad">× Sin operación</span>`}</td>
        <td class="right">${!m.opCode && (op ? h`<button class="btn sm" data-act="match" data-id="${m.id}" data-code="${op.code}"${off('validar')}>Conciliar</button>` : h`<button class="btn alt sm" data-act="pick" data-id="${m.id}"${(!allowed('validar') || !open.length) && raw(' disabled')}>Asignar</button>`)}</td></tr>`;
    })}</tbody></table></div>`;
  },
  tesoreria(s) {
    const sum = (c) => s.treasury.reduce((t, b) => t + b[c], 0);
    const due = pending(s);
    const owed = (c) => due.filter((o) => o.quote.receive.currency === c).reduce((t, o) => t + o.quote.receive.amount, 0);
    const cell = (b, c) => h`<td data-l="${c === 'PEN' ? 'Soles' : 'Dólares'}" class="right num">${num(b[c])}</td>`;
    return h`<h1>Tesorería</h1><div class="panel"><dl class="kpis"><div><dt>Soles</dt><dd class="num">S/ ${num(sum('PEN'), 0)}</dd></div><div><dt>Dólares</dt><dd class="num">US$ ${num(sum('USD'), 0)}</dd></div><div><dt>Por abonar en soles</dt><dd class="num">S/ ${num(owed('PEN'), 0)}</dd></div><div><dt>Por abonar en dólares</dt><dd class="num">US$ ${num(owed('USD'), 0)}</dd></div></dl></div>
      <h2>Saldo por banco</h2><div class="panel table"><table class="cards"><thead><tr><th>Banco</th><th class="right">Soles</th><th class="right">Dólares</th><th>Liquidez</th></tr></thead><tbody>${s.treasury.map((b) => { const low = [b.PEN < b.minPEN && 'soles', b.USD < b.minUSD && 'dólares'].filter(Boolean); return h`<tr><td data-l="Banco">${bankName(bank(b.bankId))}</td>${cell(b, 'PEN')}${cell(b, 'USD')}<td data-l="Liquidez">${low.length ? h`<span class="tag warn">! Bajo mínimo en ${low.join(' y ')}</span>` : h`<span class="tag ok">✓ Suficiente</span>`}</td></tr>`; })}</tbody></table></div>`;
  },
  tasas(s) {
    const r = publicRates(s.mid, s.spreadPips);
    return h`<h1>Tasas y spread</h1>${needRole('tasas', 'Tesorería')}
      ${s.paused && h`<div class="callout bad row between"><span><strong>Cotizaciones en pausa.</strong> Última referencia aceptada: ${rate(s.refMid)}. Actual: ${rate(s.mid)}.</span></div>`}
      <div class="panel stack"><dl class="kpis"><div><dt>Referencia</dt><dd class="num">${rate(s.mid)}</dd></div><div><dt>Compra</dt><dd class="num">${rate(r.compra)}</dd></div><div><dt>Venta</dt><dd class="num">${rate(r.venta)}</dd></div><div><dt>Spread por lado</dt><dd class="num">${s.spreadPips} pips</dd></div></dl>
      <div class="actions"><button class="btn" data-act="spread"${off('tasas')}>Cambiar spread</button><button class="btn ${s.paused ? 'alt' : 'danger'}" data-act="pause"${off('tasas')}>${s.paused ? 'Aceptar referencia y reactivar' : 'Pausar cotizaciones'}</button></div>
      <p class="muted small">El sistema pausa solo si la referencia varía más de 1.5 %. Las reservas vigentes se respetan.</p></div>
      <h2>Histórico de referencia</h2><div class="panel table"><table><thead><tr><th>Hora</th><th class="right">Referencia</th><th class="right">Variación</th></tr></thead><tbody>${s.rateHistory.map((x, i, a) => ({ ...x, d: i ? (x.mid / a[i - 1].mid - 1) * 100 : null })).reverse().slice(0, 8).map((x) => h`<tr><td class="num">${date(x.at)}</td><td class="right num">${rate(x.mid)}</td><td class="right num">${x.d === null ? '' : `${x.d > 0 ? '+' : ''}${x.d.toFixed(2)} %`}</td></tr>`)}</tbody></table></div>`;
  },
  cupones(s) {
    return h`<div class="row between"><h1>Cupones</h1><button class="btn" data-act="coupon"${off('cupones')}>Crear cupón</button></div>${needRole('cupones', 'Administrador')}
      <div class="panel table"><table class="cards"><thead><tr><th>Código</th><th class="right">Mejora</th><th>Condiciones</th><th>Vence</th><th>Estado</th><th></th></tr></thead><tbody>${s.coupons.map((c) => { const old = c.expiresAt <= now(); return h`<tr><td data-l="Código"><strong>${c.code}</strong></td><td data-l="Mejora" class="right num">${c.pips} pips</td><td data-l="Condiciones">Desde US$ ${num(c.minUsd, 0)}${c.firstOnly && ', primera operación'}</td><td data-l="Vence" class="num">${date(c.expiresAt)}</td><td data-l="Estado">${old ? h`<span class="tag">Vencido</span>` : c.active ? h`<span class="tag ok">✓ Activo</span>` : h`<span class="tag">Inactivo</span>`}</td><td class="right">${!old && h`<button class="btn alt sm" data-act="toggle" data-id="${c.code}"${off('cupones')}>${c.active ? 'Desactivar' : 'Activar'}<span class="sr"> ${c.code}</span></button>`}</td></tr>`; })}</tbody></table></div>`;
  },
  expedientes(s) {
    return h`<h1>Verificación de clientes y empresas (KYC y KYB)</h1>${needRole('kyc', 'Cumplimiento')}<div class="panel"><ul class="list">${s.kyc.map((k) => h`<li class="row between"><div><strong>${k.name}</strong> <span class="muted">${k.kind === 'empresa' ? 'Empresa' : 'Persona'}</span><br>${k.reason}<br><span class="muted small">${date(k.at)}</span></div>${k.status === 'pendiente' ? h`<div class="row"><button class="btn sm" data-act="kyc" data-id="${k.id}" data-ok="1"${off('kyc')}>Aprobar<span class="sr"> ${k.name}</span></button><button class="btn danger sm" data-act="kycNo" data-id="${k.id}"${off('kyc')}>Rechazar<span class="sr"> ${k.name}</span></button></div>` : statusTag(k.status)}</li>`)}</ul></div>`;
  },
  casos(s) {
    return h`<h1>Casos PLAFT</h1><p class="muted prose">Operaciones inusuales detectadas. Cada cierre exige sustento y queda en auditoría.</p>${needRole('casos', 'Cumplimiento')}<div class="panel"><ul class="list">${s.cases.map((c) => h`<li class="row between"><div><strong>${c.id}</strong> · ${c.subject}<br>${c.signal}${c.note && h`<br><span class="small">Sustento: ${c.note}</span>`}<br><span class="muted small">${date(c.at)}</span></div>${c.status === 'abierto' ? h`<button class="btn sm" data-act="case" data-id="${c.id}"${off('casos')}>Resolver<span class="sr"> ${c.id}</span></button>` : h`<span class="tag">${c.status}</span>`}</li>`)}</ul></div>`;
  },
  roles() {
    const rows = [['Validar y abonar operaciones', 'validar'], ['Conciliar movimientos', 'validar'], ['Fijar spread y pausar tasas', 'tasas'], ['Aprobar expedientes', 'kyc'], ['Cerrar casos PLAFT', 'casos'], ['Gestionar cupones', 'cupones']];
    return h`<h1>Roles y permisos</h1><p class="muted prose">Quien fija la tasa no aprueba abonos, y quien aprueba abonos no cierra casos PLAFT.</p><div class="panel table" tabindex="0" role="region" aria-label="Permisos por rol"><table><thead><tr><th>Permiso</th>${Object.values(ROLES).map((r) => h`<th>${r}</th>`)}</tr></thead><tbody>${rows.map(([t, a]) => h`<tr><td>${t}</td>${Object.keys(ROLES).map((r) => h`<td>${can(r, a) ? h`<strong>Sí</strong>` : h`<span class="muted">No</span>`}</td>`)}</tr>`)}</tbody></table></div>`;
  },
  auditoria(s) {
    return h`<h1>Auditoría</h1><div class="panel table"><table class="cards"><thead><tr><th>Fecha</th><th>Actor</th><th>Acción</th></tr></thead><tbody>${s.audit.slice(0, 40).map((a) => h`<tr><td data-l="Fecha" class="num">${date(a.at)}</td><td data-l="Actor">${a.actor}</td><td data-l="Acción">${a.action}</td></tr>`)}</tbody></table></div>`;
  },
};

function openOp(code) {
  const s = getState();
  const o = findOp(code, s);
  const m = movementFor(s, o);
  const check = (ok, yes, no) => h`<li><span class="tag ${ok ? 'ok' : 'warn'}">${ok ? '✓' : '!'} ${ok ? 'Correcto' : 'Revisar'}</span> ${ok ? yes : no}</li>`;
  const live = ['en_validacion', 'en_revision'].includes(o.state);
  openDialog(`Operación ${o.code}`, h`<div class="row">${stateTag(o.state)}<span>${o.client}</span></div>
    <dl class="facts"><dt>Recibimos</dt><dd class="num">${money(o.quote.send)}</dd><dt>Tasa</dt><dd class="num">${rate(o.quote.rate)}</dd><dt>Abonamos</dt><dd class="num"><strong>${money(o.quote.receive)}</strong></dd><dt>Destino</dt><dd>${o.toLabel}</dd><dt>Código bancario</dt><dd class="num">${o.bankCode || 'Sin registrar'}</dd><dt>Constancia</dt><dd>${o.voucher || 'Sin adjuntar'}</dd></dl>
    ${live && h`<ul class="stack small" style="list-style:none;padding:0">
      ${check(m, 'Ingreso encontrado en el banco.', 'No encontramos el ingreso en el banco.')}
      ${m && check(same(m.amount, o.quote.send.amount), 'El monto coincide.', `Recibimos ${money(m)}, distinto al monto esperado.`)}
      ${needsSupport(o.quote.usd) && check(o.support, `Sustento de fondos: ${o.support}.`, 'Falta el sustento de fondos.')}</ul>`}
    <details><summary>Historial</summary><div style="margin-top:12px">${timeline(o)}</div></details>
    ${live && (allowed('validar') ? h`<div><label for="reason">Motivo (obligatorio para derivar o anular)</label><input id="reason" name="reason"></div>
      <div class="actions"><button class="btn" name="to" value="abonada">Abonar ${money(o.quote.receive)}</button>${o.state === 'en_validacion' && h`<button class="btn alt" name="to" value="en_revision">Derivar a revisión</button>`}<button class="btn danger" name="to" value="anulada">Anular</button></div>` : h`<p class="callout warn">Solo el rol Operador puede resolverla.</p>`)}`,
  (f) => {
    const to = f.get('to');
    return attempt(() => {
      if (to === 'abonada' && m && !same(m.amount, o.quote.send.amount) && !f.get('reason').trim()) throw new Error('El monto difiere. Escribe el motivo para abonar.');
      actions.resolveOp(code, to, f.get('reason'));
    }, { abonada: `Abonaste ${code}.`, en_revision: `Derivaste ${code} a revisión.`, anulada: `Anulaste ${code}.` }[to]).ok;
  });
}

let last = null;
function render() {
  const s = getState();
  const key = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'cola';
  const counts = { cola: pending(s).length, conciliacion: s.movements.filter((m) => !m.opCode).length, expedientes: s.kyc.filter((k) => k.status === 'pendiente').length, casos: s.cases.filter((c) => c.status === 'abierto').length };
  repaint(main, h`<div class="wrap page shell"><div><div style="margin-bottom:16px"><label for="role">Rol activo</label><select id="role">${Object.entries(ROLES).map(([k, v]) => h`<option value="${k}"${k === s.session.opRole && raw(' selected')}>${v}</option>`)}</select></div>
    <nav class="side" aria-label="Back-office">${NAV.map(([k, t]) => h`<a href="#${k}"${k === key && raw(' aria-current="page"')}>${t}${counts[k] > 0 && h`<span class="count">${counts[k]}</span>`}</a>`)}</nav></div><div class="stack">${VIEWS[key](s)}</div></div>`);
  if (last !== null && last !== key) { const t = $('h1', main); t.tabIndex = -1; t.focus({ preventScroll: true }); scrollTo(0, 0); }
  last = key;
}
onAct(main, {
  open: ({ id }) => openOp(id),
  match: ({ id, code }) => attempt(() => actions.matchMovement(id, code), `Movimiento conciliado con ${code}.`),
  pick: ({ id }) => openDialog('Asignar a una operación', h`<div><label for="pk">Operación</label><select id="pk" name="code">${pending(getState()).map((o) => h`<option value="${o.code}">${o.code} · ${money(o.quote.send)}</option>`)}</select></div><div class="actions"><button class="btn">Asignar</button></div>`, (f) => attempt(() => actions.matchMovement(id, f.get('code')), 'Movimiento asignado.').ok),
  spread: () => openDialog('Cambiar spread', h`<div><label for="sp">Pips por lado (100 a 600)</label><input id="sp" name="pips" inputmode="numeric" value="${getState().spreadPips}"></div><div class="actions"><button class="btn">Guardar spread</button></div>`, (f) => attempt(() => actions.setSpread(Number(f.get('pips'))), 'Spread actualizado.').ok),
  pause: () => { const p = !getState().paused; attempt(() => actions.setPaused(p), p ? 'Cotizaciones en pausa.' : 'Cotizaciones reactivadas.'); },
  coupon: () => openDialog('Crear cupón', h`<div><label for="cc">Código</label><input id="cc" name="code" maxlength="15"></div><div class="grid2"><div><label for="cp">Mejora en pips</label><input id="cp" name="pips" inputmode="numeric" value="40"></div><div><label for="cm">Monto mínimo (US$)</label><input id="cm" name="minUsd" inputmode="numeric" value="200"></div><div><label for="cd">Vigencia en días</label><input id="cd" name="days" inputmode="numeric" value="30"></div></div><label class="check"><input type="checkbox" name="first"><span>Solo primera operación</span></label><div class="actions"><button class="btn">Crear cupón</button></div>`, (f) => attempt(() => actions.addCoupon({ code: f.get('code'), pips: Number(f.get('pips')), minUsd: Number(f.get('minUsd')), days: Number(f.get('days')), firstOnly: Boolean(f.get('first')) }), 'Cupón creado.').ok),
  toggle: ({ id }) => attempt(() => actions.toggleCoupon(id)),
  kyc: ({ id }) => attempt(() => actions.resolveKyc(id, true), 'Expediente aprobado.'),
  kycNo: ({ id }) => openDialog('¿Rechazar el expediente?', h`<p>La persona no podrá operar y recibirá un aviso.</p><div class="actions"><button class="btn danger">Rechazar expediente</button><button type="button" class="btn alt" data-close>Volver</button></div>`, () => attempt(() => actions.resolveKyc(id, false), 'Expediente rechazado.').ok),
  case: ({ id }) => openDialog(`Resolver ${id}`, h`<div><label for="cn">Sustento</label><textarea id="cn" name="note"></textarea></div><p class="muted small">Demo: no se envía nada a la UIF.</p><div class="actions"><button class="btn" name="st" value="Cerrado sin ROS">Cerrar sin ROS</button><button class="btn danger" name="st" value="ROS preparado">Preparar ROS</button></div>`, (f) => attempt(() => actions.resolveCase(id, f.get('st'), f.get('note')), 'Caso resuelto.').ok),
});
main.addEventListener('change', (e) => { if (e.target.id === 'role') actions.setOpRole(e.target.value); });
mountShell({ active: 'backoffice.html', area: 'interno' });
render();
subscribe(render);
addEventListener('hashchange', render);
