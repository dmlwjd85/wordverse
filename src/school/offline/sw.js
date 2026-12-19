// Only this edition of the stand-alone dictionary. Never cache user or login requests.
const scope = self.registration.scope
const prefix = 'bichum-offline-' + new URL(scope).pathname + '-'
const cacheName = prefix + '__HASH__'
const assets = ['index.html', 'manifest.webmanifest', '192.png', '512.png',/*LENS_FILES*/].map(path=>scope+path)
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName)
    await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key!==cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  if (event.request.method!=='GET') return
  const url=new URL(event.request.url)
  url.search=''
  const resource=url.href===scope?assets[0]:url.href
  if (!assets.includes(resource)) return
  event.respondWith((async()=>{
    const cached=await (await caches.open(cacheName)).match(resource)
    return cached || fetch(event.request)
  })())
})
