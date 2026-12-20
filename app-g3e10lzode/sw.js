try { importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) {}
// Service worker do finanças. — guarda o app para abrir sem internet.
// A versão muda a cada atualização do app, o que renova o cache.
const CACHE = 'financeiro-geral-cdabfbdecedfabbafaeedfceefa415eebd3c3';
const FILES = ['./', './index.html', './js/app.js', './manifest.webmanifest',
  './icons/icon-192-v7.png', './icons/icon-512-v7.png', './icons/maskable-512-v7.png',
  './icons/apple-touch-icon-v7.png', './icons/favicon-32-v7.png',
  './fonts/poppins-latin-300-normal.woff2', './fonts/poppins-latin-400-normal.woff2',
  './fonts/poppins-latin-500-normal.woff2', './fonts/poppins-latin-600-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    // apaga só as versões antigas deste app (o outro endereço tem o cache dele)
    .then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE.replace(/[0-9a-z]+$/, '')) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Página: tenta a rede primeiro (pega atualizações), cai no cache se estiver offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  // Demais arquivos: cache primeiro.
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
