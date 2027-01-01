'use strict'
// A single shell owns the tab bar. The listening document stays mounted during navigation.
const Desk=(()=>{
 const frame=document.getElementById('listen24'),bar=document.getElementById('playing24')
 const pages={
 note:{title:'Записка из прошлого',scene:'letter',kind:'Уличный квест',subtitle:'XI век · 11 остановок · 19 заданий',duration:'≈ 2 ч 30 мин',distance:'≈ 3 км',start:'bank',short:'Берег Оки',level:'Для подростков и взрослых · сложный',limits:'У парка есть лестницы, у родника крутой склон. Можно решить задания без спуска к воде.',about:'На берегу Оки вы находите записку. Прочитайте тайные строки и выясните, кому верить в споре о княжеской власти.',timing:'Около 1 ч 45 мин на задания, ещё 45 минут на переходы.'},
 city:{title:'Муром сквозь века',scene:'river',kind:'Аудиопрогулка',subtitle:'35 глав · 18 вопросов',duration:'≈ 3 ч 30 мин',distance:'≈ 6 км',start:'asc',short:'Вознесенская церковь',level:'Для всей семьи · длинная прогулка',limits:'По пути есть спуски к набережной и лестницы. Записи можно слушать у верхней площадки или дома.',about:'От Вознесенской церкви через купеческие улицы к Оке. Можно идти по порядку или слушать отдельные главы.',timing:'1 ч 53 мин записей. С переходами и вопросами заложите около трёх с половиной часов.'},
 brief:{title:'По следам записки',scene:'domes',kind:'Короткий квест',subtitle:'10 эпизодов · 6 остановок',duration:'≈ 1 ч',distance:'≈ 1,4 км',start:'ilya',short:'Илья Муромец',level:'Для подростков и взрослых · средний',limits:'Старт наверху, на смотровой площадке. Подход со стороны реки по лестнице можно заменить входом через парк.',about:'Короткая версия «Записки из прошлого» с другим стартом. Изучите старый план и свитки, чтобы сопоставить версии событий.',timing:'Около 40 минут на улики и 20 минут на переходы.'}
 }
 let ready=false,pending,reading='',active='',preview='',cardFrom='',track=null,lastRoute=''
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
  if(id==='note')return !demo&&s.started&&!s.finished?'Задание '+Math.min(19,(stepBy(s.inspect)||step())?.order||1)+' из 19':''
  const n=phase(id),len=id==='brief'?10:35
  return n!=null&&n<2*len?(id==='brief'?'Эпизод ':'Глава ')+(Math.floor(n/2)+1)+' из '+len:''
 }
 function rememberTrip(k){
  if(demo)return
  try{localStorage.setItem('tropy.active.trip',k)}catch{}
 }
 function last(){
  let r=''
  try{r=localStorage.getItem('tropy.active.trip')}catch{}
  return [r,'note','city','brief'].find(x=>pages[x]&&progress(x))
 }
 function entry(id,compact=false){
  const r=pages[id],p=progress(id)
  return `<button class="tripCard24 ${compact?'small24':''}" data-act="route:${id}">${panorama(r.scene)}
   <span class="words24"><span class="type24">${icon(id==='city'?'headphone':id==='brief'?'journal':'routes')}${r.kind}</span>
   <strong>${r.title}</strong><span class="stats24">${distance(id)}</span><span class="origin24">${icon('pin')}${r.short}</span>
   ${compact?'':`<span class="fee24">Бесплатно</span>${p?`<span class="ongoing24">${p}</span>`:''}`}</span></button>`
 }
 function home(){
  const id=last(),r=pages[id],d=data(),saved=Prep.get('tropy.saved25')
  if(saved.id)return row('savedPlan25','bookmark','Подготовить прогулку',Prep.titles[saved.id])
  if(id&&r)return row(id==='note'?'resume':'trip:'+id,'forward','Продолжить · '+r.title,progress(id))
  if(d.open&&d.pos?.[d.id]>0&&TOUR.city[d.id]&&!d.done?.city&&!track)return row('listen:free','headphone','Продолжить аудиогид',escapeHTML(TOUR.city[d.id].name))
  return btn(Prep.pref.done?'suggest25':'edit25','Подготовить прогулку','prepMap25','compass')
 }
 const packRow=()=>`<button class="row" data-act="packs">${icon('save')}<span>Без интернета<small data-pack-summary>${Pocket.summary()}</small></span>${icon('more')}</button>`
 function tasks(){
  const coming=routes.filter(r=>!['ages','note'].includes(r.routeId))
  return `<div class="pickAgain25">${row(Prep.pref.done?'suggest25':'edit25','compass','Подготовить прогулку',Prep.pref.done?'Посмотреть мою подборку':'Подобрать по времени и интересам')}</div><h1>Прогулки по городу</h1>${entry('city')}${entry('note')}${entry('brief')}
   ${row('route:free','walk','Свободная прогулка','22 места · откуда угодно · бесплатно')}
   <h3>Истории для дома</h3>${row('listen:free','headphone','Слушать аудиогид','35 глав · 1 ч 53 мин · в любом порядке')}
   ${row('tab:headphone','book','Читать о Муроме','22 истории о городе и его жителях')}
   ${row('demo','journal','Попробовать квест дома','«Записка из прошлого» без сохранения')}
   ${packRow()}<details class="soon24"><summary>Скоро · ${coming.length}</summary>${coming.map(r=>row('route:'+r.routeId,'routes',r.title,r.era)).join('')}</details>`
 }
 function actions(id){
  const resumable=progress(id),done=id==='note'?s.finished:phase(id)>=(id==='brief'?20:70)
  if(done)return `<div class="sticky24">${btn(id==='note'?'end':'trip:'+id,'Посмотреть итоги','primary','award')}</div>`
  return `<div class="sticky24">${btn('plan25:'+id,Prep.pref.where==='home'&&id!=='free'?(id==='city'?'Слушать дома':'Открыть квест дома'):'Подготовить прогулку','primary','forward')}${resumable?btn(id==='note'?'resume':'trip:'+id,'Продолжить · '+resumable,'plain'):''}</div>`
 }
 function sheet(id){
  if(id==='free')return `${cover('river','Свободная прогулка · Бесплатно','Муром в своём темпе','22 истории · 22 места','stage-cover')}
  <p>Начните в любой точке. Выбирайте метки на карте или ищите места по эпохе. Время и расстояние зависят от вас.</p>
  ${tip('Для всей семьи. У набережной есть лестницы. Можно остаться наверху или открыть место из дома.')}
  <p>Для первого запуска нужен интернет. Сохраните фото и звук заранее, если планируете идти без сети.</p>${actions(id)}`
  const r=pages[id],p=TOUR.places[r.start],address=id==='note'?byId.bank.location:id==='brief'?'Окский парк · смотровая площадка':p.addr
  return `${cover(r.scene,r.kind+' · Бесплатно',r.title,r.subtitle,'tripCover24')}
   <div class="metrics24"><span>${icon('clock')}${r.duration}</span><span>${icon('walk')}${r.distance}</span></div>
   <div class="begin24">${icon('pin')}<span><small>Старт</small><b>${p.name}</b><small>${address}</small></span></div>
   <div class="nav24">${btn('startMap:'+id,'Показать старт на карте','link24','map')}${Visit.route(p)}</div>
   ${Visit.photo(r.start,true)}
   <p>${r.about}</p>
   ${id==='brief'?`<details><summary>Пролог</summary><p>${txt(TOUR.prologue)}</p></details>`:''}
   ${id==='city'?row('listen:free','headphone','Слушать свободно','Все главы доступны сразу'):id==='note'?row('demo','journal','Попробовать дома','Без GPS и сохранения прогресса'):row('trip:brief','book','Читать и решать дома','Без GPS · с сохранением прогресса')}
   ${id==='note'&&s.started?row('replay','repeat','Пройти заново'):''}
   <h3>Перед прогулкой</h3><p>${r.level}.</p><p>${r.timing}</p>${tip(r.limits)}
   <p>На месте можно включить GPS. Без него открывайте остановки кнопкой. Дома доступны те же материалы.</p>
   <p>Для первого запуска нужен интернет. Карта и тексты сохраняются автоматически. Звук и фотографии можно скачать заранее.</p>
   ${packRow()}
   <details><summary>Оценки и источники</summary><p>Оценки времени, сложности и подходящего возраста даны для планирования. Длина рассчитана по улицам и дорожкам карты OpenStreetMap. Проходы и геозоны ещё не проверены на местности.</p><p>${id==='note'?'Сценарий из приложения А. Для старта выбрана точка на набережной.':'По материалам авторского путеводителя «Тропы Мурома».'}</p>${link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')}</details>${actions(id)}`
 }
 function previewDock(){
  const r=pages[preview],p=TOUR.places[r.start]
  return `<section class="ret24">${eyebrow('Старт · '+r.title)}<h2>${p.name}</h2><small>${preview==='note'?byId.bank.location:p.addr}</small>${Visit.route(p)}${btn('exitStart','К описанию маршрута','soft','back')}</section>`
 }
 function startPreview(id){
  cardFrom=tab;preview=id;mini=false;toMap();map.frameGoal(TOUR.places[pages[id].start])
 }
 const previewSpot=()=>preview?{...TOUR.places[pages[preview].start],id:pages[preview].start,state:'now'}:null
 function endPreview(card=true){
  if(!preview)return
  const id=preview;preview='';toMap(true);if(running())bindGoal()
  if(card){if(cardFrom==='routes')changeTab('routes');openPanel('route:'+id)}
 }
 function statement(id){
  const name=pages[id]?.title||'Прогулка'
  return `<h2>Геолокация на прогулке</h2><b>${name}</b><p>При открытой карте вы увидите своё положение. Возле цели откроется задание или глава. Звук сам не включится.</p>
  ${tip('Координаты остаются на устройстве. Траектория не записывается и не передаётся.')}
  <p>При слабом сигнале или без разрешения можно открывать точки кнопкой.</p><div class="sticky24">${btn('locTrip:'+id,'Разрешить геолокацию','primary','gps')}${btn('trip:'+id,'Продолжить без GPS','plain','walk')}</div>`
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
  return row('listen:diary','journal','Главы и улики','Аудиопрогулка и короткий квест')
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
 function open(id,geo=false){
  if(!ready){pending=[id,geo];load();return}
  if(demo)exitDemo(true)
  if(preview)endPreview(false)
  if(running()){s.active=false;save()}
  selected='';walkMode=false;overview=false;mini=false
  stopGPS();toMap(true);releasePlayer(true)
  reading=id;frame.hidden=false;shell.classList.add('listening24')
  shell.querySelectorAll('header,#atlas,#dock,#panel').forEach(e=>e.inert=true)
  sync();markTab(id==='diary'?'journal':'routes')
  api().style(!!s.night,!!s.enlarged)
  api().open(id,geo)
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
   frame.src='listen.html?frame=24&v=26'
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
   case 'listen':open(id||'city');break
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
 return {coverFiles,pages,act,home,load,launch,end,notes,hide,view,tasks,packRow,packPage,statement,modeTab,previewSpot,previewDock,endPreview,diaryAdd,rememberTrip,sheet,open,sound,status,switchTab,
  get quiet(){return !!Prep.pref.quiet},get less(){return Prep.limited(Prep.pref)},get homeMode(){return Prep.pref.where==='home'},
  audioPref:v=>Prep.sound(v),setLarge:b=>{s.enlarged=b;save();Prep.update({big:b});applyPreferences()},
  stopAt:(id,n)=>Plans.stopAt(id,n),finishPart:id=>Plans.finish(id),
  go:k=>changeTab(k),stopAudio:()=>api()?.stop(),pauseAudio:()=>api()?.pause(),pref:()=>api()?.style(!!s.night,!!s.enlarged),
  get active(){return active},get preview(){return preview}}
})()
window.MuromDesk=Desk

