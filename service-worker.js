const CACHE='gestionale-v8';
const FILES=['./index.html','./style.css','./app.js','./manifest.json','./assets/icon.svg','./assets/icon-v8-192.png','./assets/icon-v8-512.png','./assets/icon-v8-mask-192.png','./assets/icon-v8-mask-512.png'];
const URLS=new Set(FILES.map(x=>new URL(x,self.location.href).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gestionale-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==self.location.origin)return;if(e.request.mode==='navigate'){if(!u.href.startsWith(self.registration.scope))return;e.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(r=>r||fetch(e.request)));return;}if(!URLS.has(u.href))return;e.respondWith(caches.open(CACHE).then(c=>c.match(e.request).then(r=>r||fetch(e.request))))});
