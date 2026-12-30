import { getState, subscribe, actions, openNow } from './store.js';
import { h, put, raw, attempt, rate, $ } from './ui.js';

export function mountDemoBar() {
  const el = Object.assign(document.createElement('details'), { className: 'demo' });
  document.body.append(el);
  put(el, h`<summary><b>Demo<span class="demo-long">: controles</span></b><span id="demo-status"></span></summary><div class="demo-body"></div>`);
  const pressed = (on) => raw(`aria-pressed="${on}"`);
  const paint = () => {
    const s = getState();
    const focused = document.activeElement?.closest('.demo-body') ? document.activeElement.dataset.k : null;
    $('#demo-status').textContent = `Referencia ${rate(s.mid)}${s.paused ? ' · Cotizaciones en pausa' : ''}${openNow() ? '' : ' · Fuera de horario'}`;
    put($('.demo-body', el), h`
      <fieldset><legend>Ver como</legend><div class="row">
        <button class="btn sm" data-k="client">Cliente</button><button class="btn sm" data-k="staff">Back-office</button></div></fieldset>
      <fieldset><legend>Adelantar reloj</legend><div class="row">
        <button class="btn sm" data-k="t14">14 min</button><button class="btn sm" data-k="t16">16 min</button><button class="btn sm" data-k="t26">26 min</button></div></fieldset>
      <fieldset><legend>Mover el mercado</legend><div class="row">
        <button class="btn sm" data-k="up">+0.3 %</button><button class="btn sm" data-k="down">−0.3 %</button><button class="btn sm" data-k="shock">+2 % (pausa)</button></div></fieldset>
      <fieldset><legend>Horario</legend><div class="row">
        <button class="btn sm" data-k="open" ${pressed(s.schedule === 'open')}>Abierto</button><button class="btn sm" data-k="closed" ${pressed(s.schedule === 'closed')}>Cerrado</button><button class="btn sm" data-k="auto" ${pressed(s.schedule === 'auto')}>Real</button></div></fieldset>
      <fieldset><legend>Datos</legend><button class="btn sm" data-k="reset">Reiniciar demo</button></fieldset>`);
    if (focused) $(`[data-k="${focused}"]`, el)?.focus();
  };
  const run = {
    client: () => { actions.signIn(); location.href = 'panel.html'; },
    staff: () => { location.href = 'backoffice.html'; },
    t14: () => attempt(() => actions.advance(14), 'El reloj avanzó 14 minutos.'),
    t16: () => attempt(() => actions.advance(16), 'El reloj avanzó 16 minutos.'),
    t26: () => attempt(() => actions.advance(26), 'El reloj avanzó 26 minutos.'),
    up: () => actions.moveRate(0.3), down: () => actions.moveRate(-0.3), shock: () => actions.moveRate(2),
    open: () => actions.setSchedule('open'), closed: () => actions.setSchedule('closed'), auto: () => actions.setSchedule('auto'),
    reset: () => { actions.reset(); try { sessionStorage.clear(); } catch { /* sin sesión */ } location.href = 'index.html'; },
  };
  el.addEventListener('click', (e) => run[e.target.dataset.k]?.());
  subscribe(paint);
  paint();
}
