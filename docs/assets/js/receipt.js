import { h, money, rate, date } from './ui.js';
import { BRAND } from './brand.js';

export function downloadReceipt(op) {
  const kind = op.receipt.startsWith('F') ? 'Factura' : 'Boleta';
  const last = op.events.at(-1);
  const doc = h`<!doctype html><html lang="es"><meta charset="utf-8"><title>${op.receipt}</title><style>body{font:16px/1.5 system-ui;max-width:640px;margin:40px auto;padding:0 16px;color:#10272e}td{padding:8px 0;border-bottom:1px solid #d3dee0}td+td{text-align:right}table{width:100%;border-collapse:collapse}.w{border:2px solid #a32020;color:#a32020;padding:12px;font-weight:700}</style>
<p class="w">DOCUMENTO DE DEMOSTRACIÓN. SIN VALOR TRIBUTARIO.</p><h1>${kind} electrónica ${op.receipt}</h1><p>${BRAND.legal}<br>RUC ${BRAND.ruc}</p>
<table><tr><td>Cliente</td><td>${op.client}</td></tr><tr><td>Operación</td><td>${op.code}</td></tr><tr><td>Fecha</td><td>${date(last.at)}</td></tr><tr><td>Recibido</td><td>${money(op.quote.send)}</td></tr><tr><td>Tipo de cambio</td><td>${rate(op.quote.rate)}</td></tr><tr><td>Abonado</td><td>${money(op.quote.receive)}</td></tr></table></html>`;
  const url = URL.createObjectURL(new Blob([String(doc)], { type: 'text/html;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${op.receipt}-demo.html` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
