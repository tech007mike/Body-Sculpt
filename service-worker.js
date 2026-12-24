const CACHE='body-sculpt-shell-v2.0.0';
const SHELL=['./','./index.html','./app.html','./calculator-shell.html','./css/styles.css','./js/app.js','./js/model.js','./js/storage.js','./js/calculator.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('body-sculpt-shell-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  // Navigation prefers a complete cached shell when offline. Versioned shell
  // assets use the same precache to avoid mixed module revisions.
  if(event.request.mode==='navigate'){event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(event.request))||(await cache.match('./index.html'))||fetch(event.request)})());return}
  if(SHELL.some(path=>new URL(path,self.registration.scope).href===url.href))event.respondWith(caches.open(CACHE).then(async c=>(await c.match(event.request))||fetch(event.request)));
});
