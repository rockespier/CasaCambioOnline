import { getState, subscribe } from './store.js';
import { online, onNet } from './net.js';
import { h, toast, openDialog } from './ui.js';

let promptEvent = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator;
export async function askNotifications() {
  const answer = await Notification.requestPermission();
  toast(answer === 'granted' ? 'Activaste los avisos en este dispositivo.' : 'No activaste los avisos. Puedes cambiarlo en los permisos del navegador.', answer !== 'granted');
  return answer;
}

async function install() {
  if (standalone()) return toast('Ya la tienes instalada.');
  if (promptEvent) {
    const e = promptEvent;
    promptEvent = null;
    e.prompt();
    if ((await e.userChoice).outcome === 'accepted') toast('Listo. Búscala en tu pantalla de inicio.');
    return undefined;
  }
  return openDialog('Instalar en este dispositivo', isIos()
    ? h`<ol class="stack"><li>Abre esta página en Safari.</li><li>Toca <strong>Compartir</strong>.</li><li>Elige <strong>Agregar a inicio</strong>.</li></ol>`
    : h`<p>Abre el menú de tu navegador y elige <strong>Instalar aplicación</strong> o <strong>Agregar a pantalla principal</strong>.</p><p class="muted small">En la computadora funciona en Chrome y Edge. Si ya la instalaste, ábrela desde tus aplicaciones.</p>`);
}

export function mountPwa() {
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { /* la web sigue funcionando sin instalación */ });
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEvent = e; });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-install]')) install(); });

  const bar = Object.assign(document.createElement('p'), { className: 'offline', textContent: 'Sin conexión. Puedes ver tus operaciones, pero no cotizar ni reservar.' });
  bar.setAttribute('role', 'status');
  const net = () => { if (online()) bar.remove(); else document.body.prepend(bar); };
  onNet(net);
  net();

  // Aviso del sistema solo si la página está en segundo plano; `tag` evita duplicados entre pestañas.
  let seen = new Set(getState().notifications.map((n) => n.id));
  subscribe((s) => {
    const fresh = s.notifications.filter((n) => !seen.has(n.id) && n.profileId === s.session.profileId && n.channels.includes('push'));
    seen = new Set(s.notifications.map((n) => n.id));
    if (!document.hidden || !fresh.length || !canNotify() || Notification.permission !== 'granted') return;
    navigator.serviceWorker.ready.then((r) => fresh.slice(0, 3).forEach((n) => r.showNotification(document.title.split('|').at(-1).trim(), { body: n.text, tag: n.id, icon: 'assets/img/icon-192.png', data: { url: 'panel.html#avisos' } })));
  });
}
