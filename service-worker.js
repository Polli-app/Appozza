// PhysioFlow V8 - correzione cache e aggiornamento WebAPK
const PREFIX = 'gestionale-v';
const CACHE = 'gestionale-v8-hotfix1';
const BASE = new URL('./', self.location.href);
const absolute = path => new URL(path, BASE).href;
const FILES = ['./index.html', './style.css', './app.js', './assets/icon.svg'];
const URLS = new Set(FILES.map(absolute));
const HOME = new Set([BASE.href, absolute('index.html')]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(path => new Request(absolute(path), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  const canonical = new URL(url.href);
  canonical.search = '';
  canonical.hash = '';

  // Manifesto e icone Android: mai restituire la Home al loro posto.
  // Lasciare la richiesta alla rete, senza utilizzare la cache del SW.
  if (canonical.href === absolute('manifest.json') ||
      (url.pathname.startsWith(new URL('assets/', BASE).pathname) && /\.(png|webp|ico)$/i.test(url.pathname))) {
    event.respondWith(fetch(request, {cache: 'no-cache'}));
    return;
  }

  // Solo i due URL della Home possono usare index.html come fallback offline.
  if (request.mode === 'navigate' && HOME.has(canonical.href)) {
    event.respondWith((async () => {
      try { return await fetch(request, {cache: 'no-cache'}); }
      catch (error) {
        const cached = await (await caches.open(CACHE)).match(absolute('index.html'));
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }

  // Nessun fallback HTML per altre navigazioni o risorse sconosciute.
  if (request.mode === 'navigate' || !URLS.has(url.href)) return;
  event.respondWith((async () => {
    const cached = await (await caches.open(CACHE)).match(request);
    return cached || fetch(request);
  })());
});
