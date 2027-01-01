
'use strict'
// GPS fixes and the remaining leg live in memory only. Neither is used in saved progress.
const Way32=(()=>{
 const radius=5,accuracy=12
 const usable=p=>!!p&&p.accuracy<=accuracy&&Math.abs(Date.now()-p.time)<=30000
 const arrived=(pos,goal)=>!!goal&&usable(pos)&&Core.distance(pos,goal)<=radius+1e-6
 const metric=meters=>meters>=1000?(meters/1000).toLocaleString('ru-RU',{maximumFractionDigits:1})+' км':Math.ceil(meters)+' м'
 function status(pos,map,waiting='Ищем сигнал GPS…'){
  if(!pos)return waiting
  if(!map?.inside(pos))return 'Вне карты центра Мурома'
  if(!usable(pos))return 'Слабый GPS · ±'+Math.ceil(pos.accuracy)+' м'
  if(!map.legGoal)return waiting
  const d=Core.distance(pos,map.legGoal)
  return d<=radius?'Вы на месте':metric(d)+' по прямой'
 }
 // Build once per map from its own local metric streets, paths and supplementary OSM footways.
 // Intersections and shared vertices connect lines. Prefer paths over larger roads.
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 class Streets{
  constructor(base,walk){
   const pts=this.points=[],adj=this.links=[],cells=new Map()
   const edge=(a,b,weight)=>{
    adj[a].push(b,weight);adj[b].push(a,weight)
   }
   let start=0
   function point(x,y,w){
    const i=pts.length,p=[x,y],u=Math.floor(x/4),v=Math.floor(y/4)
    pts.push(p);adj.push([])
    if(i>start)edge(i-1,i,dist(p,pts[i-1])*w)
    for(let a=u-1;a<=u+1;a++)for(let b=v-1;b<=v+1;b++){
     const bucket=cells.get(a*4096+b)
     if(!bucket)continue
     for(const j of bucket){
      if(j>=start)continue
      const d=dist(p,pts[j])
      if(d<3.25)edge(i,j,d)
     }
    }
    const id=u*4096+v
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(i)
   }
   function line(coords,w){
    if(coords.length<2)return
    start=pts.length
    point(...coords[0],w)
    for(let i=1;i<coords.length;i++){
     const a=coords[i-1],b=coords[i],n=Math.ceil(dist(a,b)/4)
     for(let j=1;j<=n;j++)point(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,w)
    }
   }
   for(const [k,cost] of [['walk',1],['lane',1.06],['road',1.13],['main',1.3]]){
    for(const s of base.layers[k].split('M').slice(1))line(s.trim().split(/\s+/).map(pair=>pair.split(',').map(Number)),cost)
   }
   for(const f of walk.features)line(f.geometry.coordinates.map(([lon,lat])=>Core.project({lon,lat})),1)
  }
  nearest(p,reachable=false){
   let best=Infinity,index=-1
   const pts=this.points
   for(let i=0;i<pts.length;i++){
    const q=pts[i],d=(q[0]-p[0])**2+(q[1]-p[1])**2
    if(d<best&&(!reachable||isFinite(this.cost[i]))){best=d;index=i}
   }
   return index
  }
  target(goal){
   const b=Core.project(goal)
   if(this.end&&dist(this.end,b)<.01)return
   this.end=b
   const n=this.points.length,t=this.nearest(b)
   // Reverse shortest paths for a single destination. A new fix needs only a lookup.
   const cost=this.cost=new Float64Array(n).fill(Infinity),next=this.next=new Int32Array(n).fill(-1)
   const queue=new Int32Array(n+1),pending=new Uint8Array(n)
   let head=0,tail=1
   queue[0]=t;cost[t]=0;pending[t]=1
   while(head!==tail){
    const i=queue[head],links=this.links[i]
    head=(head+1)%queue.length;pending[i]=0
    for(let k=0;k<links.length;k+=2){
     const j=links[k],d=cost[i]+links[k+1]
     if(d>=cost[j])continue
     cost[j]=d;next[j]=i
     if(!pending[j]){pending[j]=1;queue[tail]=j;tail=(tail+1)%queue.length}
    }
   }
  }
  route(a,goal){
   this.target(goal)
   const b=this.end
   if(dist(a,b)<18)return [a,b]
   const pts=[a]
   let i=this.nearest(a,true)
   if(i<0||dist(a,this.points[i])>70)return []
   // The final few metres indicate the bearing when the trace jumps to a remote junction.
   if(dist(a,b)<32&&this.cost[i]>4*dist(a,b))return [a,b]
   while(i>=0){pts.push(this.points[i]);i=this.next[i]}
   // When both fixes are on the same short approach, avoid doubling back to the street.
   if(pts.length<4||dist(a,b)<Math.max(dist(pts[1],a),dist(pts.at(-1),b)))return [a,b]
   pts.push(b)
   return pts
  }
 }
 function paint(g,pts,pixel,z,night){
  if(pts.length<2)return
  g.save();g.lineJoin='round';g.lineCap='round'
  // Anchor the dash phase at the destination so that the travelled end recedes.
  g.beginPath();g.moveTo(...pts.at(-1))
  for(let i=pts.length-2;i>0;i--)g.lineTo(...pts[i])
  g.lineTo(...(pixel||pts[0]))
  g.setLineDash([4/z,9/z])
  g.lineWidth=7/z;g.strokeStyle=night?'#16122ddc':'#fff9ecf0';g.stroke()
  g.lineWidth=3.8/z;g.strokeStyle=night?'#ffcd70':'#5942a5';g.stroke()
  g.restore()
 }
 return {radius,accuracy,usable,arrived,metric,status,Streets,paint}
})()

