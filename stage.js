
const Stage=(()=>{
 const escape=value=>String(value??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]))
 const paragraphs=body=>String(body||'').trim().split(/\n{2,}/).filter(Boolean).map(s=>`<p>${escape(s).replace(/\n/g,'<br>')}</p>`).join('')
 const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
 const quiet=()=>document.documentElement.classList.contains('less25')||matchMedia('(prefers-reduced-motion: reduce)').matches
 const speedName=s=>String(s).replace('.',',')+'×'
 function markup({frame=false,body,n=0,sec=0,speed=1,title='',status='',locked=false}){
  const key=frame?'data-go':'data-act'
  const move=(back)=>`<button ${key}="${frame?(back?'back15':'next15'):'seek:'+(back?'-15':'15')}" class="jump26 ${back?'':'ahead26'}" aria-label="${back?'Назад':'Вперёд'} на 15 секунд">${icon('repeat')}<span>15</span></button>`
  return `<div class="transport station26" role="group" aria-label="Аудиогид${title?' · '+escape(title):''}">
  ${title?`<div class="voiceTitle26">${icon('headphone')}<span>${escape(title)}</span></div>`:''}
  <div class="rail26">
   <span class="elapsed" ${frame?'id="t0"':''}>${clock(n)}</span>
   <input type="range" min="0" max="${sec||1}" step="0.1" value="${n}" style="--pos:${sec?100*n/sec:0}%" aria-label="Позиция в записи" ${frame?'id="scrub"':'disabled'}>
   <span class="duration" ${frame?'id="t1"':''}>${sec?clock(sec):'–:––'}</span>
  </div>
  <div class="controls26">
   <button ${key}="${frame?'speed':'cycle26'}" class="speed rate26" aria-label="Скорость воспроизведения ${speedName(speed)}">${speedName(speed)}</button>
   ${move(true)}
   <button ${key}="play" class="play26 ${frame?'mainPlay':'listen'}" aria-label="Слушать">${icon('play')}</button>
   ${move(false)}
   ${locked?`<span class="locked32" aria-label="Текст откроется у цели">${icon('lock')}<span>5 м</span></span>`:`<button class="read26" aria-expanded="false" aria-label="Текст записи">${icon('book')}<span>Текст</span></button>`}
  </div>
  ${status}
  <div class="audio-error" ${frame?'id="audioIssue"':''} role="status"></div>
  ${locked?'':`<div class="script26 reveal26" inert aria-hidden="true"><div><div class="words26">${paragraphs(body)}</div></div></div>`}
  </div>`
 }
 function approach({frame=false,name,where,stop,quiz=true,warning=''}) {
  const cmd=frame?'data-go':'data-act'
  return `<section class="leg32">
    <div class="legTop32"><span>${escape(stop)}</span><strong class="meters32" role="status"></strong></div>
    <button class="landmark32" ${cmd}="${where}">${icon('pin')}<span>${escape(name)}</span>${icon('info')}</button>
   </section>`
 }
 function onWay({frame=false,quiz=true,warning=''}) {
  const cmd=frame?'data-go':'data-act'
  return `<div class="access32">
   <p>${icon('lock')}<span>${quiz?'Текст и задание откроются':'Текст и фотографии откроются'} в 5 м от цели.</span></p>
   ${warning?`<small>${escape(warning)}</small>`:''}
   <div><button ${cmd}="retryGPS32" hidden>Включить GPS</button><button ${cmd}="manual32">Продолжить без GPS</button></div>
  </div>`
 }
 function narrative(body){
  body=String(body||'').trim()
  const compact=window.innerWidth<366||window.innerHeight<650
  if(body.length<=(compact?136:285))return `<article class="scene26">${paragraphs(body)}</article>`
  // Only fold at a sentence or word boundary. Preserve the paragraph in the expanded view.
  const part=body.slice(0,compact?117:202)
  const cut=Math.max(part.lastIndexOf('\n'),...['. ','! ','? ','… '].map(p=>part.lastIndexOf(p)+1))
  const end=cut>=53?cut:part.lastIndexOf(' ')
  if(end<0||body.length-end<36)return `<article class="scene26">${paragraphs(body)}</article>`
  return `<article class="scene26"><p class="more26">${escape(body.slice(0,end))}<span class="dots26" aria-hidden="true">${cut<53?'…':''}</span><span class="rest26" hidden>${escape(body.slice(end))}</span></p><button class="continue26" aria-expanded="false"><span>Читать полностью</span>${icon('down')}</button></article>`
 }
 const motions=new WeakMap()
 function reveal(section,open){
  const box=section.querySelector('.more26'),rest=box.querySelector('.rest26'),dots=box.querySelector('.dots26')
  const h=box.getBoundingClientRect().height
  motions.get(box)?.cancel()
  rest.hidden=!open;dots.hidden=open
  const n=box.getBoundingClientRect().height
  if(quiet()||!box.animate||h===n)return
  rest.hidden=false;dots.hidden=true
  const move=box.animate([{height:h+'px'},{height:n+'px'}],motion)
  motions.set(box,move)
  move.onfinish=()=>{
   if(motions.get(box)!==move)return
   rest.hidden=!open;dots.hidden=open;motions.delete(box)
  }
 }
 function toggle(b,open){
  const reading=b.matches('.read26'),section=b.closest(reading?'.station26':'.scene26'),body=section.querySelector('.reveal26')
  const h=section.getBoundingClientRect().top
  b.setAttribute('aria-expanded',String(open))
  if(reading){
   body.inert=!open;body.setAttribute('aria-hidden',String(!open));body.classList.toggle('open26',open)
  }else reveal(section,open)
  if(!reading)b.querySelector('span').textContent=open?'Свернуть':'Читать полностью'
  if(!open&&h<0)section.scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'})
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button.read26,button.continue26')
  if(b)toggle(b,b.getAttribute('aria-expanded')!=='true')
 })
 function showText(){
  const b=document.querySelector('.read26')
  if(!b)return
  toggle(b,true)
  b.closest('.station26').scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'})
 }
 const motion={duration:330,easing:'cubic-bezier(.22,.74,.18,1)'}
 function enter(el,from='24%'){
  if(!el||quiet()||!el.animate)return
  el.animate([{transform:'translateY('+from+')',opacity:.36},{transform:'translateY(0)',opacity:1}],motion)
 }
 function fold(el,update){
  const old=el.getBoundingClientRect().height
  update()
  const next=el.getBoundingClientRect().height
  if(quiet()||!old||!next||!el.animate||Math.abs(old-next)<2)return
  el.animate([{height:old+'px',overflow:'hidden'},{height:next+'px',overflow:'hidden'}],motion)
 }
 function dial(b,a){
  b.innerHTML=icon(a.paused?'play':'pause')
  b.setAttribute('aria-label',a.paused?(a.currentTime&&!a.ended?'Продолжить':'Слушать'):'Пауза')
 }
 return {markup,approach,onWay,narrative,enter,fold,quiet,showText,speedName,dial}
})()

