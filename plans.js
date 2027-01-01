'use strict'
// Plan only with supplied chapters. Distances are estimates along the project's
// street and footpath graph. Repeated stops have no walking time between them.
const Plans=(()=>{
 const pref=Prep.pref
 const legs=[0,133,133,132,103,0,286,102,252,196,52,52,75,228,129,181,0,110,121,178,68,247,557,170,528,0,838,0,555,0,129,64,0,338,184]
 const minutes={half:30,hour:60,two:120,any:Infinity}
 const state=()=>Prep.get('tropy.murom.tour.1')
 const home=()=>pref.where==='home'
 const themeMap={note:'letter',brief:'domes',city:'river',listen:'river',free:'caravan',sample:'letter',book:'letter'}
 const explain={note:'Разберите тайную записку и выясните, о каких событиях XI века она рассказывает.',brief:'Рассмотрите свитки, сопоставьте улики и восстановите ход событий.',city:'Слушайте рассказы и открывайте остановки по порядку.',listen:'Слушайте записи в своём темпе. Тексты и фотографии можно открыть в любой момент.',free:'Начните где удобно и выбирайте места в любом порядке.',sample:'Первые три задания «Записки из прошлого». Пробная игра без сохранения и без GPS.',book:'Читайте истории о городе и его жителях в любом порядке.'}
 let picks=[],selectedPlan=null,access='off',geoInfo='',later=false,ticket=0,ended=null
 let walkSelection=null,shownList=null
 const names={...Prep.titles,sample:'Записка из прошлого',book:'Истории Мурома'}
 const fmt=t=>t>=60?Math.floor(t/60)+' ч'+(t%60?' '+t%60+' мин':''):t+' мин'
 const range=(from,to)=>from+1===to?'Глава '+to:'Главы '+(from+1)+'–'+to
 const nextPlace=id=>id==='note'?(stepBy(s.inspect)||step())?.anchor||'bank':id==='brief'?TOUR.story[Math.floor((state().road?.story||0)/2)]?.poi||'ilya':'asc'
 function plan(id,limit=Infinity,atHome=false){
  const n=state(),isAudio=id==='city'||id==='listen'
  let title=names[id],how='',details='',from=0,to=0,start='',ids=[],estimate=0,walking=0,short=false,unit=''
  if(isAudio){
   const listen=id==='listen'
   from=listen?(n.open&&n.pos?.[n.id]>0&&!n.done?.city?+n.id:0):Math.floor((n.road?.city||0)/2)
   if(!TOUR.city[from])from=0
   let seconds=0,cost=0;to=from
   for(let i=from;i<TOUR.city.length;i++){
    const d=TOUR.city[i]
    const walk=i===from||listen?0:legs[i]
    const add=d.sec+walk*.90+(!listen&&d.quiz?60:0)
    if(i>from&&cost+add>limit*60)break
    seconds+=d.sec;walking+=walk;cost+=add;to++
   }
   short=to<TOUR.city.length
   estimate=listen?Math.ceil(seconds/60):Math.ceil(cost/300)*5
   if(!from&&!short&&!listen)estimate=210
   how=listen?'Аудиогид для дома':short?'Часть аудиопрогулки':'Аудиопрогулка'
   details=range(from,to)+(listen?' · без переходов':' · '+(walking?fmtDistance(walking):'одна остановка'))
   start=TOUR.city[from].poi
   unit=listen?'записей':'с переходами и вопросами'
  }else if(id==='note'){
   how=atHome?'Квест дома':'Уличный квест';details='19 заданий · '+(atHome?'без переходов':'11 остановок · ≈ 3 км')
   start=nextPlace(id);estimate=atHome?105:150
  }else if(id==='brief'){
   how='Короткий квест';details='10 эпизодов · '+(atHome?'без переходов':'6 остановок · ≈ 1,4 км')
   start=nextPlace(id);estimate=atHome?40:60
  }else if(id==='sample'){
   how='Демоверсия';estimate=steps.slice(0,3).reduce((a,d)=>a+d.minutes,0)
   details='3 задания · без сохранения';to=3
  }else{
   to=limit===30?2:limit===60?4:limit===120?8:22
   how=id==='free'?'Свободная прогулка':'Чтение дома'
   if(to<22){
    ids=id==='book'?places.slice().sort((a,b)=>a.guideOrder-b.guideOrder).slice(0,to).map(p=>p.id):
     [...new Set(TOUR.city.map(d=>d.poi).filter(v=>byId[v]))].slice(0,to)
    if(id==='free')start=ids[0]
   }
   details=to===22?'22 места в любом порядке':id==='book'?plural(to,['история','истории','историй']):plural(to,['место','места','мест'])+' рядом'
  }
  return {id,title,how,details,from,to,start,ids,estimate,short,unit,limit,atHome,scene:themeMap[id]}
 }
 function fmtDistance(m){return m<1000?'≈ '+Math.round(m/10)*10+' м':'≈ '+(m/1000).toFixed(1).replace('.',',')+' км'}
 const length=p=>p.estimate?'≈ '+fmt(p.estimate):Number.isFinite(p.limit)?'До '+fmt(p.limit):'В своём темпе'
 function recommend(){
  const q=minutes[pref.time]||Infinity,h=home()
  const audio=h?'listen':'city',free=h?'book':'free'
  const quests=h?['note','brief','sample']:['note','brief']
  const all=quests.map(id=>plan(id,q,h)).filter(p=>p.estimate<=q&&!(p.id==='note'&&s.finished)&&!(p.id==='brief'&&state().road?.story>=20))
  const quest=all.length?all:[plan('sample',q,true)]
  const sound=plan(audio,q,h),walk=plan(free,q,h)
  if(pref.what==='listen')return [sound]
  if(pref.what==='see')return [walk]
  if(pref.what==='solve')return quest.slice(0,2)
  return q===60?[quest[0],sound,walk]:[sound,quest[0],walk]
 }
 function results(){
  if(Desk.view())Desk.hide()
  changeTab('routes')
  picks=recommend()
  openPanel('suggest25')
 }
 const choice=(p,i)=>`<button class="tripCard24 choice25" data-act="choose25:${i}">${panorama(p.scene)}
  <span class="words24"><span class="type24">${icon(['city','listen'].includes(p.id)?'headphone':['free','book'].includes(p.id)?'map':'routes')}${p.how}</span>
  <strong>${p.title}</strong><span class="stats24">${length(p)} · ${p.details}</span></span>${icon('more')}</button>`
 function suggestions(){
  if(!picks.length)picks=recommend()
  return `<h1>${picks.length===1?'Вам подойдёт':'Вам подойдут'}</h1>
   <button class="criteria25" data-act="edit25">${pref.where==='home'?'Дома':pref.where==='later'?'Планирую поездку':'В Муроме'} · ${pref.what==='unsure'?'На наш выбор':Prep.formats[pref.what]} · ${Prep.periods[pref.time].toLowerCase()} ${icon('note')}</button>
   ${picks.map((p,i)=>`${i===1?'<h3>Ещё варианты</h3>':''}${choice(p,i)}<p class="why25">${p.short?'Это часть экскурсии. В конце можно сделать паузу или продолжить. ':''}${p.id==='city'?'Время включает переходы и вопросы.':explain[p.id]}</p>`).join('')}
   ${row('tab:routes','routes','Все маршруты','Посмотреть весь каталог')}${row('edit25','compass','Изменить мои предпочтения','Прогресс сохранится')}`
 }
 function files(p){
  const found=new Set()
  const add=file=>{if(file&&Object.hasOwn(PACK24,file))found.add(file)}
  const frame=id=>add(Visit.photos[id]?.[0])
  const chapter=d=>{
   if(!d)return
   frame(d.poi);add(Desk.coverFiles[TOUR.city.indexOf(d)])
   for(const m of JSON.stringify(d).matchAll(/"src":"([^"]+)"/g))add(m[1])
  }
  if(p.id==='city'||p.id==='listen')TOUR.city.slice(p.from,p.to).forEach(chapter)
  if(p.id==='brief')TOUR.story.forEach(chapter)
  if(p.id==='note'||p.id==='sample')steps.slice(0,p.id==='sample'?3:steps.length).forEach(t=>{
   frame(t.anchor);add(t.image);add(t.media?.audio)
   const d=TOUR.city[mappedAudio[t.anchor]-1]
   if(d)d.pics.filter(x=>!x.plan).forEach(x=>add(x.src))
  })
  if(p.id==='free')(p.ids.length?p.ids.map(k=>byId[k]):places).forEach(v=>{frame(v.id);chapter(TOUR.city[mappedAudio[v.id]-1])})
  return [...found]
 }
 function choose(p){
  if(!p)return
  selectedPlan=p;access='off';geoInfo='';later=false;ticket++
  if(p.id==='book'){
   Desk.end();if(demo)exitDemo(true)
   stopGPS()
   if(running()){s.active=false;save()}
   walkMode=false;toMap(true)
   if(!p.ids.length)return changeTab('headphone')
   markTab('routes');shownList=p;return openPanel('stops25')
  }
  if(p.atHome||p.id==='sample'||p.id==='listen')return begin(p,false)
  openPanel('ready25');Pocket.refresh()
 }
 function gpsSection(){
  const wait=access==='pending',on=access==='on'
  return `<div class="lineTitle25">${icon('gps')}<h3>Геолокация</h3></div>
   <p>Покажет вас на карте и откроет точку рядом с целью. Координаты остаются на телефоне. Траектория не записывается.</p>
   <div class="dual25"><button data-act="permission25" class="soft" aria-pressed="${on}" ${on||wait?'disabled':''}>${on?'GPS разрешён':wait?'Ищем сигнал…':'Разрешить'}</button>
   <button data-act="manual25" class="soft" aria-pressed="${access==='manual'}">Пройти без GPS</button></div>
   <small role="status">${geoInfo||'По умолчанию GPS выключен. Звук запускаете вы.'}</small>`
 }
 function updateGPS(){
  const el=document.querySelector('#access25')
  if(el)el.innerHTML=gpsSection()
  const b=document.querySelector('[data-act="depart25"]')
  if(b)b.disabled=access==='pending'
 }
 function permission(){
  if(!selectedPlan||selectedPlan.atHome||access==='pending'||screen!=='ready25')return
  const token=++ticket
  const done=(on,msg)=>{
   if(token!==ticket)return
   if(screen!=='ready25'){access='off';geoInfo='';return}
   access=on?'on':'manual';geoInfo=msg;updateGPS()
  }
  if(!navigator.geolocation||!window.isSecureContext)return done(false,'GPS недоступен. Открывайте точки кнопкой.')
  access='pending';geoInfo='Можно продолжить без GPS в любой момент.';updateGPS()
  try{
   navigator.geolocation.getCurrentPosition(v=>{
    done(true,v.coords.accuracy>35?'Сигнал слабый. Точки можно открыть вручную.':'GPS включится при старте прогулки.')
   },e=>done(false,e.code===1?'Доступ не дан. Продолжайте без GPS.':'Не удалось определить место. Повторите или идите без GPS.'),{maximumAge:5000,timeout:11000,enableHighAccuracy:true})
  }catch{done(false,'GPS недоступен. Открывайте точки кнопкой.')}
 }
 function prepare(){
  const p=selectedPlan,spot=TOUR.places[p.start]
  const delayed=pref.where==='later'&&!p.saved,showGeo=!delayed
  return `<div class="routeHead25">${eyebrow(p.how+' · Бесплатно')}<h1>${p.title}</h1>
  <b>${length(p)} · ${p.details}</b>
  ${spot?`<p>${p.from||p.start!==({note:'bank',brief:'ilya',city:'asc',free:'asc'})[p.id]?'Следующая точка':'Старт'} · ${spot.name}<br>${spot.addr}</p>`:'<p>Начните в любом удобном месте.</p>'}</div>
  ${showGeo?`<section class="prepGroup25" id="access25">${gpsSection()}</section>`:`<section class="prepGroup25"><p>Сохраните прогулку до поездки. Настроить GPS можно будет в Муроме.</p></section>`}
  <section class="prepGroup25"><div class="lineTitle25">${icon('save')}<h3>Работа без интернета</h3></div>
   <p id="offline">${offlineText()}</p><div id="subset25">${downloadBox()}</div></section>
  ${spot?`<div class="nav25">${Visit.route(spot)}</div>${Visit.photo(p.start)}`:''}
  ${p.id==='city'||p.id==='brief'||p.id==='note'?`<details class="advice25"><summary>Условия прогулки</summary><p>${explain[p.id]}</p><p>${Desk.pages[p.id].level}. ${Desk.pages[p.id].limits}</p><p>Продолжительность и длина пути ориентировочные. Проходы и геозоны ещё не проверены на месте.</p></details>`:''}
  <div class="sticky24">${delayed?btn('later25','Сохранить прогулку','primary','bookmark')+btn('here25','Я уже в Муроме','plain'):btn('depart25',p.id==='free'?'Открыть карту':p.from||p.id==='note'&&s.started||p.id==='brief'&&state().road?.story?'Продолжить маршрут':'Перейти к началу маршрута','primary','forward')}</div>`
 }
 function downloadBox(){
  if(!selectedPlan)return ''
  return Pocket.subset(files(selectedPlan),later)
 }
 function breakPane(){
  return `<div class="saveHead25">${art(8)}</div>${eyebrow('Выбранная часть завершена')}<h1>${ended.title}</h1><p>${ended.id==='sample'?'Вы попробовали три задания. Ваш основной прогресс не изменился.':range(ended.from,ended.to)+(ended.from+1===ended.to?' пройдена.':' пройдены.')+' Можно закончить здесь или перейти к следующей главе.'}</p>
  ${btn('further25',ended.id==='sample'?'О полном квесте':'Продолжить экскурсию','primary','forward')}
  ${btn('tab:routes','Другие прогулки','soft','routes')}${btn('tab:map','Карта','plain','map')}`
 }
 function savedPage(){
  return `<div class="saveHead25">${art(8)}${eyebrow('План поездки')}<h1>Прогулка сохранена</h1><p>При следующем входе вы увидите «${selectedPlan.title}». На месте откройте её и выберите, нужен ли GPS.</p></div>
  <div id="subset25">${downloadBox()}</div>${btn('here25','Подготовить прогулку сейчас','primary','gps')}${btn('tab:map','Открыть карту','plain','map')}`
 }
 function begin(p,gps){
  if(!p)return
  ticket++
  if(p.id==='sample'){Desk.stopAudio();startDemo();openTask();return}
  if(Prep.get('tropy.saved25').id===p.id)Prep.put('tropy.saved25',null)
  if(p.id==='city'||p.id==='listen')Prep.put('tropy.span25',p.short?{id:p.id,from:p.from,to:p.to}:null)
  if(!gps)stopGPS()
  if(p.id==='free'){
   goWalk(p.ids.length?p:null)
   if(gps)startGPS()
   return
  }
  if(p.id==='note'){
   if(demo)exitDemo(true)
   if(s.finished)return openPanel('end')
   const launch=()=>{
    if(s.started)resumeQuest(gps);else newQuest()
    if(gps)startGPS()
    if(!gps&&!screen)openTask()
   }
   return s.started?launch():Curtain.start(launch)
  }
  if(p.id==='listen'){Desk.rememberTrip('listen');Desk.open('city-'+(p.from+1));return}
  Desk.open(p.id,gps)
 }
 function restore(v){
  if(!v)return
  if(v.prepared){
   const saved=Prep.get('tropy.saved25')
   const p=plan(v.id,minutes[saved.time]||Infinity,false);p.saved=true
   changeTab('routes');return choose(p)
  }
  if(v.id==='note'){resumeQuest();if(home()&&!screen)openTask();return}
  if(v.id==='listen')return Desk.open('free')
  Desk.open(v.id)
 }
 function stopAt(id,i){
  const x=Prep.get('tropy.span25')
  return x.id===id&&x.to===i+1
 }
 function finish(id){
  const x=Prep.get('tropy.span25')
  ended={...x,id,title:names[id]}
  if(id!=='sample')Prep.put('tropy.span25',null)
  if(demo)exitDemo(true)
  Desk.stopAudio();Desk.hide();Desk.end()
  changeTab('routes');openPanel('portion25')
 }
 function list(){
  const p=shownList,book=p.id==='book'
  return '<h1>'+p.title+'</h1><p>'+length(p)+' · '+p.details+'</p><p>'+(book?'Выберите историю для чтения.':'Места можно открывать в любом порядке.')+'</p>'+
   p.ids.map(k=>placeRow(byId[k],(book?'read:':'place:')+k,book?byId[k].chapter:'')).join('')+
   row(book?'tab:headphone':'tab:book',book?'book':'search',book?'Все истории':'Все места')
 }
 function act(a,k){
  switch(a){
   case 'stops25':shownList=walkSelection;openPanel('stops25');break
   case 'edit25':Prep.edit();break
   case 'suggest25':results();break
   case 'choose25':choose(picks[+k]);break
   case 'plan25':choose(plan(home()&&k==='city'?'listen':k,Infinity,home()&&k!=='free'));break
   case 'savedPlan25':restore({id:Prep.get('tropy.saved25').id,prepared:true});break
   case 'permission25':permission();break
   case 'manual25':ticket++;access='manual';geoInfo='Нажимайте кнопку у каждой остановки.';updateGPS();break
   case 'laterPack25':later=true;refreshBox();break
   case 'subset25':later=false;Pocket.download(files(selectedPlan));break
   case 'later25':{
    const p=selectedPlan
    const saved=Prep.put('tropy.saved25',{id:p.id,time:Number.isFinite(p.limit)?pref.time:'any'})
    if(saved)openPanel('saved25',true);else toast('Сохранить не удалось. Разрешите хранение данных в браузере.')
    break
   }
   case 'here25':selectedPlan.saved=true;openPanel('ready25',true);Pocket.refresh();break
   case 'depart25':if(access!=='pending')begin(selectedPlan,access==='on');break
   case 'further25':
    if(ended.id==='sample')openPanel('route:note')
    else Desk.open(ended.id==='city'?'city':'city-'+(ended.to+1))
    break
   default:return false
  }
  return true
 }
 function refreshBox(){
  const el=document.querySelector('#subset25')
  if(el)el.innerHTML=downloadBox()
 }
 return {list,get walk(){return walkSelection},setWalk:p=>{walkSelection=p},results,act,prepare,restore,suggestions,refreshBox,stopAt,finish,breakPane,savedPage,recommend,files}
})()

