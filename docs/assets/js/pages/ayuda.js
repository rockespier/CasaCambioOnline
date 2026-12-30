import { mountShell, h, put, $, attempt, date } from '../ui.js';
import { getState, subscribe, actions, openNow } from '../store.js';
import { BRAND } from '../brand.js';

const FAQ = [
  ['¿Cuánto demora el abono?', 'Entre 15 y 30 minutos en los bancos con transferencia directa, y hasta 24 horas en los demás. Fuera de horario, la operación queda en cola hasta que abramos.'],
  ['¿Qué pasa si vence mi reserva?', 'Tienes 10 minutos para aceptar la tasa actual. Si no respondes, anulamos la operación.'],
  ['¿Quién paga la comisión interbancaria?', 'Nosotros, desde US$ 1,000. Por debajo de ese monto la cobra tu banco.'],
  ['¿Puedo juntar un cupón con la tasa preferencial?', 'No. Aplicamos el beneficio que más te conviene.'],
  ['¿Puedo transferir desde la cuenta de otra persona?', 'No. La cuenta de origen debe estar a tu nombre o al de tu empresa.'],
  ['¿Cuándo debo sustentar mis fondos?', 'Desde US$ 5,000 por operación. También podemos pedirlo en una revisión.'],
];
const BOT = [[/demor|abono|cu[aá]ndo|tiempo/i, FAQ[0][1]], [/venc|reserva/i, FAQ[1][1]], [/comisi/i, FAQ[2][1]], [/cup[oó]n/i, FAQ[3][1]], [/sustent|origen|fondos/i, FAQ[5][1]]];
const main = $('#main');
put(main, h`<div class="wrap page stack-lg"><h1>¿En qué te ayudamos?</h1><div class="split"><div>
  <h2>Preguntas frecuentes</h2>${FAQ.map(([q, a]) => h`<details class="faq"><summary>${q}</summary><p>${a}</p></details>`)}</div>
  <section class="panel stack" id="chat"><h2>Chat</h2><p class="small muted" id="hours"></p><div class="chat" id="log" role="log" aria-live="polite" tabindex="0" aria-label="Conversación"><p>Hola, soy el asistente de la demo. Pregúntame por el abono, la reserva o las comisiones.</p></div>
  <form id="ask" class="row" style="flex-wrap:nowrap"><input name="m" aria-label="Mensaje" autocomplete="off" placeholder="Escribe tu mensaje"><button class="btn">Enviar</button></form>
  <p class="small">También por WhatsApp ${BRAND.phone} o ${BRAND.email} (datos ficticios).</p></section></div>
  <section class="cols" id="reclamos"><div class="stack"><h2>Libro de reclamaciones</h2><p>Un reclamo es por el servicio contratado. Una queja es por la atención.</p><p class="muted small">El plazo legal de respuesta lo debe confirmar el área legal.</p><div id="claims"></div></div>
  <form class="panel stack" id="claim" novalidate><p class="callout">No escribas datos reales.</p><div class="grid2"><div><label for="cn">Nombre</label><input id="cn" name="name"></div><div><label for="ct">Tipo</label><select id="ct" name="type"><option>Reclamo</option><option>Queja</option></select></div></div><div><label for="co">Operación (opcional)</label><input id="co" name="op"></div><div><label for="cx">Detalle</label><textarea id="cx" name="detail"></textarea></div><div><label for="cr">¿Qué solución pides?</label><input id="cr" name="ask"></div><button class="btn">Registrar</button></form></section></div>`);

$('#ask').onsubmit = (e) => {
  e.preventDefault();
  const text = e.target.m.value.trim();
  if (!text) return;
  const say = (t, c = '') => $('#log').append(Object.assign(document.createElement('p'), { textContent: t, className: c }));
  say(text, 'me');
  say(BOT.find(([re]) => re.test(text))?.[1] ?? (openNow() ? 'Te paso con una persona del equipo (simulado). Cuéntanos el código de tu operación.' : 'Estamos fuera de horario. Dejamos tu mensaje registrado (simulado).'));
  e.target.reset();
  $('#log').scrollTop = 1e6;
};
$('#claim').onsubmit = (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const r = attempt(() => { if (!f.name.trim() || !f.detail.trim() || !f.ask.trim()) throw new Error('Completa tu nombre, el detalle y la solución que pides.'); return actions.addClaim(f); }, 'Registramos tu hoja de reclamación.');
  if (r.ok) e.target.reset();
};
const paint = () => {
  $('#hours').textContent = openNow() ? 'Atendemos ahora.' : 'Fuera de horario: responderemos al abrir.';
  put($('#claims'), h`<ul class="list">${getState().claims.map((c) => h`<li><div><strong class="num">${c.code}</strong> · ${c.type}<br><span class="muted small">${date(c.at)}</span></div><span class="tag info">Registrado</span></li>`)}</ul>`);
};
mountShell({ active: 'ayuda.html' });
subscribe(paint);
paint();
if (location.hash) $(location.hash === '#chat' ? '#chat' : '#reclamos').scrollIntoView();
