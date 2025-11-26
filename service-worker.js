self.addEventListener('install', ev=>{
  ev.waitUntil(caches.open('gp-assets-v1').then(c=> c.addAll(['./','index.html','style.css','app.js','db.js','manifest.json'])));
  self.skipWaiting();
});
self.addEventListener('fetch', ev=>{
  ev.respondWith(caches.match(ev.request).then(r=> r || fetch(ev.request)));
});
