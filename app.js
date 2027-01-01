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
const tabs=[['map','Карта'],['routes','Маршруты'],['headphone','Гид'],['book','Места'],['journal','Дневник']]
const shell=$('#shell'),panel=$('#panel'),dock=$('#dock')
const uid='tropy.murom.2'+(window.TEST_STORAGE||'')
let places,byId,steps,routes,source,map,s,storeOK=true,mini=false,selected='',screen='',stack=[],tab='map',q='',era='',filter='',journalTab='finds'
let pos=null,watch=null,generation=0,staleTimer,noticeTimer,gps='off',demo=false,seen=new Set(),pending=null,offlineReady=false
const running=()=>s.active&&s.started&&!s.finished
const step=()=>Core.current(steps,s)
const stepBy=id=>steps.find(t=>t.stopId===id)
const target=()=>running()?stepBy(s.inspect)||step():null
const count=()=>steps.filter(t=>s.answers[t.stopId]).length
const routeBy=id=>routes.find(r=>r.routeId===id)
const distance=p=>pos?Core.distance(pos,p):Infinity
const distanceText=p=>pos?fmt(distance(p))+' по прямой':''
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
function currentPoints(){
 if(!running())return places.map(p=>({...p,state:s.opened.includes(p.id)?'visited':''})).sort((a,b)=>(a.id===selected?-1:b.id===selected?1:a.priority-b.priority))
 const now=target(),list=[]
 for(const t of steps){
  if(list.some(x=>x.id===t.anchor))continue
  const p=byId[t.anchor],state=now?.anchor===p.id?'now':s.answers[t.stopId]?'visited':'locked'
  list.push({...p,state,ordinal:list.length+1})
 }
 const next=list[list.findIndex(p=>p.state==='now')+1]
 if(next)next.state='next'
 return list.sort((a,b)=>['now','next','visited','locked'].indexOf(a.state)-['now','next','visited','locked'].indexOf(b.state))
}
function decorate(p,large,n,label){
 const sym=p.state==='locked'?'lock':p.state==='visited'?'check':p.state==='now'?'flag':p.ordinal?'pin':typeof p.art==='string'?p.art:'pin'
 let big=large&&typeof p.art==='number'
 return `${big?art(p.art):''}<span class="dot ${big?'tiny':''}">${p.ordinal&&p.state!=='visited'&&p.state!=='locked'?p.ordinal:icon(sym)}</span>${n>1?`<span class="amount">+${n-1}</span>`:''}${label?`<span class="pintext">${p.short}</span>`:''}`
}
function drawMap(){
 map.update(currentPoints(),running(),selected)
}
function openGroup(ids){
 if(ids.length===1)return pinClick(ids[0])
 openPanel('group:'+ids.join(','))
}
function pinClick(id){
 if(!running())return showPlace(id)
 if(target()?.anchor===id)return openTask()
 const list=steps.filter(t=>t.anchor===id&&s.answers[t.stopId])
 if(list.length)return openPanel('past:'+id)
 openPanel('locked:'+id)
}
function showPlace(id){if(pending?.id===id&&!running())dismiss();remember(id);drawMap();openPanel('place:'+id)}
function markTab(k){
 tab=k
 $('nav').innerHTML=tabs.map(([key,t])=>`<button data-act="tab:${key}" ${tab===key?'aria-current="page"':''}>${icon(key)}<span>${t}</span></button>`).join('')
}
function gpsLabel(){
 if(demo)return pos?.accuracy>35?'Демо · ±'+Math.ceil(pos.accuracy)+' м':'Демо · без GPS'
 if(gps==='off')return 'Включить GPS'
 if(gps==='waiting')return 'Поиск GPS…'
 if(gps==='lost')return 'Нет сигнала'
 if(gps==='denied')return 'GPS запрещён'
 if(gps==='unsupported')return 'GPS недоступен'
 if(pos&&!map.inside(pos))return 'Вне карты'
 return pos?(pos.accuracy>35?'Слабый · ':'GPS ' )+'±'+Math.ceil(pos.accuracy)+' м':'GPS'
}
function refreshStatus(){
 const el=$('#status')
 el.innerHTML=icon(demo?'walk':'gps')+gpsLabel()
 el.className='pill '+(demo?'demo':pos&&pos.accuracy<=35?'tracking':'')
 $('#mode').innerHTML=icon(running()?'routes':'walk')+(running()?'Квест':'Прогулка')
 $('#mode').title=running()?'Открыть этапы':'Режим прогулки'
 for(const el of $$('[data-distance]')){
  let p=byId[el.dataset.distance]
  el.textContent=pos?distanceText(p):(el.dataset.empty||'')
  if(pos&&el.dataset.empty&&map.inside(pos)&&distance(p)>Math.max(pos.accuracy,12)){
   const [x,y]=Core.project(p),[a,b]=Core.project(pos)
   el.textContent+=' · '+['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][(Math.round(Math.atan2(x-a,b-y)*4/Math.PI)+8)%8]
  }
 }
 if($('#signal'))$('#signal').textContent=signalDescription()
 if($('#offline'))$('#offline').textContent=offlineText()
}
function routeMeta(r){
 return `<span class="meta">${icon('clock')}${r.minutes?time(r.minutes):'Время уточняется'}<b></b>${icon('flag')}${stages(r.count)}</span>`
}
function focusedDock(p){
 const reading=s.last===p.id
 return `<div class="focus-strip"><button data-act="${reading?'read:':'place:'}${p.id}">${art(p.art)}
 <span><strong>${p.name}</strong><small data-distance="${p.id}" data-empty="${reading?'Вернуться к главе':'Открыть карточку'}"></small></span></button>
 ${ctl('unselect','close','Снять выделение')}</div>
 <div class="wide summary-place">${cover(p.scene,p.era,p.chapter,'','stage-cover')}
 <p class="reading-text">${txt(p.history)}</p>
 ${btn('read:'+p.id,'Читать в гиде','primary','book')}${row('place:'+p.id,'pin','Карточка места')}${row('note:'+p.id,'note','Оставить заметку')}</div>`
}
function miniDock(){
 return `<button class="mini" data-act="expand">${art(0)}<span>${running()?byId[target().anchor].name:s.started&&!s.finished?'Продолжить квест':'Записка из прошлого'}</span>${icon('up')}</button>`
}
function dockHTML(){
 const r=routes[0], t=target(), playing=running()&&t, finished=s.finished
 if(!playing&&selected&&byId[selected])return focusedDock(byId[selected])
 if(mini&&!isWide())return miniDock()
 const fold=ctl('fold','down','Свернуть','fold')
 if(!playing){
  const state=finished?'Квест завершён':s.started?'Пройдено '+count()+' из '+steps.length:'Квест · '+r.era
  return `${fold}<div class="feature adventure">
  <button class="lead" data-act="route:note">${panorama(r.scene)}
  <span class="lead-copy">${eyebrow(state)}<strong>Записка <br>из прошлого</strong>${routeMeta(r)}</span>
  </button>
  <div class="adventure-info"><p class="wide">${r.summary}</p>
  <div class="actions">${btn(finished?'end':s.started?'resume':'route:note',finished?'Итоги квеста':s.started?'Продолжить квест':'Начать квест','primary',finished?'award':'routes')}${btn('tab:headphone','Гид','soft guide-link','headphone')}</div></div></div>
  <div class="wide quick"><h3>Свободная прогулка</h3>${row('tab:book','compass','Выбрать место','22 истории на карте') }${row('tab:routes','layers','Все маршруты','Пять сюжетов о Муроме')}</div>`
 }
 const p=byId[t.anchor],after=!!s.inspect, next=steps.find(x=>x.order>t.order&&x.anchor!==p.id)
 return `${fold}<div class="feature progress"><div class="wide">${cover(t.scene,t.volume,t.title,"","stage-cover")}</div>
 <button class="stage-head" data-act="timeline">${eyebrow((demo?'Демо · ':'')+'Этап '+number2(t.order)+' из '+steps.length)}${icon('layers')}</button>
 <div class="bar"><span style="width:${100*count()/steps.length}%"></span></div>
 <div class="targetline"><button class="target" data-act="target"><span>${p.name}</span>${icon('locate')}</button>${ctl('waypoint:'+p.id,'info','Ориентир и доступ','pointinfo')}</div>
 ${['spring','slope'].includes(p.id)?'<small class="caution">Спускаться не нужно. Откройте главу вручную.</small>':''}
 <div class="subline"><span data-distance="${p.id}" data-empty="Вручную"></span>${next?`<span>Далее · ${byId[next.anchor].short}</span>`:''}</div>
 ${demo&&!after?`<div class="demoline">${btn('approach','Я у точки','small','walk')}${btn('weak','Слабый GPS','small')}${btn('exitDemo','Выйти','small')}</div>`:''}
 <div class="actions">${btn('task',after?'К разгадке':!pos||pos.accuracy>35||distance(p)>t.opening.radiusM?'Открыть вручную':'Открыть задание','primary','book')}${ctl('timeline','routes','Все этапы','soft iconbtn')}</div>
 <div class="wide quick">${row('place:'+p.id,'pin','Об этом месте',p.location)}${row('free','walk','Свободная прогулка','Прогресс сохранится')}</div></div>`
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
 if(screen==='settings')toMap()
 else{
  drawDock()
  $('#atlas').inert=!!screen&&!isWide()
 }
 map.resize()
}
function drawDock(){
 dock.innerHTML=dockHTML()
 shell.classList.toggle('compact',mini&&!isWide())
 drawMap();refreshStatus()
}
function toMap(reset=false){
 releasePlayer()
 stack=[];screen='';panel.hidden=true;panel.innerHTML='';selected=reset?'':selected
 shell.classList.remove('reading');dock.inert=false
 document.querySelector('header').inert=false;document.querySelector('#atlas').inert=false
 markTab('map');drawDock()
 if(reset)map.fit()
}
function openPanel(what,replace=false){
 if(screen&&!replace)stack.push([screen,panel.scrollTop])
 screen=what;renderPanel()
}
function back(){
 if(!stack.length)return toMap()
 const [what,top]=stack.pop();screen=what;renderPanel();panel.scrollTop=top
}
function renderPanel(keep=false){
 releasePlayer()
 const scroll=keep?panel.scrollTop:0
 const [type,id]=screen.split(':'),p=byId[id]
 const route=id&&routeBy(id)
 const [heading,content]=page(type,id,p,route)
 panel.dataset.type=type
 panel.hidden=false;shell.classList.add('reading')
 dock.inert=true;document.querySelector('header').inert=true
 document.querySelector('#atlas').inert=!isWide()
 panel.innerHTML=`<div class="panelbar">${ctl('back','back','Назад')}<b>${heading}</b>${ctl('close','close','К карте')}</div><div class="body">${content}${!storeOK?tip('Браузер заблокировал хранилище. Состояние доступно только до закрытия страницы.','warn'):''}</div>`
 if(type==='recordings')LocalClips.bind()
 if(type==='book')listPlaces()
 if(type==='task')bindTask()
 if(type==='note')bindNote(id)
 bindAudio();refreshStatus()
 panel.scrollTop=scroll
 if(!keep){
  const bar=panel.querySelector('.panelbar')
  bar.setAttribute('tabindex','-1');bar.focus({preventScroll:true})
 }
}
function page(type,id,p,r){
 switch(type){
  case 'group':return ['На этом участке',`<h2>Выберите место</h2>${id.split(',').map(key=>{const x=currentPoints().find(v=>v.id===key)||byId[key];return placeRow(x,'pin:'+key,x.state==='locked'?'Сюжетный этап закрыт':x.state==='now'?'Текущая остановка':x.state==='next'?'Следующая остановка':null)}).join('')}${btn('focus:'+id.split(',')[0],'Приблизить участок','soft','fit')}`]
  case 'headphone':return ['Гид по Мурому',guideView()]
  case 'reader':return ['Глава '+number2(p.guideOrder)+' / '+places.length,storyView(p)]
  case 'treasure':return ['Моя находка',treasureView(stepBy(id))]
  case 'routes':return ['Маршруты',`<h1>Пять историй Мурома</h1>
   <div class="catalog">${routes.map(routeCard).join('')}</div>
   ${btn('free','Свободная прогулка','soft','walk')}`]
  case 'route':return ['Об истории',routeView(r)]
  case 'book':return ['Места',book()]
  case 'place':return ['История места',placeView(p)]
  case 'note':return ['Личная заметка',noteView(p)]
  case 'journal':return ['Дневник',journal()]
  case 'timeline':return ['Записка из прошлого',timeline()]
  case 'task':return ['Записка из прошлого',taskView(stepBy(id))]
  case 'result':return ['Записка из прошлого',resultView(stepBy(id))]
  case 'past':return ['Открытые главы',`<h2>${p.name}</h2>${steps.filter(t=>t.anchor===id&&s.answers[t.stopId]).map(t=>row('result:'+t.stopId,'check',t.title)).join('')}${row('place:'+id,'book','История места')}`]
  case 'locked':return ['Впереди',`<div class="hero">${art(p.art)}</div><h2>${p.name}</h2><p>Этот этап откроется по ходу сюжета. Сейчас вас ждёт ${byId[target().anchor].name}.</p>${btn('target','К текущему месту','primary','locate')}${row('place:'+id,'book','Карточка места','Можно читать вне квеста')}`]
  case 'waypoint':return ['Остановка',`<div class="place-title">${art(p.art)}<h2>${p.name}</h2></div><p>${txt(p.location)}</p><p data-distance="${p.id}"></p>${p.warning?tip(txt(p.warning)):''}<p>Расстояние и сторона света указывают на ориентир по прямой. По пути сверяйтесь с городскими указателями и переходами. При плохом сигнале откройте главу вручную.</p>${btn('target','Показать метку','soft','locate')}${btn('task','Открыть задание','primary','book')}${sources(p)}`]
  case 'recordings':return ['Мои записи',LocalClips.page(id)]
  case 'removeClip':return ['Мои записи',`<h2>Отключить запись?</h2><p>Копия и её расшифровка исчезнут из путеводителя. Сам файл на телефоне останется.</p>${btn('eraseClip:'+id,'Удалить копию','danger')}${btn('back','Отмена','plain')}`]
  case 'settings':return ['О путеводителе',settings()]
  case 'gps':return ['Геолокация',gpsView(id)]
  case 'end':return ['Финал',finishView()]
  case 'mode':return ['Свободная прогулка',`<div class="hero">${art(8)}</div><h2>Муром в своём темпе</h2><p>Нажмите на рисунок или метку на карте. Число рядом показывает, сколько ещё мест есть в этой группе. Читайте истории и добавляйте заметки в дневник.</p>${btn('close','К карте','primary','map')}${row('tab:book','book','Все места')}${row('tab:routes','routes','Сюжетные маршруты')}`]
  case 'replay':return ['Начать сначала',`<h2>Повторить квест?</h2><p>Ответы текущего прохождения сотрутся. Заметки, открытые места и полученная награда останутся.</p>${btn('confirmReplay','Начать заново','primary','repeat')}${btn('back','Отмена','plain')}`]
  case 'delete':return ['Заметки',`<h2>Удалить все заметки?</h2><p>Отменить это действие нельзя. Перед удалением можно сохранить копию.</p>${btn('export','Скачать копию','soft','save')}${btn('confirmDelete','Удалить заметки','danger')}${btn('back','Отмена','plain')}`]
 }
}
function routeCard(r){
 const active=r.status==='pilot'
 const state=active?(s.finished?'Пройден':s.started?'В процессе':'Доступен'):'В подготовке'
 return `<button class="route-card ${active?'live':''}" data-act="route:${r.routeId}">${panorama(r.scene)}
 <span>${eyebrow(state)}<strong>${r.title}</strong>${routeMeta(r)}</span>${icon('more')}</button>`
}
function routeView(r){
 const pilot=r.status==='pilot'
 return `${cover(r.scene,r.era+' · '+(pilot?'Доступен':'В подготовке'),r.title,routeMeta(r))}
 <p>${r.summary}</p><p class="start">${icon('pin')}<b>Старт · ${r.start}</b></p>
 ${pilot?(s.started?`${btn(s.finished?'end':'resume',s.finished?'Посмотреть итог':'Продолжить с этапа '+(target()?.order||step()?.order||steps.length),'primary','routes')}${btn('replay','Пройти заново','plain','repeat')}`:`${btn('gps:start','Пройти с GPS','primary','gps')}${btn('manual','Пройти без GPS','soft','walk')}<p class="smallprint">Вручную можно играть из дома. Приближение к точке ничего не запустит без нажатия.</p>${demo?'':btn('demo','Демо с имитацией GPS','plain','locate')}`):row('related:'+r.routeId,'book','Места из этой истории','Что уже можно посмотреть')}
 ${tip(r.info)}<details><summary>Время и условия прогулки</summary><p>${r.minutes?'Время — сумма этапов по таблице, без гарантии длительности переходов.':'Сумма известных этапов — '+time(r.knownMinutes)+'. Полное время пока неизвестно.'} Длина пешего пути, сложность и доступность для колясок не проверены.</p>${pilot?'<p>На карте пронумерованы 11 остановок. Пунктир отмечает отдельные дорожки по OpenStreetMap. Это не непрерывный трек. Расстояния считаются по прямой. Соблюдайте местные ограждения и знаки.</p>':''}</details>
 <p class="smallprint">Приложение ${r.ref} · ${r.pages} стр. · ${pilot?'Сюжетная адаптация для прогулки':'Доступно только описание'}</p>`
}
function sources(o){
 return `<details><summary>Источники и привязка</summary><p>«Тропы Мурома» · ${o.citation?'Приложения '+o.citation:'Приложение А, с. '+o.pages}</p>
 ${(o.sources||[]).map(k=>link(source[k][1],source[k][0])).join('')}
 ${o.osm?`<p>${o.lat.toFixed(6)}, ${o.lon.toFixed(6)} · ${o.coordinateStatus==='map-node'?'точка':'внутри контура'} на карте. Точность на месте не измерялась.</p>${link('https://www.openstreetmap.org/'+o.osm,'OpenStreetMap · '+o.osm)}`:''}</details>`
}
function book(){
 const options=(arr,val)=>arr.map(([k,t])=>`<option value="${escapeHTML(k)}" ${val===k?'selected':''}>${escapeHTML(t)}</option>`).join('')
 return `<h1>Места Мурома</h1>
 <label class="search">${icon('search')}<input type="search" id="query" placeholder="Место, улица или имя" aria-label="Поиск мест" value="${escapeHTML(q)}"></label>
 <div class="filters"><label><select aria-label="Эпоха" id="era"><option value="">Все эпохи</option>${options([...new Set(places.map(p=>p.era))].map(x=>[x,x]),era)}</select>${icon('down')}</label>
 <label><select aria-label="Маршрут" id="filter"><option value="">Все маршруты</option>${options(routes.map(r=>[r.routeId,r.title]),filter)}</select>${icon('down')}</label></div>
 <div class="listhead"><b id="num"></b>${btn('near',pos?'Сначала рядом':'Рядом со мной','small','gps')}</div><div id="results"></div>`
}
function listPlaces(){
 const list=places.filter(p=>(!era||p.era===era)&&(!filter||p.routeIds.includes(filter))&&Core.normalize([p.name,p.short,p.location,p.history].join(' ')).includes(Core.normalize(q)))
 if(pos)list.sort((a,b)=>distance(a)-distance(b))
 $('#num').textContent=plural(list.length,['место','места','мест'])
 $('#results').innerHTML=list.map(p=>placeRow(p)).join('')||`<p>Ничего не найдено.</p>${btn('reset','Сбросить фильтры','soft')}`
}
function placeRow(p,action,sub){
 return `<button class="place-row" data-act="${action||'place:'+p.id}">${art(p.art)}<span><b>${p.name}</b><small>${sub||p.era}${pos?' · '+distanceText(p):''}</small></span>${icon(s.stars.includes(p.id)?'bookmark':'more')}</button>`
}
function placeView(p){
 const star=s.stars.includes(p.id),photo=p.media.image
 const nearby=places.filter(v=>v.id!==p.id).sort((a,b)=>Core.distance(a,p)-Core.distance(b,p)).slice(0,2)
 const t=target()
 return `${cover(p.scene,p.era,p.name,'','place-cover')}
 <div class="location">${escapeHTML(p.location)} <span data-distance="${p.id}"></span></div>
 <div class="actions">${btn('focus:'+p.id,'На карте','soft','map')}${ctl('star:'+p.id,'bookmark',star?'Убрать из избранного':'В избранное','soft iconbtn '+(star?'sel':''))}${ctl('note:'+p.id,'note','Заметка','soft iconbtn')}</div>
 ${t?.anchor===p.id?btn('task','К заданию','primary','flag'):''}
 <p class="reading-text">${txt(p.history)}</p>
 ${photo?`<figure class="${photo.endsWith('.jpg')?'poster':''}"><img src="${asset(photo)}" alt="${photo==='rotunda.webp'?'Парковая ротонда':p.name}"><figcaption>Брендбук «Тропы Мурома» · с. ${photo.endsWith('.jpg')?5:9}</figcaption></figure>`:''}
 ${p.warning?tip(txt(p.warning)):''}${row('read:'+p.id,LocalClips.src(p)?'headphone':'book',p.chapter,LocalClips.src(p)?'Слушать и читать':'Читать главу гида') }${sources(p)}
 ${s.notes[p.id]?`<h3>Моя заметка</h3><div class="mynote">${txt(s.notes[p.id])}</div>`:''}${btn('note:'+p.id,s.notes[p.id]?'Изменить заметку':'Добавить заметку','plain','note')}
 <h3>Рядом на карте</h3>${nearby.map(v=>placeRow(v,null,fmt(Core.distance(v,p))+' от этого места')).join('')}`
}
function noteView(p){
 return `<h2>${p?p.name:'Впечатления от прогулки'}</h2><p class="muted">${demo?'Демо · заметка исчезнет при выходе.':'Сохраняется автоматически в этом браузере.'}</p>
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
 const notes=Object.entries(s.notes).map(([id,text])=>({id,place:byId[id]?.name||'Впечатления от прогулки',text}))
 const b=new Blob([JSON.stringify({app:'Тропы Мурома 2.0',notes},null,2)],{type:'application/json;charset=utf-8'})
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Tropy-notes.json'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function journal(){
 const notes=Object.entries(s.notes),ids=journalTab==='stars'?s.stars:s.opened
 const empty=journalTab==='stars'?'Нажмите на закладку в карточке места, чтобы сохранить его здесь.':'Откройте место на карте или в списке. Здесь появится его история.'
 return `<h1>Мой дневник</h1>
 ${demo?tip('Это учебное прохождение. При выходе из демо вернётся ваш основной дневник.'):''}
 <div class="award ${s.badge?'won':''}">${seal(s.badge?"award":"compass")}<div>${eyebrow(s.badge?'Получена награда':'Мои открытия')}<h3>${s.badge?'Знаток летописей':s.opened.length+' из '+places.length+' мест'}</h3><small>${s.badge?'За прохождение «Записки из прошлого»':'Завершите квест, чтобы получить знак.'}</small></div></div>
 ${s.started?row(s.finished?'end':'timeline','routes','Записка из прошлого',count()+' из '+steps.length+' этапов'):''}
 ${journalTab==='finds'?trophyShelf():''}
 <div class="seg">${[['finds','Находки'],['stars','Избранное'],['notes','Заметки']].map(([id,t])=>btn('jtab:'+id,t,'small '+(journalTab===id?'sel':''))).join('')}</div>
 ${journalTab==='notes'?`${btn('note:general','Общая заметка','soft','note')}${notes.map(([id,text])=>row('note:'+id,'note',byId[id]?.name||'Впечатления',txt(text.slice(0,95)))).join('')}
 ${notes.length?`${btn('export','Скачать заметки','plain','save')}${btn('delete','Очистить заметки','plain red')}`:'<p>Для заметки о конкретном месте откройте его карточку.</p>'}`:
 `${ids.length?[...ids].reverse().map(id=>placeRow(byId[id])).join(''):`<p>${empty}</p>${btn('tab:book','Найти место','soft','search')}`}`}
 <small>Данные хранятся в этом браузере без синхронизации.</small>`
}
function timeline(){
 const t=stepBy(s.inspect)||step()
 return `${cover("letter","Записка из прошлого",count()+" из "+steps.length+" этапов","11 остановок","stage-cover")}
 ${s.finished?btn('end','Итоги квеста','primary','award'):btn('resume','Продолжить квест','primary','routes')}
 ${running()?btn('free','Свободная прогулка','plain','walk'):''}
 <p class="smallprint">Пунктир отмечает доступные в данных карты фрагменты дорожек. Полный пешеходный путь не проверен.</p>
 ${steps.map(v=>{
 const done=s.answers[v.stopId],now=t===v
 return `${v.volume!==steps[v.order-2]?.volume?'<h3 class="volume">'+v.volume+'</h3>':''}<button class="stage ${now?'active':''}" ${done?'data-act="result:'+v.stopId+'"':now?'data-act="resume"':'disabled'}><span>${v.order}</span><div>${done||now?v.title:byId[v.anchor].name}<small>${done?(done==='ok'?'Разгадано':'Пропущено')+' · '+byId[v.anchor].short:now?'Сейчас · '+byId[v.anchor].short:'Закрыто'}</small></div>${icon(done==='skip'?'forward':done?'check':now?'flag':'lock')}</button>`
 }).join('')}${btn('replay','Пройти заново','plain','repeat')}`
}
function taskView(t){
 const p=byId[t.anchor],a=t.task,draft=s.drafts[t.stopId]
 let controls
 if(a.kind==='choice')controls=a.choices.map((o,i)=>`<button data-act="answer:${i}" class="option"><span>${String.fromCharCode(1040+i)}</span>${escapeHTML(o)}</button>`).join('')
 else if(a.kind==='text')controls=`<form id="answerForm"><input id="answer" type="text" autocomplete="off" aria-label="Ответ" placeholder="Ваш ответ" value="${escapeHTML(draft||'')}" required maxlength="200"><button class="primary">Проверить</button></form>`
 else controls=`<form id="answerForm">${t.pairs.map((k,j)=>`<label class="pair">${escapeHTML(k)}<select required><option value="">Выберите</option>${t.variants.map((v,i)=>`<option value="${i}" ${String(i)===draft?.[j]?'selected':''}>${escapeHTML(v)}</option>`).join('')}</select></label>`).join('')}<button class="primary">Проверить пары</button></form>`
 const clue=t.clue?`<details class="clue" ${t.order===6||t.order===2?'open':''}><summary>${t.clueTitle||'Путевая заметка'}</summary><blockquote>${txt(t.clue)}</blockquote></details>`:''
 const reveal=t.reveal?`<section class="reveal">${btn('reveal','Проявить чернила','soft','sun')}<blockquote hidden>${txt(t.clue)}</blockquote></section>`:clue
 return `${cover(t.scene,(demo?'Демо · ':'')+'Этап '+number2(t.order)+' / '+steps.length+' · '+p.short,t.title,'','taskcover')}
 <div class="narrative"><div class="story-tools">${eyebrow('Сюжет · '+t.volume)}${typeSwitch()}</div><p>${txt(t.story)}</p></div>
 ${t.image?`<figure><img alt="${escapeHTML(t.alt)}" src="${asset(t.image)}"><figcaption>Приложение А · с. 5</figcaption></figure>`:''}
 ${reveal}${LocalClips.src(t)?audioBox(t):''}<h3 class="question">${txt(a.question)}</h3>
 <div class="options ${t.image?'number-options':''}">${controls}</div>
 <div role="status" id="feedback"></div>
 <div class="actions">${btn('hint','Подсказка','plain','hint')}${btn('skip','Пропустить','plain')}</div>
 <div id="help" ${s.hints[t.stopId]?'':'hidden'}>${tip(txt(a.hint))}</div>
 ${!LocalClips.src(t)?audioBox(t):''}<p class="smallprint">${pos&&distance(p)<=t.opening.radiusM&&pos.accuracy<=35?'Точка рядом.':'Ручное открытие · можно проходить из дома.'} ${t.adapted?'Задание адаптировано для веб-версии.':''}</p>
 ${btn('note:'+p.id,'Моя заметка','plain','note')}`
}
function bindTask(){
 const f=$('#answerForm');if(!f)return
 function input(){return $('#answer')?$('#answer').value:$$('#answerForm select').map(x=>x.value)}
 f.oninput=()=>{s.drafts[step().stopId]=input();save()}
 f.onsubmit=e=>{e.preventDefault();answer(input())}
}
function answer(value,skip=false){
 const t=step()
 if(!t||screen!=='task:'+t.stopId)return
 if(!skip&&!Core.check(t.task,value)){
  const hint=t.task.kind==='text'&&!/[a-zа-яё]/i.test(value)?'Введите ответ буквами.':t.task.kind==='match'?'Некоторые пары не совпали с описью.':'Пока не сходится. Попробуйте ещё раз.'
  $('#feedback').innerHTML=tip(hint+' '+txt(t.task.hint),'warn')
  if(t.task.kind==='choice')$$('.option')[Number(value)]?.classList.add('wrong')
  if(t.task.kind==='match')$$('.pair select').forEach((el,i)=>el.classList.toggle('wrong',String(t.task.key[i])!==el.value))
  $('#feedback').scrollIntoView({block:'nearest'});return
 }
 Core.solve(s,t,skip);save();drawDock();openPanel('result:'+t.stopId,true)
}
function resultView(t){
 const ok=s.answers[t.stopId]==='ok',next=steps[t.order],current=s.inspect===t.stopId
 const right=t.task.kind==='text'?t.task.key[0]:t.task.kind==='match'?t.task.key.map((v,i)=>t.pairs[i]+' — '+t.variants[v]).join('\n'):t.task.choices[t.task.key]
 return `${eyebrow('Этап '+t.order+' · '+(ok?'Разгадано':'Пропущено'))}<h1>${t.title}</h1>
 <div class="answer-key">${icon(ok?'check':'book')}<span>${txt(right)}</span></div>
 ${ok&&t.treasure?row('treasure:'+t.stopId,t.treasure.symbol,'Находка · '+t.treasure.name,'Сохранено в дневнике'):''}
 <h3>Разгадка и контекст</h3><p>${txt(t.solution)}</p>
 ${current?btn('advance',next?(next.anchor===t.anchor?'Следующее задание':'Дальше · '+byId[next.anchor].short):'Завершить расследование','primary','flag'):btn('back','Вернуться','soft')}
 ${row('place:'+t.anchor,'book',byId[t.anchor].name,'История и источники')}
 <details><summary>Прочитать задание</summary><p>${txt(t.story)}</p>${t.clue?`<blockquote>${txt(t.clue)}</blockquote>`:''}${t.image?`<img src="${asset(t.image)}" alt="${escapeHTML(t.alt)}">`:''}<p>${txt(t.task.question)}</p></details>
 ${audioBox(t)}${sources(t)}${btn('note:'+t.anchor,'Записать мысль','plain','note')}`
}
function openTask(){
 const t=target()
 if(!t)return
 clearTimeout(noticeTimer);$('#snack').classList.remove('visible');dismiss();remember(t.anchor);drawDock()
 if(screen==='task:'+t.stopId||screen==='result:'+t.stopId)return
 openPanel((s.inspect?'result:':'task:')+t.stopId)
}
function advance(){
 const last=stepBy(s.inspect)
 if(!last||screen!=='result:'+last.stopId)return
 s.inspect=null;s.active=true
 if(!step()){
  s.finished=true;s.badge=true;s.active=false;save()
  stopGPS();toMap();openPanel('end');return
 }
 save();toMap()
 if(step().anchor===last.anchor)openTask()
 else{focusTarget();checkNearby()}
}
function finishView(){
 const ok=steps.filter(t=>s.answers[t.stopId]==='ok').length
 return `<div class="prize">${seal("award")}</div>${eyebrow(demo?'Демо · финал':'Награда за маршрут')}<h1>Знаток летописей</h1>
 <p>«Записка из прошлого» завершена. Вы сопоставили две версии судьбы Глеба. Летописный рассказ и догадка исследователя по-разному отвечают на вопрос о виновнике. Что убедило вас?</p>
 <div class="award"><div><h3>${ok} из ${steps.length} разгадано</h3><small>Пропущено · ${steps.length-ok} &nbsp; Подсказок · ${Object.keys(s.hints).length}</small></div></div>
 ${btn('note:general','Записать свою версию','primary','note')}${btn('tab:journal','Мой дневник','soft','journal')}
 ${row('timeline','book','Вернуться к главам')}${row('tab:routes','routes','Другие истории')}
 ${btn('replay','Пройти заново','plain','repeat')}${demo?btn('exitDemo','Выйти из демо','soft'):''}`
}
function signalDescription(){
 if(demo)return 'Учебные координаты. Датчик телефона не используется.'
 if(pos&&!map.inside(pos))return 'Вы вне карты центра Мурома. Доступны расстояния и ручное открытие.'
 if(pos)return 'Точность ±'+Math.ceil(pos.accuracy)+' м. '+(pos.accuracy>35?'Сигнал слабый. Откройте точку вручную.':'Координаты обновляются.')+(pos.heading==null?' Курс движения пока неизвестен.':' Курс '+Math.round(pos.heading)+'°.')
 return {off:'Геолокация выключена.',waiting:'Ждём первую позицию…',denied:'Доступ запрещён. Разрешение можно изменить в настройках браузера.',lost:'Данные устарели или нет сигнала. Поиск продолжается.',unsupported:'Для живого GPS нужен браузер с геолокацией и защищённая ссылка HTTPS. Откройте полную версию в Safari или Chrome.'}[gps]
}
function gpsView(id){
 return `<div class="hero">${art(8)}</div><h2>Где я на карте?</h2>
 <p>Если разрешить доступ, на карте появятся ваша позиция и круг точности. У остановки вы увидите приглашение открыть главу. Звук сам не включится.</p>
 ${tip('<span id="signal"></span>')}
 <p>Координаты обрабатываются здесь, на устройстве. Траектория не записывается и не отправляется. Пока экран заблокирован или браузер свёрнут, GPS может не обновляться.</p>
 ${demo?btn('exitDemo','Выйти из демо','primary'):watch!==null?btn('stop','Выключить GPS','soft','gps'):btn('allow'+(id==='start'?':start':''),'Разрешить геолокацию','primary','gps')}
 ${btn(id==='start'?'manual':'manualMode','Продолжить без GPS','plain','walk')}`
}
function offlineText(){
 if(window.BUNDLE)return 'Автономный файл. Карта, задания и иллюстрации встроены. Установка доступна в полной веб-версии.'
 if(offlineReady)return 'Карта и тексты сохранены для прогулки без сети.'
 if(!navigator.onLine)return 'Нет сети. Открываются только сохранённые материалы.'
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return 'Автономное сохранение требует HTTPS или localhost.'
 return 'Кэш ещё не подтверждён. Перед прогулкой оставьте страницу открытой при подключении к сети.'
}
function settings(){
 return `<h1>Тропы Мурома</h1>${eyebrow('Версия 2.0 · Пилот')}
 <div class="viewOption">${row('format:390','fit','Вид на телефоне','Открыть узкую версию на компьютере')}</div>
 ${row('theme',s.night?'sun':'moon',s.night?'Дневной режим':'Вечерний режим','Карта и чтение')}
 ${row('size','size',s.enlarged?'Обычный размер текста':'Увеличить текст','Главы, задания и справки')}
 ${row('gps','gps','Геолокация',gpsLabel())}${demo?row('exitDemo','walk','Выйти из демо'):row('demo','locate','Демо без GPS','Имитация движения в отдельном дневнике')}
 ${demo?'':row('clip:'+(s.last||'bank'),'headphone','Своя озвучка','Подключить запись с устройства')}
 ${row('jtab:notes','note','Заметки и экспорт') }
 <h3>Как пользоваться картой</h3><p>Двигайте карту пальцем и меняйте масштаб щипком. Прицел возвращает к вашей позиции, рамка показывает весь центр. Роза ветров поворачивает карту по курсу, если телефон передаёт направление движения.</p>
 <p>Числа со знаком «+» объединяют места. В квесте оранжевая метка отмечает текущую остановку, фиолетовая метка — следующую, замок — будущие этапы, галочка — открытые.</p>
 ${tip('Пунктир повторяет отдельные пешеходные участки OpenStreetMap. Это не готовый путь. Переходите дороги только по разрешённым переходам. Закрытые участки и неудобные спуски можно пропустить.')}
 <h3>Без сети</h3><p id="offline"></p><p>В полной версии на iPhone откройте ссылку в Safari и выберите «Поделиться» → «На экран Домой». На Android в меню Chrome выберите установку или добавление на главный экран.</p>
 <h3>Материалы</h3><p>Пять авторских приложений «Тропы Мурома». Повествование адаптировано для телефона. В карточках приведены источники. Обложки и рисунки созданы для игры. Они не изображают точный вид памятников. Фотографии и плакаты взяты из брендбука. Режим гида показывает тексты там, где нет оригинальных записей.</p>
 <p>Карта центра и привязки — ${link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')}, ${link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}. Геозоны 35–45 м пока не проверены на месте. Логотип — из брендбука. Kurale и Manrope · SIL OFL.</p>`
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
 map.setPosition(pos);if(first&&map.inside(pos))map.locate()
 if(first&&!map.inside(pos))toast('Вы вне центра Мурома. Доступен ручной режим.')
 clearTimeout(staleTimer)
 staleTimer=setTimeout(()=>dropSignal(),Math.max(500,30000-(Date.now()-pos.time)))
 refreshAfterFix(first);checkNearby()
}
function refreshAfterFix(first){
 refreshStatus()
 if(screen==='book')listPlaces()
 if(running()){
  const t=target(),p=byId[t.anchor]
  const button=dock.querySelector('[data-act="task"]')
  if(button&&!s.inspect)button.innerHTML=icon('book')+(pos&&pos.accuracy<=t.opening.maxErrorM&&distance(p)<=t.opening.radiusM?'Открыть задание':'Открыть вручную')
 }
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
   if(e.code===1){stopGPS('denied');drawDock();toast('GPS запрещён. Продолжайте вручную.');if(screen==='gps')renderPanel(true)}
   else{dropSignal();toast('Нет точного сигнала. Доступен ручной режим.')}
  },{enableHighAccuracy:true,maximumAge:4000,timeout:16000})
 }catch{stopGPS('unsupported');openPanel('gps',true)}
}
function checkNearby(){
 if(!pos||s.inspect&&running()){dismiss();return}
 const t=target()
 const place=t?byId[t.anchor]:places.slice().sort((a,b)=>distance(a)-distance(b))[0]
 const rule=t?.opening||{radiusM:35,maxErrorM:35}
 const key=t?'quest-'+t.anchor:'walk-'+place.id
 if(pending&&(pending.key!==key||pos.accuracy>rule.maxErrorM||distance(place)>rule.radiusM+10))dismiss()
 if(!t&&s.opened.includes(place.id)){dismiss();return}
 if(!Core.invitation(seen,key,pos,place,rule))return
 pending={key,id:place.id}
 $('#arrival').innerHTML=`<div>${btn('arrive','<span><small>'+(demo?'Демо · ':'')+'Вы рядом · открыть</small><b>'+place.name+'</b></span>','arrive','pin')}${ctl('dismiss','close','Скрыть приглашение')}</div>`
}
function focusTarget(){
 const t=target()
 if(!t)return
 mini=false;drawDock()
 if(!map.track||demo)map.focus(byId[t.anchor],Math.min(1.7,map.w/300))
}
function newQuest(){
 selected='';Core.replay(s);save();mini=false;dismiss();seen.clear();toMap();map.fit()
}
function startDemo(){
 releasePlayer();stopGPS();demo=true;s={...Core.fresh(),night:s.night,enlarged:s.enlarged};newQuest()
 fakeFix(false,true);toast('Демо. Нажмите «Я у точки», чтобы приблизиться.')
}
function fakeFix(weak=false,far=false){
 if(!demo)return
 const p=byId[target()?.anchor||'bank']
 liveReading({timestamp:Date.now(),coords:{latitude:p.lat,longitude:p.lon-(far?.00165:0),heading:75,accuracy:weak?115:7}})
 clearTimeout(staleTimer)
 if(map.inside(pos))map.locate()
}
function exitDemo(){
 releasePlayer();stopGPS();demo=false;s=restore();applyPreferences();mini=false;toMap(true);toast('Вы вернулись в свой дневник.')
}
function changeTab(k){
 if(k==='map')return toMap()
 if(k==='book')q=era=filter=''
 markTab(k);screen='';stack=[];openPanel(k)
}
function action(button){
 let [a,id]=button.dataset.act.split(':')
 switch(a){
  case 'format':return format(+id)
  case 'home':return toMap(true)
  case 'clip':return openPanel('recordings:'+id,screen.startsWith('recordings'))
  case 'removeClip':return openPanel(button.dataset.act)
  case 'eraseClip':return LocalClips.remove(id)
  case 'read':return readChapter(id)
  case 'turn':return readChapter(id,true)
  case 'treasure':return openPanel('treasure:'+id)
  case 'reveal':button.nextElementSibling.hidden=false;button.remove();return
  case 'theme':case 'size':{
   const k=a==='size'?'enlarged':'night'
   s[k]=!s[k];save();applyPreferences()
   if(screen==='settings')return renderPanel(true)
   for(const el of $$('.tools [data-act="theme"]')){
    el.innerHTML=icon(s.night?'sun':'moon');el.title=s.night?'Дневной режим':'Вечерний режим';el.setAttribute('aria-label',el.title)
   }
   for(const el of $$('.adjust'))el.setAttribute('aria-pressed',String(!!s.enlarged))
   return
  }
  case 'tab':return changeTab(id)
  case 'fold':mini=true;return drawDock()
  case 'expand':mini=false;return drawDock()
  case 'search':changeTab('book');$('#query').focus();return
  case 'settings':case 'timeline':case 'replay':case 'delete':case 'end':return openPanel(a)
  case 'mode':return openPanel(running()?'timeline':'mode')
  case 'route':case 'note':case 'gps':case 'result':return openPanel(button.dataset.act)
  case 'waypoint':return openPanel('waypoint:'+id)
  case 'star':s.stars=s.stars.includes(id)?s.stars.filter(x=>x!==id):[...s.stars,id];save();return renderPanel(true)
  case 'export':return exportNotes()
  case 'confirmDelete':s.notes={};save();back();toast('Заметки удалены');return
  case 'jtab':journalTab=id;if(screen==='journal')return renderPanel();return changeTab('journal')
  case 'related':filter=id;era=q='';markTab('book');return openPanel('book')
  case 'reset':q=filter=era='';return renderPanel()
  case 'near':if(!pos)return openPanel('gps');listPlaces();toast('Ближайшие места показаны первыми');return
  case 'close':return toMap()
  case 'back':return back()
  case 'free':s.active=false;save();mini=true;dismiss();toMap(true);toast('Выберите метку на карте или откройте «Места».');return checkNearby()
  case 'manual':case 'confirmReplay':if(a==='manual'&&!demo)stopGPS();newQuest();if(demo)fakeFix(false,true);return
  case 'resume':s.active=true;save();mini=false;selected='';dismiss();toMap();focusTarget();if(s.inspect)openTask();else checkNearby();return
  case 'task':return openTask()
  case 'answer':return answer(id)
  case 'hint':s.hints[step().stopId]=true;save();$('#help').hidden=false;$('#help').scrollIntoView({block:'nearest'});return
  case 'skip':return answer(null,true)
  case 'advance':return advance()
  case 'target':toMap();map.track=false;return focusTarget()
  case 'place':return showPlace(id)
  case 'pin':return pinClick(id)
  case 'focus':{
   if(running()&&!steps.some(t=>t.anchor===id)){s.active=false;save();dismiss();toast('Свободная прогулка. Прогресс квеста сохранён.')}
   selected=id;mini=true;toMap();map.focus(byId[id],Math.min(5.2,Math.max(2.4,map.scale*1.8)));return
  }
  case 'demo':return startDemo()
  case 'approach':return fakeFix()
  case 'weak':return fakeFix(true)
  case 'exitDemo':return exitDemo()
  case 'manualMode':case 'stop':if(demo)return exitDemo();stopGPS();toMap();return
  case 'allow':if(id==='start')newQuest();else if(stack.at(-1)?.[0]==='book')back();else toMap();startGPS();return
  case 'locate':if(!pos)return openPanel('gps');if(!map.locate())toast('Ваша позиция вне карты центра Мурома.');return
  case 'compass':if(!map.orient())toast('Север вверху. Для поворота нужен курс движения от GPS.');return
  case 'plus':map.zoom(1.55);return
  case 'minus':map.zoom(1/1.55);return
  case 'unselect':selected='';mini=false;return drawDock()
  case 'fit':selected='';drawDock();map.fit();return
  case 'arrive':if(pending){const p=pending.id;dismiss();if(running())openTask();else showPlace(p)}return
  case 'dismiss':return dismiss()
  case 'speed':case 'play':case 'seek':return playerAction(button,a,id)
 }
}
async function boot(){
 const [base,walk,anchors,data,rr,st]=await Promise.all(['map.json','walk.geojson','anchors.json','places.json','routes.json','note.json'].map(get))
 places=data.places.map(p=>({...p,...anchors[p.id]}));source=data.sources;routes=rr;steps=st
 byId=Object.fromEntries(places.map(p=>[p.id,p]))
 s=restore()
 if(s.inspect&&!stepBy(s.inspect))s.inspect=null
 if(s.started&&!step()&&!s.inspect)s.finished=true
 s.stars=s.stars.filter(id=>byId[id]);s.opened=s.opened.filter(id=>byId[id])
 $$('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon))
 s.chapters=s.chapters.filter(id=>byId[id])
 s.treasures=s.treasures.filter(id=>stepBy(id)?.treasure)
 map=new MuromMap(base,walk,{pin:decorate,open:openGroup})
 applyPreferences()
 toMap()
 LocalClips.init()
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b)action(b)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&screen)back()})
 panel.addEventListener('input',e=>{const t=e.target;if(t.id==='query'){q=t.value;listPlaces()}})
 panel.addEventListener('change',e=>{const t=e.target;if(t.id==='filter'||t.id==='era'){if(t.id==='era')era=t.value;else filter=t.value;listPlaces()}})
 window.addEventListener('pagehide',()=>{for(const audio of $$('audio'))if(!audio.paused)audio.pause();if(!demo)stopGPS()})
 window.addEventListener('pageshow',()=>{if(!demo&&gps==='off')refreshAfterFix(false)})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&pos&&!demo&&Date.now()-pos.time>30000)dropSignal()})
 window.addEventListener('offline',()=>{toast(offlineReady||window.BUNDLE?'Прогулка доступна без сети':'Нет сети. Доступны загруженные материалы.');refreshStatus()})
 window.addEventListener('online',refreshStatus)
 matchMedia('(min-width:840px)').addEventListener?.('change',()=>{
  if(!matchMedia('(min-width:840px)').matches&&!$('#viewSelector').hidden)format(0)
  drawDock();$('#atlas').inert=!!screen&&!isWide()
 })
 if(!storeOK)toast('Хранилище недоступно. Прогресс только до закрытия.')
 if(!window.BUNDLE&&'serviceWorker' in navigator&&window.isSecureContext){
  try{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;offlineReady=true;refreshStatus()}
  catch{offlineReady=false;refreshStatus()}
 }
}
boot().catch(err=>{console.error(err);dock.innerHTML='<div class="loading">Не удалось загрузить карту. При первом запуске нужна сеть и открытие через веб-сервер. Для просмотра без сервера используйте автономный HTML.</div>'})

