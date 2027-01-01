'use strict'
// Opt-in media. Only static same-origin tour assets are written to this cache.
const Pocket=(()=>{
 const filename='murom-packs-'+new URL('./',location.href).href,base=new URL('./',location.href)
 const absolute=n=>new URL(n,base).href
 const fmt=n=>(n/1e6).toLocaleString('ru-RU',{maximumFractionDigits:1})+' МБ'
 const supported=()=>window.isSecureContext&&'caches' in window&&'serviceWorker' in navigator
 const groups={sound:'Аудио · 35 глав',quests:'Короткие записи · 19 фрагментов',photos:'Фотографии и улики'}
 let have=new Set(),busy='',cancel=null,error='',ready=false,visibleSubset=[],activeFiles=null
 const names=g=>Object.keys(PACK24).filter(n=>g==='photos'?!n.endsWith('.mp3'):n.startsWith(g==='sound'?'voice':'stage')&&n.endsWith('.mp3'))
 const size=ls=>ls.reduce((a,n)=>a+PACK24[n],0)
 function block(g){
  const media=names(g),done=media.filter(n=>have.has(n)),all=done.length===media.length,part=done.length>0
  const label=all?'Доступно офлайн':busy===g?'Загрузка…':part?'Скачано частично':'Нужен интернет'
  const prog=size(done)/size(media)
  const name=g==='sound'?'Скачать аудио заранее':g==='quests'?'Скачать аудио квестов':'Скачать фотографии и улики'
  return `<div class="pack24" data-pack="${g}"><b>${groups[g]}</b><span>${label}</span>
   <progress max="1" value="${prog}" aria-label="${groups[g]}"></progress>
   <small>${done.length} из ${media.length} · ${fmt(size(done))} из ${fmt(size(media))}</small>
   ${busy===g?btn('pack:stop','Остановить','soft'):all?btn('pack:remove-'+g,'Удалить загрузку','plain'):btn('pack:'+g,part?'Докачать · '+fmt(size(media)-size(done)):name,g==='sound'?'primary':'soft','save')}
   ${error&&error.startsWith(g)?`<small class="error24" role="status">${error.slice(g.length)}</small>`:''}</div>`
 }
 function card(){
  return `<section class="offline24"><h2>Квест-маршрут без сети</h2><p id="offline">${offlineText()}</p>${supported()?`<div id="packRows">${Object.keys(groups).map(block).join('')}</div><small>Файлы останутся на этом устройстве. Скачивайте по Wi-Fi и оставьте вкладку открытой. Браузер может освободить место автоматически.</small>`:''}</section>`
 }
 function summary(){
  const all=[...names('sound'),...names('quests')],n=all.filter(k=>have.has(k)).length
  return (ready?'Карта и тексты доступны офлайн':'Подготовка квест-маршрута')+' · '+(n===all.length?'аудио скачано':n?'аудио '+n+'/'+all.length:'аудио '+fmt(size(all)))
 }
 function downloading(list){
  return busy==='route'&&activeFiles?.length===list.length&&activeFiles.every((n,i)=>n===list[i])
 }
 function badge(list){
  const done=ready&&list.every(n=>have.has(n))
  const label=done?'Материалы скачаны':downloading(list)?'Загрузка…':'Предзагрузить'
  return icon(done?'check':'save')+'<span>'+label+'</span>'+icon('down')
 }
 function subset(list){
  visibleSubset=list
  if(!supported())return '<small>Скачивание на это устройство недоступно. Для записей и фотографий понадобится интернет.</small>'
  if(!list.length)return ''
  const done=list.filter(v=>have.has(v)),remaining=size(list)-size(done),count=list.filter(v=>v.endsWith('.mp3')).length
  const label=(count?'Аудио и фотографии':'Фотографии и иллюстрации')+' · '+fmt(size(list))
  if(!remaining&&ready)return `<div class="done25" role="status">${icon('check')}<span>Материалы скачаны<small>${label}</small></span></div>`
  const own=downloading(list)
  const msg=own?(ready?'Скачиваем материалы…':'Подготавливаем карту и тексты…'):busy?'Идёт другая загрузка. Дождитесь её завершения.':done.length?'Уже скачанные файлы загружать повторно не нужно.':'Скачайте материалы этого квест-маршрута, чтобы открыть их без интернета.'
  return `<div class="down25"><b>${label}</b><small role="status">${msg}</small>
   ${done.length||own?`<progress value="${size(done)}" max="${size(list)}" aria-label="Загружено"></progress><small>${done.length} из ${list.length} · осталось ${fmt(remaining)}</small>`:''}
   ${own?btn('pack:stop','Остановить загрузку','plain'):busy?'':`<div class="dual25">${btn('subset25',done.length&&remaining?'Докачать':'Скачать материалы','primary')}${btn('laterPack25','Скачать позже','soft')}</div>`}
   ${error.startsWith('route')?'<small role="alert">'+error.slice(5)+'</small>':''}</div>`
 }
 // Keep the stop button connected between pointerdown and pointerup.
 function progress(){
  for(const g of Object.keys(groups)){
   const bar=document.querySelector('[data-pack="'+g+'"] progress')
   if(!bar)continue
   const list=names(g),done=list.filter(n=>have.has(n))
   bar.value=size(done)/size(list)
   bar.nextElementSibling.textContent=done.length+' из '+list.length+' · '+fmt(size(done))+' из '+fmt(size(list))
  }
  const bar=document.querySelector('#subset25 progress')
  if(bar){
   const done=visibleSubset.filter(n=>have.has(n))
   bar.value=size(done)
   bar.nextElementSibling.textContent=done.length+' из '+visibleSubset.length+' · осталось '+fmt(size(visibleSubset)-size(done))
  }
  document.querySelectorAll('[data-pack-summary]').forEach(x=>x.textContent=summary())
 }
 function draw(){
  if(document.querySelector('#subset25'))Plans.refreshBox()
  const el=document.querySelector('#packRows')
  if(el){el.innerHTML=Object.keys(groups).map(block).join('');el.querySelectorAll('button').forEach(b=>b.disabled=!!busy&&b.dataset.act!=='pack:stop')}
  const p=document.querySelector('#offline');if(p)p.textContent=offlineText()
  document.querySelectorAll('[data-pack-summary]').forEach(x=>x.textContent=summary())
 }
 async function refresh(force=false){
  if(!supported()||(busy&&force!==true))return
  try{
   const c=await caches.open(filename)
   const all=new Set((await c.keys()).map(x=>x.url))
   if(!busy||force===true)have=new Set(Object.keys(PACK24).filter(n=>all.has(absolute(n))))
   const reg=await navigator.serviceWorker.getRegistration()
   const core=(await caches.keys()).find(x=>x.startsWith('tropy-murom-'+base.href+'-'))
   if(core&&reg?.active&&navigator.serviceWorker.controller){
    const cc=await caches.open(core)
    ready=(await Promise.all(['pack.js','index.html','prepare.css','prepare.js','plans.js','listen.html','map.json','note.json','quests.js','quests.json','routes.json','tour-data.js','visit.js','frame24.js'].map(x=>cc.match(absolute(x))))).every(Boolean)
   }else ready=false
  }catch{ready=false}
  offlineReady=ready;draw()
 }
 async function run(g,files=null){
  if(g==='stop'){cancel?.abort();return}
  if(busy||!supported())return
  const remove=g.startsWith('remove-')
  if(remove)g=g.slice(7)
  if(!Object.hasOwn(groups,g)&&!(g==='route'&&files?.length))return
  if(remove&&!confirm('Удалить скачанные файлы с этого устройства? Прогресс и заметки сохранятся.'))return
  await refresh()
  if(busy)return
  busy=g;activeFiles=files;cancel=new AbortController();error='';draw()
  try{
   if(!remove&&!ready){
    let timer
    const signal=cancel.signal
    await Promise.race([
     navigator.serviceWorker.ready,
     new Promise(resolve=>{timer=setTimeout(resolve,30000);signal.addEventListener('abort',resolve,{once:true})})
    ])
    clearTimeout(timer)
    if(signal.aborted)return
    await refresh(true)
    if(!ready){error=g+'Не удалось скачать карту. Проверьте сеть и повторите загрузку.';return}
   }
   const cache=await caches.open(filename)
   for(const f of files||names(g)){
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
    progress()
   }
   if(!remove&&!cancel.signal.aborted)toast((groups[g]||'Материалы квест-маршрута')+' · загрузка завершена')
  }catch(e){if(!cancel.signal.aborted)error=g+(e.name==='QuotaExceededError'?'Недостаточно места. Освободите память и продолжите.':'Загрузка прервалась. Проверьте сеть и продолжите с этого места.')}
  finally{busy='';cancel=null;activeFiles=null;draw();await refresh()}
 }
 if(supported())navigator.serviceWorker.addEventListener('controllerchange',()=>refresh())
 return {summary,card,run,refresh,subset,badge,download:files=>run('route',files)}
})()

