import { mountShell, h, put, $ } from '../ui.js';

const F = [
  ['F01', 'Cotizador público', 'index.html', 'Cambia "envías" o "recibes" y compara con los bancos.'],
  ['F02', 'Registro con identidad', 'registro.html', 'Declara PEP para ver la revisión manual.'],
  ['F03', 'Perfiles persona y empresa', 'panel.html#perfil', 'Cambia de perfil en el menú superior.'],
  ['F04', 'Reserva de tasa por 15 minutos', 'operar.html', 'Reserva y adelanta el reloj 16 minutos.'],
  ['F05', 'Operación en 3 pasos', 'operar.html', 'Cotiza, adjunta la constancia y sigue el estado.'],
  ['F06', 'Cuentas bancarias', 'panel.html#cuentas', 'Agrega una cuenta con alias y CCI.'],
  ['F07', 'Bancos e interbancarias', 'operar.html', 'Elige la cuenta del Banco Nevado y vende más de US$ 10,000: se fracciona.'],
  ['F08', 'Horario y tiempos de abono', 'index.html', 'Cierra el horario en los controles y registra una operación.'],
  ['F09', 'Panel y comprobantes', 'panel.html', 'Abre una operación abonada y descarga la boleta.'],
  ['F10', 'Alertas de tasa', 'panel.html#alertas', 'Crea una alerta y mueve el mercado.'],
  ['F11', 'Cupones', 'operar.html', 'Aplica MARTES30 con US$ 500 y luego con US$ 5,000.'],
  ['F12', 'Tasa preferencial y negociación', 'operar.html', 'Cotiza más de US$ 3,000 y abre el chat.'],
  ['F13', 'Web app instalable (PWA)', 'index.html#instalar', 'Instálala, corta internet y revisa tu panel. Permite los avisos en Perfil.'],
  ['F14', 'Soporte y reclamaciones', 'ayuda.html', 'Usa el chat y registra un reclamo.'],
  ['F15', 'Seguridad', 'panel.html#perfil', 'Activa los dos pasos, sal y vuelve a ingresar.'],
  ['F16', 'Back-office', 'backoffice.html', 'Cambia de rol y comprueba qué puede hacer cada uno.'],
];
put($('#main'), h`<div class="wrap page stack-lg"><div class="stack"><h1>Guía de la demo</h1><p class="prose">Este prototipo sirve para confirmar el alcance del MVP. Todo ocurre en tu navegador: no hay servidor, no se envían datos y nadie más ve lo que registras.</p></div>
  <section class="stack"><h2>Recorrido de 10 minutos</h2><ol class="prose stack">
    <li><a href="index.html">Cotiza</a> US$ 1,000 y elige "Cambiar con esta tasa".</li><li>Ingresa con los datos de ejemplo y reserva la tasa.</li><li>Completa la constancia con datos de ejemplo y envíala.</li><li>Abre el <a href="backoffice.html">back-office</a>, revisa la operación y abónala.</li><li>Vuelve a <a href="panel.html">Mi panel</a> y descarga el comprobante.</li><li>Repite con US$ 5,000 y adelanta el reloj para ver el sustento y la recotización.</li><li>Sube el mercado 2 % y reactiva las tasas con el rol Tesorería.</li></ol></section>
  <section class="stack"><h2>Funcionalidades del MVP</h2><div class="panel table"><table class="cards"><thead><tr><th>ID</th><th>Funcionalidad</th><th>Cómo probarla</th></tr></thead><tbody>${F.map(([id, n, url, how]) => h`<tr><td data-l="ID" class="num">${id}</td><td data-l="Funcionalidad"><a href="${url}">${n}</a></td><td data-l="Prueba">${how}</td></tr>`)}</tbody></table></div></section>
  <section class="cols"><div class="stack"><h2>Supuestos por confirmar</h2><p>Son valores de ejemplo. Necesitamos tu decisión sobre cada uno.</p></div><dl class="facts panel"><dt>Spread por lado</dt><dd>190 pips</dd><dt>Mejora por monto</dt><dd>20, 45 y 70 pips</dd><dt>Ventana para recotizar</dt><dd>10 minutos</dd><dt>Sustento de fondos</dt><dd>Desde US$ 5,000</dd><dt>Negociación por chat</dt><dd>Más de US$ 3,000</dd><dt>Comisión interbancaria</dt><dd>La casa, desde US$ 1,000</dd><dt>Tope por inmediata</dt><dd>S/ 30,000 o US$ 10,000</dd><dt>Pausa automática</dt><dd>Variación mayor a 1.5 %</dd><dt>Horario</dt><dd>L–V 9 a 19 h, sábado 9 a 13 h</dd></dl></section>
  <section class="stack"><h2>Datos de muestra por reemplazar</h2><ul class="prose stack"><li><strong>Confianza:</strong> el registro SBS, los años, las opiniones y la certificación ISO/IEC 27001 son ejemplos. Solo deben publicarse los que puedas acreditar.</li><li><strong>Bancos:</strong> nombres, logos y tasas son ficticios. Cumbre y Litoral representan a BCP e Interbank; Algarrobo y Mirador, a BanBif y Pichincha en Lima; el resto llega por transferencia interbancaria.</li><li><strong>Avisos push:</strong> en la demo solo llegan con la web app abierta en segundo plano. El producto final necesita un servidor para enviarlos.</li></ul></section>
  <section class="stack"><h2>Fuera de este MVP</h2><p class="prose">Fase 2: abonos a terceros, tarjetas, puntos y referidos, multiusuario para empresas, API y widgets. Las apps nativas para iOS y Android también van después; este MVP es una web app instalable. No se incluyen billetera, custodia de saldos ni cripto.</p></section></div>`);
mountShell({ active: 'guia.html', area: 'interno' });
