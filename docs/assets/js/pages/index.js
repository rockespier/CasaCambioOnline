import { mountShell, h, put, $, num, rate, date, now } from '../ui.js';
import { getState, subscribe, openNow } from '../store.js';
import { mountQuoter } from '../quoter.js';
import { publicRates, quote, rate4 } from '../domain/quote.js';
import { TIERS, COMPARATOR, BANKS, PIP } from '../domain/config.js';
import { BRAND } from '../brand.js';

put($('#main'), h`
  <section class="hero"><div class="wrap">
    <div>
      <h1>Cambia dólares sin salir de tu banco</h1>
      <p>Reserva tu tasa por 15 minutos, transfiere desde tu cuenta y recibe el abono en otra cuenta tuya.</p>
      <dl class="hero-rates"><div><dt>Compramos a</dt><dd class="num" id="compra"></dd></div><div><dt>Vendemos a</dt><dd class="num" id="venta"></dd></div></dl>
      <p class="small" id="when"></p>
    </div>
    <div class="quoter" id="q"></div>
  </div></section>
  <section class="section"><div class="wrap">
    <h2>Compara antes de cambiar</h2>
    <p class="muted prose">Lo que recibes al vender US$ 1,000 y lo que pagas al comprarlos. Incluye nuestra mejora para ese monto. Tasas de bancos de ejemplo.</p>
    <div class="body panel table"><table class="cards"><thead><tr><th>Entidad</th><th class="right">Compra</th><th class="right">Venta</th><th class="right">Vendes US$ 1,000</th><th class="right">Compras US$ 1,000</th></tr></thead><tbody id="cmp"></tbody></table></div>
  </div></section>
  <section class="section"><div class="wrap">
    <h2>A mayor monto, mejor tasa</h2>
    <p class="muted prose">La mejora se aplica sola. Si además tienes un cupón, usamos el beneficio más alto.</p>
    <ol class="steps" id="tiers"></ol>
    <p style="margin-top:16px">¿Más de US$ 3,000? Puedes <a href="operar.html">negociar la tasa por chat</a> al cotizar.</p>
  </div></section>
  <section class="section"><div class="wrap cols">
    <div><h2>Horario de atención</h2>
      <dl class="facts" style="margin-top:24px"><dt>Lunes a viernes</dt><dd>9:00 a 19:00</dd><dt>Sábado</dt><dd>9:00 a 13:00</dd><dt>Domingo</dt><dd>Cerrado</dd></dl>
      <p class="callout" id="open" style="margin-top:16px"></p></div>
    <div><h2>Tiempo de abono por banco</h2>
      <div class="table" style="margin-top:16px"><table class="cards"><thead><tr><th>Banco</th><th>Cobertura</th><th>Tiempo desde la validación</th></tr></thead><tbody>
      ${BANKS.map((b) => h`<tr><td data-l="Banco"><strong>${b.name}</strong></td><td data-l="Cobertura">${b.scope}</td><td data-l="Tiempo">${b.sla}</td></tr>`)}</tbody></table></div></div>
  </div></section>`);

function paint() {
  const s = getState();
  const r = publicRates(s.mid, s.spreadPips);
  $('#compra').textContent = rate(r.compra);
  $('#venta').textContent = rate(r.venta);
  $('#when').textContent = `Tasas actualizadas: ${date(now())}`;
  const at = (side) => quote({ side, amount: 1000, currency: 'USD', mid: s.mid, spreadPips: s.spreadPips }).rate;
  const rows = [{ name: BRAND.name, compra: at('sell'), venta: at('buy'), own: true }, ...COMPARATOR];
  put($('#cmp'), h`${rows.map((x) => h`<tr class="${x.own ? 'best' : ''}"><td data-l="Entidad">${x.name}</td><td data-l="Compra" class="right num">${rate(x.compra)}</td><td data-l="Venta" class="right num">${rate(x.venta)}</td><td data-l="Vendes US$ 1,000" class="right num">S/ ${num(x.compra * 1000)}</td><td data-l="Compras US$ 1,000" class="right num">S/ ${num(x.venta * 1000)}</td></tr>`)}`);
  put($('#tiers'), h`${TIERS.map((t) => h`<li><strong>${t.from ? `Desde US$ ${num(t.from, 0)}` : 'Hasta US$ 999'}</strong><span class="num">Compra ${rate(rate4(r.compra + t.pips * PIP))}</span><br><span class="num">Venta ${rate(rate4(r.venta - t.pips * PIP))}</span><br><span class="small muted">${t.pips ? `${t.pips} pips de mejora` : 'Tasa pública'}</span></li>`)}`);
  $('#open').textContent = openNow() ? 'Ahora estamos atendiendo.' : 'Ahora estamos fuera de horario. Puedes registrar tu operación y quedará en cola.';
}
mountShell({ active: 'index.html' });
mountQuoter($('#q'), { cta: 'Cambiar con esta tasa' });
subscribe(paint);
paint();
