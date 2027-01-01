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
function readingTools(p){
 return `<div class="tools">${btn('focus:'+p.id,'Карта','plain','map')}${ctl('theme',s.night?'sun':'moon',s.night?'Дневной режим':'Вечерний режим')}</div>`
}
function storyView(p){
 const list=scenes(),i=list.findIndex(x=>x.id===p.id),prev=list[i-1],next=list[i+1]
 const recording=LocalClips.src(p)
 return `${placeCover(p,p.name,p.chapter,'chapter-top')}
 ${recording?audioBox(p):''}
 ${target()?.anchor===p.id?btn('task',s.inspect?'К разгадке':'Открыть задание','soft',s.inspect?'check':'openStage'):''}
 ${!recording&&p.excerpt?Stage.narrative(p.excerpt):''}
 <p class="reading-text">${txt(p.history)}</p>
 ${readingTools(p)}${observe(p)}
 ${p.warning?tip(txt(p.warning)):''}
 ${row('place:'+p.id,'pin','Карточка места','Фотографии и места рядом')}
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
function audioBox(o,locked=false){
 const f=LocalClips.src(o),key=o.stopId||o.id,local=LocalClips.record(o)
 if(!f)return locked?'<small>Записи нет.</small>':Stage.narrative(o.excerpt||o.history)
 const title=local?'Моя запись':o.recordingTitle
 const body=local?local.transcript||o.excerpt||o.history:o.recordingText||o.transcript||o.history
 return `<section class="audio deck quest26" data-key="${key}">
  <audio preload="metadata" playsinline src="${escapeHTML(asset(f))}"></audio>
  ${Stage.markup({title,body,locked,n:s.tracks[key]||0,sec:local?0:o.sec,speed:s.speed||1})}</section>`
}
// Replace only the text controls, never the active HTMLAudioElement.
function switchTranscript(deck,template){
 const slot=deck.querySelector('.read26,.locked32')
 slot?.replaceWith(template.querySelector('.read26,.locked32'))
 deck.querySelector('.script26')?.remove()
 const text=template.querySelector('.script26')
 if(text)deck.querySelector('.station26').append(text)
 const msg=deck.querySelector('.audio-error')
 if(msg?.textContent)msg.textContent=text?'Запись недоступна. Можно прочитать текст.':'Запись недоступна. Попробуйте ещё раз.'
}
function bindAudio(){
 for(const el of $$('#panel .deck')){
  const kept=$('#miniAudio .deck')
  if(kept?.dataset.key===el.dataset.key){
   if(!!kept.querySelector('.locked32')!==!!el.querySelector('.locked32'))switchTranscript(kept,el)
   el.replaceWith(kept);continue
  }
  const a=el.querySelector('audio'),btn=el.querySelector('.listen'),key=el.dataset.key
  const range=el.querySelector('input'),err=el.querySelector('.audio-error')
  const sync=()=>{
   const cur=Number.isFinite(a.currentTime)?a.currentTime:0
   if(Number.isFinite(a.duration)&&a.duration>0){
    range.max=a.duration;range.disabled=false
    el.querySelector('.duration').textContent=timecode(Math.round(a.duration))
   }
   range.value=cur
   range.style.setProperty('--pos',(100*cur/(a.duration||1))+'%')
   el.querySelector('.elapsed').textContent=timecode(cur)
   range.setAttribute('aria-valuetext',timecode(cur))
  }
  const button=()=>{
   Stage.dial(btn,a)
   const mirror=$('#miniAudio.mirror33 .play33')
   if(mirror&&panel.contains(a))Stage.dial(mirror,a)
  }
  function position(){
   if(!a.readyState)return
   const v=a.ended?0:Math.floor(a.currentTime)
   if(s.tracks[key]!==v){s.tracks[key]=v;save()}
  }
  a.onerror=()=>{err.textContent=el.querySelector('.locked32')?'Запись недоступна. Проверьте подключение или загрузку.':navigator.onLine?'Запись не загрузилась. Доступна кнопка «Текст».':'Аудио не скачано. Текст доступен.';button()}
  a.onloadedmetadata=()=>{
   if(s.tracks[key]>0&&s.tracks[key]<a.duration-.5)a.currentTime=s.tracks[key]
   a.playbackRate=s.speed||1;sync()
  }
  a.onplay=()=>{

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
  if(a.readyState>=1)a.onloadedmetadata()
  range.oninput=()=>{a.currentTime=+range.value;sync()}
  button()
 }
 syncMini()
}
function playerAction(button,a,id){
 if(a==='play')Desk.stopAudio()
 const el=button.closest('.deck'),audio=el.querySelector('audio')
 if(a==='play'){
  if(audio.error)audio.load()
  if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')el.querySelector('.audio-error').textContent='Не удалось включить запись. Повторите попытку.'})
  else audio.pause()
 }else if(a==='seek'){
  if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.currentTime+Number(id),audio.duration))
  else el.querySelector('.audio-error').textContent='Сначала нажмите «Слушать».'
 }else{
  if(a==='cycle26'){
   const rates=[.75,1,1.25,1.5,2]
   id=rates[(rates.indexOf(s.speed||1)+1)%rates.length]
   button.textContent=Stage.speedName(id)
   button.setAttribute('aria-label','Скорость воспроизведения '+button.textContent)
  }
  s.speed=audio.playbackRate=Number(id);save()
 }
}
// A second set of controls mirrors the existing player. The recording never moves on a correct answer.
function pinRecording32(){
 const deck=panel.querySelector('.deck'),host=$('#miniAudio'),audio=deck?.querySelector('audio')
 if(!audio||host.querySelector('.deck')||!panel.querySelector(':scope > .next32'))return
 const id=deck.dataset.key,o=stepBy(id)
 host.innerHTML=btn('return33',escapeHTML(o.recordingTitle||o.title),'returnTrack','headphone')+
  ctl('player33','play','Слушать','play33')+ctl('pause33','close','Закрыть мини-плеер')
 host.hidden=false;host.classList.add('mirror33');shell.classList.add('with-audio')
 Stage.dial(host.querySelector('.play33'),audio)
}
function unpin33(){
 const host=$('#miniAudio')
 if(!host.classList.contains('mirror33'))return
 host.classList.remove('mirror33');host.hidden=true;host.replaceChildren()
 shell.classList.remove('with-audio')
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
 unpin33()
 for(const el of $$(stop&&stop!=='mini'?'.deck audio':stop==='mini'?'#miniAudio audio':'#panel .deck audio')){
  const deck=el.closest('.deck'),key=deck.dataset.key
  if(el.readyState){s.tracks[key]=el.ended?0:Math.floor(el.currentTime);save()}
  if(!stop&&!el.ended&&(!el.paused||el.currentTime>0)){
   const host=$('#miniAudio')
   if(!host.querySelector('.deck')){host.append(deck);continue}
  }
  el.onended=el.ontimeupdate=el.onpause=el.onerror=el.onplay=el.onloadedmetadata=null
  if(!el.paused)el.pause()
  if(stop||deck.closest('#miniAudio'))deck.remove()
 }
 syncMini()
}
function applyPreferences(){
 Desk.pref()
 document.documentElement.classList.toggle('night',!!s.night)
 document.documentElement.classList.toggle('large-type',!!s.enlarged)
 document.querySelector('meta[name="theme-color"]').content=s.night?'#1a1b30':'#fdf8ee'
 if(map){map.night=s.night;map.redraw()}
}

