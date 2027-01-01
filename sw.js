// Update the shell cache version with refresh.py. Only same-origin assets in our own scope are cached.
const prefix='tropy-murom-'+self.registration.scope+'-',cacheName=prefix+'90400b1045b7b0'
const paths=["./", "app.js", "app.webmanifest", "Manrope-OFL.txt", "OFL.txt", "ages.webp", "chapters.webp", "cyrillic.woff2", "front.webp", "icon192.png", "icon512.png", "kurale.woff2", "latin.woff2", "mark.png", "paper.webp", "stories.webp", "symbols.webp", "word.png", "core.js", "anchors.json", "map.json", "note.json", "places.json", "routes.json", "walk.geojson", "guide.js", "icons.js", "index.html", "journey.js", "map.js", "herbs.jpg", "ilya.jpg", "kosma.jpg", "rotunda.webp", "zvorykin.jpg", "quest.html", "recordings.js", "styles.css", "listen.html", "tour.js", "tour-data.js", "tour.css", "trail.js", "trail.css", "start23.html", "start24.html", "visit.css", "visit.js", "frame24.js", "media.js", "pack.js", "prepare.js", "prepare.css", "plans.js", "start25.html", "stage.css", "stage.js", "start26.html", "seal27.svg", "title27.svg", "opening27.css", "start27.html", "start28.html", "start29.html", "start30.html", "start31.html", "start32.html", "start33.html", "start34.html", "start35.html", "motion35.css", "menu34.css", "finish33.css", "crest33.svg", "nav32.js", "quests.json", "quests.js", "parts.js"]
const urls=new Set(paths.map(p=>new URL(p,self.registration.scope).href))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cacheName)
 await c.addAll(paths.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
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
