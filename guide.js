/* A chapter of the city guide is independent of the current quest.
   The player is mounted only for media actually supplied by the editor. */
const number2=n=>String(n).padStart(2,'0')
function timecode(n){return Math.floor(n/60)+':'+number2(Math.floor(n%60))}
function scenes(){return places.filter(p=>revealed(p.id)).sort((a,b)=>a.guideOrder-b.guideOrder)}
function panorama(key,cls=''){
 return `<span class="panorama ${key} ${cls}" aria-hidden="true"><i></i></span>`
}
function cover(scene,kicker,title,detail='',cls=''){
 return `<div class="cover ${cls}">${panorama(scene)}<div class="caption">${eyebrow(kicker)}<h1>${title}</h1>${detail}</div></div>`
}
function seal(symbol,won=true){
 return `<span class="medal ${won?'gold':''}"><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46"/><circle r="41" stroke-dasharray="1 3.29" stroke-width="4"/><circle r="35"/><path d="M0 -46 7 -33 0 -29 -7 -33Z M0 46 7 33 0 29 -7 33Z M46 0 33 7 29 0 33 -7Z M-46 0 -33 7 -29 0 -33 -7Z"/></svg>${icon(symbol)}</span>`
}
function guideView(){return guideContents()}
function readChapter(id,replace=false){
 const p=byId[id]
 if(!p||!revealed(p.id))return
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
 return `${placeCover(p,p.name,p.chapter,'chapter-top')}
 ${readingTools(p)}
 ${observe(p)}
 ${target()?.anchor===p.id?btn('task',s.inspect?'К разгадке':'К заданию','soft','flag'):''}
 ${LocalClips.src(p)?audioBox(p,true):'<small class="noaudio">'+icon('book')+'Текст главы · аудиозаписи пока нет</small>'}
 ${original?`<div class="author"><div class="eyebrow">${recording?'Текст записи':'Из «Мурома сквозь века»'}</div><p class="reading-text">${txt(original)}</p>${recording?'':'<small>Авторский фрагмент · '+p.excerptRef+'</small>'}</div>`:''}
 <div class="fact">${eyebrow(LocalClips.src(p)&&!LocalClips.record(p)&&!recording?'Текст записи':'О месте')}<p class="reading-text">${txt(p.history)}</p></div>
 ${p.warning?tip(txt(p.warning)):''}
 ${row('place:'+p.id,'pin','Карточка места','Источники, избранное и места рядом')}
 <div class="nextpage">${prev?ctl('turn:'+prev.id,'back','Предыдущая глава','soft iconbtn'):''}
 ${next?btn('turn:'+next.id,'Далее · '+next.chapter,'primary','forward'):btn('tab:headphone','К оглавлению','primary','book')}</div>`
}
function trophyShelf(){
 const all=steps.filter(t=>t.treasure)
 return `<section class="shelf"><div class="toc"><h3>Находки квеста</h3><span>${all.filter(t=>s.treasures.includes(t.stopId)&&(!running()||s.answers[t.stopId]==='ok')).length} из ${all.length}</span></div>
 <div class="trove">${all.map(t=>{
  const ok=s.treasures.includes(t.stopId)&&(!running()||s.answers[t.stopId]==='ok')
  return `<button ${ok?'data-act="treasure:'+t.stopId+'"':'disabled'} aria-label="${ok?t.treasure.name:'Закрыто, задание '+t.order}">${ok?prizeArt(t):seal('lock',false)}<span>${ok?t.treasure.name:'Задание '+t.order}</span></button>`
 }).join('')}</div><small>За разгадку отмеченного этапа вы получите находку. Пропущенные можно собрать при повторной игре.</small></section>`
}
function treasureView(t){return openTreasure(t)}
function audioBox(o,reader=false){
 const f=LocalClips.src(o),key=o.stopId||o.id,local=LocalClips.record(o)
 const text=o.transcript||o.story||o.history
 const excerpt=o.excerpt?`<blockquote>${txt(o.excerpt)}</blockquote><small>Авторский фрагмент · ${o.excerptRef}</small>`:''
 if(!f)return `<details class="audio"><summary>${icon('book')}<span>${o.excerpt?'Авторский текст':'Текст гида'}<small>Аудиозаписи пока нет</small></span></summary>${excerpt||'<p class="reading-text">'+txt(text)+'</p>'}</details>`
 const speed=[.75,1,1.25,1.5,2].map(n=>btn('speed:'+n,String(n).replace('.',',')+'×','small '+(n===(s.speed||1)?'sel':''))).join('')
 return `<section class="audio deck" data-key="${key}">
 <audio preload="none" src="${escapeHTML(asset(f))}"></audio>
 ${eyebrow(local?'Своя запись':o.recordingTitle||'Аудиогид')}
 <div class="transport"><button data-act="seek:-15" aria-label="Назад на 15 секунд">${icon('repeat')}15</button>${btn('play','Слушать','listen','play')}<button data-act="seek:15" aria-label="Вперёд на 15 секунд">${icon('repeat')}15</button></div>
 <input type="range" min="0" max="1" value="0" step=".1" disabled aria-label="Позиция в записи">
 <div class="timecode"><span class="elapsed">0:00</span><span class="duration">–:––</span></div>
 <div class="speeds" aria-label="Скорость">${speed}</div>
 <div class="audio-error" role="status"></div>
 ${local?.transcript?`<details><summary>Моя расшифровка</summary><p class="reading-text">${txt(local.transcript)}</p></details>`:''}
 ${reader?'':`<details><summary>${local?'Текст главы':'Читать текст'}</summary><p class="reading-text">${txt(text)}</p>${excerpt}</details>`}</section>`
}
function bindAudio(){
 for(const el of $$('#panel .deck')){
  const kept=$('#miniAudio .deck')
  if(kept?.dataset.key===el.dataset.key){el.replaceWith(kept);continue}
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
  a.onplay=()=>{
   Trail.hush()
   if(!el.closest('#miniAudio')&&$('#miniAudio .deck')){
    const prior=$('#miniAudio .deck audio')
    prior.pause();prior.closest('.deck').remove();syncMini()
   }
   for(const audio of $$('audio'))if(audio!==a&&!audio.paused)audio.pause()
   err.textContent='';button()
  }
  a.onpause=()=>{position();button()}
  a.onended=()=>{position();button();if(el.closest('#miniAudio'))releasePlayer('mini')}
  a.ontimeupdate=()=>{sync();if(Math.floor(a.currentTime)%3===0)position()}
  range.oninput=()=>{a.currentTime=+range.value;sync()}
  button()
 }
 syncMini()
}
function playerAction(button,a,id){
 if(a==='play')Desk.stopAudio()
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
function syncMini(){
 const host=$('#miniAudio'),deck=host.querySelector('.deck')
 host.hidden=!deck
 shell.classList.toggle('with-audio',!!deck)
 if(!deck){host.replaceChildren();return}
 const id=deck.dataset.key,o=byId[id]||stepBy(id)
 if(!host.querySelector('.returnTrack')){
  host.insertAdjacentHTML('afterbegin',btn('audioShow:'+id,escapeHTML(o.recordingTitle||o.chapter||o.title),'returnTrack','headphone'))
  host.insertAdjacentHTML('beforeend',ctl('audioClose','close','Остановить и закрыть запись'))
 }
}
function showPlaying(id){
 if(byId[id])return readChapter(id)
 if(target()?.stopId===id)return openTask()
 if(s.answers[id])return openPanel('result:'+id)
 return openPanel('recordings:'+id)
}
function releasePlayer(stop=false){
 for(const el of $$(stop&&stop!=='mini'?'.deck audio':stop==='mini'?'#miniAudio audio':'#panel .deck audio')){
  const deck=el.closest('.deck'),key=deck.dataset.key
  if(el.readyState){s.tracks[key]=el.ended?0:Math.floor(el.currentTime);save()}
  if(!stop&&!el.ended&&(!el.paused||el.currentTime>0)){
   const host=$('#miniAudio')
   if(!host.querySelector('.deck')){host.append(deck);continue}
  }
  el.onended=el.ontimeupdate=el.onpause=el.onerror=el.onplay=el.onloadedmetadata=null
  if(!el.paused)el.pause()
  if(deck.closest('#miniAudio'))deck.remove()
 }
 syncMini()
}
function applyPreferences(){
 Desk.pref()
 document.documentElement.classList.toggle('night',!!s.night)
 document.documentElement.classList.toggle('large-type',!!s.enlarged)
 document.querySelector('meta[name="theme-color"]').content=s.night?'#1a1b30':'#fdf8ee'
 $('#theme').innerHTML=icon(s.night?'sun':'moon')
 $('#theme').setAttribute('aria-label',s.night?'Дневной режим':'Вечерний режим')
 if(map){map.night=s.night;map.redraw()}
}

