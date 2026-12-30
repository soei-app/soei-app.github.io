// Guarda solo las pantallas de la app. Nunca guarda datos ni respuestas del SOEI.
const V='soei-app-21',F=['./','index.html','app.css','app.js','manifest.webmanifest','icono-180.png','icono-192.png','icono-512.png','icono-mask-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(k=>k.startsWith('soei-app-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Aviso del celular (P7): el texto siempre es el mismo y vive aquí. Lo que traiga el envío no se muestra.
self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('SOEI',{body:'Tienes algo por revisar en el SOEI.',icon:'icono-192.png',tag:'soei',lang:'es'})));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>L.length?L[0].focus():self.clients.openWindow('./')))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{
    const g=await c.match(e.request,{ignoreSearch:true});
    const red=fetch(e.request).then(r=>{if(r.ok&&!r.redirected)c.put(e.request,r.clone());return r});
    if(g){e.waitUntil(red.catch(()=>{}));return g}
    return red;
  }));
});
