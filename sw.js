/* Thangam Dental Clinic service worker: network first, cache only when offline.
   Change the version number if you want to clear old cached files. */
const CACHE="thangam-v1";
/* "/" is index.html (Cloudflare Pages redirects /index.html to /) */
const FILES=["/","/logo.png","/icon-192.png","/icon-512.png","/manifest.webmanifest"];

self.addEventListener("install",e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(FILES.map(f=>c.add(new Request(f,{cache:"reload"}))))));
});

self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys()
    .then(k=>Promise.all(k.filter(n=>n.startsWith("thangam-")&&n!==CACHE).map(n=>caches.delete(n))))
    .then(()=>self.clients.claim()));
});

self.addEventListener("fetch",e=>{
  const req=e.request, url=new URL(req.url);
  /* Leave POSTs, forms, Tally, Maps and other websites completely alone */
  if(req.method!=="GET"||url.origin!==location.origin||req.headers.has("range"))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const res=await fetch(req,{cache:"no-cache"});
      if(res.status===200&&!res.redirected&&!url.search)e.waitUntil(cache.put(req,res.clone()));
      return res;
    }catch(err){
      return (await cache.match(req,{ignoreSearch:true}))
        || (req.mode==="navigate"&&await cache.match("/"))
        || Response.error();
    }
  })());
});
