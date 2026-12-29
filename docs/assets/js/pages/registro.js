import { mountShell, h, put, raw, $, attempt, fileName } from '../ui.js';
import { actions } from '../store.js';

const main = $('#main');
const STEPS = {
  persona: ['Datos', 'Documento', 'Rostro', 'Declaraciones'],
  empresa: ['Empresa', 'Documentos', 'Representante', 'Declaraciones'],
};
let kind = null;
let step = 0;
let face = false;
let d = {};
const DOCS = ['DNI', 'CE', 'Pasaporte', 'PTP'];
const opts = (list, sel) => list.map((o) => h`<option${o === sel && raw(' selected')}>${o}</option>`);
const field = (id, label, extra = '', hint) => h`<div><label for="${id}">${label}</label><input id="${id}" name="${id}" value="${d[id] ?? ''}" ${raw(extra)}>${hint && h`<p class="hint">${hint}</p>`}</div>`;
const upload = (id, label) => h`<div><label for="${id}">${label}</label><input type="file" id="${id}" name="${id}" accept="image/*,.pdf">${d[id] && h`<p class="hint">Listo: ${d[id]}</p>`}</div>`;
const scan = () => h`<div class="scan${face ? ' ok' : ''}" role="status">${face ? 'Rostro verificado con prueba de vida' : 'Aquí se vería la cámara'}</div><button type="button" class="btn alt block" data-face>${face ? 'Repetir verificación' : 'Simular verificación de rostro'}</button><p class="hint">La demo no usa tu cámara.</p>`;

const VIEWS = {
  persona: [
    () => h`<div class="grid2"><div><label for="docType">Tipo de documento</label><select id="docType" name="docType">${opts(DOCS, d.docType)}</select></div>${field('doc', 'Número de documento', 'maxlength="12"', 'Prueba 00000000 para ver un duplicado.')}</div>${field('name', 'Nombres y apellidos')}${field('mail', 'Correo', 'type="email"')}${field('phone', 'Celular', 'inputmode="tel"')}`,
    () => h`<p>Sube ambas caras del documento. La demo solo guarda el nombre del archivo.</p>${upload('front', 'Anverso')}${upload('back', 'Reverso')}`,
    scan,
    () => h`<fieldset style="border:0;padding:0;margin:0"><legend class="label">¿Eres o has sido una persona expuesta políticamente (PEP), o familiar directo de una?</legend>
      <label class="check"><input type="radio" name="pep" value="no"${d.pep === 'no' && raw(' checked')}>No</label><label class="check"><input type="radio" name="pep" value="si"${d.pep === 'si' && raw(' checked')}>Sí</label></fieldset>
      <div><label for="source">Origen principal de tus fondos</label><select id="source" name="source">${opts(['Trabajo dependiente', 'Trabajo independiente', 'Negocio propio', 'Ahorros', 'Venta de bienes'], d.source)}</select><p class="hint">Desde US$ 5,000 por operación te pediremos un documento de sustento.</p></div>${terms()}`,
  ],
  empresa: [
    () => h`${field('doc', 'RUC', 'inputmode="numeric" maxlength="11"', 'Prueba 20999999999 para ver un RUC no habido.')}${field('name', 'Razón social')}${field('activity', 'Actividad económica')}`,
    () => h`${upload('front', 'Ficha RUC')}${upload('back', 'Vigencia de poder')}${field('powerDate', 'Fecha de emisión de la vigencia', 'type="date"', 'Con más de 90 días pasa a revisión.')}`,
    () => h`<div class="grid2">${field('rep', 'Representante legal')}${field('repDoc', 'Documento del representante')}</div>${field('owners', 'Accionistas con más de 25 %', '', 'Nombre y porcentaje, separados por comas.')}${scan()}`,
    () => h`<fieldset style="border:0;padding:0;margin:0"><legend class="label">¿El representante o algún accionista es PEP?</legend>
      <label class="check"><input type="radio" name="pep" value="no"${d.pep === 'no' && raw(' checked')}>No</label><label class="check"><input type="radio" name="pep" value="si"${d.pep === 'si' && raw(' checked')}>Sí</label></fieldset>
      <div><label for="source">Origen de los fondos</label><select id="source" name="source">${opts(['Ventas locales', 'Exportaciones', 'Aporte de socios', 'Préstamo bancario'], d.source)}</select></div>${terms()}`,
  ],
};
const terms = () => h`<label class="check"><input type="checkbox" name="terms"${d.terms && raw(' checked')}><span>Acepto los términos y el tratamiento de mis datos personales.</span></label>`;

const SAMPLE = {
  persona: { docType: 'DNI', doc: '12345678', name: 'Andrea Prueba Flores', mail: 'andrea@example.com', phone: '900000000', front: 'dni-anverso.jpg', back: 'dni-reverso.jpg', pep: 'no', source: 'Ahorros', terms: true },
  empresa: { doc: '20123456789', name: 'Comercial Prueba S.A.C.', activity: 'Venta al por mayor', front: 'ficha-ruc.pdf', back: 'vigencia.pdf', powerDate: new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10), rep: 'Andrea Prueba Flores', repDoc: '12345678', owners: 'Andrea Prueba 60 %, Luis Prueba 40 %', pep: 'no', source: 'Ventas locales', terms: true },
};
const CHECK = {
  persona: [
    () => { if (!d.doc || !d.name?.trim() || !d.mail || !d.phone) return 'Completa todos los datos.'; if (d.docType === 'DNI' && !/^\d{8}$/.test(d.doc)) return 'El DNI debe tener 8 dígitos.'; if (d.doc === '00000000') return 'Ya existe una cuenta con este documento. Ingresa o recupera tu acceso.'; },
    () => (!d.front || !d.back) && 'Sube el anverso y el reverso.',
    () => !face && 'Verifica tu rostro para continuar.',
    () => (!d.pep && 'Responde la declaración PEP.') || (!d.terms && 'Acepta los términos para crear la cuenta.'),
  ],
  empresa: [
    () => (!/^20\d{9}$/.test(d.doc ?? '') && 'El RUC debe tener 11 dígitos y empezar con 20.') || ((!d.name?.trim() || !d.activity) && 'Completa todos los datos.'),
    () => (!d.front || !d.back || !d.powerDate) && 'Sube ambos documentos e indica la fecha.',
    () => ((!d.rep || !d.repDoc || !d.owners) && 'Completa los datos del representante y los accionistas.') || (!face && 'Verifica el rostro del representante.'),
    () => (!d.pep && 'Responde la declaración PEP.') || (!d.terms && 'Acepta los términos para crear la cuenta.'),
  ],
};

function start() {
  put(main, h`<div class="narrow page stack"><h1>¿Quién va a cambiar?</h1><p class="muted">Con un mismo usuario puedes tener un perfil personal y uno de empresa.</p>
    <div class="panel stack"><h2>Persona</h2><p>DNI, CE, pasaporte o PTP y una verificación de rostro.</p><button class="btn" data-kind="persona">Crear perfil personal</button></div>
    <div class="panel stack"><h2>Empresa</h2><p>RUC activo y habido, ficha RUC, vigencia de poder y accionistas.</p><button class="btn alt" data-kind="empresa">Crear perfil de empresa</button></div>
    <p>¿Ya tienes cuenta? <a href="login.html">Ingresar</a></p></div>`);
}
function render() {
  const names = STEPS[kind];
  put(main, h`<div class="narrow page"><h1 tabindex="-1">${kind === 'persona' ? 'Tu perfil personal' : 'Perfil de empresa'}</h1>
    <ol class="progress">${names.map((n, i) => h`<li class="${i < step ? 'done' : ''}"${i === step && raw(' aria-current="step"')}>${n}</li>`)}</ol>
    <form class="panel stack" novalidate><p class="callout">No escribas datos reales. <button type="button" class="btn text sm" data-fill>Completar con datos ficticios</button></p>
    ${VIEWS[kind][step]()}<p class="error" role="alert" id="err"></p>
    <div class="actions"><button class="btn">${step === 3 ? 'Crear perfil' : 'Continuar'}</button><button type="button" class="btn alt" data-back>Volver</button></div></form></div>`);
}
function collect() {
  for (const el of $('form', main).elements) {
    if (!el.name) continue;
    if (el.type === 'file') d[el.name] = fileName(el) || d[el.name];
    else if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; } else if (el.type === 'checkbox') d[el.name] = el.checked;
    else d[el.name] = el.value.trim();
  }
}
function finish() {
  const old = kind === 'empresa' && Date.now() - Date.parse(d.powerDate) > 90 * 864e5;
  const issue = kind === 'empresa' && d.doc === '20999999999' ? 'RUC no habido' : old ? 'Vigencia de poder con más de 90 días' : '';
  const doc = `${kind === 'empresa' ? 'RUC' : d.docType} ·····${d.doc.slice(-3)}`;
  const r = attempt(() => actions.register({ kind, name: d.name, doc, pep: d.pep === 'si', issue }));
  if (!r.ok) return;
  const active = r.value === 'activo';
  put(main, h`<div class="narrow page stack"><h1 tabindex="-1">${active ? 'Tu perfil está activo' : 'Estamos revisando tu perfil'}</h1>
    <p>${active ? 'Ya puedes cambiar. Usa el cupón BIENVENIDA en tu primera operación y mejora tu tasa en 60 pips.' : 'Cumplimiento revisará tus datos y te avisará. Mientras tanto puedes ver las tasas y guardar tus cuentas.'}</p>
    <div class="actions">${active ? h`<a class="btn" href="operar.html">Hacer mi primer cambio</a>` : h`<a class="btn" href="panel.html">Ir a mi panel</a>`}</div>
    ${!active && h`<p class="callout">Para seguir la demo, abre el <a href="backoffice.html#expedientes">back-office con el rol Cumplimiento</a> y aprueba el expediente.</p>`}</div>`);
  $('h1', main).focus();
}
main.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.kind) { kind = b.dataset.kind; step = 0; d = {}; face = false; render(); }
  if ('fill' in b.dataset) { d = { ...d, ...SAMPLE[kind] }; render(); }
  if ('face' in b.dataset) { collect(); face = true; render(); $('[data-face]').focus(); }
  if ('back' in b.dataset) { collect(); if (step) { step--; render(); } else start(); }
});
main.addEventListener('submit', (e) => {
  e.preventDefault();
  collect();
  const problem = CHECK[kind][step]();
  if (problem) { $('#err').textContent = problem; return; }
  if (step === 3) finish(); else { step++; render(); $('h1', main).focus(); }
});
mountShell({ active: 'registro.html' });
start();
