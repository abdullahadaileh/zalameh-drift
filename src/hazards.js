import * as T from 'three'
import {at,track,N,region,step,pi,inst,basic,clamp,V,glow} from './world.js'
export const coast=()=>region===1||region===3
export function chasms(){return [0,Math.round(.228*N),Math.round(.515*N),Math.round(.804*N)]}
export function ravine(i,x){
 if(x<9.6||x>32)return 0
 const d=Math.min(...chasms().map(j=>Math.abs(((i-j+1.5*N)%N)-.5*N)))
 return Math.max(0,Math.min(x-9.6,32-x,(12-d)*step))
}
export function groundY(i,off){
 if(coast()&&off< -9.6)return -Math.max(0,-off-9.6)*.137
 if(region===0&&off>9.6)return -ravine(i,off)*.55
 if(region===4){
 const t=i*2*pi/N
 // A broad windward ramp followed by a steeper lee face on the opening straight.
 const distance=((i+N/2)%N-N/2)*step-32
 const crest=.69*Math.exp(-.5*(distance/(distance<0?9.6:6.7))**2)
 const natural=crest+3.05+1.43*Math.sin(t*9-.82)+.92*Math.sin(t*19+.055*off-.61)+.42*Math.cos(t*31+.14*off)+.25*Math.sin(t*42-.07*off)+.135*Math.cos(t*17+off*.31)
 const d=distance+32
 const edge=clamp((Math.abs(off)-11)/11,0,1),fade=1-edge*edge*(3-2*edge)
 if(d<=-15||d>=24)return (natural+.12)*fade-.12
 // Long, smooth run-up leading to the crest rather than two closely spaced lips.
 const a=clamp(Math.min((d+15)/16,(24-d)/16),0,1)
 const ramp=1.67+.105*d-.018*off
 return (natural+(ramp-natural)*a*a*(3-2*a)+.12)*fade-.12
 }
 return 0
}
const wrap=i=>((i%N)+N)%N
// One key per four-metre section. The last section may be shorter.
function key(i,side){return (side>0?Math.ceil(N/2):0)+Math.floor(wrap(Math.floor(i))/2)}
export function open(s,i,side){return !!s.broken?.has(key(i,side))}
export function entrances(s,visual){
 if(!s.free)return
 for(let side of [-1,1]){
 if(coast()&&side<0)continue
 for(let j=8;j<N;j+=26)for(let i=j-2;i<=j+2;i+=2){
 if(!region&&side>0&&ravine(i,18)>0)continue
 const k=key(i,side)
 s.broken.add(k);visual?.hide(k)
 }
 }
}
export function fences(scene,s){
 const rails=[],legs=[],marks=[],moving=[],hidden=new T.Matrix4().makeScale(0,0,0)
 for(let side of [-1,1])for(let i=0;i<N;i+=2){
 let end=Math.min(i+2,N),a=at(i,9.58*side),b=at(end,9.58*side),mid=a.clone().lerp(b,.5)
 let ang=Math.atan2(b.x-a.x,a.z-b.z),len=a.distanceTo(b)+.06
 let y=groundY(i,side*9.58),dy=groundY(end,side*9.58)-y
 for(let height of [.38,.69])rails.push([mid.clone().setY(y+dy/2+height),ang,.105,.16,Math.hypot(len,dy),Math.atan2(dy,len)])
 legs.push([a.clone().setY(.43+y),ang,.145,.89,.145])
 marks.push([a.clone().setY(.82+y),ang,.17,.14,.18])
 }
 let sand=region===4
 const box=new T.BoxGeometry()
 const parts=[
  [inst(scene,box,new T.MeshLambertMaterial({color:sand?0xc28b52:region?0x8699a6:0x435167}),rails),2],
  [inst(scene,box,basic(sand?0x663920:0x435065),legs),1],
  [inst(scene,box,basic(sand?0xffde76:0xffab38),marks),1]]
 for(let [o] of parts){o.userData.original=o.instanceMatrix.array.slice();o.frustumCulled=false}
 const dummy=new T.Object3D(),mat=new T.Matrix4()
 function hide(k,side=0){
 for(let [o,n] of parts)for(let j=0;j<n;j++){
 let i=n*k+j
 if(!side)o.setMatrixAt(i,hidden)
 else{
 mat.fromArray(o.userData.original,i*16)
 const y=new V(),q=new T.Quaternion(),size=new V()
 mat.decompose(y,q,size)
 let t=track[wrap(k%Math.ceil(N/2)*2)],vel=t.r.clone().multiplyScalar(side*(1.8+Math.random()*4)).addScaledVector(t.f,s.speed*.17)
 vel.y=2+Math.random()*4
 moving.push({o,i,y,q,size,vel,spin:(Math.random()-.5)*12,age:0})
 }
 o.instanceMatrix.needsUpdate=true
 }}
 for(let k of s.broken||[])if(k<Math.ceil(N/2)*2)hide(k)
 const spray=new T.BufferGeometry(),drops=new Float32Array(100*3),dv=[]
 const attr=new T.BufferAttribute(drops,3);spray.setAttribute('position',attr)
 let splash=new T.Points(spray,new T.PointsMaterial({size:.72,color:0xe3fbff,map:glow,transparent:true,depthWrite:false}))
 scene.add(splash);splash.visible=false;splash.frustumCulled=false
 return {hide,reset(){
 moving.length=0;splash.visible=false
 for(let [o] of parts){o.instanceMatrix.array.set(o.userData.original);o.instanceMatrix.needsUpdate=true}
 },splash(p){
 splash.position.copy(p).setY(-.81);splash.visible=true
 dv.length=0
 for(let j=0;j<100;j++){let a=j*2.4;dv.push(new V(Math.sin(a)*(1+Math.random()*4),3+Math.random()*5,Math.cos(a)*(1+Math.random()*4)))}
 },update(dt,age){
 for(let j=moving.length-1;j>=0;j--){
 let m=moving[j];m.age+=dt;m.vel.y-=12*dt;m.y.addScaledVector(m.vel,dt)
 if(m.age>1.45||m.y.y< -1){m.o.setMatrixAt(m.i,hidden);moving.splice(j,1)}
 else{
 dummy.position.copy(m.y);dummy.scale.copy(m.size);dummy.quaternion.copy(m.q);dummy.rotateX(m.age*m.spin);dummy.rotateY(m.age*3);dummy.updateMatrix()
 m.o.setMatrixAt(m.i,dummy.matrix)
 }
 m.o.instanceMatrix.needsUpdate=true
 }
 if(splash.visible){
 dv.forEach((d,j)=>{attr.setXYZ(j,d.x*age,d.y*age-6*age*age,d.z*age)})
 attr.needsUpdate=true;splash.material.opacity=clamp(1.7-age*1.4,0,1)
 }
 }}
}
export function collision(s,off,limit,a,r,dt,visual,note,hit){
 const side=Math.sign(off),av=Math.abs(s.speed),norm=Math.sin(s.course-a)*s.speed*side
 const wasOut=s.outside,gate=open(s,s.index,side),returning=wasOut&&norm<0&&Math.abs(off)<10.75
 s.offset=off
 const d=Math.abs(off)
 if(d>limit){
 if(!gate&&(!wasOut||returning)){
 s.combo=s.grace=0
 if(s.free||(returning?(-norm>1.35||av>4):norm>7.6)){
 for(let j=-2;j<=2;j+=2){
 let k=key(s.index+j,side)
 if(!s.broken.has(k)){s.broken.add(k);visual?.hide(k,returning?-side:side)}
 }
 hit('rail');note(returning?'الحاجز انفتح!':'انكسر الحاجز!')
 s.speed*=s.free?.97:returning?.94:.81;s.slip*=.48;s.outside=true
 }else if(returning){
 s.p.addScaledVector(r,side*10.75-off);s.offset=side*10.75
 }else{
 s.p.addScaledVector(r,side*limit-off);s.offset=side*limit
 if(norm>0){
 s.speed*=1-.48*norm/Math.max(av,.01)
 let dir=Math.cos(s.course-a)>0?0:pi
 s.course=a+dir-side*.16*Math.sign(s.speed)*Math.cos(dir);s.slip*=.15
 }
 }
 }else if(gate&&d>9.42)s.outside=true

 }else s.outside=false
 if(s.outside){
 if(!s.free){s.grace=s.combo=0;s.offTime+=dt}else s.offTime=0
 if((coast()&&off< -16.1)||(region===0&&ravine(s.index,off)>3.8)){
 s.loss=coast()?'water':'drop';s.fall=0;s.entry=s.speed;s.skidding=false
 if(coast())visual?.splash(s.p)
 hit(s.loss);note(coast()?'وقعت بالبحر!':'وقعت عن الجبل!')
 }else if(!s.free&&s.offTime>6){
 s.loss='out';s.fall=0;s.entry=0;s.speed=0;s.skidding=false;note('طلعت برّا الحلبة')
 }else if(!s.free&&d>=15.3&&!(coast()&&off<0)){
 s.p.addScaledVector(r,side*15.3-off);s.offset=side*15.3
 if(norm>0){s.speed=0;s.slip=0}
 }
 }else s.offTime=0
}

