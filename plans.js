'use strict'
// Plan only with supplied chapters. Distances are estimates along the project's
// street and footpath graph. Repeated stops have no walking time between them.
const Plans=(()=>{
 const pref=Prep.pref
 const {fmt,range}=Parts
 const minutes={half:30,hour:60,two:120,any:Infinity}
 const state=()=>Prep.get('tropy.murom.tour.1')
 const home=()=>pref.where==='home'
 const themeMap={note:'letter',brief:'domes',city:'river',listen:'river',free:'caravan',sample:'letter',book:'letter'}
 const explain={note:'Разберите тайную записку и выясните, о каких событиях XI века она рассказывает.',brief:'Рассмотрите свитки, сопоставьте улики и восстановите ход событий.',city:'Слушайте рассказы и открывайте остановки по порядку.',listen:'Слушайте записи в своём темпе. Тексты и фотографии можно открыть в любой момент.',free:'Начните где удобно и выбирайте места в любом порядке.',sample:'Первые три задания «Записки из прошлого». Пробная игра без сохранения и без GPS.',book:'Читайте истории о городе и его жителях в любом порядке.'}
 let picks=[],selectedPlan=null,access='off',geoInfo='',preloadOpen=false,ticket=0,ended=null
 let walkSelection=null,shownList=null
 const names={...Prep.titles,sample:'Записка из прошлого',book:'Истории Мурома'}
 const nextPlace=id=>StorySlots.is(id)?Quests.next(id)?.anchor||Desk.pages[id].start:id==='brief'?TOUR.story[Math.floor((state().road?.story||0)/2)]?.poi||'ilya':'asc'
 function plan(id,limit=Infinity,atHome=false){
  const n=state(),isAudio=id==='city'||id==='listen'
  let title=names[id],how='',details='',from=0,to=0,start='',ids=[],estimate=0,walking=0,short=false,unit=''
  if(isAudio){
   const listen=id==='listen'
   const part=Parts.active(id),saved=Parts.get(id)
   const keep=part&&(limit===Infinity||part.limit===limit||!part.limit)
   from=listen?(n.open&&!n.done?.listen?+n.id:0):Math.floor((n.road?.city||0)/2)
   if(listen&&saved?.status==='closed')from=saved.to
   if(!TOUR.city[from])from=0
   if(keep)from=part.from
   const slice=Parts.measure(id,from,keep?part.to:TOUR.city.length,keep?Infinity:limit)
   to=slice.to;walking=slice.walking;estimate=slice.estimate
   if(keep)limit=part.limit||limit
   short=to<TOUR.city.length||from>0&&Number.isFinite(limit)
   how=listen?'Аудиогид для дома':short?'Часть квест-маршрута':'Квест-маршрут с аудиогидом'
   details=range(from,to)+(listen?' · без переходов':' · '+(walking?fmtDistance(walking):'одна остановка'))
   start=TOUR.city[keep&&Parts.inPart(part,Parts.index(id,n))?Parts.index(id,n):from].poi
   unit=listen?'записей':'с переходами и вопросами'
  }else if(StorySlots.extra.includes(id)){
   const r=Desk.pages[id]
   how=atHome?'Квест дома':'Квест-маршрут'
   details=atHome?plural(r.count,['задание','задания','заданий'])+' · без переходов':r.subtitle+' · '+r.distance
   start=nextPlace(id);estimate=atHome?r.playMin:r.totalMin
  }else if(id==='note'){
   how=atHome?'Квест дома':'Уличный квест';details='19 заданий · '+(atHome?'без переходов':'11 остановок · ≈ 3 км')
   start=nextPlace(id);estimate=atHome?105:150
  }else if(id==='brief'){
   how='Короткий квест';details='10 эпизодов · '+(atHome?'без переходов':'6 остановок · ≈ 1,4 км')
   start=nextPlace(id);estimate=atHome?40:60
  }else if(id==='sample'){
   how='Демоверсия';estimate=Quests.list('note').slice(0,3).reduce((a,d)=>a+d.minutes,0)
   details='3 задания · без сохранения';to=3
  }else{
   to=limit===30?2:limit===60?4:limit===120?8:places.length
   how=id==='free'?'Свободный квест-маршрут':'Чтение дома'
   if(to<places.length){
    ids=id==='book'?places.slice().sort((a,b)=>a.guideOrder-b.guideOrder).slice(0,to).map(p=>p.id):
     [...new Set(TOUR.city.map(d=>d.poi).filter(v=>byId[v]))].slice(0,to)
    if(id==='free')start=ids[0]
   }
   details=to===places.length?plural(to,['место','места','мест'])+' в любом порядке':id==='book'?plural(to,['история','истории','историй']):plural(to,['место','места','мест'])+' рядом'
  }
  return {id,title,how,details,from,to,start,ids,estimate,short,unit,limit,atHome,walking,scene:themeMap[id]||Desk.pages[id]?.scene}
 }
 function fmtDistance(m){return m<1000?'≈ '+Math.round(m/10)*10+' м':'≈ '+(m/1000).toFixed(1).replace('.',',')+' км'}
 const length=p=>p.estimate?'≈ '+fmt(p.estimate):Number.isFinite(p.limit)?'До '+fmt(p.limit):'В своём темпе'
 function recommend(){
  const q=minutes[pref.time]||Infinity,h=home()
  const audio=h?'listen':'city',free=h?'book':'free'
  const quests=['note','brief',...StorySlots.extra,...h?['sample']:[]]
  const all=quests.map(id=>plan(id,q,h)).filter(p=>p.estimate<=q&&!(StorySlots.is(p.id)&&Quests.state(p.id).finished)&&!(p.id==='brief'&&state().road?.story>=20))
  const quest=all.length?all:[plan('sample',q,true)]
  const sound=plan(audio,q,h),walk=plan(free,q,h)
  if(pref.what==='listen')return [sound]
  if(pref.what==='see')return [walk]
  if(pref.what==='solve')return quest
  return q===60?[quest[0],sound,walk]:[sound,quest[0],walk]
 }
 function results(){
  if(!Prep.recommendations)return changeTab('routes')
  if(Desk.view())Desk.hide()
  changeTab('routes')
  picks=recommend()
  openPanel('suggest25')
 }
 const homeStart=p=>p.id==='listen'?'Начать слушать':p.id==='book'?'Читать истории':'Начать играть'
 const indoors=p=>p.atHome||['listen','book','sample'].includes(p.id)
 const started=p=>StorySlots.is(p.id)?!demo&&Quests.state(p.id).started&&!Quests.state(p.id).finished:p.id==='brief'?state().road?.story!=null&&state().road.story<20:
   p.id==='city'||p.id==='listen'?!!Parts.progress(p.id,state())||p.id==='city'&&state().road?.city!=null&&state().road.city<70||p.id==='listen'&&state().open&&!state().done?.listen&&!Parts.get('listen'):false
 const complete=p=>StorySlots.is(p.id)?Quests.state(p.id).finished:p.id==='brief'?state().road?.story>=20:p.id==='city'?state().road?.city>=70:false
 function label(p){
  if(Parts.get(p.id)?.status==='choice')return 'Выбрать, что дальше'
  if(complete(p))return 'Посмотреть итоги'
  if(!indoors(p))return 'Перейти к подготовке'
  return started(p)?Parts.resumeLabel(p.id):homeStart(p)
 }
 const choice=(p,i)=>`<button class="tripCard24 choice25" data-act="choose25:${i}">${panorama(p.scene)}
  <span class="words24">${Desk.epoch(p.id,p)}<span class="type24">${icon(['city','listen'].includes(p.id)?'headphone':['free','book'].includes(p.id)?'map':'routes')}${p.how}</span>
  <strong>${p.title}</strong><span class="stats24">${length(p)} · ${p.details}</span><span class="origin24">${p.start&&!indoors(p)?TOUR.places[p.start]?.name+' · ':''}Бесплатно</span><span class="action28">${label(p)}</span></span>${icon('more')}</button>`
 function suggestions(){
  if(!picks.length)picks=recommend()
  return `<h1>${picks.length===1?'Вам подойдёт':'Вам подойдут'}</h1>
   <button class="criteria25" data-act="edit25">${pref.where==='home'?'Дома':pref.where==='later'?'Планирую поездку':'В Муроме'} · ${pref.what==='unsure'?'На наш выбор':Prep.formats[pref.what]} · ${Prep.periods[pref.time].toLowerCase()} ${icon('note')}</button>
   ${picks.map((p,i)=>`${i===1?'<h3>Ещё варианты</h3>':''}${choice(p,i)}<p class="why25">${p.short?'В конце можно завершить квест-маршрут или продолжить экскурсию. ':''}${p.id==='city'?'Время включает переходы и вопросы.':(explain[p.id]||Desk.pages[p.id].about)}</p>`).join('')}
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
  if(StorySlots.is(p.id)||p.id==='sample')Quests.list(p.id==='sample'?'note':p.id).slice(0,p.id==='sample'?3:undefined).forEach(t=>{
   frame(t.anchor);add(t.image);add(t.media?.audio)
   const d=TOUR.city[mappedAudio[t.anchor]-1]
   if(d)d.pics.filter(x=>!x.plan).forEach(x=>add(x.src))
  })
  if(p.id==='free')(p.ids.length?p.ids.map(k=>byId[k]):places).forEach(v=>{frame(v.id);chapter(TOUR.city[mappedAudio[v.id]-1])})
  return [...found]
 }
 function choose(p){
  if(!p)return
  if(Parts.get(p.id)?.status==='choice')return review(p.id)
  if(complete(p)){
   if(StorySlots.is(p.id)){Quests.select(p.id);return openPanel('end')}
   return Desk.open(p.id)
  }
  selectedPlan=p;access='off';geoInfo='';preloadOpen=false;ticket++
  if(p.id==='book'){
   Desk.end();if(demo)exitDemo(true)
   stopGPS()
   if(running()){s.active=false;save()}
   walkMode=false;toMap(true)
   if(!p.ids.length)return changeTab('headphone')
   markTab('routes');shownList=p;return openPanel('stops25')
  }
  if(indoors(p))return begin(p,false)
  openPanel('ready25');Pocket.refresh()
 }
 function gpsSection(){
  const wait=access==='pending',on=access==='on'
  return `<div class="lineTitle25">${icon('gps')}<h3>Геолокация</h3><span class="geoNote28">По желанию</span></div>
   <p>${selectedPlan.id==='free'?'GPS покажет места рядом.':'В пути доступно аудио. Текст и задания откроются в 5 м от цели. GPS работает, пока открыт квест-маршрут.'} Координаты остаются на телефоне. Путь не записывается.</p>
   <div class="dual25"><button data-act="permission25" class="soft" aria-pressed="${on}" ${on||wait?'disabled':''}>${on?'GPS разрешён':wait?'Ищем сигнал…':'Разрешить'}</button>
   <button data-act="manual25" class="soft" aria-pressed="${access==='manual'}">Пройти без GPS</button></div>
   ${geoInfo?`<small role="status">${geoInfo}</small>`:''}`
 }
 function updateGPS(){
  const el=document.querySelector('#access25')
  if(el)el.innerHTML=gpsSection()
  const b=document.querySelector('[data-act="depart25"]')
  if(b){b.disabled=access==='pending';b.innerHTML=icon('forward')+departName(selectedPlan)}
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
    done(true,v.coords.accuracy>Way32.accuracy?'Сигнал слабый. Можно пройти без GPS.':'GPS разрешён. Звук включаете вы.')
   },e=>done(false,e.code===1?'Доступ не дан. Продолжайте без GPS.':'Не удалось определить место. Повторите или идите без GPS.'),{maximumAge:5000,timeout:11000,enableHighAccuracy:true})
  }catch{done(false,'GPS недоступен. Открывайте точки кнопкой.')}
 }
 function departName(p){
  if(started(p))return Parts.resumeLabel(p.id)
  if(p.id==='free')return 'Начать квест-маршрут'
  if(p.id==='city'||access==='on')return 'Я на месте — начать'
  return 'Начать квест без GPS'
 }
 function directions(){
  const p=selectedPlan,spot=TOUR.places[p.start]
  if(!spot)return ''
  return `${eyebrow(p.title)}<h1>${spot.name}</h1>
   <p>${p.id==='note'&&byId[p.start]?byId[p.start].location:spot.addr}</p>
   ${Visit.photo(p.start,true)}
   ${Visit.report(spot.name,p.title)}
   <div class="sticky24">${btn('back','Вернуться к подготовке','primary','back')}</div>`
 }
 function prologue(p){
  // Use the supplied introduction of this itinerary, or the selected audio chapter.
  const text=p.id==='brief'||p.id==='note'?TOUR.prologue:p.id==='city'?TOUR.city[p.from]?.text:Quests.list(p.id)[0]?.excerpt
  if(!text)return ''
  return `<details class="advice25"><summary>${icon('book')}Зачин квест-маршрута</summary><p>${txt(text.split(/\n\s*\n/)[0])}</p></details>`
 }
 function prepare(){
  const p=selectedPlan,spot=TOUR.places[p.start]
  const delayed=pref.where==='later'&&!p.saved
  const where=started(p)?'Текущая точка':'Старт'
  return `<div class="routeHead25">${eyebrow(p.how+' · Бесплатно')}<h1>${p.title}</h1>
  <b>${length(p)} · ${StorySlots.extra.includes(p.id)?plural(Desk.pages[p.id].count,['задание','задания','заданий'])+' · '+Desk.pages[p.id].distance:p.details}</b>
  ${spot?Desk.startRow(p.start,'preview31',where):'<p>Начните в любом удобном месте.</p>'}</div>
  ${delayed?'<section class="prepGroup25"><p>Добавьте маршрут в план, чтобы открыть его при следующем входе. GPS можно включить на месте.</p></section>':`<section class="prepGroup25" id="access25">${gpsSection()}</section>`}
  ${preload()}${prologue(p)}
  <div class="sticky24">${delayed?btn('later25','Добавить в план поездки','primary','bookmark')+btn('here25','Я уже в Муроме','plain'):btn('depart25',departName(p),'primary','forward')}</div>`
 }
 function preload(){
  const list=files(selectedPlan)
  if(!list.length)return ''
  return `<section class="preload31">
   <button id="preload31" type="button" data-act="preload31" aria-controls="packBody31" aria-expanded="${preloadOpen}">${Pocket.badge(list)}</button>
   <div id="packBody31" class="prepGroup25" ${preloadOpen?'':'hidden'}>
    <div id="subset25">${Pocket.subset(list)}</div>
    <p id="offline">${offlineText()}</p>
   </div></section>`
 }
 function togglePreload(open){
  const button=document.getElementById('preload31'),body=document.getElementById('packBody31')
  if(!button||!body)return
  preloadOpen=open
  button.setAttribute('aria-expanded',String(open))
  body.hidden=!open
  if(open){
   Pocket.refresh()
   requestAnimationFrame(()=>button.closest('.preload31')?.scrollIntoView({block:'nearest'}))
  }else button.focus({preventScroll:true})
 }
 function breakPane(){
  if(!ended)return suggestions()
  if(ended.id==='sample')return `<div class="saveHead25">${art(8)}</div>${eyebrow('Демоверсия завершена')}<h1>${ended.title}</h1><p>Вы попробовали три задания. Ваш основной прогресс не изменился.</p>
  ${btn('further25','О полном квесте','primary','forward')}${btn('tab:routes','Другие квест-маршруты','soft','routes')}`
  return `<div class="saveHead25">${art(8)}</div>${eyebrow(names[ended.id])}<h1>Вы прошли выбранную часть</h1>
   <b>${range(ended.from,ended.to)}${ended.estimate?' · ≈ '+fmt(ended.estimate):''}</b>
   <p>Можно завершить квест-маршрут или продолжить экскурсию.</p>
   ${btn('finish28','Завершить квест-маршрут','primary','check')}
   ${btn('further25','Продолжить с главы '+(ended.to+1),'soft','forward')}`
 }
 function savedPage(){
  return `<div class="saveHead25">${art(8)}<h1>«${selectedPlan.title}» в плане поездки</h1><p>При следующем входе откроется ваш план. Материалы можно скачать отдельно.</p></div>
  ${preload()}<div class="sticky24">${btn('here25','Перейти к подготовке','primary','forward')}${btn('tab:map','Открыть карту','plain','map')}</div>`
 }
 function begin(p,gps){
  if(!p)return
  ticket++
  if(p.id==='sample'){Desk.stopAudio();startDemo();openTask();return}
  if(Prep.get('tropy.saved25').id===p.id)Prep.put('tropy.saved25',null)
  const position=Parts.index(p.id,state())
  if(p.id==='city'||p.id==='listen')Parts.start(p)
  if(!gps)stopGPS()
  if(p.id==='free'){
   goWalk(p.ids.length?p:null)
   if(gps)startGPS()
   return
  }
  if(StorySlots.is(p.id)){
   Quests.select(p.id)
   if(s.finished)return openPanel('end')
   const launch=()=>{
    s.home32=!!p.atHome
    s.gps32=!!gps
    if(s.started)resumeQuest(gps)
    else{newQuest();if(gps)startGPS();openTask()}
   }
   return s.started||p.id!=='note'?launch():Curtain.start(launch)
  }
  if(p.id==='listen'){
   const i=position>=p.from&&position<p.to&&!state().done?.listen?position:p.from
   Desk.rememberTrip('listen');Desk.open('city-'+(i+1));return
  }
  Desk.open(p.id,gps,!!p.atHome)
 }
 function savedPlan(){
  const saved=Prep.get('tropy.saved25')
  return plan(saved.id,minutes[saved.time]||Infinity,false)
 }
 function restore(v){
  if(!v)return
  if(v.prepared){
   const p=savedPlan();p.saved=true
   changeTab('routes');return choose(p)
  }
  if(Parts.get(v.id)?.status==='choice')return review(v.id)
  if(StorySlots.is(v.id)){
   Quests.select(v.id)
   if(s.finished)return openPanel('end')
   if(home()){stopGPS();s.gps32=false;s.home32=true}
   resumeQuest();return
  }
  if(v.id==='listen')return Desk.open('free')
  Desk.open(v.id)
 }
 function stopAt(id,i){
  const x=Parts.active(id)
  return !!x&&x.to===i+1&&x.to<TOUR.city.length
 }
 function review(id){
  ended=Parts.get(id)
  if(!ended||ended.status!=='choice')return changeTab('routes')
  changeTab('routes');openPanel('portion25')
  history.replaceState(null,'',location.pathname+location.search+'#part-'+id)
 }
 let follow=''
 function finish(id,gps=false){
  follow=gps?id:''
  if(id!=='sample')Parts.status(id,'choice')
  if(demo)exitDemo(true)
  Desk.stopAudio();Desk.hide();Desk.end()
  if(id!=='sample')return review(id)
  ended={id,title:names[id]}
  changeTab('routes');openPanel('portion25')
 }
 function further(id){
  const x=Parts.get(id)
  if(!x||x.to>=TOUR.city.length)return
  Parts.put(id,null)
  Desk.open(id==='city'?'city':'city-'+(x.to+1),follow===id&&id==='city')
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
   case 'way28':if(selectedPlan?.start)openPanel('way28');break
   case 'quick28':if(!Prep.recommendations)return changeTab('routes'),true;choose(k==='short'?plan('city',30):recommend()[0]);break
   case 'resume28':restore({id:k});break
   case 'review28':review(k);break
   case 'finish28':
    follow='';history.replaceState(null,'',location.pathname+location.search);journalTab='finds';Parts.status(ended.id,'closed');changeTab('journal');toast('Квест-маршрут завершён. Пройденные главы в дневнике.');break
   case 'extend28':further(k);break
   case 'choose25':if(Prep.recommendations)choose(picks[+k]);else changeTab('routes');break
   case 'playHome28':choose(plan(k,Infinity,true));break
   case 'plan25':choose(plan(home()&&k==='city'?'listen':k,Infinity,home()&&k!=='free'));break
   case 'savedPlan25':restore({id:Prep.get('tropy.saved25').id,prepared:true});break
   case 'permission25':permission();break
   case 'manual25':ticket++;access='manual';geoInfo='';updateGPS();break
   case 'preview31':if(selectedPlan?.start)Desk.startPreview(selectedPlan.id,selectedPlan.start,started(selectedPlan)?'Текущая точка':'Старт');break
   case 'preload31':togglePreload(!preloadOpen);break
   case 'laterPack25':togglePreload(false);break
   case 'subset25':Pocket.download(files(selectedPlan));break
   case 'later25':{
    const p=selectedPlan
    const saved=Prep.put('tropy.saved25',{id:p.id,time:Number.isFinite(p.limit)?pref.time:'any'})
    if(saved){history.replaceState(null,'',location.pathname+location.search);preloadOpen=false;openPanel('saved25',true)}else toast('Не удалось добавить маршрут в план. Разрешите хранение данных в браузере.')
    break
   }
   case 'here25':preloadOpen=false;selectedPlan.saved=true;openPanel('ready25',true);Pocket.refresh();break
   case 'depart25':if(access!=='pending')begin(selectedPlan,access==='on');break
   case 'further25':
    if(ended.id==='sample')openPanel('route:note')
    else further(ended.id)
    break
   default:return false
  }
  return true
 }
 function refreshBox(){
  const el=document.querySelector('#subset25')
  if(!el||!selectedPlan)return
  const list=files(selectedPlan),button=document.getElementById('preload31')
  const label=Pocket.badge(list),content=Pocket.subset(list)
  if(button&&button.innerHTML!==label)button.innerHTML=label
  if(el.innerHTML!==content){
   const focused=el.contains(document.activeElement)
   el.innerHTML=content
   if(focused)button?.focus({preventScroll:true})
  }
 }
 return {list,directions,plan,savedPlan,label,length,get walk(){return walkSelection},setWalk:p=>{walkSelection=p},results,act,prepare,restore,suggestions,refreshBox,stopAt,finish,breakPane,savedPage,recommend,files}
})()

