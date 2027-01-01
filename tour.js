/* Тропы Мурома · Никаких внешних запросов с данными посетителя.
   Истории, медиатека и игровой маршрут находятся в tour-data.js. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const root=$('#root'),foot=$('#foot'),paper=$('#paper'),sheet=$('#sheet'),sound=$('#sound'),mini=$('#mini'),viewer=$('#viewer'),atlas=$('#atlasPane')
const {city,story,places}=TOUR, storage='tropy.murom.tour.1'
const initial=()=>({id:0,chapter:0,mark:{},notes:{},pos:{},answers:{},read:{},speed:1,large:false,continuous:false,done:{},road:{},said:{},draft:{}})
const safe=s=>String(s??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]))
const para=t=>String(t||'').trim().split(/\n{2,}/).filter(Boolean).map(v=>'<p>'+safe(v).replace(/\n/g,'<br>')+'</p>').join('')
const pad=n=>String(n).padStart(2,'0'),time=n=>Math.floor((n||0)/60)+':'+pad(Math.floor(n||0)%60)
const btn=(a,t,c='',i='',attrs='')=>`<button data-go="${a}" class="${c}" ${attrs}>${i?icon(i):''}${t}</button>`
const ctl=(a,i,t,c='round')=>btn(a,'',c,i,'aria-label="'+safe(t)+'" title="'+safe(t)+'"')
const num=(n,a,b,c)=>n+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c)
const brand=`<span class="brand"><img src="mark.png" alt=""><img src="word.png" alt="Тропы Мурома"></span>`
const key=(m,n)=>m+'-'+n
const route=m=>m==='city'?city:story,title=m=>m==='city'?'Муром сквозь века':'Записка из прошлого'
paths.picture='M3 4H21V20H3ZM3 17L9 11L14 16L17 13L21 17M16 8a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0'
paths.skipForward='M6 5L16 12L6 19ZM18 5V19'
let st=initial(),persist=true
try{Object.assign(st,JSON.parse(localStorage.getItem(storage)||'{}'))}catch{persist=false}
if(!city[st.id])st.id=0
if(!story[st.chapter])st.chapter=0
// Do not lose notes when the other route is open in another tab.
let snapshot=JSON.parse(JSON.stringify(st))
if(st.road.story==null&&st.read['story-0']){
 let last=0
 while(last<story.length&&st.read[key('story',last)])last++
 st.road.story=last*2
}
function save(resetMode=''){
 try{
  const fresh=JSON.parse(localStorage.getItem(storage)||'{}')
  for(const field of ['notes','read','mark','pos','answers','done','road','said','draft']){
   const merged={...(fresh[field]||{})}
   for(const id of new Set([...Object.keys(snapshot[field]||{}),...Object.keys(st[field]||{})])){
    if(st[field][id]===snapshot[field][id])continue
    if(st[field][id]===undefined)delete merged[id]
    else merged[id]=field==='road'&&id!==resetMode?Math.max(merged[id]||0,st[field][id]):st[field][id]
   }
   st[field]=merged
  }
  for(const f of ['id','chapter','large','continuous','speed','open']){
   if(fresh[f]!==undefined&&st[f]===snapshot[f])st[f]=fresh[f]
  }
  localStorage.setItem(storage,JSON.stringify(st))
  snapshot=JSON.parse(JSON.stringify(st))
 }catch{if(persist)notice('Хранилище недоступно. Прогресс останется до закрытия страницы.');persist=false}}
let mainGallery=null,sticky=false
let timer,mode='city',idx=st.id,scene='home',pane='photos',current=-1,restored=false,activeGallery=[],imageIdx=0,expanded=false
const entry=()=>route(mode)[idx], k=()=>key(mode,idx)
const answerID=(m,i)=>key(m==='city'&&guided?'trail':m,i)
const answered=()=>st.answers[answerID(mode,idx)]
const counts=m=>route(m).reduce((a,d,i)=>a+(canOpen(m,i)&&st.read[key(m,i)]?1:0),0)
const right=m=>route(m).reduce((a,d,i)=>a+(canOpen(m,i)&&st.answers[answerID(m,i)]==='ok'?1:0),0)
const isStory=()=>mode==='story'
// Two phases per stop: travelling (even), at the landmark (odd).
// Only affirmative actions can advance a trail. Free listening has a separate cursor.
let guided=false,followTrip=false
const guidedNow=()=>isStory()||guided
const phase=m=>Number(st.road[m])||0
const frontier=m=>Math.min(route(m).length-1,Math.floor(phase(m)/2))
const complete=m=>phase(m)>=2*route(m).length
const canOpen=(m,i)=>m==='city'&&!guided||i<=frontier(m)
const waiting=()=>scene==='page'&&guidedNow()&&phase(mode)===idx*2
const spot=id=>({...places[id],id})
const trailHistory=()=>route(mode).slice(0,Math.ceil(phase(mode)/2)).map(d=>spot(d.poi))
const goal=()=>complete(mode)?null:spot(route(mode)[frontier(mode)].poi)
const trailStops=()=>Trail.points(trailHistory(),goal())
const label=(m,i)=>phase(m)===i*2&&(m==='story'||guided)?places[route(m)[i].poi].name:route(m)[i].name
function setStage(m,v){st.road[m]=Math.max(phase(m),v);save()}
function caption(){return mode==='story'?'Эпизод':'Глава'}
const total=city.reduce((s,d)=>s+d.sec,0)
const isPlaying=()=>!sound.paused&&!sound.ended
function notice(t){const n=$('#toast');n.textContent=t;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3200)}
function head(){return `<header class="topbar">${scene==='home'?`<a href="./" aria-label="На главную карту">${brand}</a>`:ctl('home','back','К выбору прогулки')+`<button data-go="list" class="headtitle">${title(mode)} ${icon('down')}</button>`}
 ${scene==='home'?btn('list','Все главы','light','layers'):scene==='page'&&!waiting()?ctl('mark',st.mark[k()]?'bookmark':'bookmark',st.mark[k()]?'Убрать из избранного':'В избранное','round '+(st.mark[k()]?'gold':'')):ctl('list','layers','Открытые главы')}</header>`}
function nav(){
 foot.innerHTML=[['home','headphone','Тропы'],['list','layers',isStory()?'Эпизоды':'Главы'],['map','map','Карта'],['diary','journal','Дневник']].map(([a,i,l])=>btn(a,l,scene==='home'&&a==='home'?'current':'',i)).join('')
}
function showMini(){
 const on=current>=0&&(sticky||!(scene==='page'&&!isStory()&&idx===current))
 mini.hidden=!on
 if(!on){mini.innerHTML='';return}
 mini.innerHTML=btn(sticky?'top':'city:'+current,`<span>${pad(current+1)} · ${city[current].name}<small id="miniTime"></small></span>`,'miniTitle','headphone')+ctl('play',isPlaying()?'pause':'play','Воспроизведение или пауза','mainPlay smallPlay')+(sticky?ctl('top','up','К плееру'):ctl('dismiss','close','Закрыть плеер'))
 tick()
}
function landing(){
 const n=frontier('city'),started=st.road.city!=null,loc=places[city[n].poi]
 return `<article class="homeHero"><div class="mural river"></div><div class="shade"></div>
 <div class="heroCopy"><span class="eyeline">${icon('headphone')} Аудиопрогулка</span><h1>Муром<br>сквозь века</h1>
 <div class="stats">35 глав <i></i> 1 ч 53 мин звука <i></i> 18 вопросов</div></div></article>
 <section class="inset intro"><div class="address">${icon(started?'bookmark':'pin')}<div><small>${complete('city')?'Тропа пройдена':started?'Глава '+pad(n+1)+' / 35':'Начало прогулки'}</small><b>${safe(loc.name)}</b><span>${safe(loc.addr)}</span></div>${ctl('startMap','map','Показать на карте')}</div>
 ${btn('start',complete('city')?'Мои итоги':started?'Продолжить прогулку':'Идти по тропе','primary big','pin')}
 <p class="modeHelp">Ориентиры открываются по одному. Можно идти без GPS.</p>
 ${btn('free',st.open?'Слушать свободно · '+pad(st.id+1)+'/35':'Слушать свободно','secondary','headphone')}
 <div class="rowLinks">${btn('list','Все главы','textLink','layers')}${btn('how','Как гулять','textLink','info')}</div>
 <div class="division">Сюжетный квест</div>
 <button data-go="prologue" class="storyTease"><span class="mural letter"></span><span class="shade"></span><span class="teaseCopy"><b>Записка<br>из прошлого</b><small>10 эпизодов · Улики и загадки</small></span>${icon('forward')}</button>
 <a class="free" href="./quest.html">${icon('journal')}<span><b>Большая «Записка»</b><small>19 заданий на карте · с набережной</small></span>${icon('more')}</a>
 <a class="free" href="./#book">${icon('book')}<span><b>Книга города</b><small>22 короткие истории об отдельных местах</small></span>${icon('more')}</a>
 <a class="free" href="./#walk">${icon('compass')}<span><b>Свободная прогулка</b><small>22 места в любом порядке</small></span>${icon('more')}</a>
 <p class="fine">Прогулка бесплатна. GPS можно включить на карте. Заметки и прогресс хранятся на этом устройстве.</p></section>`
}
function prologue(){
 const s=frontier('story'),loc=places[story[s].poi]
 return `<article class="homeHero storyHero"><div class="mural letter"></div><div class="shade"></div><div class="heroCopy"><span class="eyeline">${icon('journal')} Квест · 10 эпизодов</span><h1>Записка<br>из прошлого</h1></div></article>
 <section class="inset intro"><div class="address">${icon('pin')}<div><small>${s?'Эпизод '+(s+1)+' из 10':'Начало квеста'}</small><b>${safe(loc.name)}</b><span>${safe(loc.addr)}</span></div>${ctl('map','map','На карте')}</div>
 ${btn('resume',complete('story')?'Открыть итоги':st.road.story!=null?'Продолжить квест':'Начать квест','primary','journal')}
 <p class="modeHelp">На месте откройте улику и решите загадку. Ответ покажет, куда идти дальше.</p>
 <article class="reading"><h2>Пролог</h2><img class="scriptCover" src="manuscript.webp" alt="Авторская обложка квеста Записка из прошлого">${para(TOUR.prologue)}<small>Это историческая игра. Обстоятельства расследования и версии персонажей относятся к сюжету.</small></article>
 ${btn('list','Открытые эпизоды','secondary','layers')}</section>`
}
const coverFiles={0:'river',1:'view02b.webp',2:'view03c.webp',4:'view05c.webp',6:'view07b.webp',11:'view10b.webp',12:'view09b.webp',15:'view16b.webp',17:'view18b.webp',21:'view20c.webp',25:'river',27:'view28b.webp',29:'domes',32:'view33b.webp'}
function coverSource(i){return coverFiles[i]||city[i].pics.find(p=>!p.plan)?.src||'domes'}
function coverHTML(src,cls=''){return src.endsWith('.webp')?`<img class="photo ${cls}" alt="" src="${src}">`:`<span class="mural ${src} ${cls}"></span>`}
function pageCover(d){
 let s=coverSource(idx),p=d.pics.findIndex(x=>x.src===s)
 return `<div class="chapterArt">${coverHTML(s)}<div class="shade"></div>${p!==-1?ctl('mainImage:'+p,'picture','Увеличить фотографию','lens'):''}
 <div class="heroCopy"><span class="eyeline">Глава ${pad(idx+1)} <em>/ 35</em><i></i> ${time(d.sec)}</span><h1 class="${d.name.length>26?'long':''}">${safe(d.name)}</h1></div></div>`
}
function transport(d){
 const n=st.pos[idx]||0
 return `<div class="transport"><div class="rail"><input type="range" min="0" max="${d.sec}" step="0.1" value="${n}" aria-label="Позиция в записи" id="scrub"><div class="timer"><span id="t0">${time(n)}</span><span id="t1">${time(d.sec)}</span></div></div>
 <div class="controls">${btn('speed',st.speed+'×','speed','','aria-label="Скорость воспроизведения"')}
 ${btn('back15','<span>15</span>','jump','repeat','aria-label="Назад на 15 секунд"')}
 ${ctl('play','play','Слушать','mainPlay')}
 ${btn('next15','<span>15</span>','jump ahead','repeat','aria-label="Вперёд на 15 секунд"')}
 ${ctl('skipForward','skipForward',isLast()?'Итоги':'Следующая глава','round')}</div><div id="audioIssue" role="status"></div></div>`
}
function gallery(list,asStory=false){
 activeGallery=list
 if(!list.length)return ''
 return `<div class="tiles ${asStory?'clues':''} ${list.length===1?'only':''}">${list.map((f,i)=>`<figure><button data-go="image:${i}" aria-label="Увеличить · ${safe(f.cap||('Изображение '+(i+1)))}"><img src="${f.src}" loading="lazy" alt="${safe(f.cap||(f.plan?'Схема пути':asStory?'Улика':entry().name))}"><span>${icon(f.plan?'routes':'picture')}</span></button>${f.cap||f.plan?'<figcaption>'+safe(f.cap||'Схема пути')+'</figcaption>':''}</figure>`).join('')}</div>`
}
function bodyNav(){
 let d=entry(),a=[['photos',d.pics.length?'Галерея':'Место',d.pics.length?'picture':'pin'],['read','Текст','book']]
 if(d.quiz)a.push(['quiz','Задание','flag'])
 return `<div class="switch">${a.map(([name,label,i])=>btn('pane:'+name,label,pane===name?'sel':'',i,'aria-pressed="'+(pane===name)+'"')).join('')}</div>`
}
const isLast=()=>idx===route(mode).length-1
function advance(){
 if(guidedNow()){
  const testing=entry().quiz&&!answered(),task=testing&&pane!=='quiz'&&!isStory()
  if(testing)return task?'':btn('skip','Пропустить задание','textLink skip')
  const what=isLast()?'Подвести итоги':idx<frontier(mode)?'Дальше':isStory()?'Следующая улика':'Следующая глава'
  return `<div class="turns">${idx?ctl('prev','back','Назад','secondary square'):''}${btn('next',what,'primary next','forward')}</div>`
 }
 const next=route(mode)[idx+1]
 return `<div class="turns">${idx>0?ctl('prev','back','К предыдущей главе','secondary square'):''}${btn('next',`<span><small>${next?(isStory()?'Следующая улика':'Следующая глава'):'Финал'}</small>${next?next.name:'Подвести итоги'}</span>${icon('forward')}`,'primary next')}</div>`
}
function quizBody(q){
 const res=answered(),open=!!res,got=res==='ok',hasKey=q.opts||q.keys
 const ans=q.opts?q.ok.map(i=>q.opts[i]).join(' · '):q.keys?q.keys[0].join(', '):''
 const pics=[...(isStory()?entry().pics:[]),...(q.pics||[]),...(open?q.after||[]:[])]
 return `<div class="quiz">
 ${gallery(pics,true)}
 <div class="qmark">${icon(hasKey?'flag':'search')} ${hasKey?'Вопрос':'Наблюдение'}</div><h2>${safe(q.q)}</h2>
 ${open?`<section class="answer" tabindex="-1"><h3>${got?'Верно!':hasKey?'Разгадка':'Что удалось найти'}</h3>
 ${ans?`<strong>${safe(ans)}</strong>`:''}${para(q.why)}${hasKey?btn('retry','Попробовать ещё раз','textLink','repeat'):''}</section>`:
 (q.opts?`<div class="choices">${q.opts.map((o,i)=>btn('pick:'+i,`<span>${'АБВГДЕЖЗИКЛМ'[i]}</span>${safe(o)}`,'option')).join('')}</div>`:
 q.keys?`<form id="answerForm"><label for="guess">Ваш ответ</label><textarea id="guess" rows="2" placeholder="${idx===7?'Введите название':'Через запятую, по порядку'}" maxlength="300" required>${safe(st.draft[k()])}</textarea>${btn('submit','Проверить','primary','check','type="submit"')}</form>`:btn('observe','Открыть продолжение','primary','forward'))}
 <div id="verdict" aria-live="polite"></div>
 ${!open&&hasKey?`<div class="rowLinks">${entry().hint&&isStory()?btn('hint','Подсказка','textLink','hint'):btn('pane:read','К тексту','textLink','book')}${btn('reveal','Показать ответ','textLink','down')}</div><div id="hint" hidden>${safe(entry().hint)}</div>`:''}
 ${open||!isStory()?advance():btn('skip','Пропустить эпизод','textLink skip')}</div>`
}
function sectionBody(){
 const d=entry()
 activeGallery=d.pics
 if(isStory())return `<article class="reading">${Trail.readButton(k())}${para(d.text)}</article>${quizBody(d.quiz)}`
 if(pane==='quiz')return quizBody(d.quiz)
 const loc=places[d.poi]
 let info=pane==='read'?`<article class="reading"><div class="readHead"><small>${d.part||'Из текста экскурсии'}</small>${btn('size','Аа','round')}</div>${para(d.text)}</article>`:`${d.hint?'<p class="cue">'+safe(d.hint)+'</p>':''}${loc?`<button class="where" data-go="map">${icon('pin')}<span>${safe(loc.name)}<small>${idx?safe(loc.addr):'Посмотреть на карте'}</small></span>${icon('more')}</button>`:''}${d.pics.length?gallery(d.pics):''}`
 return info+(d.quiz?btn('pane:quiz',answered()?'Посмотреть разгадку':'Ответить на вопрос','secondary roundWide','flag'):'')+advance()
}
function renderPane(jump=false){
 const el=$('#chapterBody')
 if(!el)return
 el.innerHTML=(isStory()?'':bodyNav())+`<div id="readingPane">${sectionBody()}</div>`
 if(isStory())Trail.bindRead(k(),entry().text+'\n'+entry().quiz.q,st,save,notice)
 if(jump){const target=jump==='answer'?$('.answer'):isStory()?el:$('.transport');target?.scrollIntoView({block:'start'});if(jump==='answer')target?.focus({preventScroll:true})}
}
function chapter(){
 const d=entry()
 if(waiting())return `<div class="storyTitle"><div class="mural ${isStory()?'letter':'river'}"></div><div class="shade"></div><div class="heroCopy"><span class="eyeline">${caption()} ${pad(idx+1)} / ${route(mode).length}</span><h1>К месту встречи</h1></div></div><div class="inset stageGuide">${targetCard(false)}${btn('map','Показать на карте','primary','map')}${btn('arrive','Я на месте','secondary','check')}<p class="fine">Пройти без геолокации можно кнопкой «Я на месте».</p></div>`
 return (guidedNow()&&idx<frontier(mode)?btn('resume','Вернуться к текущему шагу','backToTrail','pin'):'')+(isStory()?`<div class="storyTitle"><div class="mural letter"></div><div class="shade"></div><div class="heroCopy"><span class="eyeline">Эпизод ${pad(idx+1)} / 10</span><h1>${safe(d.name)}</h1></div></div>`:pageCover(d)+transport(d))+`<section class="inset content" id="chapterBody"></section><div class="tools">${btn('note',st.notes[k()]?'Моя заметка':'Заметка','textLink','note')}${isStory()?btn('size','Размер текста','textLink','size'):guided?btn('map','Место на карте','textLink','pin'):btn('auto',st.continuous?'Главы подряд':'После главы','textLink','headphone')}</div>`
}
function finish(){
 const n=counts(mode),z=right(mode),len=route(mode).length
 return `<div class="homeHero"><div class="mural domes"></div><div class="shade"></div><div class="heroCopy"><span class="eyeline">${title(mode)}</span><h1>${n===len?'Тропа пройдена':'Конец тропы'}</h1></div></div>
 <div class="inset summary"><h2>${n} из ${len} ${isStory()?'эпизодов':'глав'}</h2><p>${num(z,'верный ответ','верных ответа','верных ответов')} · ${num(Object.values(st.notes).filter(Boolean).length,'заметка','заметки','заметок')}</p>
 ${isStory()?'<h2>Разгадка квеста</h2>'+para(TOUR.ending):'<p>Вот и всё! Надеемся, нам удалось вас удивить и помочь познакомиться с Муромом.</p>'}
 ${n<len?btn(mode+':'+route(mode).findIndex((d,i)=>!st.read[key(mode,i)]),'Вернуться к пропущенному','primary','back'):''}
 ${guidedNow()&&complete(mode)?btn('map','Пройденная тропа','secondary','map')+btn('souvenir','Сохранить открытку','primary','picture'):''}
 ${btn('diary','Мои открытия','secondary','journal')}${btn('home','Выбрать прогулку','primary','routes')}${guidedNow()&&complete(mode)?btn('replay','Пройти заново','textLink flat','repeat'):''}</div>`
}
function render(){
 document.body.classList.toggle('large',!!st.large)
 document.title=(scene==='page'?label(mode,idx):title(mode))+' · Тропы Мурома'
 root.innerHTML=head()+(scene==='home'?landing():scene==='page'?chapter():scene==='prologue'?prologue():finish())
 if(scene==='page')renderPane()
 sticky=false;nav();showMini();updateSound();window.scrollTo(0,0)
}
function go(to,auto=false){
 Trail.hush();closeAll()
 const [m,v]=to.split(':')
 if(['home','end','prologue'].includes(m)||m==='story'&&mode!=='story')followTrip=false
 if(m==='city'||m==='story'){
  let i=Number(v)
  if(!route(m)[i])return
  mode=m;if(isStory())guided=false
  if(guidedNow()){
   if(st.road[m]==null)setStage(m,0)
   i=Math.min(i,frontier(m))
  }
  idx=i;scene='page';pane='photos'
  if(isStory()||waiting()){if(isStory())st.chapter=i;unloadAudio()}
  else{if(!guided){st.id=i;st.open=true}selectTrack(idx)}
 }else if(m==='end'){
  if(guidedNow()&&!complete(mode))return go(mode+':'+frontier(mode))
  scene='end';st.done[mode]=true;unloadAudio()
 }else if(m==='prologue'){scene='prologue';mode='story';guided=false;idx=frontier('story');unloadAudio()}
 else{if(guidedNow())unloadAudio();guided=false;scene='home';mode='city';idx=st.id}
 save()
 const type=guided?'trail':mode
 const hash=scene==='page'?type+'-'+(idx+1):scene==='prologue'?'story':scene==='end'?'end-'+type:''
 try{history.replaceState(null,'',location.pathname+location.search+(hash?'#'+hash:''))}catch{}
 render()
 if(waiting())showMap()
 else if(auto&&scene==='page'&&!isStory()&&!isPlaying())play()
}
function arrive(){
 if(!waiting())return
 setStage(mode,idx*2+1);Trail.signal();go(mode+':'+idx)
}
function resume(){
 if(complete(mode))return go('end')
 go(mode+':'+frontier(mode))
}
function confirmSkip(skip=true){
 const d=entry(),hasAnswer=d.quiz.opts||d.quiz.keys
 modal(hasAnswer?'Открыть разгадку?':'Пропустить задание?',`<p>Задание не засчитается как решённое. Вы сможете вернуться к нему в дневнике.</p>${btn('close','Ещё подумаю','primary','back')}${btn(skip?'confirmSkip':'confirmReveal',skip?'Пропустить и идти дальше':'Показать разгадку','secondary')}`)
}
function next(auto=false){
 if(scene!=='page'||waiting())return
 if(guidedNow()&&entry().quiz&&!answered()){
  if(!isStory()&&pane!=='quiz')return switchPane('quiz')
  return confirmSkip()
 }
 st.read[k()]=true;save()
 if(guidedNow()&&frontier(mode)===idx){
  const next=route(mode)[idx+1]
  setStage(mode,(idx+1)*2+(next?.poi===entry().poi?1:0))
 }
 if(isLast())go('end')
 else go(mode+':'+(idx+1),auto&&!guidedNow())
}

// An audio element stays mounted when the map, a photograph or the diary opens.
function keepTime(){
 if(current<0||!restored)return
 if(sound.ended)delete st.pos[current]
 else if(Number.isFinite(sound.currentTime))st.pos[current]=Math.floor(sound.currentTime)
 save()
}
function unloadAudio(){
 if(current<0)return
 keepTime();sound.pause();current=-1;restored=false;sound.removeAttribute('src');sound.load()
}
function selectTrack(i){
 if(i===current&&!sound.error)return
 unloadAudio();current=i;restored=false
 sound.preload='metadata';sound.src=city[i].src;sound.playbackRate=st.speed
 if('mediaSession' in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:city[i].name,artist:title('city'),album:'Тропы Мурома',artwork:[{src:'icon512.png',sizes:'512x512',type:'image/png'}]})
}
function tick(){
 if(current<0)return
 const d=sound.duration||city[current].sec,n=sound.ended?Math.round(d):restored?sound.currentTime:st.pos[current]||0
 const r=$('#scrub')
 if(r&&current===idx){
  r.max=d;r.value=n;r.style.setProperty('--pos',Math.min(100,n*100/d)+'%')
  r.setAttribute('aria-valuetext',time(n)+' из '+time(Math.round(d)));$('#t0').textContent=time(n);$('#t1').textContent=time(Math.round(d))
 }
 if($('#mapTimer'))$('#mapTimer').textContent=time(n)+' / '+time(Math.round(d))
 if($('#miniTime'))$('#miniTime').textContent=time(n)+' / '+time(Math.round(d))
}
function updateSound(){
 $$('.mainPlay').forEach(b=>{b.innerHTML=icon(isPlaying()?'pause':'play');b.setAttribute('aria-label',isPlaying()?'Пауза':'Слушать');b.title=b.getAttribute('aria-label')})
 tick()
}
function problem(){if(current<0)return;const msg='Запись не загрузилась. Нажмите ▶ ещё раз или откройте текст.';if($('#audioIssue'))$('#audioIssue').textContent=msg;else notice(msg);updateSound()}
async function play(){
 if(current<0)return
 if(isPlaying()){sound.pause();return}
 if(sound.error)selectTrack(current)
 if($('#audioIssue'))$('#audioIssue').textContent=''
 try{sound.playbackRate=st.speed;await sound.play()}catch(e){if(e.name!=='AbortError')problem()}
 updateSound()
}
function seek(sec){
 if(current<0)return
 sec=Math.min(sound.duration||city[current].sec,Math.max(0,sec))
 if(!restored){st.pos[current]=sec;save()}
 else{sound.currentTime=sec;keepTime()}
 tick()
}
sound.addEventListener('loadedmetadata',()=>{
 if(current<0)return
 let n=st.pos[current]||0
 if(n&&n<sound.duration-.5){try{sound.currentTime=n}catch{}}
 restored=true;sound.playbackRate=st.speed;tick()
})
sound.onplay=updateSound
sound.onpause=()=>{keepTime();updateSound()}
sound.onerror=problem
sound.ontimeupdate=()=>{tick();if(restored&&current>=0&&Math.abs((st.pos[current]||0)-sound.currentTime)>2)keepTime()}
sound.onended=()=>{
 if(current<0)return
 st.read[key('city',current)]=true;delete st.pos[current];save();updateSound()
 if(!guidedNow()&&st.continuous&&current+1<city.length){
  if(scene==='page'&&!isStory()&&idx===current&&!document.querySelector('dialog[open]'))next(true)
  else if(scene==='home'){selectTrack(current+1);idx=st.id=current;save();render();play()}
  else notice('Глава закончилась. Закройте окно, чтобы перейти дальше.')
 }else if(scene==='page'&&entry().quiz&&pane!=='quiz'){notice('Глава закончилась. Можно перейти к заданию.')}
}
function modal(title,html){
 sheet.innerHTML=`<div class="topbar"><h2 id="modalTitle">${safe(title)}</h2>${ctl('close','close','Закрыть')}</div><div class="inset dialogBody">${html}</div>`
 if(!paper.open)paper.showModal()
 paper.scrollTop=0
}
function closeAll(){[paper,viewer,atlas].forEach(d=>{if(d.open)d.close()})}
function chapterList(filter=''){
 const arr=route(mode)
 return arr.map((d,i)=>{
  if(!canOpen(mode,i)||filter&&!Core.normalize(label(mode,i)).includes(Core.normalize(filter)))return ''
  const id=key(mode,i),finished=guidedNow()?phase(mode)>=(i+1)*2:st.read[id],on=i===(guidedNow()?frontier(mode):st.id)
  return `<button data-go="${mode}:${i}" class="chapterRow ${on?'selected':''}"><span class="num">${finished?icon('check'):pad(i+1)}</span><span class="lineTitle">${safe(label(mode,i))}<small>${guidedNow()&&on&&!complete(mode)?`Текущий шаг`:isStory()?st.answers[id]==='ok'?'Разгадано':finished?'Просмотрено':d.quiz.opts||d.quiz.keys?'Задание':'Наблюдение':(st.pos[i]?time(st.pos[i])+' / ':'')+time(d.sec)+(d.quiz?' · Вопрос':'')}</small></span>${st.mark[id]?icon('bookmark'):icon('more')}</button>`
 }).join('')||'<p>Совпадений нет. Попробуйте другое название.</p>'
}
function list(){
 const read=guidedNow()?Math.floor(phase(mode)/2):counts(mode)
 modal(isStory()?'Эпизоды квеста':'Главы аудиогида',`<div class="listTop"><b>${title(mode)}</b><span>${read} / ${route(mode).length}</span></div>
 <progress max="${route(mode).length}" value="${read}"></progress>${guidedNow()&&!complete(mode)?`<p class="modeHelp">Новые места появятся по ходу прогулки.</p>`:''}
 <label class="search">${icon('search')}<input type="search" id="searchBox" aria-label="Поиск по названию" placeholder="Поиск по названию"></label>
 <div id="rows">${chapterList()}</div>${btn('home','Сменить прогулку','textLink flat','routes')}`)
 const sel=$('#rows .selected')
 if(sel&&sel.getBoundingClientRect().top>innerHeight-115)paper.scrollTop=Math.max(0,sel.offsetTop-205)
}
function diary(){
 save()
 const entries=(m)=>route(m).map((d,i)=>{
  if(!canOpen(m,i))return ''
  const id=key(m,i),note=st.notes[id],opened=st.read[id],reply=st.answers[answerID(m,i)]
  if(!st.mark[id]&&!note&&!opened&&!reply&&!(!guided&&m==='city'&&st.answers[key('trail',i)]))return ''
  if(phase(m)===i*2&&(m==='story'||guided))return ''
  const files=evidence(d,answerID(m,i))
  return `<details class="evidence"><summary><span class="num">${st.mark[id]?icon('bookmark'):pad(i+1)}</span><span>${safe(d.name)}<small>${reply==='ok'?'Разгадано':reply==='shown'?'С подсказкой':opened?'Открыто':'В дневнике'}${note?' · Есть заметка':''}</small></span>${icon('down')}</summary>
  ${note?'<p class="privateNote">'+safe(note)+'</p>':''}
  ${files.length?`<div class="memories">${files.map((f,j)=>`<button data-go="memory:${id}:${j}" aria-label="Рассмотреть фото ${j+1}"><img loading="lazy" src="${f.src}" alt="${safe(f.cap||d.name)}"></button>`).join('')}</div>`:''}
  ${reply&&d.quiz?.why?para(d.quiz.why):''}${btn(m+':'+i,m==='city'?'К главе':'К эпизоду','textLink','forward')}</details>`
 }).join('')
 let rows=(guidedNow()?[mode]:['city','story']).map(m=>{const r=entries(m);return r?'<h3>'+title(m)+'</h3>'+r:''}).join('')
 modal('Дневник',`<div class="diaryStats"><div>${icon(isStory()?'journal':'headphone')}<b>${guidedNow()?Math.floor(phase(mode)/2):counts(mode)} / ${route(mode).length}</b><small>${isStory()?'Эпизодов пройдено':'Глав пройдено'}</small></div><div>${icon('flag')}<b>${guidedNow()?right(mode):right('city')+right('story')}</b><small>Верных ответов</small></div></div>
 ${scene==='page'&&!waiting()?btn('note',st.notes[k()]?'Изменить заметку':'Добавить заметку','primary','note'):''}
 ${rows||'<p>Здесь появятся пройденные главы, закладки и личные заметки.</p>'}
 <p class="fine">Фото и улики можно рассмотреть ещё раз. Заметки хранятся на этом устройстве.</p>${btn('export','Сохранить заметки файлом','secondary','save')}`)
}
function evidence(d,id){return [...d.pics,...d.quiz?.pics||[],...st.answers[id]?d.quiz?.after||[]:[]]}
function memory(id,j){
 const [m,s]=id.split('-'),d=route(m)[Number(s)]
 if(!d||!canOpen(m,Number(s)))return
 mainGallery=activeGallery;activeGallery=evidence(d,answerID(m,Number(s))).map(p=>({...p,cap:p.cap||d.name}))
 view(Number(j))
}
function note(){
 modal('Моя заметка',`<p>${safe(entry().name)}</p><textarea id="memo" rows="6" maxlength="4000" aria-label="Заметка" placeholder="Что запомнилось на прогулке?">${safe(st.notes[k()])}</textarea><p class="fine">Заметка останется на вашем устройстве.</p>${btn('save','Сохранить','primary','check')}`)
}
function exportNotes(){
 const lines=[]
 for(const m of ['city','story'])route(m).forEach((d,i)=>{if(!canOpen(m,i)||guidedNow()&&mode!==m)return;let id=key(m,i);if(st.mark[id]||st.notes[id])lines.push(title(m)+' · '+d.name+'\n'+(st.notes[id]||'В избранном'))})
 if(!lines.length){modal('Дневник','<p>Пока нет заметок или закладок для сохранения.</p>'+btn('diary','Вернуться','secondary'));return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));a.download='Муром — дневник прогулки.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function settings(){
 modal('Прослушивание',`<h3>Скорость</h3><div class="rates">${[.8,1,1.25,1.5,1.75].map(v=>btn('rate:'+v,v+'×',st.speed===v?'sel':'')).join('')}</div>
 ${guided?'В режиме тропы главы открываются по одной.':`<h3>После каждой главы</h3>${[false,true].map(x=>btn('autoSet:'+Number(x),x?'Слушать подряд':'Остановиться у точки',st.continuous===x?'primary':'secondary',st.continuous===x?'check':'')).join('')}
 <p class="fine">При непрерывном прослушивании можно вернуться к любому вопросу через список глав. Если открыта карта или заметка, плеер дождётся вашего возвращения.</p>`}`)
}
function how(){modal('Как гулять',`<h3>Идти по тропе</h3><p>Золотая метка показывает вашу цель. Галочки и пунктир отмечают порядок уже открытых мест. Выбирайте безопасные переходы по улицам.</p><p>Включите GPS на карте или нажмите «Я на месте» вручную. Координаты обрабатываются на телефоне. Пока карта закрыта, GPS приостановлен. При открытии карты на этом же маршруте он включится снова. Выключить GPS можно на самой карте.</p><p>Ответьте на вопрос или подтвердите пропуск. Новые места откроются по очереди. Улики, фото и заметки можно найти в дневнике.</p><h3>Слушать свободно</h3><p>В этом режиме доступны сразу все 35 глав, непрерывное воспроизведение и свободный выбор мест. Аудио и фотографии загружаются через интернет. В рассказах есть городские предания.</p>${btn('close','Понятно','primary')}`)}
function view(n){
 imageIdx=(n+activeGallery.length)%activeGallery.length;expanded=false
 const x=activeGallery[imageIdx],isMulti=activeGallery.length>1
 if(!x)return
 viewer.innerHTML=`<div class="viewerTop">${ctl('close','close','Закрыть фотографию')}<b>${imageIdx+1} / ${activeGallery.length}</b>${ctl('zoom','plus','Увеличить')}</div><div class="zoomBox"><img id="photoXL" src="${x.src}" alt="${safe(x.cap||entry().name)}"></div><div class="viewerBottom">${isMulti?ctl('image:'+(imageIdx-1),'back','Предыдущее фото'):''}<div>${safe(x.cap||(x.plan?'Авторская схема пути':entry().name))}</div>${isMulti?ctl('image:'+(imageIdx+1),'forward','Следующее фото'):''}</div>`
 if(!viewer.open)viewer.showModal()
 let left,top
 const box=$('.zoomBox')
 box.ontouchstart=e=>{left=e.touches[0].clientX;top=e.touches[0].clientY}
 box.ontouchend=e=>{const t=e.changedTouches[0];if(!expanded&&isMulti&&Math.abs(left-t.clientX)>55&&Math.abs(t.clientY-top)<55)view(imageIdx+(left>t.clientX?1:-1))}
}
viewer.addEventListener('close',()=>{if(mainGallery){activeGallery=mainGallery;mainGallery=null}})
function zoomPic(){
 const photo=$('#photoXL'),box=$('.zoomBox')
 expanded=!expanded;photo.classList.toggle('magnify',expanded);viewer.querySelector('[data-go="zoom"]').innerHTML=icon(expanded?'minus':'plus')
 if(expanded){box.scrollLeft=(box.scrollWidth-box.clientWidth)/2;box.scrollTop=0}
}
function switchPane(v){pane=v;renderPane(true)}
function resolve(result){
 Trail.hush();delete st.draft[k()];st.answers[answerID(mode,idx)]=result
 if(result==='ok')Trail.signal()
 if(isStory()&&(result==='ok'||result==='seen'))st.read[k()]=true
 save();renderPane('answer')
}
const norm=v=>Core.normalize(v).replaceAll(' ','').replace(/[ab]/g,x=>x==='a'?'а':'в')
function answerText(t){
 const q=entry().quiz,clean=norm(t)
 const ordered=idx===9?clean.match(/[а-е]\d/g)?.sort().join(''):clean
 if(q.keys.some(a=>norm(a.join(''))===ordered)&&(idx!==9||ordered?.length===clean.length))resolve('ok')
 else $('#verdict').textContent='Пока не совпало. Проверьте порядок или откройте подсказку.'
}
function selectAnswer(i){
 const q=entry().quiz
 if(q.ok.includes(i))return resolve('ok')
 const b=$('.choices').children[i];b.classList.add('bad');b.disabled=true
 $('#verdict').textContent='Не совсем. Попробуйте другой вариант.'
 b.setAttribute('aria-label',q.opts[i]+'. Неверный вариант')
}

// Optional location is transient. Only mapped landmarks can raise a proximity prompt.
let map,readerBase,mapId='',position=null,watch=null,generation=0,stale,invited='',dismissed=new Set()
const firstPOI=()=>guidedNow()?goal()?.id||'':entry()?.poi||''
function pinLabel(p,large,n,show){
 if(guidedNow())return Trail.pin(p,large,n,show)
 return `<span class="point">${p.no||icon('pin')}</span>${n>1?'<span class="morePins">+'+(n-1)+'</span>':''}${show?'<span class="pintext">'+safe(p.short)+'</span>':''}`
}
const atPOI=id=>route(mode).map((d,i)=>d.poi===id?i:-1).filter(i=>i>=0&&canOpen(mode,i))
function pins(){
 if(!map)return
 const path=guidedNow()
 $('#atlas').classList.toggle('traced',path)
 map.past=path?trailHistory():[]
 if(path){map.update(trailStops(),true,'');return}
 let list=Object.keys(places).map(id=>{let ids=atPOI(id);return {...places[id],id,state:id===mapId?'now':'',no:ids.length?(ids.includes(idx)?idx:ids[0])+1:null}})
 list.sort((a,b)=>Number(b.id===mapId)-Number(a.id===mapId)||Number(!a.no)-Number(!b.no))
 map.update(list,false,mapId)
}
function targetCard(withButton=true){
 const i=frontier(mode),d=route(mode)[i],p=places[d.poi]
 return `<section class="destination"><div class="detailKicker">${caption()} ${pad(i+1)} / ${route(mode).length} · ${d.along?'По пути':'Ваша цель'}</div><h2>${safe(p.name)}</h2><p>${safe(d.way||(!isStory()&&d.hint)||p.addr)}</p>
 ${withButton?(waiting()?btn('arrive','Я на месте','primary','check'):scene==='page'&&i===idx?btn('close',isStory()?'К заданию':'К главе','secondary','back'):btn('resume','Открыть текущий шаг','primary','forward')):''}</section>`
}
function mapInfo(ids){
 const path=guidedNow(),currentGoal=firstPOI()
 if(path)ids=ids.filter(id=>trailStops().some(p=>p.id===id))
 invited='';mapId=ids[0]||'';pins()
 $('#mapDetail').innerHTML=path&&mapId===currentGoal&&currentGoal?targetCard():ids.length?ids.map(id=>{
  let p=places[id]
  return `<div class="poi"><div><strong>${safe(p.name)}</strong><small>${safe(p.addr)}</small></div>
  ${atPOI(id).map(i=>btn(mode+':'+i,(scene==='page'&&i===idx?'Вернуться · ':'')+pad(i+1)+' '+safe(label(mode,i)),'textLink','forward')).join('')}</div>`
 }).join('')+(path&&currentGoal?btn('target','Показать цель','secondary','pin'):''):path?`<div class="completeMap"><strong>${title(mode)}</strong><p>${num(trailStops().length,'остановка','остановки','остановок')} · Пунктир показывает порядок открытий.</p>${btn('souvenir','Сохранить открытку','primary','picture')}</div>`:'<div class="poi">Выберите место на карте</div>'
 $('#mapDetail').scrollTop=0;geoLine()
}
function mapControls(){
 const bar=$('#mapAudio')
 bar.hidden=current<0
 bar.innerHTML=current<0?'':`<button class="nowTrack" data-go="close"><span>${safe(city[current].name)}</span><small id="mapTimer"></small></button>${btn('back15','<span>15</span>','jump','repeat','aria-label="Назад на 15 секунд"')}${ctl('play','play','Слушать','mainPlay smallPlay')}${btn('next15','<span>15</span>','jump ahead','repeat','aria-label="Вперёд на 15 секунд"')}`
 updateSound()
}
async function souvenir(){
 if(!complete(mode))return
 closeAll()
 modal('Открытка на память','<div id="postPreview" role="status">Рисуем вашу тропу…</div>')
 const el=$('#postPreview')
 try{
  if(!readerBase){const r=await fetch('./map.json');if(!r.ok)throw Error();readerBase=await r.json()}
  const uri=await Trail.souvenir(readerBase,trailHistory(),title(mode),num(trailStops().length,'остановка','остановки','остановок')+'   ·   '+num(right(mode),'верный ответ','верных ответа','верных ответов'))
  if(el.isConnected)el.innerHTML=`<img alt="Открытка с картой тропы" src="${uri}"><a class="primary" download="Муром-${mode}.png" href="${uri}">Скачать открытку</a><p class="fine">На iPhone можно удержать картинку и сохранить её в «Фото».</p>`
 }catch{el.textContent='Не удалось создать открытку. Проверьте подключение и повторите попытку.'}
}

async function showMap(){
 if(!atlas.open)atlas.showModal()
 const path=guidedNow()
 $('#atlasPane [data-go="fit"]').textContent=path?'Моя тропа':'Вся карта'
 $('#atlasPane .topbar b').textContent=path?'Карта тропы':'Карта прогулки'
 mapControls()
 $('#locate').innerHTML=icon('locate')
 const id=firstPOI()
 mapInfo(id?[id]:[])
 if(!map){
  try{
   if(!readerBase){const r=await fetch('./map.json');if(!r.ok)throw Error('map');readerBase=await r.json()}
   if(!atlas.open)return
   if(!map)map=new MuromMap(readerBase,{features:[]},{pin:pinLabel,open:ids=>mapInfo(ids)})
  }catch{$('#mapDetail').innerHTML='<p>Карта недоступна. Закройте её и попробуйте ещё раз при подключении к сети.</p>';return}
 }
 map.resize();pins();map.setPosition(position)
 if(id)map.frameGoal(places[id]);else if(path)Trail.fit(map,trailStops());else map.fit()
 if(path&&followTrip&&watch===null&&atlas.open)startWatch()
 near()
}
function geoLine(message=''){
 $('#gpsLine button').textContent=watch!==null?'Выключить GPS':'Включить GPS'
 const d=position&&places[mapId]&&position.accuracy<=35?Math.round(Core.distance(position,places[mapId])):null
 $('#gpsText').textContent=message||(watch===null?(guidedNow()?'Только при открытой карте до выхода из тропы':'Координаты остаются на устройстве'):!position?'Ищем сигнал…':!map?.inside(position)?'Вы за пределами карты':position.accuracy>35?'Низкая точность GPS':(d!==null?d+' м по прямой · ':'')+'±'+Math.ceil(position.accuracy)+' м')
}
function stopWatch(msg=''){
 ++generation
 if(watch!==null)navigator.geolocation?.clearWatch(watch)
 clearTimeout(stale);watch=null;position=null;map?.setPosition(null);geoLine(msg);invited='';$('#arrived')?.remove()
}
function hideArrival(){invited='';$('#arrived')?.remove()}
function loseSignal(text){clearTimeout(stale);position=null;map?.setPosition(null);hideArrival();geoLine(text)}
function near(){
 if(!position||!map||!map.inside(position)||position.accuracy>35){hideArrival();return}
 if(guidedNow()){
  if(waiting()&&atlas.open&&Core.distance(position,places[entry().poi])<=35)arrive()
  return
 }
 if(invited){
  const spot=route(mode)[Number(invited.split('-')[1])]?.poi
  if(spot&&Core.distance(position,places[spot])<75)return
  dismissed.delete(invited);hideArrival()
 }
 let choice=route(mode).map((d,i)=>({d,i})).filter(({d,i})=>d.poi&&!(scene==='page'&&i===idx)&&!st.read[key(mode,i)])
 choice.sort((a,b)=>Core.distance(position,places[a.d.poi])-Core.distance(position,places[b.d.poi]))
 const match=choice.find(({d,i})=>Core.invitation(dismissed,key(mode,i),position,places[d.poi],{radiusM:40,maxErrorM:35}))
 if(!match||invited)return
 const {i,d}=match;invited=key(mode,i);dismissed.add(invited)
 $('#mapDetail').insertAdjacentHTML('afterbegin',`<div id="arrived">${btn(mode+':'+i,'Рядом · '+safe(d.name),'primary','pin')}${ctl('later','close','Позже')}</div>`)
 $('#mapDetail').scrollTop=0
}
function startWatch(){
 if(watch!==null){followTrip=false;return stopWatch()}
 if(!navigator.geolocation)return geoLine('Без GPS можно выбрать главу вручную.')
 followTrip=guidedNow()
 let g=++generation
 try{
  watch=navigator.geolocation.watchPosition(v=>{
   if(g!==generation)return
   position=Core.reading(v)
   if(!position)return loseSignal('Позиция устарела. Обновляем…')
   map?.setPosition(position)
   if(map?.trackingGoal)map.frameGoal(map.trackingGoal)
   geoLine();near();clearTimeout(stale);stale=setTimeout(()=>{if(g===generation){loseSignal('Обновляем позицию…')}},30000)
  },e=>{
   if(g!==generation)return
   if(e.code===1){followTrip=false;stopWatch('Доступ не дан. Выбирайте вручную.')}
   else loseSignal('Сигнал потерян. Ждём обновления…')
  },{enableHighAccuracy:true,maximumAge:5000,timeout:20000})
  geoLine()
 }catch{followTrip=false;stopWatch('Геолокация недоступна')}
}
atlas.onclose=()=>{if(!atlas.open)stopWatch()}
function act(a){
 const [x,arg]=a.split(':'),n=Number(arg)
 switch(x){
 case 'close':return closeAll()
 case 'home':case 'prologue':case 'city':case 'story':
  if(scene==='page'&&mode===x&&idx===n&&atlas.open){closeAll();return}
  return go(a)
 case 'start':case 'startMap':
  guided=true;mode='city';resume()
  if(x==='startMap'&&!waiting())showMap()
  return
 case 'resume':return resume()
 case 'replay':
  return modal('Пройти заново?',`<p>Карта и ответы этой тропы сбросятся. Личные заметки и закладки сохранятся. Сохраните открытку до нового старта.</p>${btn('close','Оставить как есть','primary')}${btn('restart','Начать заново','secondary','repeat')}`)
 case 'restart':
  if(!guidedNow()||!complete(mode))return
  route(mode).forEach((d,i)=>{
   delete st.answers[answerID(mode,i)]
   if(isStory()){delete st.read[key(mode,i)];delete st.said[key(mode,i)];delete st.draft[key(mode,i)]}
  })
  st.road[mode]=0;delete st.done[mode];save(mode);return resume()
 case 'target':return showMap()
 case 'arrive':return arrive()
 case 'memory':return memory(arg,a.split(':')[2])
 case 'souvenir':return souvenir()
 case 'free':guided=false;return go('city:'+st.id,true)
 case 'how':return how()
 case 'list':return list()
 case 'diary':return diary()
 case 'map':return showMap()
 case 'fit':return guidedNow()?Trail.fit(map,trailStops()):map?.fit()
 case 'gps':return startWatch()
 case 'later':$('#arrived')?.remove();invited='';return
 case 'locate':if(watch===null)return startWatch();if(!map?.locate())geoLine('Позиция пока недоступна на карте.');return
 case 'plus':case 'minus':return map?.zoom(x==='plus'?1.5:1/1.5)
 case 'play':return play()
 case 'prev':return go(mode+':'+Math.max(0,idx-1))
 case 'skipForward':return next(isPlaying())
 case 'next':return next()
 case 'skip':return confirmSkip()
 case 'confirmSkip':closeAll();resolve('shown');return next()
 case 'confirmReveal':closeAll();return resolve('shown')
 case 'back15':case 'next15':return seek((restored?sound.currentTime:st.pos[current]||0)+(x==='next15'?15:-15))
 case 'top':return window.scrollTo(0,0)
 case 'dismiss':unloadAudio();return showMini()
 case 'speed':case 'auto':return settings()
 case 'rate':st.speed=n;sound.playbackRate=n;save();if($('.speed'))$('.speed').textContent=n+'×';return closeAll()
 case 'autoSet':st.continuous=!!n;save();$('.auto')?.classList.toggle('active',!!n);if($('.tools [data-go="auto"]'))$('.tools [data-go="auto"]').innerHTML=icon('headphone')+(n?'Главы подряд':'После главы');closeAll();return notice(n?'Главы будут идти подряд':'Пауза после каждой главы')
 case 'pane':return switchPane(arg)
 case 'size':st.large=!st.large;document.body.classList.toggle('large',st.large);save();return
 case 'pick':return selectAnswer(n)
 case 'reveal':return guidedNow()?confirmSkip(false):resolve('shown')
 case 'observe':return resolve('seen')
 case 'hint':$('#hint').hidden=!$('#hint').hidden;$('#hint').scrollIntoView({block:'nearest'});return
 case 'retry':delete st.answers[answerID(mode,idx)];save();return renderPane(true)
 case 'mainImage':mainGallery=activeGallery;activeGallery=entry().pics;return view(n)
 case 'image':return view(n)
 case 'zoom':return zoomPic()
 case 'mark':st.mark[k()]=!st.mark[k()];save();$('header [data-go="mark"]').classList.toggle('gold',!!st.mark[k()]);$('header [data-go="mark"]').setAttribute('aria-label',st.mark[k()]?'Убрать из избранного':'В избранное');return notice(st.mark[k()]?'Добавлено в дневник':'Закладка убрана')
 case 'note':return note()
 case 'save':st.notes[k()]=$('#memo').value.trim();save();closeAll();if($('.tools [data-go="note"]'))$('.tools [data-go="note"]').innerHTML=icon('note')+(st.notes[k()]?'Моя заметка':'Заметка');return notice(persist?'Сохранено в дневнике':'Только до закрытия страницы')
 case 'export':return exportNotes()
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]')
 if(b&&!b.disabled)act(b.dataset.go)
 else if(e.target.id==='photoXL')zoomPic()
})
document.addEventListener('input',e=>{
 if(e.target.id==='guess'){st.draft[k()]=e.target.value;save()}
 if(e.target.id==='scrub')seek(+e.target.value)
 if(e.target.id==='searchBox')$('#rows').innerHTML=chapterList(e.target.value)
})
document.addEventListener('submit',e=>{if(e.target.id==='answerForm'){e.preventDefault();answerText($('#guess').value)}})
document.addEventListener('keydown',e=>{if(viewer.open&&['ArrowRight','ArrowLeft'].includes(e.key))view(imageIdx+(e.key==='ArrowRight'?1:-1))})
window.addEventListener('scroll',()=>{
 const on=!!(scene==='page'&&!isStory()&&current>=0&&$('.transport')?.getBoundingClientRect().bottom<60)
 if(sticky!==on){sticky=on;showMini();updateSound()}
},{passive:true})
window.addEventListener('hashchange',()=>init())
window.addEventListener('pagehide',()=>{followTrip=false;keepTime();sound.pause();stopWatch()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)keepTime()})
function init(){
 const hash=location.hash.slice(1),target=hash.match(/^(city|trail|story)-(\d+)$/)
 followTrip=false
 guided=hash.startsWith('trail')||hash==='end-trail'
 if(hash==='story')go('prologue')
 else if(hash==='trail'){mode='city';resume()}
 else if(target&&route(guided?'city':target[1])[Number(target[2])-1])go((guided?'city':target[1])+':'+(Number(target[2])-1))
 else if(['end-city','end-story','end-trail'].includes(hash)){mode=guided?'city':hash.slice(4);go('end')}
 else go('home')
 window.tourLoaded=true;$('#pre').hidden=true
 if(!persist)notice('Хранилище недоступно. Прогресс останется до закрытия страницы.')
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
init()
})()
