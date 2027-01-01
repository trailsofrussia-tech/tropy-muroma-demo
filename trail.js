/* Shared quest map and souvenir. Only public anchors, never the visitor's positions. */
const Trail=(()=>{
 const unique=list=>[...new Map(list.filter(Boolean).map(p=>[p.id,p])).values()]
 function points(history,goal){
  const stops=unique([...history,goal])
  return stops.map((p,i)=>({...p,state:goal?.id===p.id?'now':'visited',ordinal:i+1}))
       .sort((a,b)=>Number(b.state==='now')-Number(a.state==='now'))
 }
 function signal(){if(!(document.documentElement.classList.contains('less25')||matchMedia('(prefers-reduced-motion: reduce)').matches))try{navigator.vibrate?.(24)}catch{}}
 function symbol(p){
  const v={park:0,hill:1,gallery:2,square:3,couple:4,slope:5,spring:6,emb:7,ermak:14,ilya:15,zv:12,exhibit:2}
  const i=v[p.id],n=({bank:5,ann:4,nikola:7,asc:7,merchant:2,troits:4,kosma:7,smol:7,spas:4})[p.id]
  if(i!=null||n!=null){
   const size=i!=null?4:3,j=i??n
   return `<span class="sketch" style="background-image:url('${i!=null?'symbols':'stories'}.webp');background-position:${j%size*100/(size-1)}% ${Math.floor(j/size)*100/(size-1)}%;background-size:${size*100}% ${size*100}%"></span>`
  }
  return p.photo?`<img class="sketch" alt="" src="${p.photo}">`:icon(({loaf:'bread',kalach:'bread',tower:'clock',avenue:'tree',gate:'tree',prison:'gallery',victory:'star',school:'book'})[p.id]||'pin')
 }
 function pin(p,large,n,show){
  const now=p.state==='now'
  return (now?`<span class="medallion">${symbol(p)}</span><span class="endDot"></span>`:`<span class="pastDot">${icon('check')}</span>`)
  +(n>1?'<span class="joined">+'+(n-1)+'</span>':'')
  +(now&&show?'<span class="pintext">'+p.short+'</span>':'')
 }
 function line(g,history,z=1,dark=false){
  if(history.length<2)return
  g.save();g.lineCap='round';g.lineJoin='round'
  g.beginPath()
  history.forEach((p,i)=>{const [x,y]=Core.project(p);i?g.lineTo(x,y):g.moveTo(x,y)})
  g.setLineDash([2/z,7/z]);g.lineWidth=5/z;g.strokeStyle=dark?'#302d46b8':'#fff9e8d9';g.stroke()
  g.lineWidth=2.3/z;g.strokeStyle=dark?'#ffcd72':'#64528c';g.stroke();g.restore()
 }
 // Fit the collected stops only. Independent of GPS and of the hidden itinerary.
 function fit(m,history){
  if(!m||!history.length)return
  if(history.length===1){m.frameGoal(history[0]);return}
  const pts=history.map(Core.project)
  const bounds=[0,1].map(i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))])
  const [[l,r],[t,b]]=bounds
  m.overview=false;m.trackingGoal=null;m.rotation=0;m.oriented=false;m.track=false
  m.scale=Math.min(1.7,Math.max(62,m.w-160)/Math.max(1,r-l),Math.max(44,m.h-180)/Math.max(1,b-t))
  m.center=[(l+r)/2+18/m.scale,(t+b)/2-27/m.scale];m.redraw()
 }
 async function souvenir(base,history,title,subtitle,person=''){
  await document.fonts.ready
  const cv=document.createElement('canvas'),g=cv.getContext('2d')
  cv.width=1080;cv.height=1480
  g.fillStyle='#201c37';g.fillRect(0,0,1080,1480)
  g.strokeStyle='#e7b763';g.lineWidth=2;g.strokeRect(26,26,1028,1428)
  const print=(s,y,size,color='#ffeed6',face='Kurale',limit=920)=>{
   g.textAlign='center';g.fillStyle=color
   do{g.font=size--+'px '+face}while(size>18&&g.measureText(s).width>limit)
   g.fillText(s,540,y,limit)
  }
  print('Т Р О П Ы    М У Р О М А',111,34,'#f8c46f','Manrope')
  print(title,217,80)
  const xy=history.map(Core.project),xs=xy.map(a=>a[0]),ys=xy.map(a=>a[1])
  const center=arr=>(Math.min(...arr)+Math.max(...arr))/2
  const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys)
  const z=Math.min(2.4,810/Math.max(1,dx),740/Math.max(1,dy))
  const ox=540-center(xs)*z,oy=706-center(ys)*z
  g.save();g.beginPath();g.rect(64,274,952,864);g.clip()
  g.fillStyle='#f6e8cb';g.fillRect(64,274,952,864)
  g.save();g.translate(ox,oy);g.scale(z,z)
  for(const [k,c,w] of [['green','#bdc99c'],['square','#f1d4ae'],['water','#a9caca'],['river','#98c2cc'],['stream','#9cbec3',4],['lane','#fff5d8',5],['road','#fff9ec',11],['main','#fff9ec',15],['walk','#fffae5',3],['house','#dbbb94'],['shrine','#c48358']]){
   const p=new Path2D(base.layers[k]);if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke(p)}else{g.fillStyle=c;g.fill(p)}
  }
  g.restore()
  g.save();g.translate(ox,oy);g.scale(z,z);line(g,history,z/2);g.restore()
  const spots=[]
  unique(history).forEach((p,i,all)=>{
   const [u,v]=Core.project(p),x=ox+z*u,y=oy+z*v
   let a=x,b=y
   const gap=all.length>15?34:43
   for(let j=0;j<110&&spots.some(([e,f])=>Math.hypot(e-a,f-b)<gap);j++){
    const r=6*Math.sqrt(j+1)*1.6;a=Math.min(985,Math.max(95,x+r*Math.cos(j*2.39)));b=Math.min(1095,Math.max(310,y+r*Math.sin(j*2.39)))
   }
   spots.push([a,b])
   g.strokeStyle='#423872';g.lineWidth=2.2;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
   g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fillStyle='#4b3b71';g.fill()
   g.beginPath();g.arc(a,b,gap*.46,0,Math.PI*2);g.strokeStyle='#fff5e0';g.lineWidth=3
   g.fillStyle=i===0||i===all.length-1?'#995018':'#4c468a';g.fill();g.stroke()
   g.fillStyle='white';g.font='800 '+(gap>40?21:17)+'px Manrope';g.fillText(i+1,a,b+(gap>40?7:6))
  })
  g.fillStyle='#fffbefee';g.fillRect(64,1099,952,39)
  print('Схема открытий   ·   Карта © OpenStreetMap contributors   ·   ODbL',1126,21,'#55483b','Manrope')
  g.restore()
  print(person.trim()||'Моя прогулка по Мурому',1241,65)
  print(subtitle,1320,34,'#ffd289','Manrope')
  print('◆    '+history[0].short+'    →    '+history.at(-1).short+'    ◆',1402,27,'#f5e8d1','Manrope')
  return cv.toDataURL('image/png')
 }
 let voiceToken=0,reading=''
 function hush(){
  if(!reading)return
  ++voiceToken;reading=''
  window.speechSynthesis?.cancel()
  document.querySelectorAll('[data-narrate]').forEach(x=>{x.innerHTML=icon('play')+'Продолжить чтение'})
 }
 function readButton(id){
  if(!('speechSynthesis' in window&&'SpeechSynthesisUtterance' in window))return ''
  return `<button type="button" class="listenText" data-narrate="${id}">${icon('headphone')}Прочитать вслух</button>`
 }
 function bindRead(id,text,state,save,notify){
  const button=document.querySelector('[data-narrate="'+id+'"]')
  if(!button)return
  const synth=window.speechSynthesis
  const choose=()=>synth.getVoices().find(v=>v.localService&&/^ru\b/i.test(v.lang))
  choose()
  const pieces=text.match(/[^.?!…\n]{1,190}(?:[.?!…»]+|\s|$)/g)||[text]
  state.said??={}
  if(state.said[id])button.innerHTML=icon('play')+'Продолжить чтение'
  button.onclick=()=>{
   if(reading)return hush()
   const voice=choose()
   if(!voice){notify('Не найден русский голос на устройстве. Текст можно прочитать на экране.');return}
   for(const audio of document.querySelectorAll('audio'))audio.pause()
   const ticket=++voiceToken;reading=id
   function play(i){
    if(voiceToken!==ticket)return
    if(i>=pieces.length){delete state.said[id];save();reading='';button.innerHTML=icon('repeat')+'Прочитать ещё раз';return}
    const part=new SpeechSynthesisUtterance(pieces[i].trim());part.lang=voice.lang;part.voice=voice;part.rate=1
    state.said[id]=i;save()
    part.onend=()=>play(i+1)
    part.onerror=()=>{if(ticket===voiceToken){hush();notify('Устройству не удалось прочитать фрагмент.')}}
    button.innerHTML=icon('pause')+'Пауза · голос устройства'
    synth.speak(part)
   }
   play(state.said[id]||0)
  }
 }
 window.addEventListener('pagehide',hush)

 return {readButton,bindRead,hush,points,unique,pin,line,fit,signal,souvenir}
})()

