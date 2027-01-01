'use strict'
// A single shell owns the tab bar. The listening document stays mounted during navigation.
const Desk=(()=>{
 const frame=document.getElementById('listen24'),bar=document.getElementById('playing24')
 const pages={
 note:{title:'Записка из прошлого',scene:'letter',kind:'Уличный квест',subtitle:'11 остановок · 19 заданий',duration:'≈ 2 ч 30 мин',distance:'≈ 3 км',start:'bank',short:'Берег Оки',level:'Для подростков и взрослых · сложный',limits:'У парка есть лестницы, у родника крутой склон. Можно решить задания без спуска к воде.',about:'На берегу Оки вы находите записку. Прочитайте тайные строки и выясните, кому верить в споре о княжеской власти.',timing:'Около 1 ч 45 мин на задания, ещё 45 минут на переходы.'},
 city:{title:'Муром сквозь века',scene:'river',kind:'Квест-маршрут с аудиогидом',subtitle:'35 глав · 18 вопросов',duration:'≈ 3 ч 30 мин',distance:'≈ 6 км',start:'asc',short:'Вознесенская церковь',level:'Для всей семьи · длинный квест-маршрут',limits:'По пути есть спуски к набережной и лестницы. Записи можно слушать у верхней площадки или дома.',about:'От Вознесенской церкви через купеческие улицы к Оке. Можно идти по порядку или слушать отдельные главы.',timing:'1 ч 53 мин записей. С переходами и вопросами заложите около трёх с половиной часов.'},
 brief:{title:'По следам записки',scene:'domes',kind:'Короткий квест',subtitle:'10 эпизодов · 6 остановок',duration:'≈ 1 ч',distance:'≈ 1,4 км',start:'ilya',short:'Илья Муромец',level:'Для подростков и взрослых · средний',limits:'Старт наверху, на смотровой площадке. Подход со стороны реки по лестнице можно заменить входом через парк.',about:'Короткая версия «Записки из прошлого» с другим стартом. Изучите старый план и свитки, чтобы сопоставить версии событий.',timing:'Около 40 минут на улики и 20 минут на переходы.'}
 }
 let ready=false,pending,reading='',active='',preview=null,track=null,lastRoute=''
 const api=()=>ready?frame.contentWindow.Guide24:null
 const data=()=>{try{return JSON.parse(localStorage.getItem('tropy.murom.tour.1')||'{}')}catch{return {}}}
 function notes(){
  if(demo)return []
  return Object.entries(data().notes||{}).filter(([,n])=>n?.trim()).map(([id,text])=>{
   const [m,n]=id.split('-')
   return {id,route:m==='story'?pages.brief.title:pages.city.title,place:TOUR[m]?.[+n]?.name||id,text}
  })
 }
 const which=id=>id==='brief'?'story':id
 const phase=id=>data().road?.[which(id)]
 const distance=id=>pages[id].duration+' · '+pages[id].distance
 const progress=id=>{
  if(StorySlots.is(id)){
   const run=Quests.state(id),all=Quests.list(id)
   return !demo&&run.started&&!run.finished?'Задание '+(Quests.next(id)?.order||all.length)+' из '+all.length:''
  }
  const d=data(),part=Parts.get(id)
  if(part)return Parts.progress(id,d)
  if(id==='listen')return d.open&&!d.done?.listen?'Глава '+(Number(d.id)+1)+' из 35':''
  const n=phase(id),len=id==='brief'?10:35
  return n!=null&&n<2*len?(id==='brief'?'Эпизод ':'Глава ')+(Math.floor(n/2)+1)+' из '+len:''
 }
 function rememberTrip(k){
  if(!demo&&StorySlots.is(k)&&location.hash)history.replaceState(null,'',location.pathname+location.search)
  if(demo)return
  try{localStorage.setItem('tropy.active.trip',k)}catch{}
 }
 function last(){
  let r=''
  try{r=localStorage.getItem('tropy.active.trip')}catch{}
  return [r,Quests.current(),...StorySlots.ids,'city','brief','listen'].find(x=>(pages[x]||x==='listen')&&progress(x))
 }
 // The marks locate the themes of the five original itineraries in time.
 // The merchant story describes 19th-century Murom without dating the mystery itself.
 const epochs=[
  ['city','IX','Летопись','IX–XXI века'],
  ['note','XI','Князья','XI век'],
  ['forge','XVII','Кузнецы','XVII век · 1612 год'],
  ['caravan','XIX','Купцы','XIX век · Купеческий Муром'],
  ['signal','XX','Радио','XX век · 1961 год']
 ]
 function eraName(id,part){
  if(id==='book'||id==='free')return 'Разные эпохи'
  if(id==='brief'||id==='sample')id='note'
  if(id==='listen')id='city'
  if(id==='city'&&part?.from>0)return 'Разные эпохи'
  if(id==='city'&&part&&part.to<35)return part.to>1?'С IX века':'IX век'
  return epochs.find(x=>x[0]===id)?.[3]||''
 }
 function epoch(id,part){
  const name=eraName(id,part)
  return name?`<span class="era29">${name}</span>`:''
 }
 function centuries(){
  return `<div class="eras29" role="group" aria-label="Маршруты по векам">${epochs.map(([id,n,topic],i)=>{
   const label=id==='city'?pages.city.title:routeBy(id).title
   return `<button type="button" data-act="era29:${id}" aria-label="${n} век · ${label}"><b>${n}</b><i aria-hidden="true"></i><span>${topic}</span></button>`
  }).join('')}</div>`
 }
 function entry(id){
  const r=pages[id],p=progress(id),part=Parts.active(id),city=id==='city'
  const ribbon=city?`<span class="ribbon31">${icon('compass')}Обзорная экскурсия по Мурому</span>`:''
  const type=part?'Часть квест-маршрута':city?'Аудиогид · 35 глав':r.kind
  return `<button class="tripCard24 ${city?'mainTrip31':''}" data-act="route:${id}">${panorama(r.scene)}
   ${ribbon}<span class="words24"><span class="eraLine31">${epoch(id,part)}<span class="fee24">Бесплатно</span></span>
   <span class="type24">${icon(city?'headphone':id==='brief'?'journal':'routes')}${type}</span>
   <strong>${r.title}</strong><span class="stats24">${part?Plans.length(part)+' · '+Plans.plan(id).details:distance(id)}</span><span class="origin24">${icon('pin')}${part?TOUR.places[TOUR.city[part.from].poi].name:r.short}</span>
   ${p?`<span class="ongoing24">${p}</span>`:''}</span></button>`
 }
 function home(){
  const id=last(),saved=Prep.get('tropy.saved25'),suggest=Prep.recommendations
  const review=Parts.get(id)?.status==='choice'
  const action=id?'resume28:'+id:saved.id?'savedPlan25':!suggest?'route:city':Prep.pref.done?'quick28:match':'quick28:short'
  const next=review?'Выбрать, что дальше':id?Parts.resumeLabel(id):'Перейти к подготовке'
  const catalog=wide=>btn(suggest?'edit25':'tab:routes',suggest?'Подобрать маршрут':'Выбрать квест-маршрут',(wide?'primary ':'')+'prepMap25',suggest?'compass':'routes')
  if(!isWide()){
   if(id||saved.id)return row(action,id?'forward':'bookmark',next,Prep.titles[id||saved.id]+(id?' · '+progress(id):''))
   return catalog(false)
  }
  const plan=id?null:saved.id?Plans.savedPlan():!suggest?Plans.plan('city'):Prep.pref.done?Plans.recommend()[0]:Plans.plan('city',30)
  const head=id?'Продолжить маршрут':saved.id?'План поездки':!suggest?'Обзорная экскурсия по Мурому':Prep.pref.done?'Вам подойдёт':'Начните с короткого квест-маршрута'
  const info=id?progress(id):Plans.length(plan)+' · '+plan.details
  const scene=id?(pages[id]?.scene||'river'):plan.scene
  return `<div class="wide introMap25">${cover(scene==='river'||scene==='caravan'?'domes':'river','Путеводитель','Тропы Мурома')}
   <p>Откройте место на карте или изучайте историю Мурома век за веком.</p>
   <h2>${head}</h2><button class="tripCard24 context28" data-act="${action}">${panorama(scene)}
   <span class="words24">${epoch(id||plan.id,id?Parts.active(id):plan)}<strong>${id?Prep.titles[id]:plan.title}</strong><span class="stats24">${info}</span>
   <span class="action28">${id||saved.id?next:!suggest?'Об экскурсии':Plans.label(plan)} ${icon('forward')}</span></span></button></div>
   ${catalog(true)}`
 }
 const packRow=()=>`<button class="row" data-act="packs">${icon('save')}<span>Без интернета<small data-pack-summary>${Pocket.summary()}</small></span>${icon('more')}</button>`
 function tasks(){
  const all=StorySlots.extra.map(id=>entry(id)).join('')
  return `${Prep.recommendations?`<div class="pickAgain25">${btn('edit25','Подобрать маршрут','primary','compass')}</div>`:''}<h1 class="erasHeading29">Муром по векам</h1>${centuries()}${entry('city')}
   <section aria-labelledby="stories31"><h2 id="stories31">Сюжетные квест-маршруты</h2>${entry('note')}${entry('brief')}${all}</section>
   ${row('route:free','walk','Свободный квест-маршрут',plural(places.length,['место','места','мест'])+' · откуда угодно · бесплатно')}
   <h3>Истории для дома</h3>${row('plan25:listen','headphone',Plans.label(Plans.plan('listen')),progress('listen')||'Муром сквозь века · 35 глав · 1 ч 53 мин')}
   ${row('tab:headphone','book','Читать истории',plural(places.length,['история','истории','историй'])+' о городе и его жителях')}
   ${row('demo','journal','Начать играть','«Записка из прошлого» без сохранения')}
   ${packRow()}`
 }
 function actions(id){
  const home=Prep.pref.where==='home'&&id!=='free',route=home&&id==='city'?'listen':id
  const resumable=progress(route),done=StorySlots.is(route)?Quests.state(route).finished:phase(route)>=(route==='brief'?20:70)
  if(done)return `<div class="sticky24">${btn(StorySlots.is(id)?'logQuest:'+id:'trip:'+id,'Посмотреть итоги','primary','award')}</div>`
  if(Parts.get(route)?.status==='choice')return `<div class="sticky24">${btn('review28:'+route,'Выбрать, что дальше','primary','forward')}</div>`
  const label=home?(id==='city'?'Начать слушать':'Начать играть'):'Перейти к подготовке'
  return `<div class="sticky24">${resumable?btn('resume28:'+route,Parts.resumeLabel(route),'primary','forward'):''}${resumable&&home?'':btn('plan25:'+id,label,resumable?'plain':'primary',resumable?'':'forward')}</div>`
 }
 function sheet(id){
  if(id==='free')return `${cover('river','Свободный квест-маршрут · Бесплатно','Муром в своём темпе',plural(places.length,['история','истории','историй'])+' · '+plural(places.length,['место','места','мест']),'stage-cover')}
  <p>Начните в любой точке. Выбирайте метки на карте или ищите места по эпохе. Время и расстояние зависят от вас.</p>
  ${tip('Для всей семьи. У набережной есть лестницы. Можно остаться наверху или открыть место из дома.')}
  <p>Для первого запуска нужен интернет. Скачайте фото и звук заранее, если планируете идти без сети.</p>${actions(id)}`
  let r=pages[id]
  const part=id==='city'&&Parts.active(Prep.pref.where==='home'?'listen':'city')
  if(part){
   const plan=Plans.plan(part.id),walk=plan.details.split(' · ')[1]
   r={...r,kind:plan.how,subtitle:Parts.range(part.from,part.to),duration:Plans.length(plan),distance:walk,start:TOUR.city[part.from].poi,timing:Parts.progress(part.id,data())}
  }
  const p=TOUR.places[r.start],address=id==='note'?byId.bank.location:id==='brief'?'Окский парк · смотровая площадка':p.addr
  return `${cover(r.scene,eraName(id,part)+' · '+r.kind+' · Бесплатно',r.title,r.subtitle,'tripCover24')}
   <div class="metrics24"><span>${icon('clock')}${r.duration}</span><span>${icon('walk')}${r.distance}</span></div>
   ${startRow(r.start,'startMap:'+id,'Старт',address)}
   ${Visit.photo(r.start,true)}
   <p>${r.about}</p>
   ${r.edition?'<p class="smallprint">Сцены квеста читают на экране. В плеере — записи о городе из «Мурома сквозь века». Слушать их можно по желанию.</p>':''}
   ${id==='brief'?`<details><summary>Пролог</summary><p>${txt(TOUR.prologue)}</p></details>`:''}
   ${id==='city'?row('listen:free','headphone','Слушать свободно','Все главы доступны сразу'):id==='note'?row('demo','journal','Попробовать дома','Без GPS и сохранения прогресса'):row('home28:'+id,'book',progress(id)?'Продолжить квест':'Начать играть','Без GPS · с сохранением прогресса')}
   ${StorySlots.is(id)&&Quests.state(id).started?row('again30:'+id,'repeat','Пройти заново'):''}
   <h3>Перед квест-маршрутом</h3><p>${r.level}.</p><p>${r.timing}</p>${tip(r.limits)}
   <p>На месте можно включить GPS. Без него открывайте остановки кнопкой. Дома доступны те же материалы.</p>
   <p>Для первого запуска нужен интернет. Карта и тексты сохраняются автоматически. Звук и фотографии можно скачать заранее.</p>
   ${packRow()}
   <details><summary>Оценки и источники</summary><p>Оценки времени, сложности и подходящего возраста даны для планирования. Длина рассчитана по улицам и дорожкам карты OpenStreetMap. Проходы и геозоны ещё не проверены на местности.</p><p>${r.edition?'Сценарий из приложения '+r.ref+'. Время дано без дополнительного прослушивания аудиогида.':id==='note'?'Сценарий из приложения А. Для старта выбрана точка на набережной.':'По материалам авторского путеводителя «Тропы Мурома».'}</p>${link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')}</details>${actions(id)}`
 }
 function startRow(key,action,label,address){
  const spot=TOUR.places[key],prep=address==null
  const name='<span class="point31"><small>'+label+(prep?icon('info'):'')+'</small><strong>'+escapeHTML(spot.name)+'</strong></span>'
  return `<div class="begin24">${prep?
   `<button type="button" class="spot31" data-act="way28" aria-label="${label} · ${escapeHTML(spot.name)}. Как выглядит точка">${icon('pin')}${name}</button>`:
   `<div class="spot31">${icon('pin')}${name}</div>`}
   ${btn(action,label==='Старт'?'Показать старт на карте':'Показать точку на карте','mapStart31','map')}
   ${address?`<small class="address31">${escapeHTML(address)}</small>`:''}</div>`
 }
 function previewDock(){
  const {label,title,spot,address,from}=preview
  return `<section class="ret24">${eyebrow(label+' · '+title)}<h2>${spot.name}</h2><small>${address}</small>${btn('exitStart',from==='ready25'?'Вернуться к подготовке':'К описанию маршрута','soft','back')}</section>`
 }
 // A map preview may start from the catalogue or a recommendation with its own first stop.
 // Keep the user's navigation stack and GPS choice intact until they return.
 function startPreview(id,key,label='Старт'){
  const part=id==='city'&&Parts.active(Prep.pref.where==='home'?'listen':'city')
  key=key||(part?TOUR.city[part.from].poi:pages[id]?.start)
  const spot=TOUR.places[key]
  if(!spot)return
  const address=key==='bank'?byId.bank.location:key==='ilya'&&id==='brief'?'Окский парк · смотровая площадка':spot.addr
  preview={spot:{...spot,id:key,state:'now'},address,title:Prep.titles[id],label,from:screen,tab,stack,top:panel.querySelector('.scroll28')?.scrollTop||0}
  mini=false;toMap();map.frameGoal(spot)
 }
 const previewSpot=()=>preview?.spot
 function endPreview(card=true){
  if(!preview)return
  const prior=preview
  preview=null;toMap(true);if(running())bindGoal()
  if(card){
   markTab(prior.tab);stack=prior.stack;openPanel(prior.from)
   const scroll=panel.querySelector('.scroll28')
   if(scroll)scroll.scrollTop=prior.top
   panel.querySelector('.mapStart31')?.focus({preventScroll:true})
  }
 }
 function statement(id){
  const name=pages[id]?.title||'Квест-маршрут'
  return `<h2>Геолокация на квест-маршруте</h2><b>${name}</b><p>При открытой карте вы увидите своё положение. В пути доступна запись. В 5 м от цели откроются текст и задание. Звук сам не включится.</p>
  ${tip('Координаты остаются на устройстве. Траектория не записывается и не передаётся.')}
  <p>При слабом сигнале можно перейти в режим без GPS.</p><div class="sticky24">${btn('locTrip:'+id,'Разрешить геолокацию','primary','gps')}${btn('trip:'+id,'Продолжить без GPS','plain','walk')}</div>`
 }
 function packPage(){return Pocket.card()}


 function diaryAdd(){
  if(demo)return ''
  const d=data(),id=active||last()
  const exposed=(m,i)=>!(m==='story'||m==='city'&&id==='city')||i*2<(d.road?.[m]||0)
  const a=[]
  for(const [m,list] of [['city',TOUR.city],['story',TOUR.story]]){
   for(const [i,v]of list.entries()){
    if(!exposed(m,i))continue
    const k=m+'-'+i,n=d.notes?.[k],fav=d.mark?.[k]
    if(journalTab==='notes'&&n||journalTab==='stars'&&fav)a.push(row('listen:'+(m==='city'&&id==='city'?'trail':m)+'-'+(i+1),n?'note':'bookmark',escapeHTML(v.name),n?escapeHTML(n.slice(0,90)):'В избранном'))
   }
  }
  if(journalTab!=='finds')return a.length?'<h3>Из маршрутов</h3>'+a.join(''):''
  if(!(d.open||d.road&&Object.keys(d.road).length||d.read&&Object.keys(d.read).length))return ''
  const notes=['city','listen'].map(key=>{
   const part=Parts.get(key),i=Parts.index(key,d)
   if(part?.status==='closed')return row('extend28:'+key,'check','Квест-маршрут завершён · '+Parts.range(part.from,part.to),(part.estimate?'≈ '+Parts.fmt(part.estimate)+' · ':'')+'Продолжить с главы '+(part.to+1))
   if(part?.status==='choice')return row('review28:'+key,'check','Вы прошли выбранную часть',Parts.progress(key,d)+' · Выбрать, что дальше')
   if(!progress(key))return ''
   const time=Parts.remaining(key,i,d,undefined,key==='city'&&d.road.city%2===0)
   return row('resume28:'+key,'headphone',pages.city.title+(key==='listen'?' · дома':''),progress(key)+' · '+time)
  }).join('')
  return notes+row('listen:diary','journal','Главы и улики','Квест-маршрут с аудиогидом и короткий квест')
 }
 function sync(){
  bar.hidden=!track||!!reading
  shell.classList.toggle('hasTune24',!bar.hidden)
  if(bar.hidden)return
  const key=track.mode+'-'+track.index
  if(bar.dataset.id!==String(key)){
   bar.dataset.id=key
   bar.innerHTML=btn('returnSound',`<span>${escapeHTML(track.name)}<small></small></span>`,'tuneName','headphone')+ctl('playSound','play','Слушать')+ctl('stopSound','close','Закрыть плеер')
  }
  const b=bar.querySelector('[data-act=playSound]')
  b.innerHTML=icon(track.playing?'pause':'play');b.setAttribute('aria-label',track.playing?'Пауза':'Слушать')
  bar.querySelector('small').textContent=track.time
 }
 function sound(data){
  if(data?.playing&&document.querySelector('.deck audio'))releasePlayer(true)
  track=data;sync()
 }
 function hide(){
  if(!reading)return
  reading='';frame.hidden=true;shell.classList.remove('listening24')
  api()?.suspend()
  shell.querySelectorAll('header,#atlas,#dock,#panel').forEach(e=>e.inert=false)
  sync()
  history.replaceState(null,'',location.pathname+location.search)
 }
 function modeTab(k){
  if(reading)markTab(k)
 }
 function open(id,geo,atHome){
  if(!ready){pending=[id,geo,atHome];load();return}
  if(demo)exitDemo(true)
  if(preview)endPreview(false)
  if(running()){s.active=false;save()}
  selected='';walkMode=false;overview=false;mini=false
  stopGPS();toMap(true);releasePlayer(true)
  reading=id;frame.hidden=false;shell.classList.add('listening24')
  shell.querySelectorAll('header,#atlas,#dock,#panel').forEach(e=>e.inert=true)
  sync();markTab(id==='diary'?'journal':'routes')
  api().style(!!s.night,!!s.enlarged)
  api().open(id,geo,atHome)
  if(id==='return'&&lastRoute)status(lastRoute,lastRoute.startsWith('story-')?'brief':lastRoute.startsWith('trail-')?'city':'')
 }
 function status(hash,trip){
  if(!reading)return
  active=trip
  if(trip)rememberTrip(trip)
  else if(hash?.startsWith('city-'))rememberTrip('listen')
  lastRoute=hash
  history.replaceState(null,'',location.pathname+location.search+(hash?'#'+hash:''))
 }
 function load(){
  if(!frame.getAttribute('src')){
   frame.addEventListener('load',()=>{
    ready=!!frame.contentWindow.Guide24
    if(!ready){if(pending)toast('Не удалось открыть экскурсию. Проверьте сеть и повторите.');frame.removeAttribute('src');return}
    if(pending){const p=pending;pending=null;open(...p)}
   },{once:true})
   frame.src='listen.html?frame=24&v=32'
  }
 }
 function switchTab(k){
  if(k==='map'&&active&&api()&&!preview&&!running()){
   if(!reading)open('return')
   api().map();return true
  }
  if(reading)hide()
  if(preview)endPreview(false)
  return false
 }
 function end(){
  active=''
  api()?.suspend()
 }
 const view=()=>!!reading
 function launch(hash){
  if(!hash||hash==='#note'||hash==='#walk'||hash==='#book')return
  const h=hash.slice(1)
  if(StorySlots.extra.includes(h)){
   history.replaceState(null,'',location.pathname+location.search)
   changeTab('routes');openPanel('route:'+h);return
  }
  if(h==='part-city'||h==='part-listen')return Plans.act('review28',h.slice(5))
  if(/^((trail|city|story)-\d+|end-(trail|city|story))$/.test(h))return open(h)
  if(h==='story'||h==='listen'||h==='trail'){
   changeTab('routes');openPanel('route:'+(h==='story'?'brief':'city'))
  }else if(h==='routes'||h==='journal')changeTab(h)
  else if(h==='offline')openPanel('packs')
  else if(h==='editor')openPanel('recordings:'+(s.last||'bank'))
  else if(h==='free')open('free')
 }
 function act(a,id){
  switch(a){
   case 'trip':open(id);break
   case 'locTrip':open(id,true);break
   case 'listen':
    if(id==='free')Parts.put('listen',null)
    open(id||'city');break
   case 'home28':Plans.act('playHome28',id);break
   case 'startMap':startPreview(id);break
   case 'exitStart':endPreview();break
   case 'packs':openPanel('packs');Pocket.refresh();break
   case 'pack':Pocket.run(id);break
   case 'playSound':api()?.play();break
   case 'stopSound':api()?.stop();break
   case 'returnSound':open('return');break
   default:return false
  }
  return true
 }
 const coverFiles={0:'river',1:'view02b.webp',2:'view03c.webp',4:'view05c.webp',6:'view07b.webp',11:'view10b.webp',12:'view09b.webp',15:'view16b.webp',17:'view18b.webp',21:'view20c.webp',25:'river',27:'view28b.webp',29:'domes',32:'view33b.webp'}
 return {Parts,coverFiles,pages,epoch,eraName,act,home,load,launch,end,notes,hide,view,tasks,packRow,packPage,statement,modeTab,startRow,startPreview,previewSpot,previewDock,endPreview,diaryAdd,rememberTrip,sheet,open,sound,status,switchTab,
  get base32(){return map.base},get walk32(){return map.walk},
  get quiet(){return !!Prep.pref.quiet},get less(){return Prep.limited(Prep.pref)},get homeMode(){return Prep.pref.where==='home'},
  audioPref:v=>Prep.sound(v),setLarge:b=>{s.enlarged=b;save();Prep.update({big:b});applyPreferences()},
  stopAt:(id,n)=>Plans.stopAt(id,n),finishPart:(id,gps)=>Plans.finish(id,gps),
  title:()=>titlePage(),go:k=>changeTab(k),stopAudio:()=>api()?.stop(),pauseAudio:()=>api()?.pause(),pref:()=>api()?.style(!!s.night,!!s.enlarged),
  get active(){return active},get preview(){return preview}}
})()
window.MuromDesk=Desk

