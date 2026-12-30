// Logos de bancos ficticios, dibujados para esta demo.
const mark = (bg, art) => `<svg class="bank-mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="${bg}"/>${art}</svg>`;
const line = (d, w = 2.5, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const BANK_LOGOS = {
  CUM: mark('#c2410c', '<path d="M4 24 13 9l5 8 3-4 7 11z" fill="#fff"/><path d="m13 9 3 5-3 2-3-2z" fill="#fdba74"/>'),
  LIT: mark('#0f766e', line('M5 12c4-4 7 4 11 0s7 4 11 0M5 18c4-4 7 4 11 0s7 4 11 0M5 24c4-4 7 4 11 0s7 4 11 0')),
  ALG: mark('#3f6212', '<circle cx="11" cy="13" r="5" fill="#fff"/><circle cx="21" cy="13" r="5" fill="#fff"/><circle cx="16" cy="9" r="5" fill="#d9f99d"/><path d="M14.5 14h3v12h-3z" fill="#fff"/>'),
  MIR: mark('#6d28d9', line('M4 16c6-9 18-9 24 0-6 9-18 9-24 0z') + '<circle cx="16" cy="16" r="4" fill="#fde68a"/>'),
  NEV: mark('#0369a1', line('M16 5v22M6.500 10.500l19 11M25.500 10.500l-19 11')),
  VIC: mark('#9f1239', '<path d="M6 7h6l4 12 4-12h6l-7 18h-6z" fill="#fff"/>'),
  FAR: mark('#1f2937', '<path d="M13 12h6l2 14H11z" fill="#fff"/><path d="M13 6h6v4h-6z" fill="#fbbf24"/><path d="M11 8 4 5v6zM21 8l7-3v6z" fill="#fbbf24"/>'),
  TOT: mark('#a16207', line('M9 26V11M16 26V6M23 26V11M5 26h22', 3)),
  OTR: mark('#64748b', line('M6 13 16 7l10 6zM9 14v8M16 14v8M23 14v8M6 25h20', 2)),
};
