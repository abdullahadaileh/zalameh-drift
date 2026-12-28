import {layout,pads} from './amman.js'
import {blocks,register} from './roam.js'
import {chasms} from './hazards.js'
import {speed2D} from './motion.js'
import {open,groundY} from './hazards.js'
import * as T from 'three'
import {region,track,N,pi,at,clamp} from './world.js'
export async function sprite(id){
 let image=new Image(),el=document.getElementById('sprite'+id)
 image.src=el?'data:image/webp;base64,'+el.textContent:'./sprite'+id+'.webp'
 await image.decode()
 let car=new T.Group()
 return {car,image,update(){},dispose(){car.removeFromParent()}}
}
function carImage(c,m,a,x,y,w,shadow=true){
 let b=Math.atan2(Math.sin(a),Math.cos(a)),n=Math.round(Math.abs(b)*18/pi)
 c.save();c.translate(x,y);c.scale(b<0?-1:1,1)
 c.fillStyle='#08111eb0';c.beginPath();c.ellipse(0,w*.155,w*(.21+Math.abs(Math.sin(b))*.21),w*.063,0,0,2*pi);if(shadow)c.fill()
 const tile=m.image.width/4
 c.drawImage(m.image,n%4*tile,Math.floor(n/4)*tile/2,tile,tile/2,-w/2,-w/4,w,w/2);c.restore()
}
export function showSprite(canvas,m,a){
 let c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#0b1625');g.addColorStop(.58,'#30435a');g.addColorStop(.6,'#516378');g.addColorStop(1,'#0a1223')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 carImage(c,m,a,.314*w,h*.54,Math.min(.6*w,h*1.43))
}
export function liteTown(){
 if(!region){register(layout().towers,'house');return}
 if(region!==5)return
 const houses=[]
 for(let x=-225;x<390;x+=30)for(let z=-375;z<240;z+=30){
 if(Math.cos(x*13+z)<-.44||track.some(t=>(t.p.x-x)**2+(t.p.z-z)**2<42**2))continue
 const h=9+6*Math.sin(x+z)
 houses.push([new T.Vector3(x,h/2,z),0,14,h,14])
 }
 register(houses)
}
// Use world-space projection outside the circuit. The old road renderer
// assumes the nearest section is always parallel to the view direction.
function district(c,s,w,h,mid,color,interior){
 const sn=Math.sin(s.course),cs=Math.cos(s.course),eye=interior?1.45:2.68,dist=interior?0:7
 function project(p){
 const x=p.x-s.p.x,z=p.z-s.p.z,depth=x*sn-z*cs+dist
 const k=h*.83/Math.max(.45,depth)
 return {x:w/2+(x*cs+z*sn)*k,y:mid+eye*k,d:depth,k}
 }
 c.fillStyle=color[2];c.fillRect(0,mid,w,h)
 const wet=region===1||region===3
 const poly=(pts,fill)=>{
 if(pts.every(p=>p.d<.45))return
 c.fillStyle=fill;c.beginPath();for(let p of pts)c.lineTo(p.x,p.y);c.closePath();c.fill()
 }
 const strip=(i,j,a,b,col)=>poly([project(at(i,a)),project(at(j,a)),project(at(j,b)),project(at(i,b))],col)
 const segments=[]
 for(let i=0;i<N;i+=2){
 const p=project(track[i].p)
 if(p.d< -5||p.d>148||p.x< -40*p.k||p.x>w+40*p.k)continue
 segments.push({p,i})
 }
 if(wet){
 for(let {i} of segments)strip(i,i+2,-16.2,-38,'#28799c')
 }
 if(!region)for(let [x,z,k,a] of pads){
 if(Math.hypot(x-s.p.x,z-s.p.z)>147)continue
 function arc(j,r){let t=a+j*pi/32;return project({x:x+k*r*Math.cos(t),z:z+k*r*Math.sin(t)})}
 for(let j=0;j<64;j++){
 for(let [r,b,col] of [[16,18,j%2?'#ffdedd':'#ea3031'],[18.6,18.93,'#ffae38'],[38,38.4,'#eee']]){
 if(r>30&&(j<8||j>55))continue
 poly([arc(j,r),arc(j+1,r),arc(j+1,b),arc(j,b)],col)
 }
 }
 }
 if(!region)for(let i of chasms())for(let j=-12;j<12;j++)strip(i+j,i+j+1,9.6,32,'#090e18')
 for(let {i} of segments){
 strip(i,i+2,-9.6,9.6,color[3]);strip(i,i+2,-.11,.11,'#efbf40')
 for(let r of [-9.4,9.4])strip(i,i+2,r,r+.19,'#f5eecc')
 }
 const items=blocks.map(b=>[project(b),b]).filter(([p,b])=>p.d>3&&p.d<150&&p.x>=-b.w*p.k&&p.x<=w+b.w*p.k).sort(([a],[b])=>b.d-a.d)
 for(let [p,b] of items){
 if(b.kind!=='house'){
 let l=project({x:b.x-b.w*b.c,z:b.z-b.w*b.s}),r=project({x:b.x+b.w*b.c,z:b.z+b.w*b.s})
 let a={...l,y:l.y-b.h*l.k},d={...r,y:r.y-b.h*r.k}
 poly([l,a,d,r],b.kind==='outer'?'#748498':b.kind==='red'?'#ef2a36':'#eee6dd')
 continue
 }
 const r=b.w*p.k,top=p.y-b.h*p.k
 c.fillStyle=region?'#b49a78':'#2c374d';c.fillRect(p.x-r,top,2*r,p.y-top)
 c.fillStyle=region?'#65442a':'#ffcb89'
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)c.fillRect(p.x+r*(i*.45-.8),top+(j+.5)*(p.y-top)/3,r*.23,(p.y-top)*.09)
 }
}
export function lite(canvas,s,m,interior,opening,run){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,mid=h*.385,scale=h*.88,t=track[s.index],o=t.r.dot(s.p.clone().sub(t.p))
 let color=[['#102042','#ffb27d','#222c41','#374355'],['#287bb4','#ffe2b5','#e0bc89','#4f5966'],['#4689be','#f7e1b8','#b2a56d','#575754'],['#52365a','#febd84','#dcccb8','#61575f'],['#9d4932','#ffc582','#ca7646','#df9456'],['#3873ad','#ffe6bf','#b49a76','#565957']][region]
 let g=c.createLinearGradient(0,0,0,mid);g.addColorStop(0,color[0]);g.addColorStop(1,color[1])
 c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff8da';c.beginPath();c.arc(w*.71,h*.205,h*.054,0,2*pi);c.fill()
 let dir=Math.cos(s.course-t.a)<0?-1:1
 for(let i=-2;i<33;i++){
 let x=w*((i-t.a*3%1)/30),height=h*(.08+.09*Math.sin(i*7)**2)
 c.fillStyle=['#212b46','#b4907a','#8f9958','#ab6561','#a74228','#997f65'][region]
 c.fillRect(x,mid-height,w*.037,height+1)
 if(!region){c.fillStyle='#fdca68';for(let j=0;j<5;j++)c.fillRect(x+w*.013,mid-height*.87+j*4,3,2)}
 }
 c.fillStyle=color[2];c.fillRect(0,mid,w,h-mid)
 if(region===5){
 let x=w*.51+w*.35*Math.sin(.35-t.a)
 c.fillStyle='#a77f51';c.fillRect(x-w*.17,mid-h*.12,w*.34,h*.12)
 for(let i=0;i<4;i++){
 c.fillStyle='#896040';c.fillRect(x+w*(i*.10-.18),mid-h*.17,w*.055,h*.17)
 for(let j=0;j<4;j++){c.fillRect(x+w*(i*.10-.18+j*.015),mid-h*.185,w*.01,h*.023)}
 c.fillStyle='#352417';c.fillRect(x+w*(i*.1-.16),mid-h*.133,w*.006,h*.027)
 }
 c.fillStyle='#38291b';c.fillRect(x-w*.015,mid-h*.049,w*.03,h*.05)
 c.beginPath();c.arc(x,mid-h*.05,w*.015,0,Math.PI*2);c.fill()
 }
 const water=region===1||region===3
 if(water&&!(s.free&&s.outside)){
 let wave=c.createLinearGradient(0,mid,0,h)
 wave.addColorStop(0,region===1?'#2473a0':'#855581');wave.addColorStop(1,'#45bbc1')
 c.fillStyle=wave;c.fillRect(0,mid,w,h-mid)
 for(let k=0;k<100;k++){
 c.fillStyle='#ffeede77'
 c.fillRect(((k*.071+performance.now()*.00002)%1)*w,mid+h*.61*(Math.sin(k*46)+1)*.5,k%13+6,1)}
 }
 if(s.free&&s.outside)district(c,s,w,h,mid,color,interior)
 else {
 let phase=t.f.dot(s.p.clone().sub(t.p))*dir,A=t.a+(dir<0?pi:0),dx=clamp(Math.sin(s.course-A),-.62,.62)
 const point=j=>{
 let u=track[(s.index+j*dir+N)%N].p.clone().sub(t.p),z=Math.max(1,j*2-phase+(interior?1:7)),k=scale/z
 let x=w/2+k*((u.dot(t.r)-o)*dir-dx*j*1.45)
 let rise=region===4?groundY(s.index+j*dir,0)-groundY(s.index+phase*.5*dir,0):0
 return {x,y:mid+k*((interior?1.4:2.48)-rise),k}}
 let a=point(76)
 for(let j=75;j>=-5;j--){
 let b=point(j),idx=(s.index+j*dir+N)%N
 function band(l,r,col){
 c.fillStyle=col;c.beginPath();c.moveTo(a.x+l*a.k,a.y);c.lineTo(a.x+r*a.k,a.y);c.lineTo(b.x+r*b.k,b.y+1);c.lineTo(b.x+l*b.k,b.y+1);c.fill()}
 if(water){band(-dir*16,dir*100,color[2]);band(-dir*16.5,-dir*16,'#f6fff2')}
 band(-9.6,9.6,color[3]);if(idx%2===0)band(-9.6,9.6,'#ffffff05')
 for(let sign of [-1,1]){
 if(region===4){
 band(sign*.73,sign*.91,'#cc7d42')
 band(sign*2.4,sign*2.55,'#d78644')
 }else{
 band(sign*.08,sign*.21,'#ffbf36');band(sign*8.6,sign*8.8,'#eee')
 if(idx%4<2)band(sign*4,sign*4.15,'#f8f3de')
 }
 if(!open(s,idx,sign*dir)){
 let x=sign*9.5
 c.strokeStyle=region===4?'#754529':'#536173';c.lineWidth=Math.max(1,b.k*.23)
 c.beginPath();c.moveTo(a.x+x*a.k,a.y-.68*a.k);c.lineTo(b.x+x*b.k,b.y-.68*b.k);c.stroke()
 if(idx%2===0)c.fillRect(b.x+x*b.k,b.y-.74*b.k,b.k*.12,b.k*.74)
 }
 if(idx%7===0){
 let x=b.x+sign*11*b.k,k=b.k
 c.fillStyle=['#2e3948','#674832','#d6bb8f','#f7ece3','#8a3e2d','#73573f'][region];c.fillRect(x,b.y-k*5.6,k*(region===2?1:.24),k*5.6)
 c.fillStyle=['#ffd887','#326345','#b49265','#e9e9da','#873c27','#526531'][region];c.fillRect(x-k,b.y-5.7*k,k*2.8,k*.6)
 if(region===1){c.beginPath();c.ellipse(x,b.y-k*5.7,2*k,.55*k,.44,0,2*pi);c.fill()}
 }}
 if(run.i===1||run.i===4||run.i===5){
 let n=(idx-22)/30
 if(Number.isInteger(n)&&n>=0&&n<22&&idx>s.progress){
 let x=b.x+dir*[2,-1,-3,1][n%4]*b.k,k=b.k
 c.fillStyle='#ffd835';for(let side of [-1,1])c.fillRect(x+side*k*3.5,b.y-k*3.6,k*.22,k*3.6)
 c.fillRect(x-3.5*k,b.y-3.6*k,7*k,k*.2)
 }}
 a=b;if(b.y>h)break
 }
 }
 speed2D(c,w,h,s)
 if(!interior){
 let sink=s.loss==='water'||s.loss==='drop'?s.fall:0
 c.save();c.globalAlpha=clamp(1-sink*1.25,0,1)
 let lift=Math.min(.265,s.clearance*.091)
 if(s.inFlight){c.fillStyle='#39261773';c.beginPath();c.ellipse(.5*w,.755*h,.19*h,.04*h,0,0,pi*2);c.fill()}
 c.translate(w/2,h*(.633+sink*.28-lift-s.compression*.3))
 c.rotate(-s.roll);carImage(c,m,s.slip+opening*.46,0,0,h*.77,!s.inFlight);c.restore()
 if(s.loss==='water'){c.fillStyle='#a6e5ff';for(let k=0;k<60;k++){let a=k*2.41;c.fillRect(w/2+Math.sin(a)*h*(.15+sink*.31),h*(.76+sink*sink*.79-sink*(.36+.46*Math.cos(a))),6,4)}}
 if(s.sand&&!s.inFlight&&Math.abs(s.speed)>3){c.fillStyle='#ffb57435';for(let k=0;k<26+s.landing*20;k++){let t=((performance.now()*.001+k*.07)%1);c.beginPath();c.arc(w/2+(k%2?1:-1)*h*(.12+t*.27),h*(.74+t*.16),h*.145*t,0,pi*2);c.fill()}}
 }
}
