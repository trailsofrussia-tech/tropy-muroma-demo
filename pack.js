'use strict'
// Opt-in media. Only static same-origin tour assets are written to this cache.
const Pocket=(()=>{
 const filename='murom-packs-'+new URL('./',location.href).href,base=new URL('./',location.href)
 const absolute=n=>new URL(n,base).href
 const fmt=n=>(n/1e6).toLocaleString('ru-RU',{maximumFractionDigits:1})+' МБ'
 const supported=()=>window.isSecureContext&&'caches' in window&&'serviceWorker' in navigator
 const groups={sound:'Аудио · 35 глав',photos:'Фотографии и улики'}
 let have=new Set(),busy='',cancel=null,error='',ready=false,loading=null
 const names=g=>Object.keys(PACK24).filter(n=>n.endsWith('.mp3')===(g==='sound'))
 const size=ls=>ls.reduce((a,n)=>a+PACK24[n],0)
 function block(g){
  const media=names(g),done=media.filter(n=>have.has(n)),all=done.length===media.length,part=done.length>0
  const label=all?'Доступно офлайн':busy===g?'Загрузка…':part?'Скачано частично':'Нужен интернет'
  const prog=size(done)/size(media)
  const name=g==='sound'?'Скачать аудио заранее':'Скачать фотографии и улики'
  return `<div class="pack24"><b>${groups[g]}</b><span>${label}</span>
   <progress max="1" value="${prog}" aria-label="${groups[g]}"></progress>
   <small>${done.length} из ${media.length} · ${fmt(size(done))} из ${fmt(size(media))}</small>
   ${busy===g?btn('pack:stop','Остановить','soft'):all?btn('pack:remove-'+g,'Удалить загрузку','plain'):btn('pack:'+g,part?'Докачать · '+fmt(size(media)-size(done)):name,g==='sound'?'primary':'soft','save')}
   ${error&&error.startsWith(g)?`<small class="error24" role="status">${error.slice(g.length)}</small>`:''}</div>`
 }
 function card(){
  return `<section class="offline24"><h2>Прогулка без сети</h2><p id="offline">${offlineText()}</p>${supported()?`<div id="packRows">${Object.keys(groups).map(block).join('')}</div><small>Сохранение на этом устройстве. Загружайте по Wi-Fi и оставьте вкладку открытой. Браузер может освободить место автоматически.</small>`:''}</section>`
 }
 function summary(){
  const n=names('sound').filter(k=>have.has(k)).length
  return (ready?'Карта и тексты доступны офлайн':'Подготовка к прогулке')+' · '+(n===35?'аудио скачано':n?'аудио '+n+'/35':'аудио '+fmt(size(names('sound'))))
 }
 function draw(){
  const el=document.querySelector('#packRows')
  if(el){el.innerHTML=Object.keys(groups).map(block).join('');el.querySelectorAll('button').forEach(b=>b.disabled=!!busy&&b.dataset.act!=='pack:stop')}
  const p=document.querySelector('#offline');if(p)p.textContent=offlineText()
  document.querySelectorAll('[data-pack-summary]').forEach(x=>x.textContent=summary())
 }
 async function refresh(){
  if(!supported()||busy)return
  try{
   const c=await caches.open(filename)
   const all=new Set((await c.keys()).map(x=>x.url))
   if(!busy)have=new Set(Object.keys(PACK24).filter(n=>all.has(absolute(n))))
   const reg=await navigator.serviceWorker.getRegistration()
   const core=(await caches.keys()).find(x=>x.startsWith('tropy-murom-'+base.href+'-'))
   if(core&&reg?.active&&navigator.serviceWorker.controller){
    const cc=await caches.open(core)
    ready=(await Promise.all(['pack.js','index.html','listen.html','map.json','note.json','tour-data.js','visit.js','frame24.js'].map(x=>cc.match(absolute(x))))).every(Boolean)
   }else ready=false
  }catch{ready=false}
  offlineReady=ready;draw()
 }
 async function run(g){
  if(g==='stop'){cancel?.abort();return}
  if(busy||!supported())return
  const remove=g.startsWith('remove-')
  if(remove)g=g.slice(7)
  if(!Object.hasOwn(groups,g))return
  if(remove&&!confirm('Удалить скачанные файлы с этого устройства? Прогресс и заметки сохранятся.'))return
  await refresh()
  if(busy)return
  if(!remove&&!ready){toast('Офлайн-карта ещё готовится. Попробуйте через несколько секунд.');return}
  busy=g;cancel=new AbortController();error='';draw()
  try{
   const cache=await caches.open(filename)
   for(const f of names(g)){
    if(cancel.signal.aborted)break
    const u=absolute(f)
    if(remove){await cache.delete(u);have.delete(f)}
    else if(!have.has(f)){
     const r=await fetch(u,{signal:cancel.signal})
     if(r.status!==200)throw Error('download')
     const data=await r.blob()
     if(data.size!==PACK24[f])throw Error('incomplete')
     await cache.put(u,new Response(data,{headers:{'Content-Type':f.endsWith('.mp3')?'audio/mpeg':'image/webp','Content-Length':String(data.size),'Accept-Ranges':'bytes'}}))
     have.add(f)
    }
    draw()
   }
   if(!remove&&!cancel.signal.aborted)toast(groups[g]+' · сохранено на устройстве')
  }catch(e){if(!cancel.signal.aborted)error=g+(e.name==='QuotaExceededError'?'Недостаточно места. Освободите память и продолжите.':'Загрузка прервалась. Проверьте сеть и продолжите с этого места.')}
  finally{busy='';cancel=null;draw();await refresh()}
 }
 if(supported())navigator.serviceWorker.addEventListener('controllerchange',()=>refresh())
 return {summary,card,run,refresh}
})()

