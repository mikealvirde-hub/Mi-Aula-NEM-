const BASE = new URL('./', self.registration.scope);
const PREFIX = `mi-aula-nem-${encodeURIComponent(BASE.pathname)}-`;
const CACHE = `${PREFIX}v9`;
const SHELL = ['./', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './html2pdf.bundle.min.js'].map(path => new URL(path, BASE).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    await cache.addAll(SHELL);
    const html = await (await cache.match(BASE.href)).text();
    const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)]
      .map(match => new URL(match[1], BASE))
      .filter(url => url.origin === BASE.origin && url.pathname.startsWith(BASE.pathname) && !url.pathname.includes('/@vite/'))
      .map(url => url.href);
    await Promise.all(scripts.map(path => cache.add(path).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) caches.open(CACHE).then(cache => cache.put(BASE.href, response.clone()));
      return response;
    }).catch(() => caches.match(BASE.href)));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
});
