// Brise-cache : incrémenter à chaque modification
const CACHE_NAME='notes-cache-v2';
const FICHIERS=['./','index.html','app.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(FICHIERS.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(Promise.all([clients.claim(),
  caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('notes-')&&n!==CACHE_NAME).map(n=>caches.delete(n))))])));
self.addEventListener('fetch',e=>{const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const k=res.clone();caches.open(CACHE_NAME).then(c=>c.put(r,k))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true})));
});
