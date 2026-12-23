const prefix='repere-'+self.registration.scope+'-',cacheName=prefix+'27-one-more';
const assets=['./','./index.html','./theme.js','./mark.svg','./style.css','./config.js','./ui.js','./model.js','./cloud.js','./muscles.js','./fonts/barlow-condensed-latin-600-italic.woff2','./fonts/barlow-condensed-latin-700-italic.woff2','./fonts/barlow-condensed-latin-800-italic.woff2','./fonts/barlow-condensed-latin-700-normal.woff2','./workout.js','./keypad.js','./home.js','./report.js','./stats.js','./journal.js','./programs.js','./settings.js','./import.js','./share.js','./app.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.map(url=>new Request(url,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Pages and scripts come from the network first, so a new version shows at once; the cache serves offline.
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(cacheName).then(async c=>{
  try{
   const res=await fetch(e.request,{cache:'no-cache'});
   if(res.ok)c.put(e.request,res.clone());
   return res;
  }catch(err){
   return (await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'&&await c.match('./index.html'))||Response.error();
  }
 }));
});
