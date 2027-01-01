const DUSK={
 "#efe4c8": "#222337",
 "#f3e7c9": "#282941",
 "#c3ce9e": "#284341",
 "#a5b784": "#3e5954",
 "#e8d1a2": "#44384c",
 "#b59971": "#625069",
 "#ead5ae": "#39344b",
 "#d3ba8e": "#54425c",
 "#94c4c6": "#233d59",
 "#80b6c1": "#32526b",
 "#c9b188": "#876548",
 "#93c3d0": "#172d4a",
 "#aed5d9": "#213c58",
 "#bedfdc": "#2b4964",
 "#d5e6d9": "#3b5f74",
 "#fdf7da": "#799399",
 "#5c9dac66": "#49749666",
 "#f3f8e796": "#719ab955",
 "#7d8d5760": "#1019345e",
 "#8c7655": "#85977e",
 "#86a579": "#39685c",
 "#97ae6c": "#356356",
 "#839e73": "#496a60",
 "#a0b967": "#386361",
 "#88a578": "#3b6157",
 "#a8b970": "#39605a",
 "#708c5f": "#213739",
 "#ecdfa478": "#81baa644",
 "#c7ab7b": "#72625b",
 "#f9efd6": "#514c5f",
 "#fffaf0": "#696378",
 "#fff7db": "#76697e",
 "#bf9d75": "#1f1f30",
 "#a8876f": "#242439",
 "#e2c39d": "#46435a",
 "#c09e73": "#595570",
 "#d89a68": "#9d6851",
 "#b07758": "#bc9265",
 "#fff9ec": "#20162e",
 "#ce6312": "#ffaf4a",
 "#245ecd21": "#6292ff2e",
 "#245ecda9": "#a0cffeae",
 "#d8ebe9": "#152340",
 "#fff8e6": "#222035",
 "#396c83": "#8dc7d6",
 "#745d48": "#f1d6b7"
}
/* Local metric vector map. Geometry, GPS, hit targets and orientation share one transform. */
class MuromMap{
 constructor(base,walk,handlers){
  this.base=base;this.walk=walk;this.handlers=handlers;this.leg=[]
  this.root=document.querySelector('#atlas')
  this.pins=document.querySelector('#pins')
  this.cv=document.querySelector('#ground');this.g=this.cv.getContext('2d')
  this.paths=Object.fromEntries(Object.entries(base.layers).map(([k,v])=>[k,new Path2D(v)]))
  this.paths.highlight=new Path2D()
  for(const seg of walk.features)seg.geometry.coordinates.forEach(([lon,lat],i)=>this.paths.highlight[i?'lineTo':'moveTo'](...Core.project({lon,lat})))
  this.points=[];this.center=[295,-45];this.scale=.55;this.rotation=0;this.touch=new Map()
  this.track=false;this.oriented=false;this.overview=true
  this.bound();this.resize()
  new ResizeObserver(()=>this.resize()).observe(this.root)
  document.fonts.ready.then(()=>this.redraw())
 }
 resize(){
  this.w=this.root.clientWidth;this.h=this.root.clientHeight;this.dpr=Math.min(devicePixelRatio||1,2.4)
  this.cv.width=Math.round(this.w*this.dpr);this.cv.height=Math.round(this.h*this.dpr)
  this.minScale=Math.max(.22,Math.min(this.w/2550,this.h/1910))
  if(this.trackingGoal)this.frameGoal(this.trackingGoal);else if(this.overview)this.fit();else this.redraw()
 }
 screen([x,y]){let c=Math.cos(this.rotation),s=Math.sin(this.rotation),X=x-this.center[0],Y=y-this.center[1]
  return [this.w/2+(X*c-Y*s)*this.scale,this.h/2+(Y*c+X*s)*this.scale]}
 ground([x,y]){let c=Math.cos(this.rotation),s=Math.sin(this.rotation),X=(x-this.w/2)/this.scale,Y=(y-this.h/2)/this.scale
  return [this.center[0]+X*c+Y*s,this.center[1]+Y*c-X*s]}
 constrain(){
  const [l,t,r,b]=this.base.bounds
  this.center=[Math.max(l,Math.min(r,this.center[0])),Math.max(t,Math.min(b,this.center[1]))]
 }
 inside(p){const [x,y]=Core.project(p),[l,t,r,b]=this.base.bounds;return x>=l&&y>=t&&x<=r&&y<=b}
 // Offer a change of scale only if the two locations cannot both be seen.
 needsPair(goal,radius=35){
  if(!goal||!this.pos||this.pos.accuracy>35||!this.inside(this.pos)||Core.distance(this.pos,goal)<=radius)return false
  if(this.trackingGoal&&this.trackingGoal.lat===goal.lat&&this.trackingGoal.lon===goal.lon)return false
  return [this.pos,goal].some((point,index)=>{
   const [x,y]=this.screen(Core.project(point))
   return x<22||x>this.w-52||y<(index?65:20)||y>this.h-23
  })
 }
 // A completed leg disappears. The dotted path is distinct from the souvenir history.
 guide(goal,previous=null){
  if(this.legGoal?.lat!==goal?.lat||this.legGoal?.lon!==goal?.lon)this.initialFit=null
  this.legGoal=goal;this.manualOrigin=previous
  this.rebuildLeg()
 }
 rebuildLeg(){
  const p=this.pos||this.manualOrigin,goal=this.legGoal
  this.leg=[]
  if(p&&goal&&this.inside(p)&&(!this.pos||p.accuracy<=35)&&Core.distance(p,goal)>Way32.radius){
   this.streets??=new Way32.Streets(this.base,this.walk)
   this.leg=this.streets.route(Core.project(p),goal)
  }
  this.redraw()
 }
 // Screen-space fit for a pair of geographic positions, with room for pin, labels and controls.
 frameGoal(p){
  this.trackingGoal=p;this.track=false;this.overview=false
  const a=Core.project(p),pair=this.pos&&this.pos.accuracy<=35&&this.inside(this.pos)
  const b=pair?Core.project(this.pos):this.leg[0]||a
  const c=Math.cos(this.rotation),s=Math.sin(this.rotation)
  let l=Infinity,r=-Infinity,t=Infinity,bt=-Infinity
  for(const [x,y] of [a,b,...this.leg]){
   const u=x*c-y*s,v=y*c+x*s
   l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);bt=Math.max(bt,v)
  }
  const dx=r-l,dy=bt-t
  const w=this.w,h=this.h,short=h<340
  const left=w<580?(short?65:67):72,right=w<580?(w<366?89:105):119
  // The place name sits below the pin. Reserve room for it above the floating control.
  const fold=this.root.querySelector('.fold29:not([hidden])')
  const centered=fold?.offsetHeight&&Math.abs(fold.offsetLeft-w/2)<fold.offsetWidth/2+45
  const over=centered&&fold.offsetTop>h*.5?h-fold.offsetTop:0
  const bottom=over?Math.min(over+55,h*.53):Math.min(short?69:71,h*.31)
  // Reserve only the floating controls, while allowing the artwork to extend underneath.
  const inset=parseFloat(getComputedStyle(this.root).getPropertyValue('--float33'))||0
  const top=inset?Math.min((h<246?69:90)+inset,Math.max(0,h-bottom-32)):Math.min(short?95:137,h*.47,Math.max(0,h-bottom-26))
  const max=this.leg.length?5.4:w<360?1.32:1.75
  const roomX=Math.max(58,w-left-right),roomY=Math.max(32,h-top-bottom)
  const fit=Math.max(.015,Math.min(max,roomX/Math.max(dx,1),roomY/Math.max(dy,1)))
  // Zoom more slowly than the walker advances so the remaining dashes visibly shrink.
  if(this.leg.length){
   if(!this.initialFit||this.initialFit.w!==w||this.initialFit.h!==h)this.initialFit={w,h,fit}
   this.scale=Math.min(fit,Math.sqrt(this.initialFit.fit*fit))
  }else this.scale=fit
  const X=(l+r)/2-(left-right)/2/this.scale,Y=(t+bt)/2-(top-bottom)/2/this.scale
  this.center=[X*c+Y*s,Y*c-X*s]
  this.redraw()
 }
 fit(){
  this.trackingGoal=null
  this.overview=true;this.track=false;this.center=[this.w<365?411:this.w<580?396:265,this.h<410?-83:-48]
  this.scale=Math.max(this.minScale,Math.min(1.75,this.w/(this.w<580?1140:1520),this.h/820))
  this.redraw()
 }
 focus(p,scale=1.6){
  if(!this.inside(p))return false
  this.trackingGoal=null;this.track=false;this.overview=false;this.center=Core.project(p);this.scale=Math.max(this.minScale,Math.min(scale,6))
  this.redraw();return true
 }
 locate(){
  if(!this.pos||!this.inside(this.pos))return false
  this.focus(this.pos,Math.max(1.18,this.scale));this.track=true;this.redraw();return true
 }
 setPosition(pos){
  this.pos=pos;this.rebuildLeg()
  if(!pos||!this.inside(pos)){
   this.track=false;this.oriented=false;this.rotation=0;this.pixel=null;this.redraw();return
  }
  if(pos.heading==null)this.oriented=false
  this.rotation=this.oriented?-pos.heading*Math.PI/180:0
  const to=Core.project(pos),start=performance.now(),from=this.pixel||to
  const duration=(document.documentElement.classList.contains('less25')||matchMedia('(prefers-reduced-motion: reduce)').matches)||Math.hypot(to[0]-from[0],to[1]-from[1])>160?0:590
  const render=t=>{
   if(pos!==this.pos)return
   const k=duration?Math.min(1,(t-start)/duration):1
   this.pixel=to.map((v,i)=>from[i]+(v-from[i])*k)
   if(this.track)this.center=this.pixel
   this.redraw()
   if(k<1)requestAnimationFrame(render)
  }
  render(start)
 }
 orient(){
  if(this.pos?.heading==null||!this.inside(this.pos))return false
  this.oriented=!this.oriented
  this.rotation=this.oriented?-this.pos.heading*Math.PI/180:0;if(this.trackingGoal)this.frameGoal(this.trackingGoal);this.redraw();return true
 }
 zoom(factor,around=[this.w/2,this.h/2],newCenter=around){
  this.trackingGoal=null;this.track=false;this.overview=false
  const a=this.ground(around)
  this.scale=Math.min(6,Math.max(this.minScale,this.scale*factor))
  const b=this.ground(newCenter)
  this.center=this.center.map((v,i)=>v+a[i]-b[i]);this.constrain();this.redraw()
 }
 bound(){
  const el=this.root
  const local=e=>[e.clientX-el.getBoundingClientRect().left,e.clientY-el.getBoundingClientRect().top]
  const shape=()=>{const [a,b]=this.touch.values();return b?[[.5*(a[0]+b[0]),.5*(a[1]+b[1])],Math.hypot(a[0]-b[0],a[1]-b[1])]:[a,0]}
  el.addEventListener('wheel',e=>{if(e.target.closest('button:not(.map-pin),a'))return
   e.preventDefault();this.track=false;this.zoom(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.0027),local(e))},{passive:false})
  el.addEventListener('pointerdown',e=>{
   if(e.target.closest('button:not(.map-pin),a')||e.button!==0)return
   if(!this.touch.size){this.dragged=false;this.initial=local(e)}
   this.touch.set(e.pointerId,local(e));if(this.touch.size>1)this.dragged=true
   if(!e.target.closest('.map-pin'))el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove',e=>{
   if(!this.touch.has(e.pointerId))return
   let [prev,span]=shape(),pt=local(e)
   if(!this.dragged&&Math.hypot(pt[0]-this.initial[0],pt[1]-this.initial[1])<5)return
   this.dragged=true;this.track=false
   if(!el.hasPointerCapture(e.pointerId))el.setPointerCapture(e.pointerId)
   this.touch.set(e.pointerId,pt);const [mid,newSpan]=shape()
   this.zoom(span>5&&newSpan>5?newSpan/span:1,prev,mid)
  })
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(evt,e=>{if(evt==='lostpointercapture'&&e.target!==el)return;this.touch.delete(e.pointerId)})
  el.addEventListener('dblclick',e=>{if(e.target===this.cv)this.zoom(1.8,local(e))})
  this.pins.addEventListener('click',e=>{
   const pin=e.target.closest('.map-pin')
   if(pin&&(!this.dragged||e.detail===0))this.handlers.open(pin.dataset.ids.split(','))
  })
 }
 redraw(){if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=null;this.draw();this.handlers.viewport?.()})}
 update(points,story,selected){
  if(!story){this.trackingGoal=null;this.guide(null)}
  this.root.classList.toggle('traced',!!story)
  this.points=points;this.story=story;this.selected=selected;this.redraw()
 }
 draw(){
  const {w,h,g,scale:z,paths:p,dpr}=this
  if(!w||!h)return
  const tone=key=>this.night?DUSK[key]||key:key
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=tone('#efe4c8');g.fillRect(0,0,w,h)
  g.save();g.translate(w/2,h/2);g.rotate(this.rotation);g.scale(z,z);g.translate(-this.center[0],-this.center[1])
  g.lineJoin='round';g.lineCap='round'
  const fill=(k,c)=>{if(!p[k])return;g.fillStyle=c;g.fill(p[k])}
  const stroke=(k,c,n)=>{if(!p[k])return;g.strokeStyle=c;g.lineWidth=n;g.stroke(p[k])}
  const [l,t,r,b]=this.base.bounds;g.fillStyle=tone('#f3e7c9');g.fillRect(l,t,r-l,b-t)
  fill('green',tone('#c3ce9e'));stroke('green',tone('#a5b784'),1)
  fill('grounds',tone('#e8d1a2'));stroke('grounds',tone('#b59971'),2)
  fill('square',tone('#ead5ae'));stroke('square',tone('#d3ba8e'),1)
  fill('water',tone('#94c4c6'));stroke('stream',tone('#80b6c1'),3)
  stroke('river',tone('#c9b188'),6);fill('river',tone('#93c3d0'))
  g.save();g.clip(p.river)
  stroke('river',tone('#aed5d9'),95);stroke('river',tone('#bedfdc'),46);stroke('river',tone('#d5e6d9'),21);stroke('river',tone('#fdf7da'),7)
  const span=Math.hypot(w,h)/z*.54
  g.lineWidth=1.15/z
  for(let i=Math.floor((this.center[1]-span)/37);i<=(this.center[1]+span)/37;i++){
   for(let j=0;j<20;j++){
    const seed=Math.sin(i*129+j*33),x=440+j*77+seed*34,y=i*37+13*seed
    g.strokeStyle=seed<-.4?tone('#5c9dac66'):tone('#f3f8e796');g.beginPath();g.moveTo(x,y)
    g.quadraticCurveTo(x+7,y-5,x+15,y);g.quadraticCurveTo(x+23,y+5,x+30,y);g.stroke()
   }
  }
  g.restore()
  for(const [x,y,k] of this.base.trees){
   if(Math.abs(x-this.center[0])>span||Math.abs(y-this.center[1])>span)continue
   const sz=(k%3)*1.6+6
   g.fillStyle=tone('#7d8d5760');g.beginPath();g.ellipse(x+2,y+2,sz,sz*.5,0,0,7);g.fill()
   g.strokeStyle=tone('#8c7655');g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-9);g.stroke()
   g.fillStyle=[tone('#86a579'),tone('#97ae6c'),tone('#839e73'),tone('#a0b967'),tone('#88a578'),tone('#a8b970')][k]
   g.strokeStyle=tone('#708c5f');g.lineWidth=.85;g.beginPath()
   if(k%2){g.moveTo(x,y-sz*2.35);g.lineTo(x+sz*.78,y-4);g.lineTo(x-sz*.78,y-4);g.closePath()}
   else g.ellipse(x,y-sz-3,sz*.83,sz,0,0,7)
   g.fill();g.stroke()
   g.save();g.clip();g.fillStyle='#15362933';g.beginPath();g.ellipse(x+sz*.72,y-sz*.63,sz*.77,sz*1.52,.11,0,7);g.fill();g.restore()
   g.fillStyle=tone('#ecdfa478');g.beginPath();g.ellipse(x-sz*.28,y-sz*1.35,sz*.25,sz*.38,.3,0,7);g.fill()
  }
  const lines=[['lane',Math.max(2.4/z,5.5)],['road',Math.max(5/z,10)],['main',Math.max(7/z,14)]]
  for(const [k,n] of lines)stroke(k,tone('#c7ab7b'),n+1.65/z)
  for(const [k,n] of lines)stroke(k,k==='lane'?tone('#f9efd6'):tone('#fffaf0'),n)
  stroke('walk',tone('#fff7db'),Math.max(1.65/z,3.8))
  stroke('highlight',tone('#fff7db'),Math.max(1.65/z,3.8))
  g.save();g.globalAlpha=.22;g.translate(3.2,5.4);fill('house','#69422b');fill('shrine','#533321');g.restore()
  g.save();g.translate(1.6,3);fill('house',tone('#bf9d75'));fill('shrine',tone('#a8876f'));g.restore()
  fill('house',tone('#e2c39d'));stroke('house',tone('#c09e73'),Math.min(1.8,.74/z))
  fill('shrine',tone('#d89a68'));stroke('shrine',tone('#b07758'),1.8)
  if(this.story&&this.past&&!this.points.some(p=>p.state==='now'))Trail.line(g,this.past,z,this.night)
  if(this.pixel&&this.pos){
   const radius=this.pos.accuracy
   g.fillStyle=tone('#245ecd21');g.strokeStyle=tone('#245ecda9');g.lineWidth=1.4/z
   g.beginPath();g.arc(...this.pixel,radius,0,Math.PI*2);g.fill();g.stroke()
  }
  if(this.story&&this.leg.length)Way32.paint(g,this.leg,this.pixel,z,this.night)
  g.restore()
  const boxes=this.drawPins()
  // The sail illustration must fit entirely inside Oka's projected polygon.
  const ripple=document.querySelector('#ripple')
  ripple.hidden=true
  if(z>.23){
   const [rx,ry]=this.screen([811,-98])
   const clear=rx>30&&rx<w-30&&ry>98&&ry<h-66&&(rx<w-78||ry<h-228)&&
    boxes.every(([u,v,r,s])=>Math.abs(rx-u)>29+r/2||Math.abs(ry-v)>26+s/2)
   if(clear){
    g.save();g.resetTransform()
    const wet=[[-18,-20],[18,-20],[18,19],[-18,19]].every(([dx,dy])=>g.isPointInPath(p.river,...this.ground([rx+dx,ry+dy])))
    g.restore()
    if(wet){ripple.hidden=false;ripple.style.transform='translate3d('+rx+'px,'+ry+'px,0)';boxes.push([rx,ry,44,44])}
   }
  }
  const free=(x,y,bw,bh)=>boxes.every(a=>Math.abs(x-a[0])>(bw+a[2])/2||Math.abs(y-a[1])>(bh+a[3])/2)
  const label=(title,x,y,angle,size,color,bold=false)=>{
   g.save();g.translate(x,y);g.rotate(angle);g.textAlign='center';g.textBaseline='middle'
   g.font=(bold?'bold ':'')+size+'px '+(bold?'Kurale, Georgia':'Arial, sans-serif')
   g.strokeStyle=bold?tone('#d8ebe9'):tone('#fff8e6');g.lineWidth=bold?3:3.4;g.lineJoin='round';g.strokeText(title,0,0)
   g.fillStyle=color;g.fillText(title,0,0);g.restore()
  }
  for(const p of [[737,-352,1.19],[781,-243,1.19],[1135,351,1.06],[703,-425,1.24],[1320,707,1.03]]){
   const [x,y]=this.screen(p)
   if(x>22&&y>76&&x<w-28&&y<h-44&&free(x,y,38,86)){
    label('О к а',x,y,p[2]+this.rotation,Math.min(31,20+z*4),tone('#396c83'),true);boxes.push([x,y,45,95]);break
   }
  }
  const written=new Set()
  for(const [name,X,Y,a,len,k] of this.base.labels){
   const [x,y]=this.screen([X,Y]);if(x<-10||y<0||x>w+10||y>h||written.has(name))continue
   const size=Math.max(11,Math.min(k==='main'?15:13,10.7+z*1.8)),width=name.length*size*.53
   if(len*z<width*.92||k==='lane'&&z<1.1)continue
   let angle=Math.atan(Math.tan(a+this.rotation))
   let bw=Math.abs(Math.cos(angle))*width+15,bh=Math.abs(Math.sin(angle))*width+16
   if(!free(x,y,bw,bh))continue
   boxes.push([x,y,bw+9,bh+10]);written.add(name)
   label(name,x,y,angle,size,tone('#745d48'))
  }
  const walker=document.querySelector('#walker')
  walker.hidden=!(this.pixel&&this.pos)
  if(!walker.hidden){
   const [x,y]=this.screen(this.pixel)
   walker.style.transform='translate3d('+x+'px,'+y+'px,0)'
   walker.style.setProperty('--bearing',((this.pos.heading||0)*Math.PI/180+this.rotation)+'rad')
   walker.firstChild.hidden=this.pos.heading==null
   walker.classList.toggle('uncertain',this.pos.accuracy>35)
  }
  const scale=document.getElementById('scale'),m=[10,20,25,50,100,150,200,250,500].filter(d=>d*z<76).pop()||10
  scale.style.width=m*z+'px';scale.textContent=m+' м'
  document.querySelector('#compass svg').style.transform='rotate('+this.rotation+'rad)'
  document.querySelector('#locate').classList.toggle('on',this.track)
 }
 drawPins(){
  const {scale:z,w,h}=this
  const groups=[],boxes=[]
  const bounds=this.root.getBoundingClientRect()
  const areas=[...this.root.querySelectorAll('#buttons button,#compass,.top-tools')].map(e=>e.getBoundingClientRect()).filter(r=>r.width).map(r=>[r.left-bounds.left,r.top-bounds.top,r.right-bounds.left,r.bottom-bounds.top])
  const blocked=(x,y,r,u,d)=>areas.some(([l,t,a,b])=>x+r>l-2&&x-r<a+2&&y+d>t-2&&y-u<b+2)
  const me=this.pixel&&this.pos?this.screen(this.pixel):null
  if(me)boxes.push([me[0],me[1],39,39])
  for(const p of this.points){
   const [x,y]=this.screen(Core.project(p))
   if(x < -20 || y < -16 || x > w+20 || y>h+85)continue
   if(this.overview&&p.state!=='now'&&(x<11||x>w-11||y<16||y>h-15))continue
   const full=p.id===this.selected||p.state==='now'||p.priority===1&&(!this.story||z>1.3)||z>1.7
   const clear=p.state==='now'||!blocked(x,y,42,76,15)
   if(p.state!=='now'&&p.id!==this.selected&&blocked(x,y,28,34,11))continue
   const large=full&&clear&&(!this.story||p.state==='now')
   const size=large?Math.min(h<340?57:87,Math.round((w<580?49:57)+z*28)):36
   if(me&&p.state!=='now'&&p.id!==this.selected&&Math.abs(me[0]-x)<size*.49+18&&Math.abs(me[1]-(y-size*.34))<size*.45+15)continue
   const group=groups.find(a=>Math.abs(a.x-x)<(a.size+size)*.47+3&&Math.abs((a.y-a.size*.32)-(y-size*.32))<(a.size+size)*.49+5)
   if(group){if(!this.story||group.p.state!=='now')group.ids.push(p.id);else if(Math.hypot(x-group.x,y-group.y)>42)groups.push({p,x,y,size,large,ids:[p.id]});continue}
   groups.push({p,x,y,size,large,ids:[p.id]})
  }
  boxes.unshift(...groups.map(({x,y,size})=>[x,y-size*.38,size+6,size+7]))
  const keep=new Set()
  for(const a of groups){
   const {p,x,y,size,large,ids}=a
   const pinId='point-'+p.id;keep.add(pinId)
   let pin=document.getElementById(pinId)
   if(!pin){pin=document.createElement('button');pin.id=pinId;this.pins.append(pin)}
   const bw=Math.min(160,p.short.length*(w<580?6.6:8)+9),bh=18
   let label=large||z>.8||(!this.story&&p.priority===2)||p.state==="next"
   const textX=this.story?Math.max(8+bw/2,Math.min(w-65-bw/2,x)):Math.max(6+bw/2,Math.min(w-6-bw/2,x))
   if(blocked(textX,y+23,bw/2,11,11)||Math.abs(x-textX)>30||y>h-49||y<18||y>h-(w<580?184:252)&&textX+bw/2>w-60)label=false
   if(!this.story&&me&&Math.abs(me[0]-x)<37&&Math.abs(me[1]-y)<35&&p.state==='now')label=false
   if(label&&p.state!=='now'&&p.id!==this.selected){
    label=boxes.every(([u,v,r,s],i)=>groups[i]===a||Math.abs(textX-u)>(bw+r)/2-3||Math.abs(y+12+bh/2-v)>(bh+s)/2-2)
   }
   if(this.story)label=p.state==='now'&&x>=0&&x<=w&&y<h-44&&y>16&&
     !(me&&Math.abs(me[0]-textX)<bw/2+20&&me[1]>y+10&&me[1]<y+64)
   if(label)boxes.push([textX,y+12+bh/2,bw,bh])
   const html=this.handlers.pin(p,large,ids.length,label)
   if(pin._html!==html||pin._state!==p.state||pin._chosen!==(p.id===this.selected)){
    pin._state=p.state;pin._chosen=p.id===this.selected
    pin._html=html;pin.innerHTML=html
    pin.className='map-pin '+(large?'large ':'')+(p.state||'')+(p.id===this.selected?' chosen':'')
   }
   pin.classList.toggle('at-me',!!(me&&p.state==='now'&&Math.abs(me[0]-x)<32&&Math.abs(me[1]-y)<35))
   pin.setAttribute('aria-label',p.name+(ids.length>1?' и ещё '+(ids.length-1):'')+(p.state==='locked'?', этап закрыт':''))
   pin.style.setProperty('--shift',(textX-x)+'px');pin.dataset.ids=ids.join(',');pin.style.setProperty('--pin',size+'px')
   pin.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
  }
  for(const el of [...this.pins.children])if(!keep.has(el.id))el.remove()
  return boxes
 }
}
