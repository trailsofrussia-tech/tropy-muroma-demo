'use strict'
// First visit and preferences run without the map, the map data or the audio document.
const Prep=(()=>{
 const screen=document.getElementById('welcome25'),site=document.getElementById('viewport')
 // The recommendation engine and existing time-limited plans remain available for a future release.
 const recommendations=false
 const theme=matchMedia('(prefers-color-scheme: dark)'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 const get=(k,d={})=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 const key='tropy.prepare.25',old=get('tropy.murom.2'),tour=get('tropy.murom.tour.1')
 const initial={where:'here',what:'unsure',time:'any',big:!!old.enlarged||!!tour.large,theme:old.night?'night':'auto',less:false,quiet:!tour.continuous}
 const pref=Object.assign({},initial,get(key))
 let draft={...pref},step=0,mode='welcome',running=false,loading=false,after='',resume=null,returnStep='',actualSave=true
 const dark=x=>x.theme==='auto'?theme.matches:x.theme==='night'
 const limited=x=>x.less||motion.matches
 const titles={forge:'Основы кузнечного дела',caravan:'Тайна пропавшего каравана',signal:'Таинственный сигнал',note:'Записка из прошлого',city:'Муром сквозь века',brief:'По следам записки',listen:'Муром сквозь века',free:'Свободный квест-маршрут'}
 const contexts={here:'Я в Муроме',later:'Планирую поездку',home:'Буду смотреть из дома'}
 const periods={half:'До 30 минут',hour:'Около часа',two:'1,5–2 часа',any:'Без ограничения'}
 const formats={listen:'Слушать',solve:'Разгадывать',see:'Смотреть самостоятельно',unsure:'Пока не знаю'}
 function resumeData(){
  let last
  try{last=localStorage.getItem('tropy.active.trip')}catch{}
  const plans=get('tropy.saved25',null)
  if(plans&&titles[plans.id])return {id:plans.id,prepared:true,text:'Маршрут выбран заранее',name:titles[plans.id]}
  for(const id of [last,old.routeId,...StorySlots.ids,'city','brief','listen']){
   if(id==='city'||id==='listen'){
    const part=Parts.get(id)
    if(part?.status==='closed')continue
    const text=Parts.progress(id,tour)
    if(text)return {id,name:titles[id],text,review:part.status==='choice'}
   }
   if(StorySlots.is(id)){
    const run=StorySlots.read(old,id)
    if(run?.started&&!run.finished)return {id,name:titles[id],text:'Пройдено заданий · '+Object.keys(run.answers||{}).length+' из '+StorySlots.sizes[id]}
   }
   if(id==='city'||id==='brief'){
    const n=tour.road?.[id==='city'?'city':'story'],max=id==='city'?35:10
    if(n!=null&&n<max*2)return {id,name:titles[id],text:n<2?(id==='city'?'Глава 1 из 35':'Эпизод 1 из 10'):'Пройдено '+Math.floor(n/2)+' из '+max+(id==='city'?' глав':' эпизодов')}
   }
   if(id==='listen'&&tour.open&&(last==='listen'||tour.pos?.[tour.id]>0)&&!tour.done?.listen)return {id,name:titles.listen,text:'Аудиогид · Глава '+(Number(tour.id)+1)+' из 35'}
  }
  return null
 }
 const button=(act,t,cl='',i='')=>`<button type="button" class="${cl}" data-prep="${act}">${i?icon(i):''}<span>${t}</span></button>`
 const arrow=(act,t,i)=>`<button type="button" data-prep="${act}" class="gold25">${i?icon(i):''}<span>${t}</span>${icon('forward')}</button>`
 const firstLoad=screen.innerHTML
 const resetKeys=['tropy.murom.2','tropy.murom.tour.1','tropy.active.trip','tropy.saved25','tropy.span25','tropy.parts28','tropy.seen.note']
 // The title runs before any player or GPS watcher is mounted.
 const offerReset=()=>pref.seen||!!resume||!!old.started||!!tour.open||!!old.opened?.length||!!tour.road&&Object.keys(tour.road).length>0
 function confirmReset(){
  if(screen.querySelector('dialog'))return
  const dialog=document.createElement('dialog')
  dialog.className='confirm29'
  dialog.setAttribute('aria-labelledby','resetHeading29')
  dialog.innerHTML=`<h2 id="resetHeading29">Обнулить прохождение?</h2>
   <p>Все маршруты на этом устройстве начнутся заново. Сбросятся ответы, открытые места, находки и позиции в записях.</p>
   <p>Заметки, избранное, настройки и скачанные материалы останутся.</p>
   <p role="alert" hidden></p>
   ${button('cancelReset','Отмена','primary')}${button('resetAll','Начать сначала','plain')}`
  screen.append(dialog)
  dialog.addEventListener('close',()=>{dialog.remove();screen.querySelector('[data-prep="resetAsk"]')?.focus({preventScroll:true})},{once:true})
  dialog.showModal()
 }
 function resetAll(){
  const dialog=screen.querySelector('dialog.confirm29[open]')
  if(!dialog||running||loading)return
  const before=new Map()
  try{
   for(const k of resetKeys)before.set(k,localStorage.getItem(k))
   const keep=(k,keys)=>{
    const record=JSON.parse(before.get(k)||'{}')||{}
    const kept=Object.fromEntries(keys.filter(field=>record[field]!=null).map(field=>[field,record[field]]))
    localStorage.setItem(k,JSON.stringify(kept))
   }
   keep(resetKeys[0],['notes','stars','night','enlarged','speed'])
   keep(resetKeys[1],['notes','mark','large','continuous','speed'])
   for(const k of resetKeys.slice(2))localStorage.removeItem(k)
  }catch{
   try{for(const [k,v] of before)v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}
   const warn=dialog.querySelector('[role=alert]')
   warn.textContent='Не удалось сбросить прохождение. Проверьте доступ к памяти устройства.'
   warn.hidden=false
   return
  }
  dialog.close()
  // Rebuild Parts, the quest and the guide from the cleared records, never from an old closure.
  history.replaceState(null,'',location.pathname+location.search+'#welcome')
  location.reload()
 }
 function intro(){
  const returning=mode==='resume'
  return `<div class="nightSky27 front27${offerReset()?' resettable29':''}${returning?' again25':''}">
   <div class="outside27">
   <div class="kicker27" aria-hidden="true">${returning?'<img class="brand27" alt="" src="title27.svg">':'Городской путеводитель'}</div>
   <div class="seal27"><img src="seal27.svg" alt="" fetchpriority="high" width="640" height="640"></div>
   <div class="letter25">
   ${returning?`<div class="smallTitle25">${resume.prepared?'План поездки':resume.review?'Вы прошли выбранную часть':'Вы остановились здесь'}</div><h1>${resume.name}</h1>
   <p class="lead25">${resume.text}</p>
   ${arrow('continue',resume.prepared?'Перейти к подготовке':resume.review?'Выбрать, что дальше':Parts.resumeLabel(resume.id))}
   ${button('other','Выбрать другой квест-маршрут','outline25','routes')}${button('map','Открыть карту','light25','map')}`:
   `<h1 class="word27"><img src="title27.svg" alt="Тропы Мурома" width="1990" height="389"></h1>
    <p class="lead25">Исторические квест-маршруты, аудиогид и&nbsp;необычные места города.</p>
    <p class="sub25">${recommendations?'Подберём квест-маршрут по вашим планам и подготовим телефон.':'Узнайте, как менялся Муром век за веком.'}</p>
    ${arrow('begin',recommendations?'Подобрать квест-маршрут':'Выбрать квест-маршрут')}${button('map','Сразу открыть карту','light25','map')}`}
   </div></div>${offerReset()?button('resetAsk','Обнулить прохождение','resetLink29','repeat'):''}</div>`
 }
 const options=(field,values,cls='')=>`<div class="segments25 ${cls}" role="group" aria-labelledby="${field}25">${Object.entries(values).map(([v,t])=>`<button type="button" data-prep="${field}:${v}" aria-pressed="${String(draft[field])===v}">${t}</button>`).join('')}</div>`
 const tick='<span class="tick25">'+icon('check')+'</span>'
 function content(){
  if(step===1)return `<h1>Как вы планируете гулять?</h1><div class="sceneList25">${Object.entries(contexts).map(([value,label],i)=>`<button type="button" data-prep="where:${value}" class="story25">${art([4,8,6][i])}<span><b>${label}</b><small>${['Маршруты по городу и помощь с навигацией','Заранее изучить маршрут и скачать материалы','Истории и демоверсии без GPS'][i]}</small></span>${icon(pref.done&&draft.where===value?'check':'more')}</button>`).join('')}</div>`
  if(step===2)return `<h1 id="formats25">Формат и время</h1>
  <div class="gridChoice25" role="group" aria-labelledby="formats25">${Object.entries(formats).map(([v,t],i)=>`<button type="button" data-prep="what:${v}" aria-pressed="${draft.what===v}">${icon(['headphone','hint','map','compass'][i])}${tick}<b>${t}</b>${i===2?'':`<small>${['Аудиогид','Квест с заданиями','','Посоветуем'][i]}</small>`}</button>`).join('')}</div>
  <h2 id="time25">Сколько есть времени?</h2>${options('time',periods,'hours25')}`
  return `<h1>${recommendations?'Настроить удобство':'Мои настройки'}</h1>
   ${recommendations?'':`<h2 id="where25">Прохождение</h2>${options('where',{here:'В Муроме',later:'Планирую поездку',home:'Дома'})}`}
   <h2 id="big25">Размер текста</h2>${options('big',{false:'Обычный',true:'Крупный'})}
   <div class="sample25" aria-live="polite">${art(5)}<p>Туман расстилался над рекой…</p></div>
   <h2 id="theme25">Оформление</h2>${options('theme',{day:'Светлое',night:'Вечернее',auto:'Как на телефоне'})}
   <h2 id="less25">Анимации</h2>${options('less',{false:'Обычные',true:'Уменьшенные'})}
   <button type="button" data-prep="quiet" class="silence25" role="switch" aria-checked="${draft.quiet}"><span><b>Не включать звук автоматически</b><small>${draft.quiet?'Каждую главу запускаете вы.':'После первого нажатия записи идут подряд в свободном аудиогиде.'}</small></span><i></i></button>`
 }
 function wizard(){
  if(!recommendations)return `<div class="wizard25 step3">
   <div class="top25">${button('back','Назад','ico25','back')}<b>Тропы Мурома</b>${button('quit','Закрыть','ico25','close')}</div>
   <div class="body25">${content()}</div>
   <div class="buttons25">${button('finish','Готово','primary')}</div></div>`
  return `<div class="wizard25 step${step}">
   <div class="top25">${button('back','Назад','ico25','back')}<b>${step===3?'Настройки':'Подобрать маршрут'}</b>${button('quit','Закрыть','ico25','close')}</div>
   <div class="body25">${step===3?'':`<div class="steps25"><div class="gauge25">${[1,2].map(n=>`<i class="${n<=step?'on25':''}"></i>`).join('')}</div><small>Шаг ${step} из 2</small></div>`}
   ${content()}</div>
   <div class="buttons25">${step!==1?button('finish','Показать подходящие маршруты','primary'):''}
    ${step===2?button('more','Настроить текст, тему и звук','skip25'):button('skip','Пропустить настройку','skip25')}</div></div>`
 }
 function render(focus='',preserve=false){
  const pos=screen.querySelector('.body25')?.scrollTop||0
  screen.hidden=false
  screen.classList.toggle('dusk25',dark(draft))
  screen.classList.toggle('big25',draft.big)
  screen.classList.toggle('intro25',!step)
  document.querySelector('meta[name=theme-color]').content=!step?'#131123':dark(draft)?'#1c1b34':'#fcf7ed'
  screen.innerHTML=step?wizard():intro()
  const b=screen.querySelector('.body25')
  if(b)b.scrollTop=preserve?pos:0
  const to=focus&&screen.querySelector(`[data-prep="${focus}"]`)||screen.querySelector('h1')
  to?.setAttribute('tabindex',focus?'0':'-1');to?.focus({preventScroll:true})
 }
 function preferences(){
  const root=document.documentElement
  root.classList.toggle('less25',limited(pref))
  if(!running)return
  s.night=dark(pref);s.enlarged=pref.big;applyPreferences()
 }
 function remember(obj){
  Object.assign(pref,obj,{seen:true});actualSave=put(key,pref)
 }
 function edit(from=1){
  draft={...pref};step=recommendations?from:3
  if(running){site.inert=true;mode='edit'}
  render()
 }
 function close(){
  screen.hidden=true;screen.innerHTML='';site.hidden=false;site.inert=false
  if(running)preferences()
 }
 function ready(){
  running=true;loading=false;close()
  if(recommendations&&after==='results')Plans.results()
  if(after==='catalog')changeTab('routes')
  if(after==='continue')Plans.restore(resume)
  if(!actualSave)toast('Настройки действуют до закрытия страницы.')
 }
 function fail(){
  if(screen.hidden)return
  screen.innerHTML='<div class="load25"><b>Не удалось открыть путеводитель.</b><p>Проверьте соединение и повторите попытку.</p>'+button('reload','Попробовать снова','primary')+'</div>'
 }
 function enter(next='map'){
  if(loading)return
  step=0;after=next
  if(running){ready();return}
  loading=true
  screen.classList.remove('intro25')
  screen.classList.add('intro25')
  screen.innerHTML=firstLoad
  site.hidden=false;site.inert=true
  const scripts=[...document.querySelectorAll('script[data-site]')]
  for(const item of scripts){
   const el=document.createElement('script')
   el.async=false;el.src=item.dataset.site;el.onerror=fail
   document.body.append(el)
  }
 }
 function skip(){
  if(mode==='edit'&&step<3){close();return}
  if(step===3)remember({where:draft.where,what:draft.what,time:draft.time,done:true})
  else remember({})
  enter(step===3?'results':'map')
 }
 function act(cmd){
  const [a,k]=cmd.split(':')
  switch(a){
   case 'resetAsk':return confirmReset()
   case 'cancelReset':return screen.querySelector('dialog.confirm29')?.close()
   case 'resetAll':return resetAll()
   case 'begin':if(recommendations)return edit();remember({});return enter('catalog')
   case 'other':remember({});return enter('catalog')
   case 'continue':remember({});return enter('continue')
   case 'map':remember({});return enter()
   case 'where':draft.where=k;if(!recommendations)return render(cmd,true);step=2;return render()
   case 'time':case 'what':case 'theme':case 'big':case 'less':case 'quiet':
    draft[a]=a==='quiet'?!draft.quiet:k==='true'?true:k==='false'?false:k
    return render(cmd,true)
   case 'more':step=3;return render()
   case 'finish':
    if(recommendations){remember({...draft,done:true});return enter('results')}
    remember(draft);return enter('map')
   case 'skip':return skip()
   case 'reload':return location.reload()
   case 'back':if(recommendations&&step>1){step--;return render()}if(mode==='edit')return close();step=0;return render()
   case 'quit':if(mode==='edit')return close();remember({});return enter()
  }
 }
 screen.addEventListener('click',e=>{const b=e.target.closest('[data-prep]');if(b)act(b.dataset.prep)})
 document.addEventListener('keydown',e=>{if(!screen.hidden&&step&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();act('back')}})
 const adapt=()=>{preferences();if(!screen.hidden&&!loading&&step)render('',true)}
 theme.addEventListener?.('change',adapt);motion.addEventListener?.('change',adapt)
 function init(){
  resume=resumeData();preferences()
  if(location.hash==='#welcome'){
   history.replaceState(null,'',location.pathname+location.search)
   return render()
  }
  if(location.hash==='#prepare'){
   history.replaceState(null,'',location.pathname+location.search)
   if(recommendations)return edit()
   remember({});return enter('catalog')
  }
  if(location.hash){remember({});return enter('direct')}
  if(resume){mode='resume';return render()}
  if(pref.seen||old.opened?.length||old.finished||tour.open||tour.done?.city){remember({});return enter()}
  render()
 }
 return {init,edit,ready,fail,preferences,update:remember,pref,get,put,titles,periods,formats,contexts,dark,limited,recommendations,
  sound:v=>{remember({quiet:!v})},get requested(){return after}}
})()
Prep.init()

