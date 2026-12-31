const cacheName = 'max-studio-275228b66a18'
const entries=['./','./index.html','./contas.html']
const files=[...entries,'./manifest.webmanifest','./static/Manrope.ttf','./static/style.css?v=275228b66a18','./static/app.js?v=275228b66a18','./static/icons.js?v=275228b66a18','./static/icon.jpg','./static/max.jpg','./icon180.png','./icon192.png','./icon512.png','./catalog.bin?v=9febdc9a8c13']
const urlOf=f=>new URL(f,self.registration.scope).href
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(files.map(f=>new Request(urlOf(f),{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 await self.clients.claim()
 // Migrate an already open legacy Accounts screen without touching the library or editor.
 for(const c of await self.clients.matchAll({type:'window'})){
  if(entries.slice(0,2).some(f=>c.url===urlOf(f)+'#contas')){
   await c.navigate(urlOf('./contas.html')+'#contas').catch(()=>{})
  }
 }
})())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 const clean=u.origin+u.pathname
 const entry=entries.find(f=>urlOf(f)===clean)
 if(!entry&&!files.some(f=>urlOf(f)===u.href)&&!u.pathname.endsWith('.bin'))return
 e.respondWith((async()=>{
   const c=await caches.open(cacheName)
   if(entry){
    try{
     const r=await fetch(e.request,{cache:'no-store'})
     if(r.ok)return r
    }catch{}
    return await c.match(urlOf(entry))||Response.error()
   }
   const cached=await c.match(e.request)
   if(cached)return cached
   const r=await fetch(e.request)
   if(r.status===200)await c.put(e.request,r.clone()).catch(()=>{})
   return r
 })())
}
