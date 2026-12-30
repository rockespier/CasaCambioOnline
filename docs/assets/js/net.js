// navigator.onLine no detecta un Wi-Fi sin internet: se confirma contra el servidor.
let up = globalThis.navigator?.onLine !== false;
const listeners = new Set();
const set = (v) => { if (v !== up) { up = v; listeners.forEach((fn) => fn(up)); } };
export const online = () => up;
export const onNet = (fn) => { listeners.add(fn); };
async function check() {
  if (!navigator.onLine) return set(false);
  // El service worker no intercepta HEAD, así que nunca responde la copia local.
  try { await fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000) }); return set(true); } catch { return set(false); }
}
if (typeof window !== 'undefined') {
  addEventListener('online', check);
  addEventListener('offline', () => set(false));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  // Más seguido mientras no hay conexión, para recuperarse pronto.
  const loop = async () => { if (!document.hidden) await check(); setTimeout(loop, up ? 20_000 : 4000); };
  loop();
}
