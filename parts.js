
'use strict'
// Shared by the first screen (before TOUR loads), the route planner and the player.
// Chapter intervals are zero based, end exclusive. The full tour keeps its own cursor.
// Small enough to restore the title screen without loading map or quest content.
const StorySlots=(()=>{
 const sizes={note:19,forge:18,caravan:21,signal:10}
 const ids=Object.keys(sizes)
 const read=(record,id)=>id===(record.routeId||'note')?record:record.paused?.[id]
 return {sizes,ids,extra:ids.slice(1),is:id=>ids.includes(id),read}
})()
const Parts=(()=>{
 const key='tropy.parts28'
 const total=35
 const legs=[0,133,133,132,103,0,286,102,252,196,52,52,75,228,129,181,0,110,121,178,68,247,557,170,528,0,838,0,555,0,129,64,0,338,184]
 const fmt=t=>t>=60?Math.floor(t/60)+' ч'+(t%60?' '+t%60+' мин':''):t+' мин'
 const range=(from,to)=>from+1===to?'Глава '+to:'Главы '+(from+1)+'–'+to
 const valid=x=>x&&['city','listen'].includes(x.id)&&Number.isInteger(x.from)&&Number.isInteger(x.to)&&x.from>=0&&x.to>x.from&&x.to<=total
 const load=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 let parts=load()
 if(!parts){
  parts={}
  try{
   const x=JSON.parse(localStorage.getItem('tropy.span25'))
   if(valid(x))parts[x.id]={...x,status:'active',estimate:x.id==='city'&&!x.from&&x.to===6?30:0}
  }catch{}
 }
 function get(id){
  const x=parts[id]
  if(!valid(x)||x.id!==id)return null
  // Older saves recorded the bounds only. Load the duration once chapter data is available.
  if(!x.estimate&&typeof TOUR!=='undefined'){
   const {estimate,walking}=measure(id,x.from,x.to)
   Object.assign(x,{estimate,walking})
  }
  return x
 }
 function put(id,x){
  parts={...load()||parts,[id]:x}
  try{localStorage.setItem(key,JSON.stringify(parts))}catch{}
 }
 function start(p){
  if(!['city','listen'].includes(p.id))return
  const {id,from,to,estimate,limit,walking}=p
  put(id,p.short?{id,from,to,estimate,limit,walking,status:'active'}:null)
 }
 function status(id,status){
  const x=get(id)
  if(x)put(id,{...x,status})
 }
 const active=id=>get(id)?.status==='active'?get(id):null
 const inPart=(x,i)=>!!x&&i>=x.from&&i<x.to
 function index(id,data){
  return id==='listen'?Number(data.id)||0:Math.min(total-1,Math.floor((data.road?.city||0)/2))
 }
 const primary=(x,i)=>(x.id==='city'?'Остановка ':'Глава ')+(i-x.from+1)+' из '+(x.to-x.from)
 const subtitle=(x,i)=>'Глава '+(i+1)+' из '+total+' полной экскурсии'
 const description=x=>!x.estimate?'ваша подборка':x.id==='city'?'ваш '+x.estimate+'-минутный квест-маршрут':'ваша '+x.estimate+'-минутная подборка'
 const resumeLabel=id=>(StorySlots.is(id)||id==='brief')?'Продолжить квест':'Продолжить квест-маршрут'
 function progress(id,data){
  const x=get(id)
  if(!x)return ''
  if(x.status==='closed')return ''
  const i=index(id,data)
  if(x.status==='choice')return range(x.from,x.to)+' · часть пройдена'
  if(!inPart(x,i))return ''
  return primary(x,i)+' · '+range(x.from,x.to).toLowerCase()+(x.estimate?' · ≈ '+fmt(x.estimate):'')
 }
 // The route planner and the countdown use the same walks and one minute per question.
 function measure(id,from,to=total,limit=Infinity){
  const home=id==='listen'
  let seconds=0,walking=0,end=from
  for(let i=from;i<to;i++){
   const d=TOUR.city[i],walk=home||i===from?0:legs[i]
   const add=d.sec+walk*.90+(!home&&d.quiz?60:0)
   if(i>from&&seconds+add>limit*60)break
   seconds+=add;walking+=walk;end++
  }
  let estimate=home?Math.ceil(seconds/60):Math.ceil(seconds/300)*5
  if(!home&&!from&&end===total)estimate=210
  return {seconds,walking,to:end,estimate}
 }
 function remaining(id,i,data,sec,waiting=false){
  const x=active(id),part=inPart(x,i)?x:null
  const {seconds,estimate}=measure(id,part?.from||0,part?.to||total)
  let rest=measure(id,i,part?.to||total).seconds
  const location=id==='city'
  const answered=data.answers?.['trail-'+i]
  if(location&&answered&&TOUR.city[i].quiz)rest-=60
  if(location&&waiting&&i>(part?.from||0))rest+=legs[i]*.90
  const elapsed=sec??(data.read?.['city-'+i]&&!data.pos?.[i]?TOUR.city[i].sec:data.pos?.[i]||0)
  const minutes=Math.max(0,Math.ceil((rest-elapsed)*estimate/seconds))
  return minutes?'Осталось ≈ '+fmt(minutes):'Время подвести итоги'
 }
 return {get,active,put,start,status,inPart,index,primary,subtitle,description,progress,resumeLabel,remaining,measure,fmt,range,total}
})()

