/* Domain rules shared by UI, GPS and regression tests. No network or state persistence. */
const Core=(()=>{
 const rad=Math.PI/180
 function distance(a,b){
  const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2
  return 12742000*Math.asin(Math.sqrt(Math.min(1,h)))
 }
 function project(p){return [(p.lon-42.054)*62960,(55.58-p.lat)*111340]}
 function normalize(s){return String(s??'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,' ').trim()}
 function check(task,input){
  if(task.kind==='text')return task.key.some(v=>normalize(v)===normalize(input))
  if(task.kind==='match')return Array.isArray(input)&&input.length===task.key.length&&task.key.every((k,i)=>String(k)===String(input[i]))
  return input!==''&&String(input)===String(task.key)
 }
 function reading(raw,now=Date.now()){
  const c=raw?.coords
  if(!c||![c.latitude,c.longitude,c.accuracy,raw.timestamp].every(Number.isFinite)||Math.abs(c.latitude)>90||Math.abs(c.longitude)>180||c.accuracy<=0||Math.abs(now-raw.timestamp)>30000)return null
  return {lat:c.latitude,lon:c.longitude,accuracy:c.accuracy,heading:Number.isFinite(c.heading)&&c.heading>=0&&c.heading<360?c.heading:null,time:raw.timestamp}
 }
 // No coordinate history is retained. A dismissed invitation re-arms after leaving a wider circle.
 function invitation(seen,key,pos,anchor,rule){
  if(!pos||pos.accuracy>rule.maxErrorM)return false
  const d=distance(pos,anchor)
  if(d>rule.radiusM+Math.max(20,pos.accuracy))seen.delete(key)
  if(seen.has(key)||d>rule.radiusM)return false
  seen.add(key);return true
 }
 function fresh(){return {version:2,active:false,started:false,answers:{},hints:{},drafts:{},opened:[],notes:{},stars:[],badge:false,finished:false,inspect:null,treasures:[],chapters:[],last:null,tracks:{},night:false,enlarged:false}}
 function current(steps,s){return steps.find(t=>!s.answers[t.stopId])}
 function solve(s,step,skipped){
  if(s.answers[step.stopId])return
  s.answers[step.stopId]=skipped?'skip':'ok';s.inspect=step.stopId
  if(!skipped&&step.treasure&&!s.treasures.includes(step.stopId))s.treasures.push(step.stopId)
  delete s.drafts[step.stopId]
  if(!s.opened.includes(step.anchor))s.opened.push(step.anchor)
 }
 function replay(s){
  Object.assign(s,{started:true,active:true,answers:{},hints:{},drafts:{},inspect:null,finished:false})
 }
 return {distance,project,normalize,check,reading,invitation,fresh,current,solve,replay}
})()
if(typeof module!=='undefined')module.exports=Core
