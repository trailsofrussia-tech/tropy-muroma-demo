/* Тропы Мурома · Никаких внешних запросов с данными посетителя.
   Истории, медиатека и игровой маршрут находятся в tour-data.js. */
(()=>{
'use strict';
if(window===window.top||!document.documentElement.classList.contains('embedded24'))return
const Host=window.parent.MuromDesk
if(!Host)return
let dark24=false,large24=false,covered24=false,returnAfterDiary=false
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const root=$('#root'),paper=$('#paper'),sheet=$('#sheet'),sound=$('#sound'),mini=$('#mini'),viewer=$('#viewer'),atlas=$('#atlasPane')
root.before(atlas)
const Parts=Host.Parts
const {city,story,places}=TOUR, storage='tropy.murom.tour.1'
const initial=()=>({id:0,chapter:0,mark:{},notes:{},pos:{},answers:{},read:{},speed:1,large:false,continuous:false,done:{},road:{},gps32:{},home32:{},said:{},draft:{}})
const safe=s=>String(s??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]))
const para=t=>String(t||'').trim().split(/\n{2,}/).filter(Boolean).map(v=>'<p>'+safe(v).replace(/\n/g,'<br>')+'</p>').join('')
const pad=n=>String(n).padStart(2,'0'),time=n=>Math.floor((n||0)/60)+':'+pad(Math.floor(n||0)%60)
const btn=(a,t,c='',i='',attrs='')=>`<button data-go="${a}" class="${c}" ${attrs}>${i?icon(i):''}${t}</button>`
const ctl=(a,i,t,c='round')=>btn(a,'',c,i,'aria-label="'+safe(t)+'" title="'+safe(t)+'"')
const num=(n,a,b,c)=>n+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c)
const key=(m,n)=>m+'-'+n
const route=m=>m==='city'?city:story,title=m=>m==='city'?'Муром сквозь века':'По следам записки'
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
  for(const field of ['notes','read','mark','pos','answers','done','road','gps32','home32','said','draft']){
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
let timer,mode='city',idx=st.id,scene='home',currentMode='city',current=-1,restored=false,activeGallery=[],imageIdx=0,expanded=false
const item26=()=>route(currentMode)[current]
const posKey=()=>currentMode==='story'?'story-'+current:current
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
const street32=()=>guidedNow()&&!st.home32[mode]
const currentLeg=()=>scene==='page'&&street32()&&!complete(mode)&&frontier(mode)===idx
function trip32(m,gps,home){
 mode=m
 st.home32[mode]=home??(Host.homeMode||!!st.home32[mode])
 followTrip=st.gps32[mode]=street32()&&(gps??!!st.gps32[mode])
}
function toggle32(on){
 followTrip=st.gps32[mode]=on
 if(on)st.home32[mode]=false
 save()
}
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
function head(){
 const chapters=ctl('layersMenu35','layers','Меню, '+(isStory()?'эпизоды квеста':'главы аудиогида'),'round headtitle layers35')
 if(scene==='home')return `<header class="topbar">${Stage.signature(true)}${chapters}${Stage.menuButton(true)}</header>`
 return `<header class="topbar stageBar29">${ctl('home','back','К выбору квест-маршрута')}${Stage.signature(true)}
 ${scene==='page'?btn('map',Stage.mapLabel,'glass29 openMap29','map','aria-label="Открыть карту"'):''}
 ${chapters}${Stage.menuButton(true)}</header>`
}
function showMini(){
 const on=current>=0&&(sticky||!(scene==='page'&&mode===currentMode&&idx===current))
 mini.hidden=!on
 if(!on){document.body.style.removeProperty('--mini32');mini.innerHTML='';return}
 mini.innerHTML=btn(sticky?'top':currentMode+':'+current,`<span>${pad(current+1)} · ${item26().name}<small id="miniTime"></small></span>`,'miniTitle','headphone')+ctl('play',isPlaying()?'pause':'play','Воспроизведение или пауза','mainPlay smallPlay')+(sticky?ctl('top','up','К плееру'):ctl('dismiss','close','Закрыть плеер'))
 tick()
 document.body.style.setProperty('--mini32',mini.offsetHeight+'px')
}
function landing(){return ''}
function prologue(){return ''}
const audioMode=()=>guided?'city':'listen'
const partAt=i=>{
 if(isStory())return null
 const part=Parts.active(audioMode())
 return Parts.inPart(part,i)?part:null
}
function progressAt(i,onMap=false){
 const part=partAt(i)
 if(isStory())return `Эпизод ${pad(i+1)} / ${story.length}`
 const position=Parts.remaining(audioMode(),i,st,undefined,waiting())
 if(!part)return `<span class="progress28"><b>Глава ${i+1} из ${city.length}</b><small data-eta="${i}">${position}</small></span>`
 return `<span class="progress28"><b>${Parts.primary(part,i)} · ${Parts.description(part)}</b><small>${Parts.subtitle(part,i)}${onMap?'':'<span data-eta="'+i+'">'+position+'</span>'}</small></span>`
}
function partStats(){
 const part=partAt(guided?frontier(mode):idx)
 const first=part?.from||0,end=part?.to||route(mode).length
 const len=end-first
 const done=guidedNow()?Math.max(0,Math.min(len,Math.floor(phase(mode)/2)-first)):
  route(mode).slice(first,end).filter((d,j)=>st.read[key(mode,j+first)]).length
 const info=part?`<p class="subset28">${Parts.range(first,end)} из ${city.length} · ≈ ${Parts.fmt(part.estimate)}<br>${Parts.remaining(audioMode(),guided?frontier(mode):idx,st,undefined,waiting())}</p>`:''
 return {part,first,end,len,done,info}
}
function transport(d){
 return Stage.markup({frame:true,locked:waiting(),body:d.recordingText||d.text,title:d.recordingTitle||(isStory()?'':d.name),status:isStory()?'':progressAt(idx),n:st.pos[posKey()]||0,sec:d.sec,speed:st.speed})
}
// Preserve the space for each clue, including new photos revealed with the answer.
const clueRatio33={
 "clue010a.webp": "572/764",
 "clue01ra.webp": "969/637",
 "clue020a.webp": "953/648",
 "clue02qa.webp": "972/786",
 "clue02ra.webp": "1024/1536",
 "clue02rb.webp": "974/644",
 "clue030a.webp": "1536/1024",
 "clue031a.webp": "1536/1024",
 "clue040a.webp": "1536/1024",
 "clue040b.webp": "1024/1536",
 "clue041a.webp": "1023/1536",
 "clue041b.webp": "1120/1680",
 "clue05qa.webp": "1024/1536",
 "clue05qb.webp": "1024/1536",
 "clue05ra.webp": "1536/1024",
 "clue060a.webp": "1024/1024",
 "clue072a.webp": "936/700",
 "clue07extraa.webp": "1024/1536",
 "clue07extrab.webp": "1024/1536",
 "clue081a.webp": "1024/1536",
 "clue09qa.webp": "901/1347",
 "scroll580.webp": "1015/1800",
 "scroll581.webp": "1015/1800",
 "scroll680.webp": "1200/1800",
 "view05ra.webp": "900/1350",
 "view10ra.webp": "900/1350",
 "view14ra.webp": "1350/900",
 "view29qa.webp": "1093/1280",
 "view29ra.webp": "697/796"
}
function gallery(list,asStory=false){
 const offset=activeGallery.length
 activeGallery.push(...list)
 if(!list.length)return ''
 return `<div class="tiles ${asStory?'clues':''} ${list.length===1?'only':''}">${list.map((f,i)=>`<figure><button data-go="image:${offset+i}" aria-label="Увеличить · ${safe(f.cap||('Изображение '+(i+1)))}"><img src="${f.src}" ${asStory&&clueRatio33[f.src]?'style="aspect-ratio:auto '+clueRatio33[f.src]+'"':''} loading="lazy" alt="${safe(f.cap||(f.plan?'Схема пути':asStory?'Улика':entry().name))}"><span>${icon(f.plan?'routes':'picture')}</span></button>${f.cap||f.plan?'<figcaption>'+safe(f.cap||'Схема пути')+'</figcaption>':''}</figure>`).join('')}</div>`
}
const sectionEnd=()=>!isStory()&&Host.stopAt(guided?'city':'listen',idx)
const isLast=()=>idx===route(mode).length-1
function advance(){
 if(entry().quiz&&answered())return btn('next','Дальше'+icon('forward'),'next32')
 if(guidedNow()){
  const testing=entry().quiz&&!answered()
  if(testing)return btn('skip','Пропустить задание','textLink skip')
  const what=sectionEnd()?'Закончить часть':isLast()?'Подвести итоги':idx<frontier(mode)?'Дальше':isStory()?'Следующая улика':'Следующая глава'
  return `<div class="turns">${idx>(partAt(idx)?.from||0)?ctl('prev','back','Назад','secondary square'):''}${btn('next',what,'primary next','forward')}</div>`
 }
 if(sectionEnd())return btn('next','Закончить часть','primary roundWide','check')
 const next=route(mode)[idx+1]
 return `<div class="turns">${idx>(partAt(idx)?.from||0)?ctl('prev','back','К предыдущей главе','secondary square'):''}${btn('next',`<span><small>${next?(isStory()?'Следующая улика':'Следующая глава'):'Финал'}</small>${next?next.name:'Подвести итоги'}</span>${icon('forward')}`,'primary next')}</div>`
}
function quizBody(q){
 const res=answered(),open=!!res,got=res==='ok',hasKey=q.opts||q.keys
 const ans=q.opts?q.ok.map(i=>q.opts[i]).join(' · '):q.keys?q.keys[0].join(', '):''
 const pics=[...(isStory()?entry().pics:[]),...(q.pics||[]),...(open?q.after||[]:[])]
 return `<div class="quiz">
 <h2 class="prompt29">${safe(q.q)}</h2>
 ${gallery(pics,true)}
 ${open?Stage.solution(got?'Верно!':hasKey?'Разгадка':'Что удалось найти',ans,q.why,hasKey?btn('retry','Попробовать ещё раз','textLink','repeat'):''):
 (q.opts?`<div class="choices">${q.opts.map((o,i)=>btn('pick:'+i,`<span>${'АБВГДЕЖЗИКЛМ'[i]}</span>${safe(o)}`,'option')).join('')}</div>`:
 q.keys?`<form id="answerForm"><label for="guess">Ваш ответ</label><textarea id="guess" rows="2" placeholder="${idx===7?'Введите название':'Через запятую, по порядку'}" maxlength="300" required>${safe(st.draft[k()])}</textarea>${btn('submit','Проверить','primary','check','type="submit"')}</form>`:btn('observe','Открыть продолжение','primary','forward'))}
 <div id="verdict" aria-live="polite"></div>
 ${!open&&hasKey?`<div class="rowLinks">${entry().hint&&isStory()?btn('hint','Подсказка','textLink','hint'):btn('pane:read','К тексту','textLink','book')}${btn('reveal','Показать ответ','textLink','down')}</div><div id="hint" hidden>${safe(entry().hint)}</div>`:''}
 ${open||!isStory()?advance():btn('skip','Пропустить эпизод','textLink skip')}</div>`
}
function sectionBody(){
 const d=entry()
 activeGallery=[]
 if(isStory())return Stage.narrative(d.text)+quizBody(d.quiz)
 const loc=places[d.poi]
 const question=d.quiz?quizBody(d.quiz):''
 const photos=d.pics.filter(p=>!p.plan)
 const guide=`${d.hint?'<p class="cue">'+safe(d.hint)+'</p>':''}${loc?`<button class="where" data-go="map">${icon('pin')}<span>${safe(loc.name)}<small>${idx?safe(loc.addr):'Посмотреть на карте'}</small></span>${icon('more')}</button>`:''}${gallery(photos)}`
 return d.quiz?question+`<details class="photos26"><summary>${photos.length?'Место и фотографии':'Место на карте'}</summary>${guide}</details>`:guide+advance()
}
function dName(){return entry().name+' · '+places[entry().poi].name}
function renderPane(jump=false){
 Stage.release()
 const el=$('#chapterBody')
 if(!el)return
 el.innerHTML=`<div id="readingPane">${sectionBody()}</div>`
 el.insertAdjacentHTML('beforeend',Visit.report(dName(),title(mode)+' · '+caption()+' '+(idx+1)))
 if(jump==='answer')Stage.focusSolution(el.querySelector('.solved33'))
 else if(jump)(isStory()?el:$('.transport'))?.scrollIntoView({block:'start'})
}
function chapter(){
 const d=entry()
 if(waiting()){
  const stop=isStory()?('Эпизод '+(idx+1)+' из '+story.length):'В пути'
  return Stage.approach({frame:true,name:places[d.poi].name,where:'way24',stop})+transport(d)+
   `<div class="inset">${Stage.onWay({frame:true,quiz:!!d.quiz})}${Visit.report(places[d.poi].name,title(mode))}</div>`
 }
 return (guidedNow()&&idx<frontier(mode)?btn('resume','Вернуться к текущему шагу','backToTrail','pin'):'')+transport(d)+`<section class="inset content" id="chapterBody"></section>`+(guidedNow()?'':`<div class="tools">${btn('auto',st.continuous?'Главы подряд':'После главы','textLink','headphone')}</div>`)
}
function finish(){
 const n=counts(mode),z=right(mode),len=route(mode).length
 return `<div class="homeHero"><div class="mural domes"></div><div class="shade"></div><div class="heroCopy"><span class="eyeline">${title(mode)}</span><h1>${n===len?'Тропа пройдена':'Конец тропы'}</h1></div></div>
 <div class="inset summary"><h2>${n} из ${len} ${isStory()?'эпизодов':'глав'}</h2><p>${num(z,'верный ответ','верных ответа','верных ответов')}</p>
 ${isStory()?'<h2>Разгадка квеста</h2>'+para(TOUR.ending):'<p>Вот и всё! Надеемся, нам удалось вас удивить и помочь познакомиться с Муромом.</p>'}
 ${n<len?btn(mode+':'+route(mode).findIndex((d,i)=>!st.read[key(mode,i)]),'Вернуться к пропущенному','primary','back'):''}
 ${guidedNow()&&complete(mode)?btn('map','Пройденная тропа','secondary','map')+btn('souvenir','Скачать открытку','primary','picture'):''}
 ${btn('diary','Мои открытия','secondary','journal')}${btn('home','Выбрать квест-маршрут','primary','routes')}${guidedNow()&&complete(mode)?btn('replay','Пройти заново','textLink flat','repeat'):''}</div>`
}
function render(){
 document.body.classList.toggle('large',!!st.large||large24)
 document.title=(scene==='page'?label(mode,idx):title(mode))+' · Тропы Мурома'
 root.innerHTML=head()+(scene==='home'?landing():scene==='page'?chapter():scene==='prologue'?prologue():finish())
 if(scene==='page')renderPane()
 sticky=false;showMini();updateSound();window.scrollTo(0,0)
}
function go(to,auto=false,justHere=false){
 Stage.release()
 returnAfterDiary=false
 closeAll()
 const [m,v]=to.split(':')
 if(['home','end','prologue'].includes(m))followTrip=false
 if((m==='story'||m==='city')&&m!==mode){guided=false;trip32(m)}
 if(m==='city'||m==='story'){
  let i=Number(v)
  if(!route(m)[i])return
  mode=m;if(isStory())guided=false
  if(guidedNow()){
   if(st.road[m]==null)setStage(m,0)
   if(!followTrip&&i>=frontier(m)&&phase(m)===frontier(m)*2)setStage(m,phase(m)+1)
   i=Math.min(i,frontier(m))
  }
  idx=i;scene='page'
  if(isStory())st.chapter=i
  if(!guidedNow()){st.id=i;st.open=true;delete st.done.listen}
  selectTrack(idx)
 }else if(m==='end'){
  if(guidedNow()&&!complete(mode))return go(mode+':'+frontier(mode))
  scene='end';st.done[isStory()?'story':audioMode()]=true
  if(!isStory())Parts.put(audioMode(),null)
  unloadAudio()
 }else if(m==='prologue'){scene='prologue';mode='story';guided=false;idx=frontier('story');unloadAudio()}
 else{if(guidedNow())unloadAudio();guided=false;scene='home';mode='city';idx=st.id}
 save()
 const type=guided?'trail':mode
 const hash=scene==='page'?type+'-'+(idx+1):scene==='prologue'?'story':scene==='end'?'end-'+type:''
 Host.status(hash,isStory()?'brief':guided?'city':'')
 Host.modeTab('routes')
 render()
 if(currentLeg()&&!justHere)showMap(true)
 else if(auto&&scene==='page'&&!isStory()&&!isPlaying())play()
}
function arrive(manual=false){
 if(!waiting()||!manual&&!Way32.arrived(position,places[entry().poi]))return
 if(manual)toggle32(false)
 stopWatch()
 setStage(mode,idx*2+1)
 if(!manual)Trail.signal()
 go(mode+':'+idx,false,true);Stage.enter(root)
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
  return confirmSkip()
 }
 st.read[k()]=true;save()
 if(guidedNow()&&frontier(mode)===idx){
  const next=route(mode)[idx+1]
  setStage(mode,(idx+1)*2+(next?.poi===entry().poi?1:0))
 }
 if(sectionEnd()){
  const id=audioMode()
  unloadAudio();closeAll()
  return Host.finishPart(id,followTrip)
 }
 if(isLast())go('end')
 else go(mode+':'+(idx+1),auto&&!guidedNow())
}

// An audio element stays mounted when the map, a photograph or the diary opens.
function keepTime(){
 if(current<0||!restored)return
 if(sound.ended)delete st.pos[posKey()]
 else if(Number.isFinite(sound.currentTime))st.pos[posKey()]=Math.floor(sound.currentTime)
 save()
}
function unloadAudio(){
 if(current<0)return
 keepTime();sound.pause();current=-1;restored=false;sound.removeAttribute('src');sound.load();Host.sound(null)
}
function selectTrack(i){
 if(i===current&&mode===currentMode&&!sound.error)return
 unloadAudio();current=i;currentMode=mode;restored=false
 sound.preload='metadata';sound.src=item26().src;sound.playbackRate=st.speed
 if('mediaSession' in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:item26().recordingTitle||item26().name,artist:title(currentMode),album:'Тропы Мурома',artwork:[{src:'icon512.png',sizes:'512x512',type:'image/png'}]})
}
function tick(){
 if(current<0)return
 const d=sound.duration||item26().sec,n=sound.ended?Math.round(d):restored?sound.currentTime:st.pos[posKey()]||0
 const eta=$('[data-eta="'+current+'"]')
 if(eta&&mode==='city'&&currentMode==='city'){
  const text=Parts.remaining(audioMode(),current,st,n,waiting())
  if(eta.textContent!==text)eta.textContent=text
 }
 const r=$('#scrub')
 if(r&&current===idx){
  r.max=d;r.value=n;r.style.setProperty('--pos',Math.min(100,n*100/d)+'%')
  r.setAttribute('aria-valuetext',time(n)+' из '+time(Math.round(d)));$('#t0').textContent=time(n);$('#t1').textContent=time(Math.round(d))
 }
 const x=currentMode==='city'?partAt(current):null
 const stamp=(x?Parts.primary(x,current)+' · ':'')+time(n)+' / '+time(Math.round(d))
 Host.sound({index:current,mode:currentMode,name:item26().recordingTitle||item26().name,time:stamp,playing:isPlaying()})
 if($('#mapTimer'))$('#mapTimer').textContent=time(n)+' / '+time(Math.round(d))
 if($('#miniTime'))$('#miniTime').textContent=stamp
}
function updateSound(){
 $$('.mainPlay').forEach(b=>{b.innerHTML=icon(isPlaying()?'pause':'play');b.setAttribute('aria-label',isPlaying()?'Пауза':'Слушать');b.title=b.getAttribute('aria-label')})
 tick()
}
function problem(){if(current<0)return;const msg=waiting()?'Аудио недоступно. Проверьте соединение или загруженные материалы.':navigator.onLine?'Запись не загрузилась. Доступна кнопка «Текст».':'Аудио не скачано. Текст доступен.';if($('#audioIssue'))$('#audioIssue').textContent=msg;else notice(msg);updateSound()}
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
 sec=Math.min(sound.duration||item26().sec,Math.max(0,sec))
 if(!restored){st.pos[posKey()]=sec;save()}
 else{sound.currentTime=sec;keepTime()}
 tick()
}
sound.addEventListener('loadedmetadata',()=>{
 if(current<0)return
 let n=st.pos[posKey()]||0
 if(n&&n<sound.duration-.5){try{sound.currentTime=n}catch{}}
 restored=true;sound.playbackRate=st.speed;tick()
})
sound.onplay=updateSound
sound.onpause=()=>{keepTime();updateSound()}
sound.onerror=problem
sound.ontimeupdate=()=>{tick();if(restored&&current>=0&&Math.abs((st.pos[posKey()]||0)-sound.currentTime)>2)keepTime()}
sound.onended=()=>{
 if(current<0)return
 if(currentMode==='city'&&!waiting())st.read[key('city',current)]=true
 delete st.pos[posKey()];save();updateSound()
 if(currentMode==='city'&&!guidedNow()&&st.continuous&&current+1<city.length){
  if(scene==='page'&&mode===currentMode&&idx===current&&!document.querySelector('dialog[open]'))next(true)
  else if(scene==='home'&&!Host.stopAt('listen',current)){selectTrack(current+1);idx=st.id=current;save();render();play()}
  else notice('Глава закончилась. Закройте окно, чтобы перейти дальше.')
 }
}
function modal(title,html){
 sheet.innerHTML=`<div class="topbar"><h2 id="modalTitle">${safe(title)}</h2>${ctl('close','close','Закрыть')}</div><div class="inset dialogBody">${html}</div>`
 if(!paper.open)paper.showModal()
 paper.scrollTop=0
}
function closeAll(){[paper,viewer,atlas].forEach(d=>{if(d.open)d.close()})}
function chapterList(filter=''){
 const arr=route(mode),{part}=partStats()
 return arr.map((d,i)=>{
  if(part&&!Parts.inPart(part,i)||!canOpen(mode,i)||filter&&!Core.normalize(label(mode,i)).includes(Core.normalize(filter)))return ''
  const id=key(mode,i),finished=guidedNow()?phase(mode)>=(i+1)*2:st.read[id],on=i===(guidedNow()?frontier(mode):st.id)
  return `<button data-go="${mode}:${i}" class="chapterRow ${on?'selected':''}"><span class="num">${finished?icon('check'):pad(i+1)}</span><span class="lineTitle">${safe(label(mode,i))}<small>${guidedNow()&&on&&!complete(mode)?`Текущий шаг`:isStory()?st.answers[id]==='ok'?'Разгадано':finished?'Просмотрено':d.quiz.opts||d.quiz.keys?'Задание':'Наблюдение':(st.pos[i]?time(st.pos[i])+' / ':'')+time(d.sec)+(d.quiz?' · Вопрос':'')}</small></span>${st.mark[id]?icon('bookmark'):icon('more')}</button>`
 }).join('')||'<p>Совпадений нет. Попробуйте другое название.</p>'
}
function list(){
 const {part,len,done,info}=partStats()
 modal(isStory()?'Эпизоды квеста':'Главы аудиогида',`<div class="listTop"><b>${title(mode)}</b><span>${done} / ${len}</span></div>
 <progress max="${len}" value="${done}"></progress>
 ${part?'<b>В выбранной части</b>'+info:''}
 ${guidedNow()&&!complete(mode)?'<p class="modeHelp">Новые места появятся по ходу квест-маршрута.</p>':''}
 <label class="search">${icon('search')}<input type="search" id="searchBox" aria-label="Поиск по названию" placeholder="Поиск по названию"></label>
 <div id="rows">${chapterList()}</div>${btn('home','Сменить квест-маршрут','textLink flat','routes')}`)
 const sel=$('#rows .selected')
 if(sel&&sel.getBoundingClientRect().top>innerHeight-115)paper.scrollTop=Math.max(0,sel.offsetTop-205)
}
function diary(){
 save()
 const {part,done,len,info,first,end}=partStats()
 const correct=part?city.slice(first,end).filter((d,j)=>st.answers[answerID('city',first+j)]==='ok').length:guidedNow()?right(mode):right('city')+right('story')
 const entries=(m)=>route(m).map((d,i)=>{
  if(!canOpen(m,i)||part&&m==='city'&&!Parts.inPart(part,i))return ''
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
 modal('Дневник',`${info}<div class="diaryStats"><div>${icon(isStory()?'journal':'headphone')}<b>${done} / ${len}</b><small>${isStory()?'Эпизодов пройдено':'Глав пройдено'}</small></div><div>${icon('flag')}<b>${correct}</b><small>Верных ответов</small></div></div>
 ${rows||'<p>Здесь появятся пройденные главы и улики.</p>'}
 ${Object.values(st.notes).some(Boolean)||Object.values(st.mark).some(Boolean)?btn('export','Скачать заметки файлом','secondary','save'):''}`)
}
function evidence(d,id){return [...d.pics,...d.quiz?.pics||[],...st.answers[id]?d.quiz?.after||[]:[]]}
function memory(id,j){
 const [m,s]=id.split('-'),d=route(m)[Number(s)]
 if(!d||!canOpen(m,Number(s)))return
 mainGallery=activeGallery;activeGallery=evidence(d,answerID(m,Number(s))).map(p=>({...p,cap:p.cap||d.name}))
 view(Number(j))
}
function exportNotes(){
 const lines=[]
 for(const m of ['city','story'])route(m).forEach((d,i)=>{if(!canOpen(m,i)||guidedNow()&&mode!==m)return;let id=key(m,i);if(st.mark[id]||st.notes[id])lines.push(title(m)+' · '+d.name+'\n'+(st.notes[id]||'В избранном'))})
 if(!lines.length){modal('Дневник','<p>Пока нет заметок или закладок для сохранения.</p>'+btn('diary','Вернуться','secondary'));return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));a.download='Муром — дневник квест-маршрута.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function settings(){
 modal('Прослушивание',`<h3>Скорость</h3><div class="rates">${[.8,1,1.25,1.5,1.75].map(v=>btn('rate:'+v,v+'×',st.speed===v?'sel':'')).join('')}</div>
 ${guided?'В режиме тропы главы открываются по одной.':`<h3>После каждой главы</h3>${[false,true].map(x=>btn('autoSet:'+Number(x),x?'Слушать подряд':'Остановиться у точки',st.continuous===x?'primary':'secondary',st.continuous===x?'check':'')).join('')}
 <p class="fine">При непрерывном прослушивании можно вернуться к любому вопросу через список глав. Если открыта карта, плеер дождётся вашего возвращения.</p>`}`)
}
function how(){modal('Как гулять',`<h3>Идти по тропе</h3><p>Золотая метка показывает вашу цель. Пунктир ведёт к текущей цели, галочки отмечают уже открытые места. Выбирайте безопасные переходы по улицам.</p><p>С GPS в пути доступно аудио, а в 5 м от цели откроется текст. Можно продолжить без GPS. Координаты обрабатываются на телефоне, пока открыта карта или экран перехода. Выключить GPS можно на самой карте.</p><p>Ответьте на вопрос или подтвердите пропуск. Новые места откроются по очереди. Улики, фото и заметки можно найти в дневнике.</p><h3>Слушать свободно</h3><p>В этом режиме доступны сразу все 35 глав, непрерывное воспроизведение и свободный выбор мест. Аудио и фотографии загружаются через интернет. В рассказах есть городские предания.</p>${btn('close','Понятно','primary')}`)}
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
function switchPane(v){if(v==='read')Stage.showText();else $('.quiz')?.scrollIntoView({block:'start'})}
function resolve(result){
 delete st.draft[k()];st.answers[answerID(mode,idx)]=result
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
const atPOI=id=>route(mode).map((d,i)=>d.poi===id?i:-1).filter(i=>i>=0&&canOpen(mode,i)&&(!partAt(idx)||Parts.inPart(partAt(idx),i)))
function pins(){
 if(!map)return
 const path=guidedNow()
 $('#atlas').classList.toggle('traced',path)
 map.past=path?trailHistory():[]
 if(path){
  const from=currentLeg()&&!followTrip&&idx>0?spot(route(mode)[idx-1].poi):null
  map.guide(waiting()||from&&from.id!==goal()?.id?goal():null,from)
  map.update(trailStops(),true,'');return
 }
 let list=Object.keys(places).map(id=>{let ids=atPOI(id);return {...places[id],id,state:id===mapId?'now':'',no:ids.length?(ids.includes(idx)?idx:ids[0])+1:null}})
 if(partAt(idx))list=list.filter(p=>p.no!=null)
 list.sort((a,b)=>Number(b.id===mapId)-Number(a.id===mapId)||Number(!a.no)-Number(!b.no))
 map.update(list,false,mapId)
}
function targetCard(withButton=true){
 const i=frontier(mode),d=route(mode)[i],p=places[d.poi]
 return `<section class="destination"><div class="detailKicker">${isStory()?progressAt(i,true)+' · '+(d.along?'По пути':'Ваша цель'):progressAt(i,true)}</div><h2>${safe(p.name)}</h2><p>${safe(d.way||(!isStory()&&d.hint)||p.addr)}</p>
 ${withButton?`<button class="where24" data-go="way24">${icon('pin')}Ориентир ${icon('more')}</button>`:''}
 ${withButton?btn(waiting()?'close':scene==='page'&&i===idx?'close':'resume',waiting()?'К плееру':isStory()?'Открыть задание':'Открыть главу','primary goal28','openStage'):''}</section>`
}
function mapInfo(ids){
 const path=guidedNow(),currentGoal=firstPOI()
 if(path)ids=ids.filter(id=>trailStops().some(p=>p.id===id))
 invited='';mapId=ids[0]||'';pins()
 $('#mapDetail').innerHTML=path&&mapId===currentGoal&&currentGoal?targetCard():ids.length?ids.map(id=>{
  let p=places[id]
  return `${!path&&id===entry().poi&&partAt(idx)?progressAt(idx,true):''}<div class="poi"><div><strong>${safe(p.name)}</strong><small>${safe(p.addr)}</small></div>
  
  ${atPOI(id).map(i=>btn(mode+':'+i,(scene==='page'&&i===idx?'Вернуться · ':'')+pad(i+1)+' '+safe(label(mode,i)),'textLink','forward')).join('')}</div>`
 }).join('')+(path&&currentGoal?btn('target',waiting()?'К плееру':isStory()?'Открыть задание':'Открыть главу','secondary','openStage'):''):path?`<div class="completeMap"><strong>${title(mode)}</strong><p>${num(trailStops().length,'остановка','остановки','остановок')} · Пунктир показывает порядок открытий.</p>${btn('souvenir','Скачать открытку','primary','picture')}</div>`:'<div class="poi">Выберите место на карте</div>'
 const reading=scene==='page'&&!waiting()
 const same=reading&&mapId===currentGoal&&currentGoal&&idx===frontier(mode)
 atlas.classList.toggle('reading29',reading)
 atlas.classList.toggle('here29',!!same)
 $('#foldMap29').hidden=!reading
 $('#mapDetail').scrollTop=0;geoLine()
}
function mapControls(){
 const bar=$('#mapAudio')
 bar.hidden=current<0
 bar.innerHTML=current<0?'':`<button class="nowTrack" data-go="close"><span>${safe(item26().name)}</span><small id="mapTimer"></small></button>${btn('back15','<span>15</span>','jump','repeat','aria-label="Назад на 15 секунд"')}${ctl('play','play','Слушать','mainPlay smallPlay')}${btn('next15','<span>15</span>','jump ahead','repeat','aria-label="Вперёд на 15 секунд"')}`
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

// The split view has two toolbars. Show just the menu on the one at the top.
function syncMenu34(){
 const b=$('#root .stageBar29 .menuOpen34')
 if(b)b.hidden=atlas.open&&atlas.classList.contains('split32')&&$('#atlasPane .topbar').getBoundingClientRect().bottom>0
}
function splitButton(split){
 const b=$('.stageBar29 .openMap29')
 if(b){b.innerHTML=split?icon('up')+'Свернуть карту':icon('map')+Stage.mapLabel;b.dataset.go=split?'fold29':'map';b.setAttribute('aria-label',split?'Свернуть карту':'Открыть карту')}
}
let closingMap35=null
async function showMap(split=false){
 closingMap35?.cancel();closingMap35=null
 Stage.release()
 if(covered24)return
 if(paper.open)paper.close()
 if(atlas.open&&split!==atlas.classList.contains('split32'))atlas.close()
 atlas.classList.toggle('split32',split)
 splitButton(split)
 if(!atlas.open){
  if(split){atlas.show();window.scrollTo(0,0);if(!Stage.quiet()){const h=atlas.getBoundingClientRect().height;atlas.animate([{height:'0px'},{height:h+5+'px',offset:.84},{height:h+'px'}],{duration:760,easing:'cubic-bezier(.2,.06,.22,1)'})}}
  else{atlas.showModal();Stage.enter(atlas,'-12%')}
  atlas.focus({preventScroll:true})
 }
 syncMenu34()
 Host.modeTab('map')
 const path=guidedNow()
 const size=$('#atlasPane .topbar .textLink')
 size.textContent=split?'Развернуть':path?'Моя тропа':'Вся карта'
 size.dataset.go=split?'wide32':'fit'
 $('#atlasPane .topbar b').textContent=path?'Карта тропы':'Карта квест-маршрута'
 mapControls()
 $('#locate').innerHTML=icon('locate')
 $('#foldMap29').innerHTML=icon('up')+'Свернуть карту'
 const id=firstPOI()
 mapInfo(id?[id]:[])
 if(!map){
  try{
   readerBase=Host.base32
   if(!atlas.open)return
   if(!map)map=new MuromMap(readerBase,Host.walk32,{viewport:updatePair,pin:pinLabel,open:ids=>{
    if(guidedNow()&&ids.length===1&&ids[0]===firstPOI())return showGoal()
    return mapInfo(ids)
   }})
  }catch{$('#mapDetail').innerHTML='<p>Карта недоступна. Закройте её и попробуйте ещё раз при подключении к сети.</p>';return}
 }
 if(covered24)return
 map.night=dark24;map.resize();pins();map.setPosition(position)
 if(id)map.frameGoal(places[id]);else if(path)Trail.fit(map,trailStops());else map.fit()
 geoLine()
 if(path&&followTrip&&watch===null&&atlas.open&&!document.hidden)resumeWatch32()
 near()
}
function updatePair(){
 if(!atlas.open||!map||!guidedNow())return
 const b=$('.destination .goal28')
 if(!b)return
 const pair=map.needsPair(goal(),Way32.radius)
 if(pair===b.classList.contains('pair28'))return
 b.classList.toggle('pair28',pair)
 if(pair){
  b.dataset.previous=b.dataset.go;b.dataset.go='pair28'
  b.innerHTML=icon('locate')+'Показать меня и цель'
 }else{
  b.dataset.go=b.dataset.previous
  b.innerHTML=icon('openStage')+(waiting()?'К плееру':isStory()?'Открыть задание':'Открыть главу')
 }
}
function geoLine(message=''){
 const status=$('.meters32')
 if(status){
  status.textContent=Way32.status(position,map,message||(watch==null?'GPS выключен':'Ищем сигнал GPS…'))
  $('[data-go=retryGPS32]').hidden=watch!==null
 }
 $('#gpsLine button').textContent=watch!==null?'Выключить GPS':'Включить GPS'
 const d=position&&places[mapId]&&position.accuracy<=35?Math.round(Core.distance(position,places[mapId])):null
 $('#gpsText').textContent=message||(watch===null?(guidedNow()?'GPS выключен':'Координаты остаются на устройстве'):!position?'Ищем сигнал…':!map?.inside(position)?'Вы за пределами карты':position.accuracy>35?'Низкая точность GPS':(d!==null?d+' м по прямой · ':'')+'±'+Math.ceil(position.accuracy)+' м')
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
  if(waiting()&&!covered24&&!document.hidden&&!paper.open&&!viewer.open&&Way32.arrived(position,places[entry().poi]))arrive()
  return
 }
 if(invited){
  const spot=route(mode)[Number(invited.split('-')[1])]?.poi
  if(spot&&Core.distance(position,places[spot])<75)return
  dismissed.delete(invited);hideArrival()
 }
 let choice=route(mode).map((d,i)=>({d,i})).filter(({d,i})=>d.poi&&(!partAt(idx)||Parts.inPart(partAt(idx),i))&&!(scene==='page'&&i===idx)&&!st.read[key(mode,i)])
 choice.sort((a,b)=>Core.distance(position,places[a.d.poi])-Core.distance(position,places[b.d.poi]))
 const match=choice.find(({d,i})=>Core.invitation(dismissed,key(mode,i),position,places[d.poi],{radiusM:40,maxErrorM:35}))
 if(!match||invited)return
 const {i,d}=match;invited=key(mode,i);dismissed.add(invited)
 $('#mapDetail').insertAdjacentHTML('afterbegin',`<div id="arrived">${btn(mode+':'+i,'Рядом · '+safe(d.name),'primary','pin')}${ctl('later','close','Позже')}</div>`)
 $('#mapDetail').scrollTop=0
}
function explainGPS(){
 if(watch!==null){if(waiting())return arrive(true);if(guidedNow())toggle32(false);return stopWatch()}
 modal('Разрешить геолокацию?',`<p>На карте вы увидите своё положение. На квест-маршруте текст откроется в 5 м от цели. Звук сам не включится.</p><p>Координаты остаются на устройстве. Траектория не записывается и не отправляется. GPS работает, пока открыта карта или экран перехода.</p><div class="wait24 gps24">${btn('ask24','Разрешить геолокацию','primary','gps')}${btn(waiting()?'manual32':'sheetClose','Продолжить без GPS','secondary')}</div>`)
}
async function resumeWatch32(){
 const ticket=generation
 if(navigator.permissions?.query){
  try{
   const status=await navigator.permissions.query({name:'geolocation'})
   if(ticket!==generation)return
   if(status.state!=='granted')return geoLine('Нужно включить GPS')
  }catch{}
 }
 if(ticket===generation&&followTrip)startWatch()
}
function startWatch(){
 if(watch!==null||covered24||document.hidden||!atlas.open&&!waiting())return
 if(!navigator.geolocation)return geoLine('GPS недоступен')
 if(guidedNow())toggle32(true)
 let g=++generation
 try{
  watch=navigator.geolocation.watchPosition(v=>{
   if(g!==generation||!atlas.open&&!waiting()||covered24||document.hidden)return
   const reading=Core.reading(v)
   if(position&&reading&&reading.time<position.time)return
   position=reading
   if(!position)return loseSignal('Позиция устарела. Обновляем…')
   map?.setPosition(position)
   if(map?.trackingGoal)map.frameGoal(map.trackingGoal)
   geoLine();near();if(g!==generation)return;clearTimeout(stale);stale=setTimeout(()=>{if(g===generation){loseSignal('Обновляем позицию…')}},Math.max(500,30000-(Date.now()-position.time)))
  },e=>{
   if(g!==generation)return
   if(e.code===1)stopWatch('Нет доступа к GPS')
   else loseSignal('Сигнал потерян. Ждём обновления…')
  },{enableHighAccuracy:true,maximumAge:5000,timeout:20000})
  geoLine()
 }catch{stopWatch('Геолокация недоступна')}
}
function fold32(){
 if(atlas.open&&atlas.classList.contains('split32')&&!Stage.quiet()){
  if(closingMap35)return
  const finish=()=>{closingMap35=null;closeAll();splitButton(false)}
  const a=atlas.animate([{height:atlas.getBoundingClientRect().height+'px'},{height:'0px'}],{duration:620,easing:'cubic-bezier(.32,.08,.23,1)'})
  closingMap35=a;a.onfinish=finish;return
 }
 closeAll()
 splitButton(false)
 Stage.enter(root)
}
function showGoal(){
 if(atlas.classList.contains('split32')&&atlas.open)return act('way24')
 if(waiting())return fold32()
 if(guidedNow()&&idx!==frontier(mode)&&!complete(mode))return resume()
 fold32()
}
atlas.oncancel=e=>{e.preventDefault();fold32()}
atlas.onclose=()=>{
 if(atlas.open)return
 atlas.classList.remove('split32')
 syncMenu34()
 splitButton(false)
 if(!waiting()||covered24)stopWatch()
 if(!covered24)Host.modeTab('routes')
}
function act(a,trigger){
 const [x,arg]=a.split(':'),n=Number(arg)
 switch(x){
 case 'fold29':case 'close':if(viewer.open)return viewer.close();if(paper.open)return paper.close();if(atlas.open)return fold32();return closeAll()
 case 'layersMenu35':case 'settings34':return Host.menu(trigger)
 case 'title29':return Host.title()
 case 'home':case 'prologue':return Host.go('routes')
 case 'way24':{
  const d=route(mode)[frontier(mode)],p=places[d.poi]
  modal('Ориентир',`<h2>${safe(p.name)}</h2><p>${safe(p.addr)}</p>${Visit.photo(d.poi,true)}${Visit.report(p.name,title(mode))}<p class="fine">Метка выбрана по карте. Точность на месте ещё не проверена.</p><button class="secondary" data-go="sheetClose">Вернуться на карту</button>`)
  return
 }
 case 'sheetClose':return paper.close()
 case 'ask24':paper.close();return startWatch()
 case 'city':case 'story':
  if(scene==='page'&&mode===x&&idx===n&&paper.open){paper.close();$('.transport')?.scrollIntoView({block:'center'});return}
  if(scene==='page'&&mode===x&&idx===n&&atlas.open)return showGoal()
  return go(a)
 case 'start':case 'startMap':
  guided=true;trip32('city');resume()
  if(x==='startMap'&&!waiting())showMap()
  return
 case 'resume':return resume()
 case 'replay':
  return modal('Пройти заново?',`<p>Карта и ответы этой тропы сбросятся. Личные заметки и закладки сохранятся. Скачайте открытку до нового старта.</p>${btn('close','Оставить как есть','primary')}${btn('restart','Начать заново','secondary','repeat')}`)
 case 'restart':
  if(!guidedNow()||!complete(mode))return
  route(mode).forEach((d,i)=>{
   delete st.answers[answerID(mode,i)]
   if(isStory()){delete st.read[key(mode,i)];delete st.said[key(mode,i)];delete st.draft[key(mode,i)]}
  })
  st.road[mode]=0;delete st.done[mode];save(mode);return resume()
 case 'target':return showGoal()
 case 'pair28':if(goal())map.frameGoal(goal());return
 case 'wide32':return showMap()
 case 'retryGPS32':return explainGPS()
 case 'manual32':return arrive(true)
 case 'memory':return memory(arg,a.split(':')[2])
 case 'souvenir':return souvenir()
 case 'free':guided=false;return go('city:'+st.id,true)
 case 'how':return how()
 case 'list':return list()
 case 'diary':return Host.go('journal')
 case 'map':return showMap()
 case 'fit':return guidedNow()?Trail.fit(map,trailStops()):map?.fit()
 case 'gps':return explainGPS()
 case 'later':$('#arrived')?.remove();invited='';return
 case 'locate':if(watch===null)return explainGPS();if(!map?.locate())geoLine('Позиция пока недоступна на карте.');return
 case 'plus':case 'minus':return map?.zoom(x==='plus'?1.5:1/1.5)
 case 'play':return play()
 case 'prev':return go(mode+':'+Math.max(0,idx-1))
 case 'skipForward':return next(isPlaying())
 case 'next':return next()
 case 'skip':return confirmSkip()
 case 'confirmSkip':closeAll();resolve('shown');return next()
 case 'confirmReveal':closeAll();return resolve('shown')
 case 'back15':case 'next15':return seek((restored?sound.currentTime:st.pos[posKey()]||0)+(x==='next15'?15:-15))
 case 'top':Stage.release();return $('.transport')?.scrollIntoView({block:'center'})
 case 'dismiss':unloadAudio();return showMini()
 case 'speed':{
  const speeds=[.75,1,1.25,1.5,2]
  st.speed=speeds[(speeds.indexOf(st.speed)+1)%speeds.length]
  sound.playbackRate=st.speed;save()
  $('.rate26').textContent=Stage.speedName(st.speed)
  $('.rate26').setAttribute('aria-label','Скорость воспроизведения '+Stage.speedName(st.speed));return
 }
 case 'auto':return settings()
 case 'rate':st.speed=n;sound.playbackRate=n;save();if($('.speed'))$('.speed').textContent=n+'×';return closeAll()
 case 'autoSet':st.continuous=!!n;Host.audioPref(st.continuous);save();$('.auto')?.classList.toggle('active',!!n);if($('.tools [data-go="auto"]'))$('.tools [data-go="auto"]').innerHTML=icon('headphone')+(n?'Главы подряд':'После главы');closeAll();return notice(n?'Главы будут идти подряд':'Пауза после каждой главы')
 case 'pane':return switchPane(arg)
 case 'pick':return selectAnswer(n)
 case 'reveal':return guidedNow()?confirmSkip(false):resolve('shown')
 case 'observe':return resolve('seen')
 case 'hint':$('#hint').hidden=!$('#hint').hidden;$('#hint').scrollIntoView({block:'nearest'});return
 case 'retry':delete st.answers[answerID(mode,idx)];save();return renderPane(true)
 case 'mainImage':mainGallery=activeGallery;activeGallery=entry().pics;return view(n)
 case 'image':return view(n)
 case 'zoom':return zoomPic()
 case 'export':return exportNotes()
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]')
 if(b&&!b.disabled)act(b.dataset.go,b)
 else if(e.target.id==='photoXL')zoomPic()
})
document.addEventListener('input',e=>{
 if(e.target.id==='guess'){st.draft[k()]=e.target.value;save()}
 if(e.target.id==='scrub')seek(+e.target.value)
 if(e.target.id==='searchBox')$('#rows').innerHTML=chapterList(e.target.value)
})
document.addEventListener('submit',e=>{if(e.target.id==='answerForm'){e.preventDefault();answerText($('#guess').value)}})
document.addEventListener('keydown',e=>{if(viewer.open&&['ArrowRight','ArrowLeft'].includes(e.key))view(imageIdx+(e.key==='ArrowRight'?1:-1))})
$('#atlasPane .menuOpen34').innerHTML=icon('menu')
window.addEventListener('resize',syncMenu34)
window.addEventListener('scroll',()=>{
 if(atlas.open)syncMenu34()
 const on=!!(scene==='page'&&mode===currentMode&&current>=0&&$('#root .controls26')?.getBoundingClientRect().bottom<12)
 if(sticky!==on){sticky=on;showMini();updateSound()}
},{passive:true})
window.addEventListener('pagehide',()=>{keepTime();sound.pause();stopWatch()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){keepTime();stopWatch()}
 else if(!covered24&&(atlas.open||waiting())&&followTrip&&watch===null)resumeWatch32()
})
paper.addEventListener('close',()=>{
 if(waiting())near()
 if(returnAfterDiary){returnAfterDiary=false;if(!covered24)Host.go('journal')}
})
window.Guide24={
 open(id,gps,atHome){
  covered24=false
  if(id==='return'){
   if(scene==='home')return go('city:'+st.id)
   if(scene==='page'&&current<0){selectTrack(idx);updateSound()}
   Host.modeTab(atlas.open?'map':'routes');if(currentLeg())showMap(true);else if(atlas.open)showMap()
   return
  }
  if(id==='diary'){
   if(scene==='home'&&Parts.active('city')){guided=true;mode='city';idx=frontier('city')}
   Host.modeTab('journal')
   returnAfterDiary=true;diary()
   return
  }
  returnAfterDiary=false
  closeAll();followTrip=false
  if(id==='city'||id==='brief'){
   guided=id==='city';trip32(guided?'city':'story',gps,atHome)
   resume()
   if(!waiting())Stage.enter(root,'10%')
   return
  }
  if(id==='free'){guided=false;mode='city';go('city:'+st.id);return}
  const deep=id.match(/^(city|trail|story)-(\d+)$/)
  guided=id.startsWith('trail')||id==='end-trail'
  if(deep)trip32(guided?'city':deep[1])
  if(deep&&route(guided?'city':deep[1])[Number(deep[2])-1])return go((guided?'city':deep[1])+':'+(Number(deep[2])-1))
  if(['end-city','end-story','end-trail'].includes(id)){mode=guided?'city':id.slice(4);return go('end')}
  Host.go('routes')
 },
 suspend(){Stage.release();covered24=true;returnAfterDiary=false;stopWatch();closeAll();keepTime()},
 map(){if(!covered24)showMap()},
 chapters35(){if(!covered24)list()},
 play(){play()},
 pause(){sound.pause()},
 stop(){unloadAudio();showMini()},
 style(n,b){dark24=n;large24=b;st.large=b;st.continuous=!Host.quiet;document.documentElement.classList.toggle('less25',Host.less);document.documentElement.classList.toggle('night24',n);document.body.classList.toggle('large',b||st.large);if(map){map.night=n;map.redraw()}}
}
window.tourLoaded=true;$('#pre').hidden=true

})()
