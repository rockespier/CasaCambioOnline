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
// Bancos, logos y tasas ficticios. Ver la equivalencia prevista en guia.html.
export const BANKS = [
  { id: 'CUM', name: 'Banco Cumbre', direct: true, scope: 'Todo el Perú', sla: '15 min', compra: 3.655, venta: 3.835 },
  { id: 'LIT', name: 'Banco Litoral', direct: true, scope: 'Todo el Perú', sla: '15 min', compra: 3.668, venta: 3.821 },
  { id: 'ALG', name: 'Banco Algarrobo', direct: true, scope: 'Lima', sla: '30 min', compra: 3.661, venta: 3.829 },
  { id: 'MIR', name: 'Banco Mirador', direct: true, scope: 'Lima', sla: '30 min', compra: 3.672, venta: 3.818 },
  { id: 'NEV', name: 'Banco Nevado', direct: false, scope: 'Interbancaria', sla: '24 h', compra: 3.659, venta: 3.832 },
  { id: 'VIC', name: 'Banco Vicuña', direct: false, scope: 'Interbancaria', sla: '24 h', compra: 3.650, venta: 3.840 },
  { id: 'FAR', name: 'Banco Faro', direct: false, scope: 'Interbancaria', sla: '24 h', compra: 3.665, venta: 3.826 },
  { id: 'TOT', name: 'Caja Totora', direct: false, scope: 'Interbancaria', sla: '24 h', compra: 3.657, venta: 3.834 },
  { id: 'OTR', name: 'Otro banco', direct: false, scope: 'Interbancaria', sla: '24 h' },
];
/** Bancos con tasa publicada: base del comparador y del ahorro promedio. */
export const COMPARATOR = BANKS.filter((b) => b.compra);
