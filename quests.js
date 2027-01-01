
'use strict'
// The current quest keeps the shape of the 2.9 save. Only quest-specific fields
// move between slots. Places, bookmarks, notes, player positions and settings
// remain shared. Opening a catalogue card never changes the active slot.
const Quests=(()=>{
 const lists={}
 const own=['started','answers','hints','drafts','badge','finished','inspect','treasures','view','said','gps32','allowed32','home32']
 const snapshot=record=>Object.fromEntries(own.map(k=>[k,record[k]]))
 const current=()=>s.routeId||'note'
 const state=id=>StorySlots.read(s,id)||{}
 const list=id=>lists[id]||[]
 function next(id){
  const run=state(id)
  return list(id).find(q=>q.stopId===run.inspect)||list(id).find(q=>!run.answers?.[q.stopId])
 }
 const title=()=>Prep.titles[current()]
 const award=()=>routeBy(current()).award||'Знаток летописей'
 const caption=id=>plural(new Set(list(id).map(q=>q.anchor)).size,['ориентир','ориентира','ориентиров'])
 const amount=id=>plural(list(id).length,['задание','задания','заданий'])
 const ofTotal=id=>plural(list(id).length,['задания','заданий','заданий'])
 const captionNow=()=>current()==='note'?'11 остановок':caption(current())
 function select(id){
  if(!StorySlots.is(id))return
  if(demo)exitDemo(true)
  if(current()===id)return
  releasePlayer(true);stopGPS();Desk.end();dismiss();seen.clear()
  const paused={...s.paused,[current()]:snapshot(s)}
  const other=paused[id]||snapshot(Core.fresh())
  delete paused[id]
  Object.assign(s,snapshot(other),{routeId:id,paused,active:false})
  steps=list(id);selected='';mini=false;walkMode=false;overview=false;stack=[];screen=''
  save();toMap()
 }
 function journalRows(){
  const ids=demo?['note']:[current(),...StorySlots.ids.filter(x=>x!==current())]
  return ids.filter(id=>state(id).started).map(id=>{
   const r=state(id),n=Object.keys(r.answers||{}).length
   const action=r.finished?'end':'timeline'
   return row(id===current()?action:'logQuest:'+id,r.finished?'award':'routes',Prep.titles[id],
    (r.finished?'Завершён · ':'')+n+' из '+ofTotal(id))
  }).join('')
 }
 // New landmarks already belong to the same georeferenced city audio guide.
 // Reuse those points verbatim. No coordinates of story-only buildings are inferred.
 const extras=[
  [7,'XX век','square','caravan','Найдите пересечение двух улиц, вокруг которого сложилась площадь.'],
  [15,'XIX век','gallery','caravan','Посмотрите, как ритм арок объединяет торговые лавки.'],
  [16,'Древняя Русь','tree','river','Проследите взглядом главную аллею от входа в парк.'],
  [27,'XIX век','gallery','letter','Рассмотрите дом со стороны площади. Заходить во двор не нужно.'],
  [32,'XIX век','clock','caravan','Как меняется форма башни от основания к верхнему ярусу?'],
  [35,'XX век','gallery','radio','Посмотрите на оформление входа со стороны улицы.']
 ]
 function install(note,more){
  Object.assign(lists,{note,...more})
  for(const [n,era,art,scene,observe] of extras){
   const d=TOUR.city[n-1],id=d.poi,point=TOUR.places[id]
   if(places.some(p=>p.id===id))continue
   mappedAudio[id]=n;audioTitles[id]=d.name
   const history=d.text.split(/\.\s+/)[0]+'.'
   places.push({...point,id,era,art,scene,observe,history,priority:3,location:point.addr,
    routeIds:['ages'],chapter:d.name,guideOrder:places.length+1,guideRef:n,
    media:{audio:d.src},recordingTitle:d.name,transcript:d.text,sec:d.sec})
  }
  // The old catalogue carried provisional links for the three unpublished routes.
  for(const p of places)p.routeIds=p.routeIds.filter(id=>!StorySlots.extra.includes(id))
  for(const id of StorySlots.extra){
   const r=routeBy(id),all=list(id),spot=TOUR.places[r.first]
   if(all.length!==r.count||r.first!==all[0].anchor)throw Error('Quest index: '+id)
   for(const [i,t] of all.entries()){
    const p=places.find(x=>x.id===t.anchor)
    if(!p||t.routeId!==id||t.order!==i+1)throw Error('Quest anchor: '+t.stopId)
    if(!p.routeIds.includes(id))p.routeIds.push(id)
    const audio=t.audioRef>0?TOUR.city[t.audioRef-1]:note[-t.audioRef-1]
    t.media={audio:audio.src||audio.media.audio}
    t.recordingTitle=audio.recordingTitle||audio.name
    t.recordingText=audio.recordingText||audio.text
    t.sec=audio.sec
   }
   Desk.pages[id]={...r,kind:'Квест-маршрут',about:r.summary,
    start:r.first,short:r.first==='square'?spot.name:spot.short,subtitle:caption(id)+' · '+amount(id),duration:'≈ '+Parts.fmt(r.totalMin),
    distance:'≈ '+(r.distanceM/1000).toFixed(1).replace('.',',')+' км',
    level:id==='signal'?'Для подростков и взрослых · средний':'Для подростков и взрослых · сложный',limits:r.info}
  }
 }
 return {install,current,select,state,next,list,title,award,ofTotal,captionNow,journalRows}
})()

