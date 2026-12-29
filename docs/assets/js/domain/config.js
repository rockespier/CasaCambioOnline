// Supuestos de la demo. Se muestran como tales en guia.html.
export const PIP = 0.0001;
export const MIN = 60_000;
export const RESERVE_MS = 15 * MIN;
export const REQUOTE_MS = 10 * MIN;
export const SUPPORT_USD = 5000;
export const NEGOTIATE_USD = 3000;
export const KILL_PCT = 0.015;
export const FEE_FREE_USD = 1000;
export const FEES = { PEN: 5, USD: 2 };
export const INSTANT_LIMIT = { PEN: 30000, USD: 10000 };
export const TIERS = [
  { from: 0, pips: 0 },
  { from: 1000, pips: 20 },
  { from: 5000, pips: 45 },
  { from: 10000, pips: 70 },
];
export const COMPARATOR = [
  { name: 'Banco A', compra: 3.655, venta: 3.835 },
  { name: 'Banco B', compra: 3.668, venta: 3.821 },
];
export const BANKS = [
  { id: 'BCP', name: 'BCP', direct: true, scope: 'Nacional', sla: '15 a 30 min' },
  { id: 'IBK', name: 'Interbank', direct: true, scope: 'Nacional', sla: '15 a 30 min' },
  { id: 'BIF', name: 'BanBif', direct: true, scope: 'Solo Lima', sla: '30 a 60 min' },
  { id: 'PIC', name: 'Pichincha', direct: true, scope: 'Solo Lima', sla: '30 a 60 min' },
  { id: 'OTR', name: 'Otro banco', direct: false, scope: 'Interbancaria', sla: 'Inmediata: 1 h. Diferida: hasta 1 día hábil' },
];
