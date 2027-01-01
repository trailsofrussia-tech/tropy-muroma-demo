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
  if(active)return
  const v=view(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const ticket=active={loaded:false,go:reduce,done}
  v.hidden=false;v.classList.add('opening');shell.inert=true
  const status=$('#loadState'),bar=$('#loadTrack'),skipButton=$('#bypass')
  skipButton.hidden=reduce;skipButton.textContent='Пропустить заставку';skipButton.onclick=skip
  v.querySelector('h1').innerHTML='Записка<br>из прошлого'
  $('#sceneCaption').textContent='Квест   ·   XI век'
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
const locateTitle=()=>localFix()?'Показать меня и цель':'Показать цель'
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
  mini=!mini;drawDock()
 },{passive:true})
}
function walkDock(){
 const cards=places.slice().sort((a,b)=>localFix()?distance(a)-distance(b):a.guideOrder-b.guideOrder).slice(0,3)
 return `<section class="wander feature"><div class="wander-head"><h3>${localFix()?'Рядом со мной':'Свободная прогулка'}</h3>
 ${btn('tab:book','Все '+places.length,'small','search')}</div>
 <div class="suggestions">${cards.map(p=>`<button data-act="place:${p.id}">${emblem(p)}<b>${p.short}</b>${localFix()?`<small>${fmt(distance(p))}</small>`:''}</button>`).join('')}</div>
 <div class="wander-end">${btn('walkEnd',hasQuest()?'Вернуться к квесту':'К сюжетам','plain','routes')}${localFix()?'<small>По прямой</small>':''}</div></section>`
}
function goWalk(){
 if(demo)exitDemo(true)
 s.active=false;save();walkMode=true;mini=false;dismiss();toMap(true)
 if(localFix())map.locate()
 checkNearby()
}
function journeyDock(t){
 const p=byId[t.anchor],after=!!s.inspect,weak=!!pos&&!accurate(),near=!after&&accurate()&&distance(p)<=t.opening.radiusM
 const simulate=demo&&!near&&!after&&!weak
 const primary=after?'К разгадке':simulate?'Я у точки':near?'Открыть задание':'Открыть вручную'
 const note=weak?'Позиция неточная. Если вы на месте, откройте задание вручную.':
  near?(p.id==='bank'?'Вы у берега Оки':'Вы у цели'):(simulate?'Демо · Нажмите «Я у точки», чтобы подойти.':
  ['spring','slope'].includes(p.id)?'Спускаться не нужно.':'')
 const meters=accurate()&&!near?`<span data-distance="${p.id}">${distanceText(p)}</span>`:''
 return `<div class="feature progress ${near?'here':''}">
 <div class="wide">${cover(t.scene,t.volume,t.title,"","stage-cover")}</div>
 <button class="stage-head" data-act="timeline">${eyebrow((demo?'Демо · ':'')+stopLabel(t)+' · Задание '+t.order+'/'+steps.length)}${icon('layers')}</button>
 <div class="bar"><span style="width:${100*count()/steps.length}%"></span></div>
 <div class="targetline"><button class="target" data-act="waypoint:${p.id}"><span>${p.name}</span>${icon('info')}</button></div>
 <div class="landmark">${escapeHTML(p.location)}</div>
 <div class="direction">${meters}${btn('target',locateTitle(),'aim','locate')}</div>
 ${note?`<div role="status" class="location-tip ${weak?'weak':''}">${note}</div>`:''}
 <div class="actions">${btn(simulate?'approach':'task',primary,'primary',simulate?'walk':after?'check':'book')}${demo?btn('exitDemo','Выйти','soft exit-demo'):ctl('timeline','routes','Все задания','soft iconbtn')}</div>
 <div class="wide quick">${row('place:'+p.id,'pin','Об этом месте',p.location)}${row('free','walk','Свободная прогулка','Прогресс сохранится')}</div></div>`
}
function resumeQuest(){
 walkMode=false;s.active=true;save();mini=false;selected='';dismiss();toMap();focusTarget()
 if(s.inspect)openTask();else checkNearby()
}
function bindGoal(){
 const t=target()
 if(t)map.frameGoal(byId[t.anchor])
}
function fixSignature(){
 const t=target()
 return [gps,accurate(),localFix(),t?.anchor,t&&distance(byId[t.anchor])<=t.opening.radiusM].join('/')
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
function openLetter(t){
 return `<div class="mail"><div class="mail-paper" id="manuscript" hidden><span>Помета на полях</span><strong>XI в.</strong><p>${txt(t.story.slice(t.story.indexOf('XI в.».')+7).trim())}</p></div>
 <button data-act="unseal" class="seal-it" aria-expanded="false" aria-controls="manuscript">${art(0)}<span>Сломать печать<small>Открыть записку</small></span>${icon('more')}</button></div>`
}
function unseal(button){
 button.hidden=true;button.setAttribute('aria-expanded','true')
 $('#manuscript').hidden=false
 if($('#afterMail')){
  s.drafts[steps[0].stopId]='unsealed';save()
  $('#afterMail').hidden=false
 }
 $('#manuscript').setAttribute('tabindex','-1')
 $('#manuscript').focus({preventScroll:true})
 panel.scrollTop+=document.querySelector('.mail').getBoundingClientRect().top-panel.getBoundingClientRect().top-panel.querySelector('.panelbar').offsetHeight-14
}

/* Map symbols are visual mnemonics. The coordinates come exclusively from the source atlas. */
const illustrations={park:0,hill:1,gallery:2,square:3,couple:4,slope:5,spring:6,emb:7,ermak:14,ilya:15,zv:12,exhibit:2}
function vignette(n){
 return `<span class="art drawing" aria-hidden="true" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100/3}%"></span>`
}
function emblem(p){
 return p.id in illustrations?vignette(illustrations[p.id]):art(p.art)
}
function prizeArt(t){
 return t.order===1?art(0):vignette([4,6,8,13,16,17].indexOf(t.order)+8)
}
function placeCover(p,kicker,title,cls=''){
 const picture=p.media?.image
 const scene=picture?`<span class="panorama photograph"><img alt="${p.id==='park'?'Ротонда Окского парка':escapeHTML(p.name)}" src="${asset(''+picture)}"></span>`:
  panorama(p.scene)+`<span class="cameo">${emblem(p)}</span>`
 return `<div class="cover spot-cover ${cls}">${scene}<div class="caption">${eyebrow(kicker)}<h1>${title}</h1></div></div>`
}
function routeCatalog(){
 return `<h1>Приключения</h1>
 <button data-act="listen" class="route-card live" style="width:100%;margin-bottom:12px">${panorama('river')}<span>${eyebrow('Аудиогид · Бесплатно')}<strong>Муром сквозь века</strong><span class="meta">${icon('headphone')}35 глав<b></b>1 ч 53 мин</span></span>${icon('more')}</button>
 <div class="catalog">${routeCard(routes[0])}</div>
 ${row('listen:story','journal','Записка · по версии бота','10 эпизодов с авторскими иллюстрациями')}
 <button class="walk-card" data-act="free">${art(8)}<span><b>Гулять самостоятельно</b><small>22 места · любой порядок</small></span>${icon('more')}</button>
 <h3>В подготовке</h3>
 ${routes.slice(1).filter(r=>r.routeId!=="ages").map(r=>`<button class="soon" data-act="route:${r.routeId}">${art(r.art)}<span><b>${r.title}</b><small>${r.era} · О маршруте</small></span>${icon('more')}</button>`).join('')}`
}
function questDetails(r){
 const action=s.started?`${btn(s.finished?'end':'resume',s.finished?'Посмотреть итог':'Продолжить · задание '+(stepBy(s.inspect)||step())?.order,'primary','routes')}${btn('replay','Пройти заново','plain','repeat')}`:
 `<div class="actions start-options">${btn('gps:start','С GPS','primary','gps')}${btn('manual','Вручную','soft','walk')}</div><small>С GPS подскажем, когда вы у цели. Вручную можно проходить в любом месте.</small>`
 return `${cover('letter','Квест · '+r.era,r.title,routeMeta(r),'quest-title')}
 <div class="quest-summary"><p>${r.summary}</p>
 <div class="start-info">${icon('pin')}<span><strong>Старт · ${r.start}</strong><small>${byId.bank.location}</small></span></div>
 <div class="start-info">${icon('clock')}<span>Около 1 ч 45 мин на задания <small>Плюс время на переходы</small></span></div>
 <small class="access">У парка есть лестницы. К роднику спускаться не нужно.</small></div>
 ${action}
 ${demo?btn('exitDemo','Выйти из демо','plain'):row('demo','locate','Попробовать дома','Демо без GPS. Результат не сохраняется.')}
 <details><summary>Как проходит прогулка</summary><p>${r.info}</p><p>Расстояния указаны по прямой. На карте видны городские дорожки. Полный пешеходный путь и доступность для колясок пока не проверены. Ориентируйтесь по знакам и переходам.</p></details>
 <p class="smallprint">Сюжетная адаптация · Приложение ${r.ref} · ${r.pages} стр.</p>`
}
function guideContents(){
 const goal=byId[target()?.anchor],p=goal||byId[s.last]||scenes()[0]
 const clip=LocalClips.src(p)
 return `${placeCover(p,goal?stopLabel(target())+' · Сейчас в квесте':s.last?'Продолжить чтение':'Городские истории',p.name,'featured')}
 ${btn('read:'+p.id,(clip?'Слушать':goal?'Читать':s.last?'Продолжить':'Читать')+' · '+p.chapter,'primary',clip?'headphone':'book')}
 ${goal?btn('task',s.inspect?'К разгадке':'Открыть задание','soft','flag'):''}
 ${row('tab:book','search','Найти место','По названию, эпохе или маршруту')}
 ${row('listen','headphone','Муром сквозь века','35 озвученных глав и 18 вопросов')}<div class="toc"><h3>Все главы</h3><span>Начато глав · ${s.chapters.length} из ${places.length}</span></div>
 <small>${canHear()?'Наушниками отмечены главы с записью.':'Здесь собраны тексты об отдельных местах.'}</small>
 <div class="guide-list">${scenes().map(p=>`<button class="chapter" data-act="read:${p.id}"><span class="folio">${number2(p.guideOrder)}</span><span>${p.chapter}<small>${p.name}</small></span>${icon(LocalClips.src(p)?'headphone':s.chapters.includes(p.id)?'check':'more')}</button>`).join('')}</div>`
}
function arrivalReward(t){
 return `<button class="find-card" data-act="treasure:${t.stopId}">${prizeArt(t)}<span>${eyebrow('Находка в дневнике')}<b>${t.treasure.name}</b><small>${t.order===1?'Развернуть записку':'Рассмотреть'}</small></span>${icon('more')}</button>`
}
function openTreasure(t){
 const main=t.order===1?`<div class="mail-paper keepsake"><span>Игровая записка · На берегу Оки</span><strong>XI в.</strong><p>«${txt(t.excerpt.split('. ')[0])}.»</p><small>${t.excerptRef}</small></div>`:
  `<div class="treasure-art">${prizeArt(t)}</div>${t.image?`<figure><img src="${asset(t.image)}" alt="${escapeHTML(t.alt)}"></figure>`:''}${t.clue?`<blockquote>${txt(t.clue)}</blockquote>`:`<p>${txt(t.story)}</p>`}`
 return `<div class="prize">${eyebrow('Находка · Задание '+t.order+' · '+byId[t.anchor].short)}<h1>${t.treasure.name}</h1></div>
 ${main}${btn('back',stack.at(-1)?.[0]?.startsWith('result:')?'К разгадке':'В дневник','primary','back')}
 ${running()?btn('target','К цели на карте','soft','map'):''}
 <details><summary>Объяснение ответа</summary><p>${txt(t.solution)}</p></details>${sources(t)}`
}
/* Optional souvenir. No name or file leaves the browser. */
function postcard(){
 return `<h2>Знаток летописей</h2><label class="picker">Имя на открытке<input id="cardName" type="text" maxlength="32" autocomplete="off" placeholder="Можно оставить пустым"></label>
 <small>Имя попадёт только на открытку. В дневник оно не записывается.</small>
 <img id="cardPreview" alt="Открытка о прохождении квеста">
 <a id="takeCard" download="Murom.png" class="primary">${icon('save')}Сохранить PNG</a>
 <p class="smallprint">Можно также удерживать изображение, чтобы сохранить его на телефоне.</p>`
}
async function bindCard(){
 const input=$('#cardName'),preview=$('#cardPreview'),button=$('#takeCard'),paint=$('#frontispiece')
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=900;canvas.height=1320
 function compose(){
  if(!input.isConnected)return
  g.fillStyle='#171329';g.fillRect(0,0,900,1320)
  if(paint.naturalWidth)g.drawImage(paint,0,paint.naturalHeight*.185,paint.naturalWidth,paint.naturalWidth*1.3,0,0,900,1170)
  const gradient=g.createLinearGradient(0,0,0,1320)
  for(const [x,c] of [[0,'#1b1935ca'],[.18,'#1b193500'],[.45,'#1b193500'],[.67,'#171329cf'],[.8,'#171329'],[1,'#171329']])gradient.addColorStop(x,c)
  g.fillStyle=gradient;g.fillRect(0,0,900,1320)
  g.strokeStyle='#ffcf80';g.lineWidth=2;g.strokeRect(25,25,850,1270)
  g.textAlign='center'
  function writeText(text,y,size,color='#ffedcd',face='Kurale'){
   do{g.font=size--+'px '+face}while(size>19&&g.measureText(text).width>772)
   g.fillStyle=color;g.fillText(text,450,y,778)
  }
  writeText('Т Р О П Ы   М У Р О М А',98,35,'#fff7e6','Manrope')
  writeText('Записка из прошлого',905,72)
  writeText('ЗНАТОК ЛЕТОПИСЕЙ',988,32,'#ffcb71','Manrope')
  writeText(input.value.trim()||'Муром',1090,78)
  writeText((demo?'Демо   ·   ':'')+'11 остановок   ·   Разгадано '+steps.filter(t=>s.answers[t.stopId]==='ok').length+' из '+steps.length,1210,31,'#ffdcac','Manrope')
  button.href=preview.src=canvas.toDataURL('image/png')
 }
 await document.fonts?.ready
 await paint.decode?.().catch(()=>{})
 compose()
 input.oninput=()=>{clearTimeout(input.timer);input.timer=setTimeout(compose,120)}
 input.onchange=compose
}

