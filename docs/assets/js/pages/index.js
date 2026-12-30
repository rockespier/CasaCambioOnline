import { mountShell, h, raw, put, $, num, rate, money, bankName } from '../ui.js';
import { getState, subscribe, openNow, currentQuote } from '../store.js';
import { mountQuoter, loadDraft } from '../quoter.js';
import { publicRates, quote, rate4, savingsVs } from '../domain/quote.js';
import { TIERS, COMPARATOR, BANKS, PIP } from '../domain/config.js';
import { BRAND } from '../brand.js';
import { ICON } from '../icons.js';

const T = BRAND.trust;
const GROUPS = [
  ['15 min', 'Transferencia directa', 'Todo el Perú'],
  ['30 min', 'Transferencia directa', 'Solo Lima'],
  ['24 h', 'Transferencia interbancaria', 'Cualquier otro banco, como máximo'],
];
const trust = (icon, title, text) => h`<li>${raw(ICON[icon])}<div><strong>${title}</strong><span>${text}</span></div></li>`;

put($('#main'), h`
  <section class="hero"><div class="wrap">
    <div class="hero-copy">
      <h1>Cambia dólares con seguridad y respaldo</h1>
      <p>Reserva tu tasa por 15 minutos, transfiere desde tu banco y recibe en tu cuenta.</p>
    </div>
    <div class="quoter" id="q"></div>
    <div class="trust"><ul>
      ${trust('file', T.registry, 'Casa de cambio registrada')}
      ${trust('years', T.years, 'cambiando dólares en el Perú')}
      ${trust('star', T.reviews, T.reviewCount)}
    </ul><p class="small">Registro, años, opiniones y certificación son datos de muestra.</p></div>
  </div></section>
  <section class="section"><div class="wrap">
    <h2>Cambia al instante con todos los bancos en Perú</h2>
    <p class="muted prose" id="bank-lead"></p>
    <div class="body bank-groups">${GROUPS.map(([sla, kind, scope]) => h`<section class="panel"><h3 class="sla">${sla}</h3><p><strong>${kind}</strong><br><span class="muted">${scope}</span></p>
      <ul class="list">${BANKS.filter((b) => b.sla === sla && b.compra).map((b) => h`<li>${bankName(b)}<span class="save num" data-save="${b.id}"></span></li>`)}</ul></section>`)}</div>
    <p class="muted small" style="margin-top:16px">Tiempo desde que validamos tu transferencia, en horario de atención. Bancos y tasas ficticios.</p>
  </div></section>
  <section class="section tint"><div class="wrap">
    <h2>Compara antes de cambiar</h2>
    <p class="muted prose">Lo que recibes al vender US$ 1,000 y lo que pagas al comprarlos. Incluye nuestra mejora para ese monto.</p>
    <div class="body panel table"><table class="cards"><thead><tr><th>Entidad</th><th class="right">Compra</th><th class="right">Venta</th><th class="right">Vendes US$ 1,000</th><th class="right">Compras US$ 1,000</th></tr></thead><tbody id="cmp"></tbody></table></div>
  </div></section>
  <section class="section"><div class="wrap">
    <h2>A mayor monto, mejor tasa</h2>
    <p class="muted prose">La mejora se aplica sola. Si además tienes un cupón, usamos el beneficio más alto.</p>
    <ol class="steps" id="tiers"></ol>
    <p style="margin-top:24px">¿Más de US$ 3,000? Puedes <a href="operar.html">negociar la tasa por chat</a> al cotizar.</p>
  </div></section>
  <section class="section tint"><div class="wrap halves">
    <div><h2>Horario de atención</h2>
      <dl class="facts" style="margin-top:24px"><dt>Lunes a viernes</dt><dd>9:00 a 19:00</dd><dt>Sábado</dt><dd>9:00 a 13:00</dd><dt>Domingo</dt><dd>Cerrado</dd></dl>
      <p class="callout" id="open" style="margin-top:24px"></p></div>
    <div id="instalar" class="install">${raw(ICON.phone)}<div><h2>Llévala en tu celular</h2>
      <p>Instálala desde el navegador, sin pasar por una tienda. Ábrela desde tu pantalla de inicio y revisa tus operaciones aunque no tengas señal.</p>
      <button class="btn alt" data-install>Instalar</button></div></div>
  </div></section>`);

function banks(q = currentQuote(loadDraft())) {
  // Sin un monto válido se muestra el ejemplo de US$ 1,000.
  const s = getState();
  const x = q.ok ? q : quote({ side: 'sell', amount: 1000, currency: 'USD', mid: s.mid, spreadPips: s.spreadPips });
  $('#bank-lead').textContent = `Lo que ahorras al ${x.side === 'sell' ? 'vender' : 'comprar'} ${money({ currency: 'USD', amount: x.usd })} con nosotros, frente a la tasa de cada banco.`;
  for (const b of COMPARATOR) $(`[data-save=${b.id}]`).textContent = money({ currency: 'PEN', amount: savingsVs(b, x) });
}
function paint() {
  const s = getState();
  const r = publicRates(s.mid, s.spreadPips);
  const at = (side) => quote({ side, amount: 1000, currency: 'USD', mid: s.mid, spreadPips: s.spreadPips }).rate;
  const rows = [{ name: BRAND.name, compra: at('sell'), venta: at('buy'), own: true }, ...COMPARATOR.filter((b) => b.direct)];
  put($('#cmp'), h`${rows.map((x) => h`<tr class="${x.own ? 'best' : ''}"><td data-l="Entidad">${x.own ? h`<span class="bank">${raw(BRAND.logo)}<span>${x.name}</span></span>` : bankName(x)}</td><td data-l="Compra" class="right num">${rate(x.compra)}</td><td data-l="Venta" class="right num">${rate(x.venta)}</td><td data-l="Vendes US$ 1,000" class="right num">S/ ${num(x.compra * 1000)}</td><td data-l="Compras US$ 1,000" class="right num">S/ ${num(x.venta * 1000)}</td></tr>`)}`);
  put($('#tiers'), h`${TIERS.map((t) => h`<li><strong>${t.from ? `Desde US$ ${num(t.from, 0)}` : 'Hasta US$ 999'}</strong><span class="num">Compra ${rate(rate4(r.compra + t.pips * PIP))}</span><br><span class="num">Venta ${rate(rate4(r.venta - t.pips * PIP))}</span><br><span class="small muted">${t.pips ? `${t.pips} pips de mejora` : 'Tasa pública'}</span></li>`)}`);
  $('#open').textContent = openNow() ? 'Ahora estamos atendiendo.' : 'Ahora estamos fuera de horario. Puedes registrar tu operación y quedará en cola.';
  banks();
}
mountShell({ active: 'index.html' });
mountQuoter($('#q'), { cta: 'Cambiar con esta tasa', seal: true, onChange: (_, q) => banks(q) });
subscribe(paint);
paint();
if (location.hash === '#instalar') $('#instalar').scrollIntoView();
