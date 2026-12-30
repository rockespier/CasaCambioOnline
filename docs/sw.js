// Red primero, copia local si no hay conexión. Sube CACHE al agregar o quitar archivos.
const CACHE = 'cambio-v2';
const JS = ['brand', 'store', 'ui', 'icons', 'bank-logos', 'pwa', 'net', 'demo-bar', 'quoter', 'account-dialog', 'receipt', 'domain/config', 'domain/quote', 'domain/operation', 'domain/rules'];
const PAGES = ['index', 'login', 'registro', 'operar', 'panel', 'ayuda', 'backoffice', 'guia'];
const FILES = [
  ...PAGES.map((p) => `${p}.html`), ...PAGES.map((p) => `assets/js/pages/${p}.js`), ...JS.map((f) => `assets/js/${f}.js`),
  'manifest.webmanifest', 'assets/css/styles.css', 'assets/fonts/hanken-grotesk.woff2', 'assets/icon.svg',
  'assets/img/hero.webp', 'assets/img/hero-sm.webp', 'assets/img/icon-192.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // El origen github.io se comparte con otros proyectos: solo se borran cachés propias.
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cambio-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok && res.type === 'basic') e.waitUntil(cache.put(url.origin + url.pathname, res.clone()));
      return res;
    } catch (err) {
      const hit = await cache.match(url.origin + url.pathname) ?? (e.request.mode === 'navigate' ? await cache.match('index.html') : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL(e.notification.data?.url ?? 'panel.html', registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window' }).then(async (list) => {
    const page = list.find((c) => c.url.startsWith(registration.scope) && !c.url.includes('backoffice'));
    if (!page) return clients.openWindow(target);
    await page.focus();
    return page.navigate(target);
  }));
});
