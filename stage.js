
const Stage=(()=>{
 const escape=value=>String(value??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]))
 const paragraphs=body=>String(body||'').trim().split(/\n{2,}/).filter(Boolean).map(s=>`<p>${escape(s).replace(/\n/g,'<br>')}</p>`).join('')
 const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
 const quiet=()=>document.documentElement.classList.contains('less25')||matchMedia('(prefers-reduced-motion: reduce)').matches
 const mapLabel='<span><span class="long33">Открыть карту</span><span class="short33">Карта</span></span>'
 const menuButton=frame=>`<button class="round menuOpen34" ${frame?'data-go="settings34"':'data-act="settings" aria-controls="menu34"'} aria-label="Меню и настройки" aria-haspopup="dialog">${icon('menu')}</button>`
 const signature=frame=>`<button class="signature33" ${frame?'data-go="title29"':'data-act="home"'} aria-label="Тропы Мурома · На главную"><span class="crest33" aria-hidden="true"></span><span class="word33" aria-hidden="true"></span></button>`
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
  return `<article class="scene26">${paragraphs(body)}</article>`
 }
 function toggle(b,open){
  const section=b.closest('.station26'),body=section.querySelector('.reveal26')
  b.setAttribute('aria-expanded',String(open))
  body.inert=!open;body.setAttribute('aria-hidden',String(!open));body.classList.toggle('open26',open)
  if(!open&&section.getBoundingClientRect().top<0)section.scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'})
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button.read26')
  if(b)toggle(b,b.getAttribute('aria-expanded')!=='true')
 })
 // Both players use the same answer block and the same one-second reading pause.
 function solution(heading,answer,description,extras=''){
  return `<section class="answer solved33" tabindex="-1" aria-label="${escape(heading)}"><h3>${icon('check')}${escape(heading)}</h3>${answer?`<strong>${escape(answer)}</strong>`:''}${paragraphs(description)}${extras}</section>`
 }
 let cancel=null
 function release(){cancel?.()}
 function focusSolution(node,animate=true){
  release()
  if(!node||!node.isConnected)return
  const body=node.closest('.scroll28'),scroller=body||document.scrollingElement
  const base=scroller.scrollTop
  const duration=animate&&!quiet()?315:0
  let frame=0,timer=0,measure=null
  cancel=()=>{
   measure?.disconnect()
   clearTimeout(timer);cancelAnimationFrame(frame)
   scroller.classList.remove('holding33');node.classList.remove('arriving33','reading33')
   cancel=null
  }
  if(animate){
   scroller.classList.add('holding33')
   node.classList.add('arriving33')
  }
  node.focus({preventScroll:true})
  const start=performance.now()
  const position=now=>{
   if(!node.isConnected||!node.getClientRects().length)return release()
   const target=node.getBoundingClientRect()
   const top=body?body.getBoundingClientRect().top:0
   const h=body?body.clientHeight:window.innerHeight-top-155
   const room=h-target.height
   const prompt=node.parentElement.querySelector('.prompt29')
   const context=prompt?target.top-prompt.getBoundingClientRect().top+12:0
   const gap=context>0&&context<Math.min(153,room-14)?context:Math.min(65,Math.max(9,room/3))
   const dest=scroller.scrollTop+target.top-top-gap
   const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
   scroller.scrollTop=base+(dest-base)*(1-(1-t)**3)
   if(t<1)frame=requestAnimationFrame(position)
   else if(animate&&!timer){
    // Keep the solution in place while the sheet, fonts or images finish resizing.
    if(window.ResizeObserver){
     measure=new ResizeObserver(()=>{if(timer&&node.isConnected)position(performance.now())})
     measure.observe(node.parentElement)
     if(body)measure.observe(body)
    }
    node.classList.add('reading33')
    timer=setTimeout(()=>{node.classList.remove('reading33');release()},1000)
   }else if(!animate)release()
  }
  frame=requestAnimationFrame(position)
 }
 window.addEventListener('pagehide',release)
 function showText(){
  const b=document.querySelector('.read26')
  if(!b)return
  toggle(b,true)
  b.closest('.station26').scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'})
 }
 const motion={duration:740,easing:'cubic-bezier(.23,.08,.23,1)'}
 function enter(el,from='24%'){
  if(!el||quiet()||!el.animate)return
  el.animate([{transform:'translateY('+from+')',opacity:.36},{transform:'translateY(-4px)',opacity:1,offset:.85},{transform:'translateY(0)',opacity:1}],motion)
 }
 const folding=new WeakMap()
 function fold(el,update){
  const old=el.getBoundingClientRect().height
  folding.get(el)?.cancel();update()
  const next=el.getBoundingClientRect().height
  if(quiet()||!old||!next||!el.animate||Math.abs(old-next)<2)return
  const settle=next+Math.sign(next-old)*Math.min(5,Math.abs(next-old)*.025)
  const a=el.animate([{height:old+'px',overflow:'hidden'},{height:settle+'px',overflow:'hidden',offset:.86},{height:next+'px',overflow:'hidden'}],motion)
  folding.set(el,a);a.onfinish=()=>{if(folding.get(el)===a)folding.delete(el)}
 }
 // Native disclosure semantics are retained; only the measured height is animated.
 const disclosures=new WeakMap()
 document.addEventListener('click',e=>{
  const summary=e.target.closest('summary')
  if(!summary||e.target.closest('a,button,input,select,textarea')||quiet())return
  const el=summary.parentElement
  if(el.tagName!=='DETAILS'||!el.animate)return
  e.preventDefault()
  const old=el.getBoundingClientRect().height,prev=disclosures.get(el)
  const open=prev?!prev.open:!el.open
  prev?.animation.cancel()
  el.open=open
  const next=el.getBoundingClientRect().height
  if(!open)el.open=true
  if(Math.abs(old-next)<2){el.open=open;disclosures.delete(el);return}
  const settle=open?next+Math.min(4,Math.abs(next-old)*.02):next
  const animation=el.animate([{height:old+'px',overflow:'hidden'},{height:settle+'px',overflow:'hidden',offset:.86},{height:next+'px',overflow:'hidden'}],{duration:open?700:580,easing:'cubic-bezier(.24,.08,.24,1)'})
  disclosures.set(el,{animation,open})
  animation.onfinish=()=>{if(disclosures.get(el)?.animation===animation){el.open=open;disclosures.delete(el)}}
 })

 function dial(b,a){
  b.innerHTML=icon(a.paused?'play':'pause')
  b.setAttribute('aria-label',a.paused?(a.currentTime&&!a.ended?'Продолжить':'Слушать'):'Пауза')
 }
 return {mapLabel,menuButton,signature,solution,focusSolution,release,markup,approach,onWay,narrative,enter,fold,quiet,showText,speedName,dial}
})()

