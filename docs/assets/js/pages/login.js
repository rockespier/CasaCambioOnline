import { mountShell, h, put, $, attempt } from '../ui.js';
import { getState, actions } from '../store.js';

const next = new URLSearchParams(location.search).get('next');
const target = ['operar.html', 'panel.html'].includes(next) ? next : 'panel.html';
const main = $('#main');

function enter() { actions.signIn(); location.href = target; }
function credentials() {
  put(main, h`<div class="narrow page stack"><h1>Ingresa a tu cuenta</h1>
    <p class="muted">Usa los datos de ejemplo. No escribas una contraseña real.</p>
    <form class="panel stack"><div><label for="mail">Correo</label><input id="mail" type="email" value="lucia@example.com" readonly></div>
    <div><label for="pass">Contraseña</label><input id="pass" type="password" value="demo-demo" readonly autocomplete="off"></div>
    <button class="btn block">Ingresar</button><button type="button" class="btn alt block" id="bio">Usar huella o rostro (simulado)</button></form>
    <p>¿Aún no tienes cuenta? <a href="registro.html">Crear cuenta</a></p></div>`);
  $('#bio').onclick = enter;
  $('form', main).onsubmit = (e) => { e.preventDefault(); if (getState().session.twoFactor) code(); else enter(); };
}
function code() {
  put(main, h`<div class="narrow page stack"><h1>Verifica que eres tú</h1><p class="muted">Escribe el código de tu app de autenticación. En la demo es <strong>123456</strong>.</p>
    <form class="panel stack" novalidate><div><label for="otp">Código de 6 dígitos</label><input id="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>
    <button class="btn block">Verificar</button></form></div>`);
  $('#otp').focus();
  $('form', main).onsubmit = (e) => {
    e.preventDefault();
    if (attempt(() => { if ($('#otp').value !== '123456') throw new Error('El código no coincide. Usa 123456.'); }).ok) enter();
  };
}
mountShell({ active: 'login.html' });
credentials();
