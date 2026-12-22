// Service worker do finanças. — guarda o app para abrir sem internet.
// A versão muda a cada atualização do app, o que renova o cache.
const CACHE = 'financeiro-geral-3561770f48';
const PREFIX = 'financeiro-geral-';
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
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Guarda uma cópia de tudo que o app baixar do próprio site (para abrir sem internet depois)
function guardar(req, res) {
  if (res && res.ok && res.type === 'basic') {
    const copia = res.clone();
    caches.open(CACHE).then(c => c.put(req, copia)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const base = new URL(self.registration.scope).pathname;
  const rel = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : null;
  if (rel === null) return;
  // Arquivos que mudam sempre (novidades): rede, e sem internet o app segue sem eles
  if (url.pathname.endsWith('.json') && !url.pathname.endsWith('manifest.webmanifest')) return;
  // Página: tenta a rede (pega atualizações), mas se demorar mais de 3 s ou estiver sem
  // internet, abre a cópia guardada na hora.
  if (req.mode === 'navigate') {
    if (rel !== '' && rel !== 'index.html') return; // outras páginas (apresentação etc.) seguem normais
    e.respondWith(new Promise(resolve => {
      let pronto = false;
      const doCache = () => caches.open(CACHE).then(c => c.match('./index.html')).then(r => { if (r && !pronto) { pronto = true; resolve(r); } });
      const t = setTimeout(doCache, 3000);
      fetch(req).then(r => { clearTimeout(t); if (!pronto) { pronto = true; resolve(guardar('./index.html', r)); } })
        .catch(() => { clearTimeout(t); doCache().then(() => { if (!pronto) { pronto = true; resolve(Response.error()); } }); });
    }));
    return;
  }
  // Só os arquivos do próprio app (vídeos e páginas de fora ficam de fora)
  if (!/^(js|icons|fonts)\//.test(rel) && rel !== 'manifest.webmanifest') return;
  // Demais arquivos: cópia guardada primeiro (ignorando o "?v=" da versão), senão a rede
  e.respondWith(
    caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }))
      .then(r => r || fetch(req).then(res => guardar(req, res)))
  );
});
