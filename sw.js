// Update the shell cache version with refresh.py. Only same-origin assets in our own scope are cached.
const prefix='tropy-murom-'+self.registration.scope+'-',cacheName=prefix+'3f0cf019307904'
const paths=["./", "app.js", "app.webmanifest", "Manrope-OFL.txt", "OFL.txt", "ages.webp", "chapters.webp", "cyrillic.woff2", "front.webp", "icon192.png", "icon512.png", "kurale.woff2", "latin.woff2", "mark.png", "paper.webp", "stories.webp", "symbols.webp", "word.png", "core.js", "anchors.json", "map.json", "note.json", "places.json", "routes.json", "walk.geojson", "guide.js", "icons.js", "index.html", "journey.js", "map.js", "herbs.jpg", "ilya.jpg", "kosma.jpg", "rotunda.webp", "zvorykin.jpg", "quest.html", "recordings.js", "styles.css", "listen.html", "tour.js", "tour-data.js", "tour.css", "trail.js", "trail.css", "start23.html", "start24.html", "visit.css", "visit.js", "frame24.js", "media.js", "pack.js", "prepare.js", "prepare.css", "plans.js", "start25.html", "stage.css", "stage.js", "start26.html", "seal27.svg", "title27.svg", "opening27.css", "start27.html", "start28.html", "start29.html", "start30.html", "start31.html", "start32.html", "start33.html", "start34.html", "start35.html", "start36.html", "motion35.css", "menu34.css", "finish33.css", "crest33.svg", "nav32.js", "quests.json", "quests.js", "parts.js"]
const urls=new Set(paths.map(p=>new URL(p,self.registration.scope).href))
// Refresh only chapters that the visitor previously downloaded for offline listening.
// Other chapters are still opt-in. Failed updates remain available via "Докачать".
async function refreshVoices(){
 const name='murom-packs-'+self.registration.scope
 if(!await caches.has(name))return
 const pack=await caches.open(name),url=n=>new URL(n,self.registration.scope).href
 const updates=[["voice01.mp3", "voice01-v36.mp3", 1984827], ["voice02.mp3", "voice02-v36.mp3", 1589333], ["voice03.mp3", "voice03-v36.mp3", 2246574]]
 await Promise.allSettled(updates.map(async ([oldName,newName,bytes])=>{
  const before=url(oldName),after=url(newName)
  if(!(await pack.match(before))||await pack.match(after))return
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),8500)
  try{
   const response=await fetch(after,{cache:'reload',signal:stop.signal})
   if(response.status!==200)return
   const blob=await response.blob()
   if(blob.size!==bytes||!(await pack.match(before)))return
   await pack.put(after,new Response(blob,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(bytes),'Accept-Ranges':'bytes'}}))
   await pack.delete(before)
  }finally{clearTimeout(timer)}
 }))
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cacheName)
 await c.addAll(paths.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await refreshVoices().catch(()=>{})
 await self.clients.claim()
})()))
// iOS Safari uses range requests even for short audio.
async function local(req,media=false){
 const url=new URL(req.url);url.search='';url.hash=''
 const c=await caches.open(media?'murom-packs-'+self.registration.scope:cacheName)
 const hit=await c.match(url.href)
 if(!hit)return fetch(req)
 const range=req.headers.get('range')
 if(!range)return hit
 const match=/^bytes=(\d*)-(\d*)$/.exec(range)
 const buf=await hit.arrayBuffer(),n=buf.byteLength
 const start=match?(match[1]?Number(match[1]):Math.max(0,n-Number(match[2]))):n
 const end=match&&match[1]&&match[2]?Math.min(n-1,Number(match[2])):n-1
 if(start>=n||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
 return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':hit.headers.get('content-type')||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+n}})
}
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);u.search='';u.hash=''
 if(event.request.method!=='GET')return
 if(urls.has(u.href))event.respondWith(local(event.request))
 else if(u.href.startsWith(self.registration.scope)&&/\.(?:mp3|webp)$/.test(u.pathname))event.respondWith(local(event.request,true))
})
