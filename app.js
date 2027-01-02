'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const escapeHTML=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const txt=t=>escapeHTML(t).replace(/\n/g,'<br>')
const fmt=d=>d<1000?Math.round(d)+' м':(d/1000).toLocaleString('ru-RU',{maximumFractionDigits:1})+' км'
const plural=(n,f)=>n+' '+f[n%100>10&&n%100<15?2:n%10===1?0:n%10>1&&n%10<5?1:2]
const stages=n=>plural(n,['этап','этапа','этапов'])
const time=n=>[n>=60?Math.floor(n/60)+' ч':'',n%60?n%60+' мин':''].filter(Boolean).join(' ')
const btn=(a,t,cl='primary',i='')=>`<button class="${cl}" data-act="${a}">${i?icon(i):''}${t}</button>`
const ctl=(a,i,label,cl='round')=>`<button class="${cl}" data-act="${a}" aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}">${icon(i)}</button>`
const eyebrow=t=>`<div class="eyebrow">${t}</div>`
const tip=(s,type='')=>`<div class="tip ${type}">${icon('info')}<div>${s}</div></div>`
const row=(a,i,t,s='')=>`<button class="row" data-act="${a}">${icon(i)}<span>${t}${s?`<small>${s}</small>`:''}</span>${icon('more')}</button>`
const link=(url,title)=>`<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(title)}</a>`
const tabs=[['map','Карта'],['routes','Маршруты'],['journal','Дневник']]
const shell=$('#shell'),panel=$('#panel'),dock=$('#dock')
const uid='tropy.murom.2'+(window.TEST_STORAGE||'')
let places,byId,steps,routes,map,s,storeOK=true,mini=false,selected='',screen='',stack=[],tab='map',q='',era='',filter='',journalTab='finds'
let pos=null,watch=null,generation=0,staleTimer,noticeTimer,gps='off',demo=false,seen=new Set(),pending=null,offlineReady=false
const running=()=>s.active&&s.started&&!s.finished
const step=()=>Core.current(steps,s)
const stepBy=id=>steps.find(t=>t.stopId===id)
const target=()=>running()?stepBy(s.inspect)||step():null
const gpsQuest=()=>!!(running()&&!demo&&s.gps32&&!s.home32)
const enRoute=()=>gpsQuest()&&!s.inspect&&!!step()&&s.allowed32!==step().stopId
const splitQuest=()=>running()&&!s.inspect&&!s.home32
const count=()=>steps.filter(t=>s.answers[t.stopId]).length
const routeBy=id=>routes.find(r=>r.routeId===id)
const distance=p=>pos?Core.distance(pos,p):Infinity
const distanceText=p=>accurate()?fmt(distance(p))+' по прямой':pos?'Позиция неточная':''
const asset=path=>(window.BUNDLE?.assets[path]||path)
const get=async name=>{
 if(window.BUNDLE)return window.BUNDLE.data[name]
 const r=await fetch(name)
 if(!r.ok)throw Error(name)
 return r.json()
}
function restore(){
 try{return Object.assign(Core.fresh(),JSON.parse(localStorage.getItem(uid)||'{}'))}
 catch{storeOK=false;return Core.fresh()}
}
function save(){
 if(demo)return
 try{localStorage.setItem(uid,JSON.stringify(s));storeOK=true}catch{storeOK=false}
}
function toast(msg){
 clearTimeout(noticeTimer);$('#snack').textContent=msg;$('#snack').classList.add('visible')
 noticeTimer=setTimeout(()=>$('#snack').classList.remove('visible'),3400)
}
function remember(id){
 if(!s.opened.includes(id)){s.opened.push(id);save()}
}
const donePlaces=()=>Trail.unique(steps.filter(t=>s.answers[t.stopId]).map(t=>byId[t.anchor]))
const revealed=id=>!running()||!enRoute()&&id===target()?.anchor||donePlaces().some(p=>p.id===id)
const readyStep=t=>!running()||s.answers[t.stopId]||t===target()
let overview=false
function currentPoints(){
 if(Desk.preview)return [Desk.previewSpot()]
 if(running())return Trail.points(donePlaces(),byId[target().anchor])
 if(overview&&s.finished)return Trail.points(donePlaces(),null)
 return places.map(p=>({...p,state:s.opened.includes(p.id)?'visited':''})).sort((a,b)=>(a.id===selected?-1:b.id===selected?1:a.priority-b.priority))
}
function decorate(p,large,n,label){
 if(Desk.preview||running()||overview)return Trail.pin(p,large,n,label)
 const sym=p.state==='locked'?'lock':p.state==='visited'?'check':p.state==='now'?'flag':p.ordinal?'pin':typeof p.art==='string'?p.art:'pin'
 let big=large&&(typeof p.art==='number'||p.id in illustrations)
 return `${big?emblem(p):''}<span class="dot ${big?'tiny':''}">${p.ordinal&&p.state!=='visited'&&p.state!=='locked'?p.ordinal:icon(sym)}</span>${n>1?`<span class="amount">+${n-1}</span>`:''}${label?`<span class="pintext">${p.short}</span>`:''}`
}
function drawMap(){
 map.past=!Desk.preview&&(running()||overview)?donePlaces():[]
 const guided=!!Desk.preview||running()||overview
 const t=target(),prior=t&&steps[t.order-2]
 const live=t&&!s.inspect&&!Desk.preview&&!s.home32&&(enRoute()||!gpsQuest())
 const from=!gpsQuest()&&prior&&prior.anchor!==t.anchor?byId[prior.anchor]:null
 map.guide(live?byId[t.anchor]:null,live&&from||null)
 map.update(currentPoints(),guided,guided?'':selected)
 shell.classList.toggle('onQuest',!!running()&&!Desk.preview)
}
function openGroup(ids){
 if(Desk.preview)return Desk.endPreview()
 if(ids.length===1)return pinClick(ids[0])
 openPanel('group:'+ids.join(','))
}
function pinClick(id){
 if(overview)return openPanel('past:'+id)
 if(!running())return showPlace(id)
 if(target()?.anchor===id)return openTask()
 const list=steps.filter(t=>t.anchor===id&&s.answers[t.stopId])
 if(list.length)return openPanel('past:'+id)
 return focusTarget()
}
function showPlace(id){if(!revealed(id))return;if(pending?.id===id&&!running())dismiss();remember(id);drawMap();openPanel('place:'+id)}
// One dialog for the city map, all sheets and the embedded guide. Opening it never
// replaces the current task, stops the player or pushes a page onto the back stack.
const menu34=$('#menu34')
function markTab(k){
 tab=k==='book'?'map':k==='headphone'?'routes':k
 if(menu34.open)markMenu34()
}
function markMenu34(){
 const kind=screen.split(':')[0]
 const current=Desk.view()?tab:shell.classList.contains('storySheet')?'map':
  ['route','routes','headphone'].includes(kind)?'routes':kind==='journal'?'journal':tab
 for(const b of menu34.querySelectorAll('#sections34 button')){
  if(b.dataset.act==='tab:'+current)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
 }
}
let menuAnchor34=null
function positionMenu34(){
 const area=shell.getBoundingClientRect(),button=menuAnchor34?.getBoundingClientRect()
 const frame=menuAnchor34?.ownerDocument.defaultView.frameElement
 // Keep the menu beside its button in the desktop side panel and centred reader.
 const edge=button?.width&&area.width>436?
  Math.min(area.right,Math.max(area.left+326,button.right+(frame?.getBoundingClientRect().left||0)+12)):area.right
 const {style}=menu34
 style.setProperty('--viewport34',(edge-area.left)+'px')
 style.setProperty('--height34',area.height+'px')
 style.setProperty('--top34',Math.max(0,area.top)+'px')
 style.setProperty('--edge34',Math.max(0,innerWidth-edge)+'px')
}
function showMenu34(trigger){
 if(menu34.open)return
 menuAnchor34=trigger
 positionMenu34()
 const body=menu34.querySelector('.options34')
 body.innerHTML=settings()
 const layer=trigger?.dataset.act==='layersMenu35'||trigger?.dataset.go==='layersMenu35'
 const chapters=menu34.querySelector('.chapters35')
 chapters.hidden=!layer
 chapters.dataset.act=trigger?.dataset.go==='layersMenu35'?'chaptersFrame35':'timeline'
 chapters.querySelector('span').textContent=trigger?.dataset.go==='layersMenu35'?'Главы и задания':'Пройденные задания'
 const extra=body.querySelector('.rare25')
 extra.addEventListener('toggle',()=>{
  if(extra.open&&menu34.open)extra.querySelector('summary').scrollIntoView({block:'start'})
 })
 markMenu34()
 menu34.showModal()
 body.scrollTop=0
}
function bindMenu34(){
 $('#sections34').innerHTML=tabs.map(([key,t])=>`<button type="button" data-act="tab:${key}">${icon(key)}<span>${t}</span></button>`).join('')
 menu34.addEventListener('click',e=>{if(e.target===menu34)menu34.close()})
 menu34.addEventListener('close',()=>{
  if(menu34.open)return
  menuAnchor34=null
  menu34.querySelector('.options34').replaceChildren()
 })
 window.addEventListener('resize',()=>{if(menu34.open)positionMenu34()})
 window.addEventListener('pagehide',()=>{if(menu34.open)menu34.close()})
}
function gpsLabel(){
 if(demo)return pos?.accuracy>35?'Демо · ±'+Math.ceil(pos.accuracy)+' м':'Демо · без GPS'
 if(gps==='off')return 'Включить GPS'
 if(gps==='waiting')return 'Поиск GPS…'
 if(gps==='lost')return 'Нет сигнала'
 if(gps==='denied')return 'GPS запрещён'
 if(gps==='unsupported')return 'GPS недоступен'
 if(pos&&!map.inside(pos))return 'Вне карты'
 return pos?(pos.accuracy>(gpsQuest()?Way32.accuracy:35)?'Слабый · ':'GPS ' )+'±'+Math.ceil(pos.accuracy)+' м':'GPS'
}
function refreshStatus(){
 const el=$('#status')
 el.innerHTML=icon(demo?'walk':'gps')+gpsLabel()
 el.className='pill '+(demo?'demo':pos&&pos.accuracy<=35?'tracking':'')
 el.hidden=!demo&&gps==='off'
 for(const el of $$('[data-distance]')){
  let p=byId[el.dataset.distance]
  el.textContent=pos?distanceText(p):(el.dataset.empty||'')
  if(localFix()&&el.dataset.empty&&distance(p)>Math.max(pos.accuracy,12)){
   const [x,y]=Core.project(p),[a,b]=Core.project(pos)
   el.textContent+=' · '+['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][(Math.round(Math.atan2(x-a,b-y)*4/Math.PI)+8)%8]
  }
 }
 if(enRoute()&&panel.querySelector('.leg32')){
  const meter=panel.querySelector('.meters32')
  if(map.legGoal)meter.textContent=Way32.status(pos,map,watch===null?'GPS выключен':gps==='lost'?'Нет сигнала GPS':'Ищем сигнал GPS…')
  panel.querySelector('[data-act=retryGPS32]').hidden=watch!==null
 }
 if($('#signal'))$('#signal').textContent=signalDescription()
 for(const el of $$('#offline,#menuOffline34'))el.textContent=offlineText()
}
function focusedDock(p){
 const reading=s.last===p.id
 return `<div class="focus-strip"><button data-act="${reading?'read:':'place:'}${p.id}">${emblem(p)}
 <span><strong>${p.name}</strong><small data-distance="${p.id}" data-empty="${reading?'Вернуться к главе':'Открыть карточку'}"></small></span></button>
 ${ctl('unselect','close','Снять выделение')}</div>
 <div class="wide summary-place">${cover(p.scene,p.era,p.chapter,'','stage-cover')}
 <p class="reading-text">${txt(p.history)}</p>${album(p)}
 ${btn('read:'+p.id,'Читать в гиде','primary','book')}${row('place:'+p.id,'pin','Карточка места')}</div>`
}
function miniDock(){
 return `<button class="mini" data-act="expand">${walkMode?art(8):art(0)}<span>${walkMode?'Свободный квест-маршрут':running()?byId[target().anchor].name:s.started&&!s.finished?'Продолжить квест':'Выбрать квест-маршрут'}</span>${icon('up')}</button>`
}
function dockHTML(){
 if(Desk.preview)return Desk.previewDock()
 const r=routes[0], t=target(), playing=running()&&t, finished=s.finished
 if(overview&&s.finished)return `<section class="summaryMap"><h2>Путь раскрыт</h2><p>Весь квест-маршрут · ${Quests.captionNow()}. Пунктир соединяет места в порядке открытия.</p><div class="actions">${btn('postcard','Открытка','primary','save')}${btn('finishMap','К итогам','soft')}</div></section>`
 if(mini&&!isWide())return miniDock()
 if(!playing&&selected&&byId[selected])return focusedDock(byId[selected])
 const fold=ctl('fold','down','Свернуть','fold')
 if(!playing&&walkMode)return fold+walkDock()
 if(!playing)return fold+Desk.home()
 return fold+journeyDock(t)
}
function isWide(){return $('#viewport').clientWidth>=840}
function format(width){
 const display=$('#viewport'),height={320:568,390:844,430:932}
 if(!height[width])width=0
 display.style.width=width?width+'px':''
 display.style.height=width?height[width]+'px':''
 $('#viewSelector').hidden=!width
 document.body.classList.toggle('phoneview',!!width)
 for(const x of $$('#viewSelector button'))x.setAttribute('aria-pressed',String(x.dataset.act==='format:'+width))
 drawDock()
 $('#atlas').inert=!!screen&&(shell.classList.contains('storySheet')?shell.classList.contains('paperFull')&&!shell.classList.contains('split32'):!isWide())
 map.resize()
}
function drawDock(){
 shell.classList.toggle('welcomeMode', !running()&&!Desk.preview&&!selected&&!overview&&!walkMode&&!mini)
 dock.dataset.fix=fixSignature()
 dock.innerHTML=dockHTML()
 dock.scrollTop=0
 shell.classList.toggle('compact',mini&&!isWide())
 drawMap();refreshStatus()
}
function toggleMapSound(){
 const button=$('#mapFold29 [data-act="mapSound29"]'),audio=panel.querySelector('.deck audio')
 if(!button||!audio)return
 const playing=!audio.paused
 button.innerHTML=icon(playing?'pause':'play')
 button.setAttribute('aria-label',playing?'Пауза':'Слушать')
 button.title=button.getAttribute('aria-label')
}
function mapAccess(active){
 panel.inert=active
 $('#mapFold29').hidden=!active
 document.querySelector('#shell>header').inert=!active&&!panel.hidden
 $('#atlas').inert=!active&&!panel.hidden&&(!isWide()||shell.classList.contains('storySheet'))
}
function sizeStage(full,focus=true,split=false){
 if(!full)Stage.release()
 if(!shell.classList.contains('storySheet'))return
 shell.classList.toggle('paperFull',full)
 shell.classList.toggle('split32',split&&full)
 const foldButton=panel.querySelector('[data-act=fold32]')
 if(foldButton)foldButton.hidden=!split
 const b=panel.querySelector('[data-act=paperSize]')
 b?.setAttribute('aria-label','Открыть карту')
 b?.setAttribute('aria-expanded',String(!full))
 mapAccess(!full)
 if(full){
  if(split){
   document.querySelector('#shell>header').inert=false;$('#atlas').inert=false
   requestAnimationFrame(()=>{if(shell.classList.contains('split32')){map.resize();bindGoal()}})
   setTimeout(()=>{if(shell.classList.contains('split32')){map.resize();bindGoal()}},760)
  }
  if(focus)b?.focus({preventScroll:true})
  return
 }
 const fold=$('#mapFold29'),audio=panel.querySelector('.deck audio')
 fold.innerHTML=(audio?ctl('mapSound29','play','Слушать','glass29 disc29'):'<span></span>')+
  btn('paperSize','Свернуть карту','glass29 fold29','up')+
  ctl('waypoint:'+target().anchor,'pin','Ориентир','glass29 disc29')
 if(audio){
  audio.addEventListener('play',toggleMapSound)
  audio.addEventListener('pause',toggleMapSound)
  toggleMapSound()
 }
 if(focus)fold.querySelector('.fold29').focus({preventScroll:true})
 requestAnimationFrame(()=>{if(!fold.hidden){map.resize();bindGoal()}})
}
function mapFromStage(){
 if(!shell.classList.contains('storySheet')||Stage.quiet()||!panel.animate||isWide())return toMap()
 const id=screen
 const motion=panel.animate([{transform:'translateY(0)'},{transform:'translateY(5px)',offset:.18},{transform:'translateY(100%)',opacity:.25}],{duration:680,easing:'cubic-bezier(.36,.03,.35,1)'})
 motion.onfinish=()=>{if(screen===id)toMap()}
}
function toMap(reset=false){
 Stage.release()
 if(Desk.view())Desk.hide()

 if(reset)overview=false
 shell.classList.remove('storySheet','paperFull','split32')
 releasePlayer()
 stack=[];screen='';panel.hidden=true;mapAccess(false);panel.innerHTML='';selected=reset?'':selected
 shell.classList.remove('reading');dock.inert=false
 document.querySelector('header').inert=false;document.querySelector('#atlas').inert=false
 markTab('map');drawDock();syncMini()
 if(reset)map.fit()
}
function openPanel(what,replace=false){
 if(Desk.view())Desk.hide()
 if(running()){
  const [kind,key]=what.split(':')
  if(['reader','note','place','past'].includes(kind)&&key!=='general'&&!revealed(key))return
  if(['treasure','result'].includes(kind)&&!s.answers[key])return
 }
 if(screen&&!replace)stack.push([screen,panel.querySelector(':scope > .body.scroll28')?.scrollTop??panel.scrollTop,shell.classList.contains('storySheet')&&!shell.classList.contains('paperFull'),shell.classList.contains('split32')])
 screen=what;renderPanel()
}
function back(){
 if(!stack.length)return mapFromStage()
 const [what,top,expanded,split]=stack.pop();screen=what;renderPanel();(panel.querySelector(':scope > .body.scroll28')||panel).scrollTop=top
 if(expanded)sizeStage(false);else if(!split&&shell.classList.contains('split32'))sizeStage(true,false)
}
function renderPanel(keep=false){
 Stage.release()

 const inStage=shell.classList.contains('storySheet'),full=shell.classList.contains('paperFull'),wasSplit=shell.classList.contains('split32')
 releasePlayer()
 const scroll=keep?panel.scrollTop:0
 const [type,id]=screen.split(':'),p=byId[id]
 const route=id&&routeBy(id)
 const [heading,content]=page(type,id,p,route)
 panel.dataset.type=type
 const folding=running()&&['task','result'].includes(type)
 shell.classList.remove('split32')
 shell.classList.toggle('storySheet',!!folding)
 shell.classList.toggle('paperFull',!!folding&&(!keep||full))
 if(running()&&type==='task')s.view=screen
 else if(type==='result'&&s.inspect===id)s.view=screen
 if(folding)save()
 panel.hidden=false;shell.classList.add('reading')
 dock.inert=true;mapAccess(false)
 const toolbar=folding?
  ctl('back','back','Назад')+Stage.signature(false)+btn('fold32','Свернуть карту','glass29','up')+btn('paperSize',Stage.mapLabel,'glass29 openMap29','map')+ctl('layersMenu35','layers','Меню и пройденные задания','round layers35')+Stage.menuButton(false):
  ctl('back','back','Назад')+'<b>'+heading+'</b>'+Stage.menuButton(false)
 panel.innerHTML=`<div class="panelbar">${toolbar}</div><div class="body">${content}${!storeOK?tip('Браузер заблокировал хранилище. Состояние доступно только до закрытия страницы.','warn'):''}</div>`
 if(folding){
  sizeStage(!keep||full,false,type==='task'&&splitQuest()&&(!keep||wasSplit))
  if(!inStage&&!keep)Stage.enter(panel)
 }
 const bar24=panel.querySelector('.body>.sticky24,.body>.next32')
 if(bar24){
  panel.appendChild(bar24)
  panel.querySelector('.body').classList.add('scroll28')
 }
 if(folding)panel.querySelector('.body').classList.add('scroll28')
 const scrolling=panel.querySelector('.body.scroll28')
 if(scrolling)scrolling.prepend(panel.querySelector('.panelbar'))
 if(type==='recordings')LocalClips.bind()
 if(type==='postcard')bindCard()
 if(type==='book')listPlaces()
 if(type==='task')bindTask()
 if(type==='note')bindNote(id)
 bindAudio()
 if(folding&&s.inspect===id){
  pinRecording32()
  if(!keep)Stage.focusSolution(panel.querySelector('.solved33'),false)
 }
 refreshStatus()
 panel.scrollTop=scroll
 if(!keep){
  const bar=panel.querySelector('.panelbar')
  bar.setAttribute('tabindex','-1');bar.focus({preventScroll:true})
 }
}
function page(type,id,p,r){
 switch(type){
  case 'group':return ['На этом участке',`<h2>Выберите место</h2>${id.split(',').map(key=>{const x=currentPoints().find(v=>v.id===key)||byId[key];return placeRow(x,'pin:'+key,x.state==='locked'?'Сюжетный этап закрыт':x.state==='now'?'Текущая остановка':x.state==='next'?'Следующая остановка':null)}).join('')}${btn('focus:'+id.split(',')[0],'Приблизить участок','soft','fit')}`]
  case 'stops25':return ['Моя подборка',Plans.list()]
  case 'suggest25':return ['Подбор маршрута',Plans.suggestions()]
  case 'way28':return ['Ориентир',Plans.directions()]
  case 'saved25':return ['План поездки',Plans.savedPage()]
  case 'portion25':return ['Квест-маршрут',Plans.breakPane()]
  case 'headphone':return ['Гид по Мурому',guideView()]
  case 'reader':return ['Глава '+number2(p.guideOrder)+' / '+places.length,storyView(p)]
  case 'treasure':return ['Моя находка',treasureView(stepBy(id))]
  case 'routes':return ['Маршруты',Desk.tasks()]
  case 'packs':return ['Без интернета',Desk.packPage()]
  case 'postcard':return ['Открытка',postcard()]
  case 'skipCheck':return ['Подсказка',`<h2>Открыть разгадку?</h2><p>Вы сможете продолжить квест-маршрут. Задание будет отмечено как пропущенное.</p>${btn('skipYes','Открыть разгадку','primary','book')}${btn('back','Ещё подумаю','soft')}`]
  case 'route':return ['О квест-маршруте',Desk.sheet(id==='ages'?'city':id)]
  case 'book':return ['Места и поиск',book()]
  case 'place':return ['История места',placeView(p)]
  case 'note':return ['Личная заметка',noteView(p)]
  case 'journal':return ['Дневник',journal()]
  case 'timeline':return [Quests.title(),timeline()]
  case 'task':return [Quests.title(),taskView(stepBy(id))]
  case 'result':return [Quests.title(),resultView(stepBy(id))]
  case 'past':return ['Открытые главы',`<h2>${p.name}</h2>${steps.filter(t=>t.anchor===id&&s.answers[t.stopId]).map(t=>row('result:'+t.stopId,'check',t.title)).join('')}${row('place:'+id,'book','История места')}`]
  case 'waypoint':return ['Остановка',`<div class="place-title">${emblem(p)}<h2>${p.name}</h2></div><p>${txt(p.location)}</p><p data-distance="${p.id}"></p>${p.warning?tip(txt(p.warning)):''}${Visit.photo(p.id,true)}<p>Расстояние указано по прямой. Сверяйтесь с указателями и переходами. Если GPS неточен, нажмите «Открыть задание».</p>${Visit.report(p.name,Quests.title())}<div class="sticky24">${btn('task','Открыть задание','primary','openStage')}</div>`]
  case 'recordings':return ['Мои записи',LocalClips.page(id)]
  case 'removeClip':return ['Мои записи',`<h2>Отключить запись?</h2><p>Копия и её расшифровка исчезнут из путеводителя. Сам файл на телефоне останется.</p>${btn('eraseClip:'+id,'Удалить копию','danger')}${btn('back','Отмена','plain')}`]
  case 'gps':return ['Геолокация',['city','brief'].includes(id)?Desk.statement(id):gpsView(id)]
  case 'end':return ['Финал',finishView()]
  case 'replay':return ['Начать сначала',`<h2>Повторить квест «${Prep.titles[id||Quests.current()]}»?</h2><p>Ответы текущего прохождения сотрутся. Заметки, открытые места и полученная награда останутся.</p>${btn('confirmReplay'+(id?':'+id:''),'Начать заново','primary','repeat')}${btn('back','Отмена','plain')}`]
  case 'delete':return ['Заметки',`<h2>Удалить заметки карты?</h2><p>Заметки к аудиогиду и короткому квесту сохранятся. Отменить удаление нельзя. Перед удалением можно сохранить копию.</p>${btn('export','Скачать копию','soft','save')}${btn('confirmDelete','Удалить заметки','danger')}${btn('back','Отмена','plain')}`]
 }
}
function book(){
 const options=(arr,val)=>arr.map(([k,t])=>`<option value="${escapeHTML(k)}" ${val===k?'selected':''}>${escapeHTML(t)}</option>`).join('')
 return `<h1>${running()?'Открытые места':'Места Мурома'}</h1>
 ${running()?'<p class="smallprint">В поиске только ваша часть тропы. Чтобы увидеть все места, выберите свободный квест-маршрут.</p>'+btn('free','Свободный квест-маршрут','soft','walk'):''}
 <label class="search">${icon('search')}<input type="search" id="query" placeholder="Место, улица или имя" aria-label="Поиск мест" value="${escapeHTML(q)}"></label>
 <div class="filters"><label><select aria-label="Эпоха" id="era"><option value="">Все эпохи</option>${options([...new Set(places.map(p=>p.era))].map(x=>[x,x]),era)}</select>${icon('down')}</label>
 <label><select aria-label="Маршрут" id="filter"><option value="">Все маршруты</option>${options(routes.map(r=>[r.routeId,r.title]),filter)}</select>${icon('down')}</label></div>
 <div class="listhead"><b id="num"></b>${btn('near',pos?'Сначала рядом':'Рядом со мной','small','gps')}</div><div id="results"></div>`
}
function listPlaces(){
 const list=places.filter(p=>revealed(p.id)&&(!era||p.era===era)&&(!filter||p.routeIds.includes(filter))&&Core.normalize([p.name,p.short,p.location,p.history].join(' ')).includes(Core.normalize(q)))
 if(accurate())list.sort((a,b)=>distance(a)-distance(b))
 $('#num').textContent=plural(list.length,['место','места','мест'])
 $('#results').innerHTML=list.map(p=>placeRow(p)).join('')||`<p>Ничего не найдено.</p>${btn('reset','Сбросить фильтры','soft')}`
}
function placeRow(p,action,sub){
 return `<button class="place-row" data-act="${action||'place:'+p.id}">${emblem(p)}<span><b>${p.name}</b><small>${sub||p.era}${pos?' · '+distanceText(p):''}</small></span>${icon(s.stars.includes(p.id)?'bookmark':'more')}</button>`
}
const mappedAudio={"asc": 3, "kalach": 2, "exhibit": 4, "merchant": 5, "troits": 9, "couple": 10, "ann": 11, "square": 13, "zv": 14, "park": 17, "hill": 20, "ilya": 21, "emb": 22, "kosma": 23, "smol": 24, "ermak": 31, "victory": 34},audioTitles={"asc": "Вознесенская церковь", "kalach": "Муромский калач", "exhibit": "Историко-художественный музей", "merchant": "История древнего Мурома", "troits": "Троицкий монастырь", "couple": "Пётр и Феврония", "ann": "Благовещенский монастырь", "square": "Площадь Крестьянина", "zv": "Дом Зворыкина", "park": "Окский парк", "hill": "Смотровая площадка", "ilya": "Илья Муромец", "emb": "Набережная Оки", "kosma": "Церковь Космы и Дамиана", "smol": "Смоленская церковь", "ermak": "Сквер Ермакова", "victory": "Площадь Победы"}
function audioLink(p){return mappedAudio[p.id]&&!running()?row('listen:city-'+mappedAudio[p.id],'headphone',audioTitles[p.id],'Слушать в «Муроме сквозь века»'):''}
function album(p){
 const d=TOUR.city[mappedAudio[p.id]-1]
 const pics=d?.pics.filter(a=>!a.plan&&a.src!==Visit.photos[p.id]?.[0])||[]
 if(!pics.length)return ''
 return `<details class="fieldAlbum"><summary>Фотографии места · ${pics.length}</summary>${pics.map(a=>`<figure><img loading="lazy" src="${a.src}" alt="${escapeHTML(a.cap||d.name)}"><figcaption>${escapeHTML(a.cap||d.name)}</figcaption></figure>`).join('')}</details>`
}
function placeView(p){
 const nearby=places.filter(v=>revealed(v.id)&&v.id!==p.id).sort((a,b)=>Core.distance(a,p)-Core.distance(b,p)).slice(0,2)
 const t=target()
 return `${placeCover(p,p.era,p.name,'place-cover')}
 <div class="location">${escapeHTML(p.location)} <span data-distance="${p.id}"></span></div>
 ${btn('focus:'+p.id,'На карте','soft','map')}
 ${t?.anchor===p.id?btn('task','Открыть задание','primary','openStage'):''}${Visit.photo(p.id)}
 <p class="reading-text">${txt(p.history)}</p>${album(p)}
 ${Visit.report(p.name,p.location)}
 ${p.warning?tip(txt(p.warning)):''}${audioLink(p)}${row('read:'+p.id,LocalClips.src(p)?'headphone':'book',p.chapter,LocalClips.src(p)?'Слушать и читать':'Читать главу гида') }
 ${s.notes[p.id]?`<h3>Моя заметка</h3><div class="mynote">${txt(s.notes[p.id])}</div>`:''}
 ${nearby.length?'<h3>Рядом на карте</h3>':''}${nearby.map(v=>placeRow(v,null,fmt(Core.distance(v,p))+' от этого места')).join('')}`
}
function noteView(p){
 return `<h2>${p?p.name:'Впечатления от квест-маршрута'}</h2><p class="muted">${demo?'Демо · заметка исчезнет при выходе.':'Сохраняется автоматически в этом браузере.'}</p>
 <textarea id="writing" maxlength="8000" aria-label="Текст заметки" placeholder="Что хочется запомнить?">${escapeHTML(s.notes[p?.id||'general']||'')}</textarea>
 <small id="saved" role="status"></small>${btn('back','Готово','primary','check')}<p class="smallprint">Чтобы удалить эту заметку, очистите поле. Все заметки можно скачать в дневнике.</p>`
}
function bindNote(id){
 $('#writing').oninput=e=>{
  const val=e.target.value
  if(val.trim())s.notes[id]=val;else delete s.notes[id]
  save();$('#saved').textContent=demo?'Только в демо':storeOK?'Сохранено на устройстве':'Хранилище недоступно'
 }
}
function exportNotes(){
 const notes=Object.entries(s.notes).map(([id,text])=>({id,place:byId[id]?.name||'Впечатления от квест-маршрута',text}))
 const b=new Blob([JSON.stringify({app:'Тропы Мурома',notes:notes.concat(Desk.notes())},null,2)],{type:'application/json;charset=utf-8'})
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Tropy-notes.json'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function hasNotes33(){return Object.values(s.notes).some(n=>n?.trim())||Desk.notes().length>0}
function journal(){
 const sections=[['finds','Находки']]
 if(s.stars.length||Object.values(Prep.get('tropy.murom.tour.1').mark||{}).some(Boolean))sections.push(['stars','Избранное'])
 if(hasNotes33())sections.push(['notes','Заметки'])
 if(!sections.some(([key])=>key===journalTab))journalTab='finds'
 const notes=Object.entries(s.notes).filter(([id])=>id==='general'||revealed(id)),ids=(journalTab==='stars'?s.stars:s.opened).filter(revealed)
 const empty=journalTab==='stars'?'На этом маршруте пока нет сохранённых мест.':'Откройте место на карте или в списке. Здесь появится его история.'
 return `<h1>Полевой дневник</h1>
 ${demo?tip('Это учебное прохождение. При выходе из демо вернётся ваш основной дневник.'):''}
 <div class="award ${s.badge?'won':''}">${seal(s.badge?"award":"compass")}<div>${eyebrow(s.badge?'Получена награда':'Мои открытия')}<h3>${s.badge?Quests.award():'Открыто мест · '+s.opened.length+' из '+places.length}</h3><small>${s.badge?'Открыто мест · '+s.opened.length+' из '+places.length:'Завершите квест, чтобы получить знак.'}</small></div></div>
 ${Quests.journalRows()}
 ${sections.length>1?`<div class="seg">${sections.map(([id,t])=>btn('jtab:'+id,t,'small '+(journalTab===id?'sel':''))).join('')}</div>`:''}
 ${Desk.diaryAdd()}
 ${journalTab==='finds'?trophyShelf()+fieldPages():''}
 ${journalTab==='notes'?`${notes.map(([id,text])=>row('note:'+id,'note',byId[id]?.name||'Впечатления',txt(text.slice(0,95)))).join('')}
 ${notes.length||Desk.notes().length?`${btn('export','Скачать все заметки','plain','save')}${notes.length?btn('delete','Очистить заметки карты','plain red'):''}`:'<p>На этом маршруте нет заметок.</p>'}`:
 `${!ids.length&&journalTab==="stars"&&Desk.diaryAdd()?'':ids.length?[...ids].reverse().map(id=>placeRow(byId[id])).join(''):`<p>${empty}</p>${btn('tab:book','Найти место','soft','search')}`}`}
 <small>Данные хранятся в этом браузере без синхронизации.</small>`
}
function fieldPages(){
 if(!count())return ''
 return `<details class="fieldPages"><summary>Разгадки и материалы · ${count()}</summary>${steps.filter(t=>s.answers[t.stopId]).map(t=>row('result:'+t.stopId,s.answers[t.stopId]==='ok'?'check':'book',t.title,byId[t.anchor].short)).join('')}</details>`
}
function timeline(){
 const t=stepBy(s.inspect)||step()
 return `${cover(routeBy(Quests.current()).scene,Quests.title(),count()+' из '+Quests.ofTotal(Quests.current()),Quests.captionNow(),'stage-cover')}
 ${s.finished?btn('end','Итоги квеста','primary','award'):btn('resume','Продолжить квест','primary','routes')}
 ${running()?btn('free','Свободный квест-маршрут','plain','walk'):''}
 <p class="smallprint">Виден только пройденный путь и одна цель. Пунктир ведёт к текущей цели по карте и сокращается по мере движения. Новая цель появится после разгадки.</p>
 ${steps.filter(v=>s.answers[v.stopId]||v===t).map(v=>{
 const done=s.answers[v.stopId],now=t===v
 return `<button class="stage ${now?'active':''}" ${done?'data-act="result:'+v.stopId+'"':now?'data-act="resume"':'disabled'}><span>${v.order}</span><div>${v.title}<small>${done?(done==='ok'?'Разгадано':'Пропущено')+' · '+byId[v.anchor].short:now?'Сейчас · '+byId[v.anchor].short:'Закрыто'}</small></div>${icon(done==='skip'?'forward':done?'check':now?'flag':'lock')}</button>`
 }).join('')}${btn('replay','Пройти заново','plain','repeat')}`
}
function taskView(t){
 const p=byId[t.anchor]
 if(s.answers[t.stopId])return resultView(t)
 if(enRoute()){
  const warning=p.warning||''
  return Stage.approach({name:p.name,where:'waypoint:'+p.id,stop:'Задание '+t.order+' из '+steps.length})+
   audioBox(t,true)+Stage.onWay({warning})+Visit.report(p.name,Quests.title())
 }
 return audioBox(t)+taskContent(t)
}
function taskContent(t){
 const p=byId[t.anchor],a=t.task,draft=s.drafts[t.stopId]
 let controls
 if(a.kind==='choice')controls=a.choices.map((o,i)=>`<button data-act="answer:${i}" class="option"><span>${String.fromCharCode(1040+i)}</span>${escapeHTML(o)}</button>`).join('')
 else if(a.kind==='text')controls=`<form id="answerForm"><input id="answer" type="text" autocomplete="off" aria-label="Ответ" placeholder="Ваш ответ" value="${escapeHTML(draft||'')}" required maxlength="200"><button class="primary">Проверить</button></form>`
 else controls=`<form id="answerForm">${t.pairs.map((k,j)=>`<label class="pair">${escapeHTML(k)}<select required><option value="">Выберите</option>${t.variants.map((v,i)=>`<option value="${i}" ${String(i)===draft?.[j]?'selected':''}>${escapeHTML(v)}</option>`).join('')}</select></label>`).join('')}<button class="primary">Проверить пары</button></form>`
 const clue=t.clue?`<details class="clue" open><summary>${t.clueTitle||'Путевая заметка'}</summary><blockquote>${txt(t.clue)}</blockquote></details>`:''
 const reveal=t.reveal?`<section class="reveal">${btn('reveal','Проявить чернила','soft','sun')}<blockquote hidden>${txt(t.clue)}</blockquote></section>`:clue
 return `${Stage.narrative(t.excerpt)}
 <h3 class="question prompt29">${txt(a.question)}</h3>
 ${t.image?`<figure><img alt="${escapeHTML(t.alt)}" src="${asset(t.image)}"></figure>`:''}
 ${s.answers[t.stopId]?clue:reveal}
 ${s.answers[t.stopId]?solution33(t):`<div class="attempt33">
 <div class="options ${t.image?'number-options':''}">${controls}</div>
 <div role="status" id="feedback"></div>
 <div class="actions">${btn('hint','Подсказка','plain','hint')}${btn('skip','Пропустить','plain')}</div>
 <div id="help" ${s.hints[t.stopId]?'':'hidden'}>${tip(txt(a.hint))}</div></div>`}
 ${Visit.report(t.title,Quests.title()+' · '+p.name)}`
}
function bindTask(){
 const f=$('#answerForm');if(!f)return
 function input(){return $('#answer')?$('#answer').value:$$('#answerForm select').map(x=>x.value)}
 f.oninput=()=>{s.drafts[step().stopId]=input();save()}
 f.onsubmit=e=>{e.preventDefault();answer(input())}
}
function answer(value,skip=false){
 const t=step()
 if(!t||enRoute()||screen!=='task:'+t.stopId)return
 if(!skip&&!Core.check(t.task,value)){
  const hint=t.task.kind==='text'&&!/[a-zа-яё]/i.test(value)?'Введите ответ буквами.':t.task.kind==='match'?'Проверьте выделенные пары.':'Пока не сходится. Попробуйте ещё раз.'
  $('#feedback').innerHTML=tip(hint,'warn')
  if(t.task.kind==='choice')$$('.option')[Number(value)]?.classList.add('wrong')
  if(t.task.kind==='match')$$('.pair select').forEach((el,i)=>el.classList.toggle('wrong',String(t.task.key[i])!==el.value))
  $('#feedback').scrollIntoView({block:'nearest'});return
 }
 // Keep the task, expanded transcript and audio element mounted. Only the response controls change.
 const attempt=panel.querySelector('.attempt33')
 if(!attempt)return
 Core.solve(s,t,skip);s.view=screen
 save();drawDock()
 attempt.outerHTML=solution33(t)
 panel.append(panel.querySelector('.body>.next32'))
 sizeStage(true,false)
 pinRecording32()
 Stage.focusSolution(panel.querySelector('.solved33'))
 if(!skip)Trail.signal()
}
function solution33(t){
 const ok=s.answers[t.stopId]==='ok',current=s.inspect===t.stopId
 const right=t.task.kind==='text'?t.task.key[0]:t.task.kind==='match'?t.task.key.map((v,i)=>t.pairs[i]+' — '+t.variants[v]).join('\n'):t.task.choices[t.task.key]
 return `${Stage.solution(ok?'Верно!':'Разгадка',right,t.solution)}
 ${ok&&t.treasure?arrivalReward(t):''}
 ${current?btn('advance','Дальше'+icon('forward'),'next32'):btn('back','Вернуться','soft')}
 ${row('place:'+t.anchor,'book',byId[t.anchor].name,byId[t.anchor].media.audio?'Слушать об этом месте и смотреть фотографии':'История места')}`
}
function resultView(t){
 return `${audioBox(t)}${taskContent(t)}`
}
function openTask(){
 const t=target()
 if(!t)return
 clearTimeout(noticeTimer);$('#snack').classList.remove('visible');dismiss()
 if(!enRoute())remember(t.anchor)
 drawDock()
 if(screen==='task:'+t.stopId||screen==='result:'+t.stopId){sizeStage(true,true,enRoute());return}
 bindGoal()
 openPanel('task:'+t.stopId)
 if(enRoute())checkNearby()
}
function reach32(manual=false){
 if(!running()||s.inspect||!step())return
 const t=step()
 if(manual){s.gps32=false;stopGPS()}
 else if(!enRoute()||!Way32.arrived(pos,byId[t.anchor]))return
 s.allowed32=t.stopId;remember(t.anchor);save()
 const same=screen==='task:'+t.stopId
 const deck=(same?panel:$('#miniAudio')).querySelector('.deck')
 if(deck?.querySelector('.locked32')&&deck.dataset.key===t.stopId){
  const fragment=document.createElement('template')
  fragment.innerHTML=audioBox(t)
  switchTranscript(deck,fragment.content)
 }
 drawDock()
 if(!manual)Trail.signal()
 if(same&&deck){
  panel.querySelector('.leg32')?.remove()
  panel.querySelector('.access32')?.remove()
  panel.querySelector('.report24')?.remove()
  deck.insertAdjacentHTML('afterend',taskContent(t));bindTask()
  panel.scrollTop=0;panel.querySelector('.body').scrollTop=0;sizeStage(true,false)
 }else if(!screen||same||screen==='waypoint:'+t.anchor){
  if(same)renderPanel()
  else{stack=[];screen='';openTask()}
 }
 if(!manual&&screen==='task:'+t.stopId){
  const status=document.createElement('span')
  status.setAttribute('role','status');status.className='sr32';panel.append(status)
  status.textContent='Вы на месте. Текст и задание открыты.'
 }
}
function advance(){
 const last=stepBy(s.inspect)
 if(!last||!['task:'+last.stopId,'result:'+last.stopId].includes(screen))return
 releasePlayer(true)
 if(demo&&last.order>=3)return Plans.finish('sample')
 s.inspect=null;s.active=true;s.view=''
 if(!step()){
  s.finished=true;s.badge=true;s.active=false;save()
  stopGPS();toMap();openPanel('end');return
 }
 s.allowed32=gpsQuest()&&step().anchor===last.anchor&&s.allowed32===last.stopId?step().stopId:null
 save();toMap()
 if(demo)fakeFix(false,true)
 openTask()
}
function finishView(){
 const ok=steps.filter(t=>s.answers[t.stopId]==='ok').length
 return `<div class="prize">${seal("award")}</div>${eyebrow(demo?'Демо · финал':'Награда за маршрут')}<h1>${Quests.award()}</h1>
 <p>${routeBy(Quests.current()).finish||'«Записка из прошлого» завершена. Вы сопоставили две версии судьбы Глеба. Летописный рассказ и догадка исследователя по-разному отвечают на вопрос о виновнике. Что убедило вас?'}</p>
 <div class="award"><div><h3>${ok} из ${steps.length} разгадано</h3><small>Пропущено · ${steps.length-ok} &nbsp; Подсказок · ${Object.keys(s.hints).length}</small></div></div>
 ${btn('myRoute','Вся тропа на карте','primary','map')}${btn('postcard','Открытка с маршрутом','soft','award')}
 ${btn('tab:journal','Мой дневник','soft','journal')}
 ${row('timeline','book','Вернуться к главам')}${row('tab:routes','routes','Другие истории')}
 ${btn('replay','Пройти заново','plain','repeat')}${demo?btn('exitDemo','Выйти из демо','soft'):''}`
}
function signalDescription(){
 if(demo)return 'Учебные координаты. Датчик телефона не используется.'
 if(pos&&!map.inside(pos))return 'Вы вне карты центра Мурома. Доступны расстояния и ручное открытие.'
 if(pos)return 'Точность ±'+Math.ceil(pos.accuracy)+' м. '+(pos.accuracy>(gpsQuest()?Way32.accuracy:35)?'Сигнал слабый. Можно продолжить без GPS.':'Координаты обновляются.')+(pos.heading==null?' Курс движения пока неизвестен.':' Курс '+Math.round(pos.heading)+'°.')
 return {off:'Геолокация выключена.',waiting:'Ждём первую позицию…',denied:'Доступ запрещён. Разрешение можно изменить в настройках браузера.',lost:'Данные устарели или нет сигнала. Поиск продолжается.',unsupported:'Для живого GPS нужен браузер с геолокацией и защищённая ссылка HTTPS. Откройте полную версию в Safari или Chrome.'}[gps]
}
function gpsView(id){
 return `<div class="hero">${art(8)}</div><h2>Где я на карте?</h2>
 <p>Координаты остаются на устройстве. Траектория не записывается и не отправляется. Звук сам не включится.</p>
 <p>На карте появятся ваша позиция и круг точности. На квест-маршруте текст и задание откроются в 5 м от цели. В пути можно слушать запись.</p>
 ${tip('<span id="signal"></span>')}
 <p>Пока экран заблокирован или браузер свёрнут, GPS может не обновляться.</p>
 <div class="sticky24">${demo?btn('exitDemo','Выйти из демо','primary'):watch!==null?btn('stop','Выключить GPS','soft','gps'):btn('allow'+(id==='start'?':start':''),'Разрешить геолокацию','primary','gps')}
 ${btn(id==='start'?'manual':'manualMode','Продолжить без GPS','plain','walk')}</div>`
}
function offlineText(){
 if(window.BUNDLE)return 'Автономный файл. Карта, задания и иллюстрации встроены. Установка доступна в полной веб-версии.'
 if(offlineReady)return 'Карта и тексты доступны офлайн.'
 if(!navigator.onLine)return 'Нет сети. Открываются только сохранённые материалы.'
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return 'Автономное сохранение требует HTTPS или localhost.'
 return 'Сохраняем карту и тексты. Оставьте страницу открытой и дождитесь подтверждения.'
}
function settings(){
 return `${row('tab:book','pin','Места на карте')}
 ${row('edit25','compass','Изменить мои предпочтения','Режим прохождения, текст, тема и звук')}
 ${Prep.recommendations&&Prep.pref.done?row('suggest25','routes','Моя подборка','Вернуться к рекомендациям'):''}
 ${Desk.packRow()}
 ${Desk.view()?row('guideMap34','gps','Геолокация','На карте квест-маршрута'):row('gps','gps','Геолокация',gpsLabel())}
 ${demo?row('exitDemo','walk','Выйти из демо'):row('demo','walk','Попробовать дома','Три задания без сохранения')}
 ${hasNotes33()?row('jtab:notes','note','Заметки и экспорт'):''}
 <details class="rare25"><summary>Дополнительно</summary>
 ${row('clip:'+(s.last||'bank'),'headphone','Своя озвучка','Запись с устройства')}
 ${row('fit','fit','Показать весь центр')}${row('compass','compass','Ориентация карты','По курсу движения, если он доступен')}
 <div class="viewOption">${row('format:390','fit','Вид на телефоне','Открыть узкую версию на компьютере')}</div>
 <h3>Как пользоваться картой</h3><p>Двигайте карту пальцем и меняйте масштаб щипком. Прицел возвращает к вашей позиции. Весь центр и ориентация по курсу доступны в меню «Дополнительно».</p>
 <p>Числа со знаком «+» объединяют места. В квесте оранжевая метка отмечает текущую остановку, а галочки — пройденные. Пунктир ведёт к текущей цели по карте и сокращается по мере движения. Следующая цель появляется после разгадки.</p>
 ${tip('Дорожки на карте взяты из OpenStreetMap. Путь между заданиями ещё не проверен. Переходите дороги только по разрешённым переходам. Закрытые участки и неудобные спуски можно пропустить.')}
 <h3>Без сети</h3><p id="menuOffline34">${offlineText()}</p><p>В полной версии на iPhone откройте ссылку в Safari и выберите «Поделиться» → «На экран Домой». На Android в меню Chrome выберите установку или добавление на главный экран.</p>
 <p>Карта ${link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')}, ${link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}. Радиус открытия — 5 м. Точность меток на местности ещё не проверена. Kurale и Manrope · SIL OFL.</p><small class="release24">Тропы Мурома · 3.6</small></details>`
}
function dismiss(){pending=null;$('#arrival').innerHTML=''}
function stopGPS(state='off'){
 generation++
 if(watch!==null)navigator.geolocation?.clearWatch(watch)
 clearTimeout(staleTimer);watch=null;pos=null;gps=state;map.setPosition(null);seen.clear();dismiss();refreshStatus()
}
function liveReading(raw){
 const value=Core.reading(raw)
 if(!value||pos&&value.time<pos.time)return
 const first=!pos;pos=value;gps='on'
 if($('#snack').textContent.startsWith('Нет точного сигнала'))$('#snack').classList.remove('visible')
 const following=map.trackingGoal
 map.setPosition(pos)
 if(Desk.preview)map.frameGoal(Desk.previewSpot());else if(running()&&(first||following))bindGoal();else if(first&&localFix()&&!running())map.locate()
 if(first&&!map.inside(pos))toast('Вы вне центра Мурома. Доступен ручной режим.')
 clearTimeout(staleTimer)
 staleTimer=setTimeout(()=>dropSignal(),Math.max(500,30000-(Date.now()-pos.time)))
 refreshAfterFix(first);checkNearby()
}
function refreshAfterFix(first){
 refreshStatus()
 if(screen==='book')listPlaces()
 drawArrival(first)
 if(first&&screen==='gps')renderPanel(true)
}
function dropSignal(){
 if(!demo&&watch===null)return
 pos=null;gps='lost';map.setPosition(null);dismiss();refreshAfterFix(true)
}
function startGPS(){
 stopGPS()
 if(!navigator.geolocation||!window.isSecureContext){stopGPS('unsupported');drawDock();openPanel('gps',true);return}
 const epoch=generation
 gps='waiting';refreshStatus()
 try{
  watch=navigator.geolocation.watchPosition(r=>{if(generation===epoch)liveReading(r)},e=>{
   if(generation!==epoch)return
   if(e.code===1){stopGPS('denied');drawDock();toast('GPS запрещён. Продолжайте вручную.');if(screen.startsWith('gps'))renderPanel(true)}
   else{dropSignal();toast('Нет точного сигнала. Доступен ручной режим.')}
  },{enableHighAccuracy:true,maximumAge:4000,timeout:16000})
 }catch{stopGPS('unsupported');openPanel('gps',true)}
}
function checkNearby(){
 if(Desk.preview||Desk.view()){dismiss();return}
 if(!pos||running()||overview){
  dismiss()
  const t=target()
  if(t&&enRoute()&&watch!==null&&!document.hidden&&localFix()&&Way32.arrived(pos,byId[t.anchor]))reach32()
  return
 }
 const place=places.slice().sort((a,b)=>distance(a)-distance(b))[0]
 const rule={radiusM:35,maxErrorM:35}
 const key='walk-'+place.id
 if(pending&&(pending.key!==key||pos.accuracy>rule.maxErrorM||distance(place)>rule.radiusM+10))dismiss()
 if(s.opened.includes(place.id)){dismiss();return}
 if(!Core.invitation(seen,key,pos,place,rule))return
 pending={key,id:place.id}
 $('#arrival').innerHTML=`<div>${btn('arrive','<span><small>'+(demo?'Демо · ':'')+'Вы рядом · открыть</small><b>'+place.name+'</b></span>','arrive','pin')}${ctl('dismiss','close','Скрыть приглашение')}</div>`
}
function focusTarget(){
 const t=target()
 if(!t)return
 mini=false;drawDock()
 bindGoal()
}
function newQuest(){
 Desk.end();Desk.rememberTrip(Quests.current())
 releasePlayer(true);overview=false;s.view='';s.said={}
 walkMode=false;selected='';s.allowed32=null;Core.replay(s);save();mini=false;dismiss();seen.clear();toMap();bindGoal()
}
function startDemo(){
 releasePlayer(true);stopGPS();demo=true;steps=Quests.list('note');s={...Core.fresh(),night:s.night,enlarged:s.enlarged};newQuest()
 fakeFix(false,true)
}
function fakeFix(weak=false,far=false){
 if(!demo)return
 const p=byId[target()?.anchor||'bank']
 liveReading({timestamp:Date.now(),coords:{latitude:p.lat,longitude:p.lon-(far?.00165:0),heading:75,accuracy:weak?115:7}})
 clearTimeout(staleTimer)
 bindGoal()
}
function exitDemo(silent=false){
 releasePlayer(true);stopGPS();demo=false;walkMode=false;s=restore();steps=Quests.list(Quests.current());applyPreferences();mini=false;toMap(true);if(!silent)toast('Вы вернулись в свой дневник.')
}
function changeTab(k){
 if(k==='map'&&shell.classList.contains('storySheet'))return sizeStage(false)
 if(Desk.switchTab(k))return
 if(k==='map')return toMap()
 if(k==='book')q=era=filter=''
 markTab(k);screen='';stack=[];openPanel(k)
}
function titlePage(){
 // End the live session first so the final playback position is saved before the title opens.
 stopGPS();releasePlayer(true);Desk.stopAudio();Desk.hide();Desk.end()
 save()
 history.replaceState(null,'',location.pathname+location.search+'#welcome')
 location.reload()
}
function action(button){
 let [a,id]=button.dataset.act.split(':')
 if(menu34.contains(button)){
  menu34.close()
  if(a==='dismiss34')return
 }
 if(Plans.act(a,id)||Desk.act(a,id))return
 switch(a){
  case 'format':return format(+id)
  case 'home':return titlePage()
  case 'mapSound29':return panel.querySelector('.deck .listen')?.click()
  case 'layersMenu35':return showMenu34(button)
  case 'chaptersFrame35':return Desk.chapters35()
  case 'fold32':return sizeStage(true)
  case 'manual32':if(enRoute())return reach32(true);return
  case 'retryGPS32':return openPanel('gps')
  case 'paperSize':return sizeStage(!shell.classList.contains('paperFull'))
  case 'myRoute':if(s.finished){overview=true;selected='';mini=false;toMap();map.resize();Trail.fit(map,donePlaces())}return
  case 'finishMap':overview=false;toMap(true);openPanel('end');return
  case 'postcard':if(s.finished)return openPanel('postcard');return
  case 'audioClose':return releasePlayer('mini')
  case 'player33':return panel.querySelector('.play26')?.click()
  case 'return33':Stage.release();sizeStage(true,false);panel.querySelector('.scroll28').scrollTop=0;return
  case 'pause33':panel.querySelector('audio')?.pause();return unpin33()
  case 'audioShow':return showPlaying(id)
  case 'clip':return openPanel('recordings:'+id,screen.startsWith('recordings'))
  case 'removeClip':return openPanel(button.dataset.act)
  case 'eraseClip':return LocalClips.remove(id)
  case 'read':return readChapter(id)
  case 'turn':return readChapter(id,true)
  case 'treasure':return openPanel('treasure:'+id)
  case 'reveal':button.nextElementSibling.hidden=false;button.remove();return
  case 'theme':case 'size':{
   const k=a==='size'?'enlarged':'night'
   s[k]=!s[k];Prep.update(k==='night'?{theme:s.night?'night':'day'}:{big:s.enlarged});save();applyPreferences()
   for(const el of $$('.tools [data-act="theme"]')){
    el.innerHTML=icon(s.night?'sun':'moon');el.title=s.night?'Дневной режим':'Вечерний режим';el.setAttribute('aria-label',el.title)
   }
   for(const el of $$('.adjust'))el.setAttribute('aria-pressed',String(!!s.enlarged))
   return
  }
  case 'tab':return changeTab(id)
  case 'fold':return Stage.fold(dock,()=>{mini=true;drawDock()})
  case 'expand':return Stage.fold(dock,()=>{mini=false;drawDock()})
  case 'search':changeTab('book');$('#query').focus();return
  case 'settings':return showMenu34(button)
  case 'timeline':case 'replay':case 'delete':case 'end':return openPanel(a)
  case 'logQuest':Quests.select(id);return openPanel(s.finished?'end':'timeline')
  case 'again30':return openPanel('replay:'+id)
  case 'era29':case 'route':if(id==='note'&&!Quests.state('note').started)return Curtain.start(()=>openPanel('route:note'));return openPanel('route:'+id)
  case 'gps':if(id==='start'&&watch!==null)return newQuest();return openPanel(button.dataset.act)
  case 'note':if(s.notes[id])openPanel(button.dataset.act);return
  case 'result':return openPanel(button.dataset.act)
  case 'waypoint':return openPanel('waypoint:'+id)
  case 'export':return exportNotes()
  case 'confirmDelete':s.notes={};save();back();toast('Заметки удалены');return
  case 'jtab':journalTab=id;if(screen==='journal')return renderPanel();return changeTab('journal')
  case 'related':filter=id;era=q='';markTab('book');return openPanel('book')
  case 'reset':q=filter=era='';return renderPanel()
  case 'near':if(!accurate())return openPanel('gps');listPlaces();toast('Ближайшие места показаны первыми');return
  case 'close':if(Desk.active&&!Desk.preview&&!running())return changeTab('map');return mapFromStage()
  case 'back':return back()
  case 'free':overview=false;return goWalk()
  case 'walkEnd':if(hasQuest())return resumeQuest();return changeTab('routes')
  case 'manual':if(!demo)stopGPS();newQuest();if(demo)fakeFix(false,true);return openTask()
  case 'confirmReplay':{
   if(id)Quests.select(id)
   const restart=()=>{
    for(const t of steps)delete s.tracks[t.stopId]
    newQuest();if(demo)fakeFix(false,true);openTask()
   }
   return Quests.current()==='note'?Curtain.start(restart):restart()
  }
  case 'resume':return resumeQuest()
  case 'task':return openTask()
  case 'answer':return answer(id)
  case 'hint':s.hints[step().stopId]=true;save();$('#help').hidden=false;button.disabled=true;$('#help').scrollIntoView({block:'nearest'});return
  case 'skip':return openPanel('skipCheck')
  case 'skipYes':if(screen==='skipCheck'){back();return answer(null,true)}return
  case 'advance':return advance()
  case 'pair28':return bindGoal()
  case 'target':return openTask()
  case 'goalMap':toMap();map.track=false;return focusTarget()
  case 'place':return showPlace(id)
  case 'pin':return pinClick(id)
  case 'focus':{
   if(running()&&!steps.some(t=>t.anchor===id)){s.active=false;save();dismiss();toast('Свободный квест-маршрут. Прогресс квеста сохранён.')}
   selected=id;mini=false;toMap();if(running()&&target()?.anchor===id)return bindGoal();map.focus(byId[id],Math.min(5.2,Math.max(2.4,map.scale*1.8)));return
  }
  case 'demo':return Plans.act('plan25','sample')
  case 'approach':if(screen)toMap();return fakeFix()
  case 'weak':toMap();return fakeFix(true)
  case 'exitDemo':return exitDemo()
  case 'manualMode':case 'stop':
   if(demo)return exitDemo()
   if(running()){
    s.gps32=false;save();stopGPS();toMap();openTask();return
   }
   stopGPS();toMap();return
  case 'allow':
   if(id==='start')newQuest()
   if(running()){
    s.gps32=true;s.home32=false;save();toMap();startGPS();openTask();return
   }
   if(stack.at(-1)?.[0]==='book')back();else toMap()
   startGPS();return
  case 'locate':if(!pos)return openPanel('gps');if(!map.locate())toast('Ваша позиция вне карты центра Мурома.');return
  case 'compass':if(screen&&!shell.classList.contains('split32'))toMap();if(!map.orient())toast('Север вверху. Для поворота нужен курс движения от GPS.');return
  case 'plus':map.zoom(1.55);return
  case 'minus':map.zoom(1/1.55);return
  case 'unselect':selected='';mini=false;return drawDock()
  case 'fit':if(screen)toMap();if(Desk.preview)return map.frameGoal(Desk.previewSpot());selected='';drawDock();if(overview||running())Trail.fit(map,currentPoints());else map.fit();return
  case 'arrive':if(pending){const p=pending.id;dismiss();if(running())openTask();else showPlace(p)}return
  case 'dismiss':return dismiss()
  case 'cycle26':case 'speed':case 'play':case 'seek':return playerAction(button,a,id)
 }
}
async function boot(){
 const [base,walk,anchors,data,rr,st,more]=await Promise.all(['map.json','walk.geojson','anchors.json','places.json','routes.json','note.json','quests.json'].map(get))
 places=data.places.map(p=>{
  const d=TOUR.city[mappedAudio[p.id]-1]
  return {...p,...anchors[p.id],...(d?{media:{...p.media,audio:d.src},transcript:d.text,recordingTitle:d.name,sec:d.sec}:{})}
 });routes=rr
 Quests.install(st,more)
 byId=Object.fromEntries(places.map(p=>[p.id,p]))
 s=restore()
 steps=Quests.list(Quests.current())
 s.night=Prep.dark(Prep.pref);s.enlarged=Prep.pref.big
 if(s.inspect&&!stepBy(s.inspect))s.inspect=null
 if(s.started&&!step()&&!s.inspect)s.finished=true
 s.stars=s.stars.filter(id=>byId[id]);s.opened=s.opened.filter(id=>byId[id])
 $$('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon))
 s.chapters=s.chapters.filter(id=>byId[id])
 s.treasures=s.treasures.filter(id=>stepBy(id)?.treasure)
 map=new MuromMap(base,walk,{pin:decorate,open:openGroup,viewport:journeyAction})
 applyPreferences()
 toMap()
 if(running())bindGoal()
 bindMenu34()
 enableSwipe()
 // The toolbar scrolls with the content. Map size changes use its explicit buttons.
 if(!window.BUNDLE&&location.hash==='#note'){
  history.replaceState(null,'',location.pathname+location.search)
  if(Quests.state('note').started){Curtain.hide();if(running()&&Quests.current()==='note')resumeQuest();else openPanel('route:note')}else Curtain.start(()=>openPanel('route:note'))
 }else{
  Curtain.hide()
  if(location.hash==='#walk'){history.replaceState(null,'',location.pathname+location.search);goWalk()}
  if(location.hash==='#book'){history.replaceState(null,'',location.pathname+location.search);openPanel('headphone')}
 }
 Desk.launch(location.hash)
 Desk.load()
 LocalClips.init().then(()=>markTab(tab))
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b)action(b)})
 document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(e.key==='Escape'){if(Curtain.busy())Curtain.skip();else if(screen)back()}})
 panel.addEventListener('input',e=>{const t=e.target;if(t.id==='query'){q=t.value;listPlaces()}})
 panel.addEventListener('change',e=>{const t=e.target;if(t.id==='filter'||t.id==='era'){if(t.id==='era')era=t.value;else filter=t.value;listPlaces()}})
 window.addEventListener('pagehide',()=>{for(const audio of $$('audio'))if(!audio.paused)audio.pause();if(!demo)stopGPS()})
 window.addEventListener('pageshow',()=>{if(!demo&&gps==='off')refreshAfterFix(false)})
 let paused32=false
 document.addEventListener('visibilitychange',()=>{
  if(demo)return
  if(document.hidden&&watch!==null){paused32=true;stopGPS();return}
  if(!document.hidden&&paused32){
   paused32=false
   if(watch===null&&!Desk.view()&&(!running()||gpsQuest()))startGPS()
  }
 })
 window.addEventListener('offline',()=>{toast(offlineReady||window.BUNDLE?'Квест-маршрут доступен без сети':'Нет сети. Доступны загруженные материалы.');refreshStatus()})
 window.addEventListener('online',()=>{refreshStatus();Pocket.refresh()})
 matchMedia('(min-width:840px)').addEventListener?.('change',()=>{
  if(!matchMedia('(min-width:840px)').matches&&!$('#viewSelector').hidden)format(0)
  drawDock();$('#atlas').inert=!!screen&&(shell.classList.contains('storySheet')?shell.classList.contains('paperFull')&&!shell.classList.contains('split32'):!isWide())
 })
 Prep.ready()
 if(!storeOK)toast('Хранилище недоступно. Прогресс только до закрытия.')
 if(!window.BUNDLE&&'serviceWorker' in navigator&&window.isSecureContext){
  try{await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;await Pocket.refresh();refreshStatus()}
  catch{offlineReady=false;refreshStatus()}
 }
}
boot().catch(err=>{console.error(err);Prep.fail();Curtain.fail()})
