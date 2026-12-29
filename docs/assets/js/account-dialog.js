import { h, openDialog, attempt } from './ui.js';
import { actions } from './store.js';
import { BANKS } from './domain/config.js';

export function accountDialog(currency, onDone = () => {}) {
  openDialog('Agregar cuenta', h`
    <p class="muted">Debe estar a tu nombre. No uses datos reales.</p>
    <div><label for="ac-alias">Alias</label><input id="ac-alias" name="alias" maxlength="40" placeholder="Ahorros"></div>
    <div class="grid2"><div><label for="ac-bank">Banco</label><select id="ac-bank" name="bankId">${BANKS.map((b) => h`<option value="${b.id}">${b.name}</option>`)}</select></div>
    <div><label for="ac-cur">Moneda</label><select id="ac-cur" name="currency">${currency !== 'PEN' && h`<option value="USD">Dólares</option>`}${currency !== 'USD' && h`<option value="PEN">Soles</option>`}</select></div></div>
    <div><label for="ac-cci">CCI (20 dígitos)</label><input id="ac-cci" name="cci" inputmode="numeric" value="00219100000000001234"><p class="hint">Ejemplo ficticio. La demo guarda solo los 4 últimos dígitos.</p></div>
    <label class="check"><input type="checkbox" name="own"><span>Declaro que soy titular de esta cuenta.</span></label>
    <div class="actions"><button class="btn">Guardar cuenta</button></div>`, (f) => {
    const r = attempt(() => {
      if (!f.get('own')) throw new Error('Confirma que eres titular de la cuenta.');
      return actions.addAccount(Object.fromEntries(f));
    }, 'Cuenta guardada.');
    if (r.ok) onDone(r.value);
    return r.ok;
  });
}
