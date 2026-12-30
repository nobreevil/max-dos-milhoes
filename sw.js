const cacheName = 'max-studio-3523dd3b4637'
const files = ['./','./index.html','./manifest.webmanifest','./static/Manrope.ttf','./static/style.css','./static/app.js','./static/icons.js','./static/icon.jpg','./static/max.jpg','./icon180.png','./icon192.png','./icon512.png','./catalog.bin']
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const url=e.request.url
 if(e.request.method!=='GET'||!url.startsWith(self.registration.scope))return
 if(!files.some(f=>new URL(f,self.registration.scope).href===url)&&!url.endsWith('.bin'))return
 e.respondWith((async()=>{
   const c=await caches.open(cacheName)
   const cached=await c.match(e.request)
   if(cached)return cached
   const r=await fetch(e.request)
   if(r.ok&&r.status===200) await c.put(e.request,r.clone()).catch(()=>{})
   return r
 })())
}
