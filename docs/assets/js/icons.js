// Iconos de trazo de 24 px, un solo grosor.
const i = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  home: i('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  swap: i('<path d="M7 20V5M3.500 8.500 7 5l3.500 3.500M17 4v15M13.500 15.500 17 19l3.500-3.500"/>'),
  list: i('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  help: i('<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 16.800h.01"/>'),
  chat: i('<path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9.500h8M8 12.500h5"/>'),
  shield: i('<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path d="m9 11.800 2.200 2.200L15.200 10"/>'),
  file: i('<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>'),
  years: i('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'),
  star: i('<path d="m12 4 2.500 5.200 5.700.7-4.200 3.900 1.100 5.700L12 16.700l-5.100 2.800L8 13.800 3.800 9.900l5.700-.7z"/>'),
  phone: i('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>'),
};
export const FLAG = {
  USD: '<svg class="flag" viewBox="0 0 24 18" width="24" height="18" aria-hidden="true"><path fill="#fff" d="M0 0h24v18H0z"/><path d="M0 1.300h24M0 4h24M0 6.700h24M0 9.300h24M0 12h24M0 14.700h24M0 17.300h24" stroke="#b22234" stroke-width="1.400"/><path fill="#3c3b6e" d="M0 0h11v9.300H0z"/></svg>',
  PEN: '<svg class="flag" viewBox="0 0 24 18" width="24" height="18" aria-hidden="true"><path fill="#d91023" d="M0 0h24v18H0z"/><path fill="#fff" d="M8 0h8v18H8z"/></svg>',
};
