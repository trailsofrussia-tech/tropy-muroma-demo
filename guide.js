/* A chapter of the city guide is independent of the current quest.
   The player is mounted only for media actually supplied by the editor. */
const number2=n=>String(n).padStart(2,'0')
function timecode(n){return Math.floor(n/60)+':'+number2(Math.floor(n%60))}
function scenes(){return [...places].sort((a,b)=>a.guideOrder-b.guideOrder)}
function panorama(key,cls=''){
 return `<span class="panorama ${key} ${cls}" aria-hidden="true"><i></i></span>`
}
function cover(scene,kicker,title,detail='',cls=''){
 return `<div class="cover ${cls}">${panorama(scene)}<div class="caption">${eyebrow(kicker)}<h1>${title}</h1>${detail}</div></div>`
}
function seal(symbol,won=true){
 return `<span class="medal ${won?'gold':''}"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46"/><circle r="41" stroke-dasharray="1 3.29" stroke-width="4"/><circle r="35"/><path d="M0 -46 7 -33 0 -29 -7 -33Z M0 46 7 33 0 29 -7 33Z M46 0 33 7 29 0 33 -7Z M-46 0 -33 7 -29 0 -33 -7Z"/></svg>${icon(symbol)}</span>`
}
function guideView(){
 const last=byId[s.last]||scenes()[0],total=places.length
 return `${cover(last.scene,s.last?'Продолжить чтение':'Городские истории',last.chapter,'<span>'+last.name+'</span>','featured')}
 ${btn('read:'+last.id,(s.last?'Продолжить':'Читать с начала')+' · '+number2(last.guideOrder),'primary','book')}
 <div class="toc"><h3>Все главы</h3><span>Открыто ${s.chapters.length} из ${total}</span></div>
 <small>${places.some(p=>LocalClips.src(p))?'Наушниками отмечены главы с записью.':'Пока доступны тексты. Оригинальные записи ещё не добавлены.'}</small>
 <div class="guide-list">${scenes().map(p=>`<button class="chapter" data-act="read:${p.id}"><span class="folio">${number2(p.guideOrder)}</span><span>${p.chapter}<small>${p.name}</small></span>${icon(LocalClips.src(p)?'headphone':s.chapters.includes(p.id)?'check':'more')}</button>`).join('')}</div>`
}
function readChapter(id,replace=false){
 const p=byId[id]
 if(!p)return
 if(!s.chapters.includes(id))s.chapters.push(id)
 s.last=id;remember(id);save();drawMap()
 openPanel('reader:'+id,replace)
}
function typeSwitch(){
 return `<button data-act="size" class="adjust" aria-pressed="${!!s.enlarged}" aria-label="Крупный текст">Аа</button>`
}
function readingTools(p){
 return `<div class="tools">${btn('focus:'+p.id,'Карта','plain','map')}${btn('note:'+p.id,'Заметка','plain','note')}${typeSwitch()}${ctl('theme',s.night?'sun':'moon',s.night?'Дневной режим':'Вечерний режим')}</div>`
}
function storyView(p){
 const list=scenes(),i=list.findIndex(x=>x.id===p.id),prev=list[i-1],next=list[i+1]
 const recording=!LocalClips.record(p)&&LocalClips.src(p)&&p.transcript&&p.transcript!==p.history
 const original=recording?p.transcript:p.excerpt
 return `${cover(p.scene,p.name,p.chapter,'','chapter-top')}
 ${readingTools(p)}
 ${LocalClips.src(p)?audioBox(p,true):'<small class="noaudio">'+icon('book')+'Текст главы · аудиозаписи пока нет</small>'}
 ${original?`<div class="author"><div class="eyebrow">${recording?'Текст записи':'Из «Мурома сквозь века»'}</div><p class="reading-text">${txt(original)}</p>${recording?'':'<small>Авторский фрагмент · '+p.excerptRef+'</small>'}</div>`:''}
 <div class="fact">${eyebrow(LocalClips.src(p)&&!LocalClips.record(p)&&!recording?'Текст записи':'О месте')}<p class="reading-text">${txt(p.history)}</p></div>
 <div class="observation">${icon('compass')}<div><b>На прогулке</b><p>${txt(p.observe)}</p></div></div>
 ${p.warning?tip(txt(p.warning)):''}
 ${row('place:'+p.id,'pin','Карточка места','Источники, избранное и места рядом')}
 <div class="nextpage">${prev?ctl('turn:'+prev.id,'back','Предыдущая глава','soft iconbtn'):''}
 ${next?btn('turn:'+next.id,'Далее · '+next.chapter,'primary','forward'):btn('tab:headphone','К оглавлению','primary','book')}</div>`
}
function trophyShelf(){
 const all=steps.filter(t=>t.treasure)
 return `<section class="shelf"><div class="toc"><h3>Находки квеста</h3><span>${s.treasures.length} из ${all.length}</span></div>
 <div class="trove">${all.map(t=>{
  const ok=s.treasures.includes(t.stopId)
  return `<button ${ok?'data-act="treasure:'+t.stopId+'"':'disabled'} aria-label="${ok?t.treasure.name:'Закрыто, этап '+t.order}">${seal(ok?t.treasure.symbol:'lock',ok)}<span>${ok?t.treasure.name:'Этап '+t.order}</span></button>`
 }).join('')}</div><small>За разгадку отмеченного этапа вы получите находку. Пропущенные можно собрать при повторной игре.</small></section>`
}
function treasureView(t){
 return `<div class="prize">${seal(t.treasure.symbol)}${eyebrow('Этап '+t.order+' · '+byId[t.anchor].short)}<h1>${t.treasure.name}</h1></div>
 <p class="reading-text">${txt(t.solution)}</p>${t.image?`<figure><img src="${asset(t.image)}" alt="${escapeHTML(t.alt)}"></figure>`:''}
 ${t.clue?`<blockquote>${txt(t.clue)}</blockquote>`:''}${sources(t)}
 ${row('place:'+t.anchor,'pin',byId[t.anchor].name)}${btn('back','Назад','plain','back')}`
}
function audioBox(o,reader=false){
 const f=LocalClips.src(o),key=o.stopId||o.id,local=LocalClips.record(o)
 const text=o.transcript||o.story||o.history
 const excerpt=o.excerpt?`<blockquote>${txt(o.excerpt)}</blockquote><small>Авторский фрагмент · ${o.excerptRef}</small>`:''
 if(!f)return `<details class="audio"><summary>${icon('book')}<span>${o.excerpt?'Авторский текст':'Текст гида'}<small>Аудиозаписи пока нет</small></span></summary>${excerpt||'<p class="reading-text">'+txt(text)+'</p>'}</details>`
 const speed=[.75,1,1.25,1.5,2].map(n=>btn('speed:'+n,String(n).replace('.',',')+'×','small '+(n===(s.speed||1)?'sel':''))).join('')
 return `<section class="audio deck" data-key="${key}">
 <audio preload="none" src="${escapeHTML(asset(f))}"></audio>
 ${eyebrow(local?'Своя запись':'Аудиогид')}
 <div class="transport"><button data-act="seek:-15" aria-label="Назад на 15 секунд">${icon('repeat')}15</button>${btn('play','Слушать','listen','play')}<button data-act="seek:15" aria-label="Вперёд на 15 секунд">${icon('repeat')}15</button></div>
 <input type="range" min="0" max="1" value="0" step=".1" disabled aria-label="Позиция в записи">
 <div class="timecode"><span class="elapsed">0:00</span><span class="duration">–:––</span></div>
 <div class="speeds" aria-label="Скорость">${speed}</div>
 <div class="audio-error" role="status"></div>
 ${local?.transcript?`<details><summary>Моя расшифровка</summary><p class="reading-text">${txt(local.transcript)}</p></details>`:''}
 ${reader?'':`<details><summary>${local?'Текст главы':'Читать текст'}</summary><p class="reading-text">${txt(text)}</p>${excerpt}</details>`}</section>`
}
function bindAudio(){
 for(const el of $$('.deck')){
  const a=el.querySelector('audio'),btn=el.querySelector('.listen'),key=el.dataset.key
  const range=el.querySelector('input'),err=el.querySelector('.audio-error')
  const sync=()=>{
   const cur=Number.isFinite(a.currentTime)?a.currentTime:0
   if(Number.isFinite(a.duration)&&a.duration>0){
    range.max=a.duration;range.disabled=false
    el.querySelector('.duration').textContent=timecode(a.duration)
   }
   range.value=cur
   el.querySelector('.elapsed').textContent=timecode(cur)
   range.setAttribute('aria-valuetext',timecode(cur))
  }
  const button=()=>{btn.innerHTML=a.paused?icon('play')+(a.currentTime>0&&!a.ended||!a.readyState&&s.tracks[key]?'Продолжить':'Слушать'):icon('pause')+'Пауза'}
  function position(){
   if(!a.readyState)return
   const v=a.ended?0:Math.floor(a.currentTime)
   if(s.tracks[key]!==v){s.tracks[key]=v;save()}
  }
  a.onerror=()=>{err.textContent='Запись не загрузилась. Текст доступен ниже.';button()}
  a.onloadedmetadata=()=>{
   if(s.tracks[key]>0&&s.tracks[key]<a.duration)a.currentTime=s.tracks[key]
   a.playbackRate=s.speed||1;sync()
  }
  a.onplay=()=>{err.textContent='';button()}
  a.onpause=a.onended=()=>{position();button()}
  a.ontimeupdate=()=>{sync();if(Math.floor(a.currentTime)%3===0)position()}
  range.oninput=()=>{a.currentTime=+range.value;sync()}
  button()
 }
}
function playerAction(button,a,id){
 const el=button.closest('.deck'),audio=el.querySelector('audio')
 if(a==='play'){
  if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')el.querySelector('.audio-error').textContent='Не удалось начать воспроизведение. Читайте текст главы.'})
  else audio.pause()
 }else if(a==='seek'){
  if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.currentTime+Number(id),audio.duration))
  else el.querySelector('.audio-error').textContent='Сначала нажмите «Слушать».'
 }else{
  s.speed=audio.playbackRate=Number(id);save()
  el.querySelectorAll('.speeds button').forEach(b=>b.classList.toggle('sel',b===button))
 }
}
function releasePlayer(){
 for(const el of $$('.deck audio')){
  const key=el.parentNode.dataset.key
  if(el.readyState){s.tracks[key]=el.ended?0:Math.floor(el.currentTime);save()}
  el.onended=el.ontimeupdate=el.onpause=el.onerror=el.onplay=el.onloadedmetadata=null
  if(!el.paused)el.pause()
 }
}
function applyPreferences(){
 document.documentElement.classList.toggle('night',!!s.night)
 document.documentElement.classList.toggle('large-type',!!s.enlarged)
 document.querySelector('meta[name="theme-color"]').content=s.night?'#1a1b30':'#fdf8ee'
 $('#theme').innerHTML=icon(s.night?'sun':'moon')
 $('#theme').setAttribute('aria-label',s.night?'Дневной режим':'Вечерний режим')
 if(map){map.night=s.night;map.redraw()}
}

