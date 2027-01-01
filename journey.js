/* Quest curtain. The bar is driven by actual preparation, independent of the skippable animation. */
const Curtain=(()=>{
 let active=null
 const view=()=>document.getElementById('curtain')
 function hide(){
  const v=view()
  if(active){clearTimeout(active.timer);active=null}
  v.hidden=true;v.classList.remove('opening','ready')
  shell.inert=false
 }
 function fail(){
  const v=view()
  v.hidden=false
  v.querySelector('h1').textContent='Карта не загрузилась'
  $('#loadState').textContent='Проверьте соединение и попробуйте ещё раз.'
  $('#bypass').hidden=false;$('#bypass').textContent='Загрузить снова'
  $('#bypass').onclick=()=>location.reload()
  $('#loadTrack').hidden=true
 }
 function complete(ticket){
  if(ticket!==active||!ticket.loaded||!ticket.go)return
  hide()
  ticket.done()
 }
 function skip(){
  if(!active)return
  active.go=true
  if(!active.loaded)$('#bypass').hidden=true
  complete(active)
 }
 async function start(done){
  if(window.seenOpening24){hide();done();return}
  try{if(localStorage.getItem('tropy.seen.note')){hide();done();return}
   localStorage.setItem('tropy.seen.note','1')
  }catch{}
  window.seenOpening24=true
  if(active)return
  const v=view(),reduce=(document.documentElement.classList.contains('less25')||matchMedia('(prefers-reduced-motion: reduce)').matches)
  const ticket=active={loaded:false,go:reduce,done}
  v.hidden=false;v.classList.add('opening');shell.inert=true
  const status=$('#loadState'),bar=$('#loadTrack'),skipButton=$('#bypass')
  skipButton.hidden=reduce;skipButton.textContent='Пропустить';skipButton.onclick=skip
  v.querySelector('h1').innerHTML='Записка<br>из прошлого'
  $('#sceneCaption').textContent='Квест · XI век'
  status.textContent='Готовим маршрут…'
  bar.value=0;bar.max=5
  v.focus({preventScroll:true})
  const decode=img=>img?.decode?.().catch(()=>{})
  const preload=src=>{const img=new Image();img.src=src;return decode(img)}
  const stages=[
   Promise.resolve().then(()=>{if(!map||!steps?.length||steps.some(t=>!byId[t.anchor]||!t.task))throw Error('quest')}),
   Promise.all([document.fonts?.load?.('24px Kurale','Записка'),document.fonts?.ready]).catch(()=>{}),
   decode($('#frontispiece')),
   Promise.all([preload(v.dataset.stories),preload(v.dataset.chapters),preload(v.dataset.symbols)]),
   Promise.all([preload(asset('rotunda.webp')),preload(asset('herbs.jpg'))])
  ]
  ticket.timer=setTimeout(()=>{if(ticket===active){ticket.go=true;complete(ticket)}},2100)
  try{
   // Decorative images never block access to the text on a poor connection.
   let timeout
   await Promise.race([
    Promise.all(stages.map(job=>job.then(()=>{if(active===ticket){bar.value++;if(bar.value>=2)status.textContent='Открываем иллюстрации…'}}))),
    new Promise(resolve=>{timeout=setTimeout(resolve,4500)})
   ])
   clearTimeout(timeout)
   if(active!==ticket)return
   ticket.loaded=true;bar.value=bar.max
   v.classList.add('ready')
   status.textContent=stops().length+' остановок  ·  '+steps.length+' заданий'
   complete(ticket)
  }catch{if(active===ticket)fail()}
 }
 return {start,hide,fail,skip,busy:()=>!!active}
})()
const stops=()=>[...new Set(steps.map(t=>t.anchor))]
const accurate=()=>!!pos&&pos.accuracy<=35
const localFix=()=>accurate()&&map.inside(pos)
const stopLabel=t=>'Остановка '+(stops().indexOf(t.anchor)+1)+'/'+stops().length
const canHear=()=>places.some(p=>LocalClips.src(p))
const hasQuest=()=>s.started&&!s.finished
let walkMode=false
function enableSwipe(){
 let down=null
 dock.addEventListener('touchstart',e=>{
  if(isWide()||e.touches.length!==1||dock.scrollTop>0)return down=null
  const {clientX:x,clientY:y}=e.touches[0];down={x,y}
 },{passive:true})
 dock.addEventListener('touchcancel',()=>down=null)
 dock.addEventListener('touchend',e=>{
  if(!down)return
  const t=e.changedTouches[0],dy=t.clientY-down.y,dx=t.clientX-down.x;down=null
  if(Math.abs(dy)<42||Math.abs(dx)>.7*Math.abs(dy)||mini!==(dy<0))return
  Stage.fold(dock,()=>{mini=!mini;drawDock()})
 },{passive:true})
}
function walkDock(){
 const plan=Plans.walk,near=localFix()
 const all=plan?plan.ids.map(k=>byId[k]):places.slice().sort((a,b)=>a.guideOrder-b.guideOrder)
 if(near)all.sort((a,b)=>distance(a)-distance(b))
 const cards=all.slice(0,3)
 return `<section class="wander feature"><div class="wander-head"><h3>${plan?'Моя подборка':near?'Рядом со мной':'Свободный квест-маршрут'}</h3>
 ${plan?btn('stops25','Все '+all.length,'small','more'):btn('tab:book','Все '+places.length,'small','search')}</div>
 <div class="suggestions" style="grid-template-columns:repeat(${cards.length},minmax(0,1fr))">${cards.map(p=>`<button data-act="place:${p.id}">${emblem(p)}<b>${p.short}</b>${localFix()?`<small>${fmt(distance(p))}</small>`:''}</button>`).join('')}</div>
 <div class="wander-end">${btn('walkEnd',hasQuest()?'Вернуться к квесту':'К маршрутам','plain','routes')}${localFix()?'<small>По прямой</small>':''}</div></section>`
}
function goWalk(plan=null){
 Plans.setWalk(plan)
 Desk.end()
 if(demo)exitDemo(true)
 s.active=false;save();walkMode=true;mini=false;dismiss();toMap(true)
 if(localFix())map.locate()
 else if(plan?.start)map.frameGoal(byId[plan.start])
 checkNearby()
}
function journeyAction(){
 const t=target(),b=dock.querySelector('.actions .primary')
 if(!t||demo||s.inspect||!b)return
 const pair=map.needsPair(byId[t.anchor],Way32.radius)
 const near=localFix()&&distance(byId[t.anchor])<=Way32.radius
 const text=pair?'Показать меня и цель':enRoute()?'Слушать в пути':near?'Я на месте':'Открыть задание'
 if(b.textContent===text)return
 b.dataset.act=pair?'pair28':'target'
 b.innerHTML=icon(pair?'locate':'openStage')+text
}
function journeyDock(t){
 const p=byId[t.anchor],after=!!s.inspect,weak=!!pos&&(gpsQuest()?!Way32.usable(pos):!accurate()),near=!after&&!weak&&accurate()&&distance(p)<=Way32.radius
 const was=steps[t.order-2],last=was&&byId[was.anchor],arrived=near
 const primary=after?'К разгадке':enRoute()?'Слушать в пути':'Открыть задание'
 const prev=last&&last.id!==p.id?fmt(Core.distance(last,p))+' от прошлой точки по прямой':''
 const note=weak?'Низкая точность GPS. Можно продолжить без GPS.':['spring','slope'].includes(p.id)?'Спускаться не нужно.':''
 const meters=`<span data-distance="${p.id}" data-empty="${prev}">${localFix()?distanceText(p):prev}</span>`
 return `<div class="feature progress ${near?'here':''}">

 <button class="stage-head" data-act="timeline">${icon('openStage')}${eyebrow((demo?'Демо · ':'')+(after?'Разгадка':arrived?'На месте':was?'Остановка':'Начало тропы')+' · '+t.order+' из '+steps.length)}${icon('layers')}</button>
 <div class="bar"><span style="width:${100*count()/steps.length}%"></span></div>
 <div class="targetline"><button class="target" data-act="waypoint:${p.id}"><span>${p.name}</span>${icon('info')}</button></div>
 <div class="landmark">${escapeHTML(p.location)}</div>
 <div class="travel24">${meters}</div>
 ${note&&!arrived?`<div role="status" class="location-tip ${weak?'weak':''}">${note}</div>`:''}
 <div class="actions">${btn('waypoint:'+p.id,'Ориентир','soft','pin')}${btn('target',primary,'primary',after?'check':'openStage')}</div>
 ${demo?btn('exitDemo','Выйти из демо','plain'):''}
 <div class="wide quick">${row('place:'+p.id,'pin','Об этом месте',p.location)}${row('free','walk','Свободный квест-маршрут','Прогресс сохранится')}</div></div>`
}
function resumeQuest(useGPS){
 Desk.end();Desk.rememberTrip(Quests.current())
 if(useGPS!=null)s.gps32=useGPS
 walkMode=false;s.active=true;save();mini=false;selected='';dismiss();toMap();focusTarget()
 if(gpsQuest()&&watch===null){
  if(useGPS===true)startGPS()
  else{
   // Do not display a fresh permissions prompt on reload.
   const ticket=generation
   navigator.permissions?.query({name:'geolocation'}).then(v=>{
    if(v.state==='granted'&&ticket===generation&&gpsQuest()&&watch===null)startGPS()
   }).catch(()=>{})
  }
 }
 openTask()
}
function bindGoal(){
 const t=target()
 if(t)map.frameGoal(byId[t.anchor])
}
function fixSignature(){
 const t=target()
 return [gps,accurate(),localFix(),t?.anchor,t&&distance(byId[t.anchor])<=Way32.radius].join('/')
}
function drawArrival(first=false){
 if(!running()&&!walkMode)return
 const state=fixSignature()
 if(first||dock.dataset.fix!==state||walkMode){
  dock.dataset.fix=state
  if(!walkMode||!localFix()||first||Date.now()-Number(dock.dataset.lastDraw||0)>3000){
   drawDock();dock.dataset.lastDraw=Date.now()
  }
 }
}
function observe(p){return `<div class="observation">${icon('compass')}<div><b>Осмотритесь</b><p>${txt(p.observe)}</p></div></div>`}
const illustrations={park:0,hill:1,gallery:2,square:3,couple:4,slope:5,spring:6,emb:7,ermak:14,ilya:15,zv:12,exhibit:2}
function vignette(n){
 return `<span class="art drawing" aria-hidden="true" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100/3}%"></span>`
}
function emblem(p){
 return p.id in illustrations?vignette(illustrations[p.id]):art(p.art)
}
function prizeArt(t){
 if(t.ref)return seal(({forge:'award',caravan:'journal',signal:'star'})[t.routeId])
 return t.order===1?art(0):vignette([4,6,8,13,16,17].indexOf(t.order)+8)
}
function placeCover(p,kicker,title,cls=''){
 const picture=p.media?.image
 const scene=picture?`<span class="panorama photograph"><img alt="${p.id==='park'?'Ротонда Окского парка':escapeHTML(p.name)}" src="${asset(''+picture)}"></span>`:
  panorama(p.scene)+`<span class="cameo">${emblem(p)}</span>`
 return `<div class="cover spot-cover ${cls}">${scene}<div class="caption">${eyebrow(kicker)}<h1>${title}</h1></div></div>`
}

function guideContents(){
 const goal=byId[target()?.anchor],p=goal||byId[s.last]||scenes()[0]
 const clip=LocalClips.src(p)
 return `${placeCover(p,goal?stopLabel(target())+' · Сейчас в квесте':s.last?'Продолжить чтение':'Городские истории',p.name,'featured')}
 ${btn('read:'+p.id,(clip?'Слушать':goal?'Читать':s.last?'Продолжить':'Читать')+' · '+p.chapter,'primary',clip?'headphone':'book')}
 ${goal?btn('task',s.inspect?'К разгадке':'Открыть задание','soft',s.inspect?'check':'openStage'):''}
 ${row('tab:book','search','Найти место','По названию, эпохе или маршруту')}
 <div class="toc"><h3>${goal?'На моей тропе':'Все главы'}</h3><span>${plural(scenes().length,['место','места','мест'])}</span></div>
 <small>${canHear()?'Наушниками отмечены главы с записью.':'Здесь собраны тексты об отдельных местах.'}</small>
 <div class="guide-list">${scenes().map(p=>`<button class="chapter" data-act="read:${p.id}"><span class="folio">${number2(p.guideOrder)}</span><span>${p.chapter}<small>${p.name}</small></span>${icon(LocalClips.src(p)?'headphone':s.chapters.includes(p.id)?'check':'more')}</button>`).join('')}</div>`
}
function arrivalReward(t){
 return `<button class="find-card" data-act="treasure:${t.stopId}">${prizeArt(t)}<span>${eyebrow('Находка в дневнике')}<b>${t.treasure.name}</b><small>${t.order===1?'Развернуть записку':'Рассмотреть'}</small></span>${icon('more')}</button>`
}
function openTreasure(t){
 const main=t.order===1?`<div class="mail-paper keepsake"><span>Игровая записка · На берегу Оки</span><p>«${txt(t.excerpt.split('. ')[0])}.»</p><small>${t.excerptRef}</small></div>`:
  `<div class="treasure-art">${prizeArt(t)}</div>${t.image?`<figure><img src="${asset(t.image)}" alt="${escapeHTML(t.alt)}"></figure>`:''}${t.clue?`<blockquote>${txt(t.clue)}</blockquote>`:`<p>${txt(t.excerpt)}</p>`}`
 return `<div class="prize">${eyebrow('Находка · Задание '+t.order+' · '+byId[t.anchor].short)}<h1>${t.treasure.name}</h1></div>
 ${main}${btn('back',stack.at(-1)?.[0]?.startsWith('result:')?'К разгадке':'В дневник','primary','back')}
 ${running()?btn('goalMap','К цели на карте','soft','map'):''}
 <details><summary>Объяснение ответа</summary><p>${txt(t.solution)}</p></details>`
}
/* Optional souvenir. No name or file leaves the browser. */
function postcard(){
 return `<h2>${Quests.award()}</h2><label class="picker">Имя на открытке<input id="cardName" type="text" maxlength="32" autocomplete="off" placeholder="Можно оставить пустым"></label>
 <small>Имя попадёт только на открытку. В дневник оно не записывается.</small>
 <img id="cardPreview" alt="Открытка о прохождении квеста">
 <a id="takeCard" download="Murom.png" class="primary">${icon('save')}Скачать PNG</a>
 <p class="smallprint">Можно также удерживать изображение, чтобы сохранить его на телефоне.</p>`
}
async function bindCard(){
 const input=$('#cardName'),preview=$('#cardPreview'),button=$('#takeCard')
 const text=(demo?'Демо   ·   ':'')+Quests.captionNow()+'   ·   Разгадано '+steps.filter(t=>s.answers[t.stopId]==='ok').length+' из '+steps.length
 async function compose(){button.href=preview.src=await Trail.souvenir(map.base,donePlaces(),Quests.title(),text,input.value)}
 input.oninput=()=>{clearTimeout(input.timer);input.timer=setTimeout(compose,130)}
 input.onchange=compose
 await compose()
}
