import {recordings,mixer} from './engine.js'
import {walls,chaseDistance} from './roam.js'
import {speedPass} from './motion.js'
import {resetJump,jump,sandSpeed,sandAt} from './jump.js'
let post
function drawGame(){
 renderer.render(scene,camera)
 post?.(camera,s,kia.car,inside)
}
import {groundY,coast,fences,collision,entrances} from './hazards.js'
import {surface} from './terrain.js'
let rail,land
function hit(kind,impact=1){
 if(!audio||mute||!master)return
 let splash=kind==='water',len=splash?1.16:.48,buf=audio.createBuffer(1,Math.ceil(len*audio.sampleRate),audio.sampleRate),v=buf.getChannelData(0),noise=0
 for(let i=0;i<v.length;i++){
 let t=i/audio.sampleRate;noise=noise*.85+(Math.random()-.5)*.44
 v[i]=kind==='landing'?impact*(Math.sin(t*335-270*t*t)+noise*1.1)*Math.exp(-t*14):splash?noise*3*Math.min(1,t*28)*Math.exp(-t*3):(noise*2.4+.35*Math.sin(3271*t)+.3*Math.sin(1761*t))*Math.exp(-t*10)
 }
 const fx=audio.createBufferSource();fx.buffer=buf;fx.connect(master);fx.start()
}
import {sprite,lite,showSprite,liteTown} from './lite.js'
let compat=false
import {levels,run,connect,record,unlocked,bestFor,total,startStage,tickStage,stageHud} from './stages.js'
import * as T from 'three'
import {panorama,route,region,names,glow,noise,landscape,asphaltUniforms as U,pi,V,clamp,track,at,step,N,period} from './world.js'
import {studio} from './studio.js'
import {vehicle,lighting,fleet,trails} from './vehicle.js'
const $=id=>document.getElementById(id),smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
let canvas=$('game'),mobile=matchMedia('(pointer:coarse)').matches
const keys={},buttons=new Map(),pointers=new Map(),keymap={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand',KeyN:'nitro',ShiftLeft:'nitro',ShiftRight:'nitro'}
let paused=false,inside=false,mute=false,ready=false,started=false,time=0,toast=0
const idleRpm=[850,955,780,790,840,930,800,865,720,800,660,790]
let audio,master,tires,wind,rush,mix

function soundOn(audition=false){
 if(!audition&&(mute||paused))return
 if(audio){if(audio.state==='suspended')audio.resume();return}
 if(!window.AudioContext)return
 audio=new AudioContext()
 master=audio.createGain();master.connect(audio.destination);master.gain.value=.32
 recordings().then(bank=>{mix=mixer(audio,master,bank);idle=0})
 let buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),d=buf.getChannelData(0)
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 function hiss(freq,q){
 let n=audio.createBufferSource();n.buffer=buf;n.loop=true;n.start()
 let bp=audio.createBiquadFilter();bp.type='bandpass';bp.Q.value=q;bp.frequency.value=freq
 let vol=audio.createGain();vol.gain.value=0;n.connect(bp).connect(vol).connect(master);return vol
 }
 rush=hiss(1870,.8);tires=hiss(1410,3);wind=hiss(380,.68)
}
function updateAudio(rpm,v,gear){
 if(!audio||mute||audio.state==='suspended')return
 const t=audio.currentTime
 mix?.(s.car,rpm,fleet[s.car].rev,!!keys.gas||s.boosting||keys.brake&&s.speed<0,inside,gear)
 for(const [param,value] of [[rush.gain,s.push*.087],[tires.gain,s.skidding&&!s.sand?.41:0],[wind.gain,v*.0035],[master.gain,mute||paused?0:.54]])param.setTargetAtTime(value,t,.038)
}
const s={car:0,q:0,p:new V(),a:0,course:0,steering:0,speed:0,slip:0,score:0,index:0,progress:0,combo:0,grace:0,skidding:false}
let camAngle=0,opening=1,idle=0
function note(str){$('notice').textContent=str;toast=1.4}
function spawn(reset=false){
 s.free=run.i===6
 if(reset){s.broken=new Set();rail?.reset();entrances(s,rail);land?.clear()}
 Object.assign(s,{ended:false,loss:'',outside:false,offTime:0,offset:reset?2.16:1.7,fall:0,entry:0,sand:region===4})
 kia.car.rotation.set(0,0,0)
 if(!reset){effects(s,0,0,1,true);land?.lift()}

 if(reset){s.score=0;s.progress=0;s.index=run.level.start;started=false;opening=1;time=0;effects(s,0,0,1,true)}
 s.p.copy(at(s.index,reset?2.16:1.7));s.course=s.a=camAngle=track[s.index].a
 if(s.free&&!region&&reset){
 s.p.set(59,0,64);s.a=s.course=camAngle=pi;s.outside=true
 for(let k=0;k<N;k++)if(track[k].p.distanceToSquared(s.p)<track[s.index].p.distanceToSquared(s.p))s.index=k
 s.offset=track[s.index].r.dot(s.p.clone().sub(track[s.index].p))
 }
 resetJump(s)
 if(reset)s.fuel=1
 Object.assign(s,{push:0,boosting:false,blur:0,cooldown:0})
 s.speed=s.slip=s.steering=s.grace=s.combo=0;s.skidding=s.braking=false;idle=0;note('')
}
const controls=new Set(Object.values(keymap)),fingers=new Map()
function clearKeys(){
 buttons.clear();pointers.clear();fingers.clear();refresh()
}
function pause(value){
 if(!ready||finished||garage||s.loss&&!s.ended)return
 idle=0;paused=value;clearKeys();$('pauseScreen').hidden=!paused;$('hud').hidden=paused
 if(value){menu();$('hintTurn').hidden=true}
 if(paused&&audio)master.gain.setTargetAtTime(0,audio.currentTime,.03)
 if(!paused)soundOn()
}
function toggleCamera(){
 idle=0;inside=!inside;camAngle=s.course;note(inside?'من داخل السيارة':'خلف السيارة')
}
function toggleSound(){
 idle=0;mute=!mute;$('waves').setAttribute('d',mute?'M16 9L22 15M22 9L16 15':'M16 9Q19 12 16 15M19 6Q25 12 19 18')
 if(!mute)soundOn()
 else if(master)master.gain.setTargetAtTime(0,audio.currentTime,.025)
}
function refresh(){
 idle=0
 const down=new Set([...buttons.values(),...pointers.values(),...fingers.values()])
 for(let id of controls){
 keys[id]=down.has(id)
 $(id).classList.toggle('on',keys[id])
 }
}
// Keep each finger bound to its initial button until lifted, even outside the button.
// Use the complete touch list for mobile browsers. Other devices use pointer capture.
const touchEvents='ontouchstart' in window && typeof TouchEvent!=='undefined'
function touchInput(e){
 if(paused||!ready||garage)return
 let changed=false
 if(e.type==='touchstart'){
 for(const finger of e.changedTouches){
 const id=finger.target.closest?.('button')?.id
 if(!controls.has(id))continue
 fingers.set(finger.identifier,id);changed=true
 }
 if(changed&&e.cancelable)e.preventDefault()
 }
 if(!fingers.size)return
 const remaining=new Set(Array.from(e.touches,t=>t.identifier))
 for(const id of fingers.keys())if(!remaining.has(id)){fingers.delete(id);changed=true}
 if(changed){refresh();if(e.type==='touchstart')soundOn()}
}
if(touchEvents)for(const type of ['touchstart','touchend','touchcancel'])
 document.addEventListener(type,touchInput,{capture:true,passive:false})
for(let id of controls){
 let button=$(id)
 button.onpointerdown=e=>{
 if((touchEvents&&e.pointerType==='touch')||paused||garage||!ready)return
 e.preventDefault()
 pointers.set(e.pointerId,id)
 if(button.hasPointerCapture?.(e.pointerId)===false)button.setPointerCapture(e.pointerId)
 refresh();soundOn()
 }
 button.onlostpointercapture=e=>{if(pointers.get(e.pointerId)===id)releasePointer(e)}
}
function releasePointer(e){if(pointers.delete(e.pointerId))refresh()}
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,releasePointer,true)
window.onkeydown=e=>{
 if(!ready||garage)return
 if(e.code in keymap)e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){pause(!paused);return}
 if(paused)return
 if(e.code==='KeyC')toggleCamera()
 if(e.code==='KeyR'&&!s.loss)spawn()
 if(e.code==='KeyM')toggleSound()
 if(keymap[e.code]){buttons.set(e.code,keymap[e.code]);refresh();soundOn()}
}
window.onkeyup=e=>{buttons.delete(e.code);refresh()}
$('cam').onclick=toggleCamera;$('sound').onclick=toggleSound
$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false)
$('recover').onclick=()=>{spawn();pause(false)}
$('restart').onclick=()=>begin(run.i)
let finished=false
function begin(i){
 if(!unlocked(i))return
 finished=false
 if(i!==6&&region!==i)rebuild(i)
 startStage(scene,kia,i);spawn(true);pause(false);stageHud(s);if(i===6)$('stageName').textContent='جولة حرّة  ·  '+names[region]
}
function menu(points=0){
 $('status').textContent=''
 $('pretitle').textContent=run.level.name+'   •   مجموع البطولة  '+total()
 $('heading').textContent=finished?(run.won?(run.i===5?'بطل الدرفت!':'كفو يا زلمة!'):s.loss==='water'?'وقعت بالبحر!':s.loss==='drop'?'وقعت عن الجبل!':s.loss==='out'?'خرجت عن المسار':'خلص الوقت'):'استراحة'
 $('hint').textContent=finished?(run.won?'نتيجة المرحلة  '+points+'   •   أفضل نتيجة  '+bestFor(run.i):s.loss?'خفّف قبل المنعطف. الضربة القوية بتكسر السياج.':'جرّب مرّة ثانية. '+run.level.task):s.free&&!region?'اربط الدائرتين بدرفت على شكل ٨. انتبه للحواف البرتقالية عند المنحدرات.':s.free?'الجولة الحرّة بلا مؤقّت. استكشف الخريطة وانتبه للبحر والمنحدرات.':s.outside?'ارجع من الفتحة قبل ما يخلص الوقت.':'اضغط مطوّلًا على النيترو للتسارع. الدرفت بشحنه أسرع. انتبه للسياج!'
 $('progress').textContent=finished?'نقاط الدرفت  '+Math.floor(s.score):run.level.task
 $('recover').hidden=finished
 $('resume').textContent=finished?(run.won?(run.i===5?'جولة حرّة':'المرحلة التالية'):'حاول مجدداً'):'كمّل'
 $('restart').hidden=finished&&!run.won
 $('resume').onclick=()=>finished?begin(run.i+(run.won?1:0)):pause(false)
 $('levelList').replaceChildren()
 levels.forEach((l,i)=>{
 let b=document.createElement('button'),d=document.createElement('small')
 b.disabled=!unlocked(i);b.className=run.i===i?'current':''
 b.textContent=(i===6?'':(i+1)+'  ·  ')+l.name
 d.textContent=b.disabled?'مقفلة':bestFor(i)?'★  '+bestFor(i):i===6?'بدون وقت':l.secs+' ث'
 b.append(d);b.onclick=()=>begin(i);$('levelList').append(b)
 })
 $('pauseScreen').querySelector('.panel').scrollTop=0
}
function finish(){
 s.ended=true;pause(true);finished=true
 let result=run.won?record(s):0
 menu(result)
}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
document.onfullscreenchange=()=>$('full').textContent=document.fullscreenElement?'تصغير':'ملء الشاشة'
$('flip').onclick=()=>$('stage').classList.toggle('flipped')
window.oncontextmenu=e=>e.preventDefault()
window.onblur=()=>{hush();clearKeys();if(started||audio)pause(true)}
window.addEventListener('pagehide',()=>{clearKeys()})
document.onvisibilitychange=()=>{if(document.hidden){pause(true);audio?.suspend()}}
for(let i=0;i<18;i++){let bar=document.createElement('i');if(i>13)bar.className='hot';$('rpm').append(bar)}
// Within R metres of the cached centre no point farther than nearest+2R
// can be the closest (triangle inequality). Rebuild only when leaving that disc.
const nearby=[],centre=new V()
let roadRef=null
function nearestRoad(p,prev){
 const radius=6
 if(roadRef!==track||centre.distanceToSquared(p)>radius*radius){
 centre.copy(p);roadRef=track;nearby.length=0
 let best=Infinity
 for(let k=0;k<N;k++)best=Math.min(best,track[k].p.distanceToSquared(p))
 const limit=(Math.sqrt(best)+2*radius+.000001)**2
 for(let k=0;k<N;k++)if(track[k].p.distanceToSquared(p)<=limit)nearby.push(k)
 }
 let d=Infinity,index=prev
 for(let i=0;i<nearby.length;i++){
 const k=nearby[i],dist=track[k].p.distanceToSquared(p)
 if(dist<d||(dist===d&&(k-prev+N)%N<(index-prev+N)%N)){d=dist;index=k}
 }
 return index
}
function drive(dt){
 if(s.loss){
 s.boosting=false;s.push=s.blur=0
 s.fall+=dt
 let v=s.entry*Math.exp(-4.8*s.fall)
 s.p.x+=Math.sin(s.course)*v*dt;s.p.z-=Math.cos(s.course)*v*dt;s.speed=v
 return
 }
 let f=fleet[s.car]
 let gas=+!!keys.gas,brake=+!!keys.brake,steer=+!!keys.right-+!!keys.left,hand=!!keys.hand
 s.cooldown=Math.max(0,s.cooldown-dt)
 s.boosting=!!keys.nitro&&!brake&&s.speed>=0&&s.fuel>0&&s.cooldown<=0&&!s.inFlight&&(!s.rig||s.rig.load>.05)
 if(s.boosting){
 gas=1;s.fuel=Math.max(0,s.fuel-dt/3)
 if(s.fuel<=0)s.cooldown=2.3
 }else if(!keys.nitro||s.cooldown>0)s.fuel=Math.min(1,s.fuel+dt*(s.skidding?.25:.105))
 s.push=smooth(s.push,s.boosting||s.inFlight&&keys.nitro&&s.fuel>.01?1:0,s.boosting?12:5,dt)
 if((gas||brake)&&!started){started=true;$('hintTurn').hidden=true}
 let v=s.speed,av=Math.abs(v),prev=s.index
 s.steering=smooth(s.steering,steer,(steer===0?8.7:6.8)*f.yaw,dt)
 let accel=gas*(v<0?18:f.acc+(s.car===2&&av<13?2:0))-brake*(v>0?23:11.4)
 s.sand=region===4||s.outside&&region!==0
 let loose=s.sand?(s.car===2?.65:1):0
 let friction=(av*.047+av*av*.0037+(hand?9:1.05)+Math.abs(s.slip)*3.7)*dt
 friction+=(loose*(.65+.048*av)+(s.outside&&(region||!s.free)?2.5:0))*dt

 if(s.boosting)accel+=18.5
 if(av>f.top&&!s.boosting)friction+=dt*(av-f.top)*.91
 if(s.rig){
 const resistance=1.05+(hand?9:0)+Math.abs(s.slip)*3.7+loose*(.37+.012*av)+(s.outside&&(region||!s.free)?2.5:0)
 v=sandSpeed(s,v,accel,resistance,dt,s.boosting)
 friction=0
 }else v+=accel*(1-.105*loose)*dt
 s.speed=v=Math.sign(v)*Math.max(0,Math.min(v<0?16:s.boosting?f.top+17:Math.max(f.top,av),Math.abs(v)-friction))
 s.braking=brake||hand;s.hand=hand
 let yaw=(1-loose*.06)*f.yaw*s.steering*Math.sign(v)*Math.min(1,av/6)*(1.18-.013*av)*(hand?1.29:1)
 let drift=clamp((av-6)/10,0,1)
 let aim=(1+.22*loose)*f.slide*s.steering*drift*(hand?1.04:.44*gas+.18)
 if(hand&&Math.abs(steer)<.1)aim=s.slip
 if(s.rig){
 const r=s.rig
 yaw*=Math.min(1,r.load)
 if(s.inFlight){yaw=0;aim=s.slip+r.yawRate*dt;s.slip=aim}
 r.sideForce=clamp(v*yaw,-8,8)
 }
 s.slip=smooth(s.slip,aim,(hand?5:Math.sign(aim)!==Math.sign(s.slip)?f.grip*1.25:f.grip)*(1-.17*loose),dt)
 const oldHeading=s.a
 s.course+=yaw*dt
 s.a=s.course+s.slip
 if(s.rig&&!s.inFlight)s.rig.yawRate=smooth(s.rig.yawRate,(s.a-oldHeading)/dt,10,dt)
 s.p.x+=Math.sin(s.course)*v*dt;s.p.z-=Math.cos(s.course)*v*dt
 if(s.free&&s.outside){
 walls(s,dt,hit)
 s.index=nearestRoad(s.p,prev)
 }else{
 let min=Infinity
 for(let j=-5;j<=5;j++){
 const k=(prev+j+N)%N,d=track[k].p.distanceToSquared(s.p)
 if(d<min){min=d;s.index=k}
 }
 }
 let d=s.index-prev;if(d>N/2)d-=N;if(d<-N/2)d+=N
 let oldLap=Math.floor(s.progress/N);s.progress+=d;if(!s.free&&Math.floor(s.progress/N)>oldLap&&s.progress>=N)note('اللفة '+(oldLap+2))
 let {r,a,p}=track[s.index],offset=r.dot(s.p.clone().sub(p)),angle=wrap(s.a-a)
 let limit=8.6-1.28*Math.abs(Math.sin(angle))
 collision(s,offset,limit,a,r,dt,rail,note,hit)
 if(s.loss)return
 jump(s,dt,hit)
 if(s.rig&&!s.inFlight&&Math.cos(s.pitch)*Math.cos(s.roll)<.18){spawn();note("انقلبت السيارة! رجّعناك عالحلبة");return}
 s.skidding=!s.inFlight&&(s.free||!s.outside)&&(Math.abs(s.slip)>.185||hand)&&av>6
 if(s.skidding&&v>7&&Math.abs(s.slip)>.15&&(s.free||Math.cos(s.course-a)>.43)){
 s.combo+=dt;s.grace=1.3;s.score+=dt*av*Math.abs(s.slip)*14*multi()
 }else if((s.grace-=dt)<0)s.combo=0
}
function multi(){return Math.min(5,1+Math.floor(s.combo/1.35)*.5)}
function setText(id,value){
 if($(id).textContent!==value)$(id).textContent=value
}
let litBars=-1,shownFuel=-1
function hud(dt){
 let v=Math.abs(s.speed),kph=Math.round(v*3.6),gear=1+[45,79,111,143].filter(x=>kph>=x).length
 const red=fleet[s.car].rev,atRest=idleRpm[s.car]
 const roadRPM=gear===1?kph/45*.9:.51+.4*(kph-[0,0,45,79,111,143][gear])/(gear===5?70:34)
 let rpm=clamp(Math.max(atRest,roadRPM*red)+(keys.gas||s.boosting?420:0)+Math.abs(s.slip)*1050,atRest,red)
 s.rpm=rpm
 if(inside&&(s.car===1||s.car===2||compat)){
 $('cluster').style.setProperty('--needle',(-116+rpm*247/fleet[s.car].rev)+'deg')
 $('cluster').style.setProperty('--needle2',(-116+kph*1.2)+'deg')
 }
 if(shownFuel!==s.fuel){shownFuel=s.fuel;$('fill').style.transform='scaleX('+s.fuel+')'}
 $('nitro').classList.toggle('live',s.boosting)
 $('nitro').classList.toggle('empty',s.cooldown>0)
 setText('speed',String(kph).padStart(3,'0'));setText('gear',kph<1?'ن':s.speed<0?'خ':String(gear))
 setText('score',String(Math.floor(s.score)).padStart(6,'0'))
 setText('chain',s.combo>0?'درفت  ×'+multi().toFixed(1):'')
 const count=Math.ceil(rpm*18/red)
 if(litBars!==count){
 const bars=$('rpm').children
 for(let i=Math.max(0,Math.min(count,litBars));i<Math.max(count,litBars);i++)bars[i].classList.toggle('lit',i<count)
 litBars=count
 }
 if((toast-=dt)<0)setText('notice',!s.free&&s.outside&&!s.loss?'ارجع للمسار  '+Math.ceil(6-s.offTime):'')
 updateAudio(rpm,v,gear)
}
let renderer,scene,camera,sky,kia,effects,quality=1,world,lamp,room,garage=false,angle=2.34,choice=0,mode=0,busy=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function resize(){
 idle=0
 let w=$('stage').clientWidth,h=$('stage').clientHeight
 renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1),2,Math.sqrt(([520000,1000000,mobile?1600000:2200000][mode])/(w*h)))*quality)
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(garage&&!busy)preview()
}
function view(dt){
 let v=Math.abs(s.speed),aspect=camera.aspect,portrait=aspect<1
 let dune=s.rig,base=dune?s.height:groundY(s.index,s.offset||0)
 let falling=s.loss==='water'||s.loss==='drop'
 if(falling)base-=Math.min(6,3.95*s.fall*s.fall)
 kia.car.position.copy(s.p).setY(base)
 kia.car.rotation.set(falling?Math.sign(s.entry)*s.fall*.87:0,-s.a,falling?s.fall*.53:0,'YXZ')
 if(dune){kia.car.rotation.x=s.pitch;kia.car.rotation.z=s.roll}
 if(s.outside&&coast()&&s.offset<0&&!falling){kia.car.rotation.z=-.13*Math.cos(s.a-track[s.index].a);kia.car.rotation.x=-.13*Math.sin(s.a-track[s.index].a)}
 rail?.update(dt,s.fall);land?.update(s,time)
 
 kia.update(dt,s,inside&&!s.loss)
 if(!compat&&!region){
 const near=Math.round((s.index*step-7)/period)*period+7
 lamp.position.copy(at(near/step,-7,7.9))
 }
 U.car.value.copy(s.p);U.dir.value.set(Math.sin(s.a),-Math.cos(s.a));s.blur=reduced?0:clamp((v-6)/35,0,1)*(.56+.33*s.push)+s.push*clamp(v/18,0,1)*.42
 U.blur.value=s.q?s.blur:0
 if(started)opening=smooth(opening,0,2.45,dt)
 camAngle+=wrap(s.course+.19*s.slip-camAngle)*(1-Math.exp(-5.4*dt))
 $('dash').hidden=!(inside&&(s.car===1||s.car===2)&&!s.loss)
 if(inside&&(s.car===1||s.car===2||compat))$('rim').style.transform='translateX(-50%) rotate('+(s.steering*110)+'deg)'
 if(compat){$('dash').hidden=!inside||!!s.loss;lite(canvas,s,kia,inside&&!s.loss,opening,run);return}
 if(inside&&!s.loss){
 camera.fov=portrait?88:clamp(81/aspect**.54,54,71)+(s.car===4||s.car===11?7:0)
 camera.position.set(...(fleet[s.car].eye||[-.368,[1.084,1.12,1.52][s.car],.307])).applyQuaternion(kia.car.quaternion).add(kia.car.position)
 let a=s.a-.29*s.slip
 camera.lookAt(camera.position.clone().add(new V(Math.sin(a),-.087+s.pitch*.86,-Math.cos(a))))
 }else{
 let a=camAngle+opening*(coast()?-.68:region===5?.29:portrait?.46:.485),back=new V(-Math.sin(a),0,Math.cos(a))
 let dist=(region===5?.94*opening:0)+(s.car===11?1.72:s.car===10?1.05:s.car===4?1.95:s.car===2?1.05:s.car===3?.55:0)+(portrait?6.5+(1-aspect)*2.1:6.96)+v*.035
 let climb=0
 if(s.free&&s.outside){const d=chaseDistance(s.p,back,dist);climb=(dist-d)*.52;dist=d}
 camera.fov=(portrait?66:clamp(56-4*aspect,44,52))+v*.16+(region===5?4:0)
 camera.position.copy(s.p).addScaledVector(back,dist).setY(2.38+climb-opening*(coast()?-.8:region===5?.67:.65)+v*.011+(falling?s.fall*1.8:0)+(dune?Math.max(dune.camY-.24*s.clearance-2.85*dune.camPitch,sandAt(s.index,camera.position.x,camera.position.z,dune)-1.03):0))
 let target=s.p.clone().addScaledVector(back,-1.4+opening*.8).setY((portrait?1.08:.76)+opening*(region===5?.62:.005)+(region===5?.11:0)+(falling?Math.max(-1.7,base):base)+(dune?.85*dune.camPitch-.22*s.clearance+(dune.camY-base)*.36:0))
 camera.lookAt(target)
 }
 if(!reduced){
 camera.fov+=s.push*(inside?7:8.7)

 }
 camera.updateProjectionMatrix()
 sky.position.copy(camera.position)
 effects(s,dt,time,canvas.height)
}
let last=0,perf=0,frames=0
function frame(t){
 requestAnimationFrame(frame)
 let real=(t-last)/1000||.016,dt=clamp(real,.001,.08);last=t
 if(paused)return
 if(s.speed===0&&!s.inFlight&&!Object.values(keys).some(Boolean)&&toast<=0)idle+=dt
 else idle=0
 if(idle>2.4&&!s.loss&&(!s.outside||s.free)&&(!started||s.free)){
 if(!coast()&&s.fuel>=1)return
 if(coast()&&t-(s.lastIdle||0)<90){time+=dt;return}
 }
 s.lastIdle=t
 time+=dt
 if(s.rig){
 s.rig.remainder=(s.rig.remainder||0)+dt
 while(s.rig.remainder>=1/120){s.rig.remainder-=1/120;drive(1/120)}
 }else for(let i=0,n=Math.ceil(dt*100);i<n;i++)drive(dt/n)
 const ended=s.loss?s.fall>(s.loss==='out'?.64:1.32):started&&tickStage(s,dt,note);stageHud(s);view(dt);hud(dt);drawGame();if(ended)finish()
 if(time>1&&idle<2.4&&quality>.75){perf+=real;frames++;if(frames>55){if(perf/frames>.032){quality*=.82;resize()}perf=frames=0}}
}
function rebuild(index){
 if(world){
 scene.remove(world)
 let used=new Set([glow,noise])
 world.traverse(o=>{
 o.userData.free?.()
 for(let v of [o.geometry,o.material,o.material?.map,o.material?.uniforms?.road?.value,o.isInstancedMesh?o:null])if(v&&!used.has(v)){v.dispose();used.add(v)}
 })
 }
 route(index)
 if(compat){liteTown();return}
 world=new T.Group();scene.add(world)
 rail=fences(world,s);land=surface(world,scene,renderer,mode);sky=panorama(renderer,world,mode);landscape(world,mode)
 scene.fog.color.setHex([0x364767,0xd4c3ac,0xc6bd9b,0xd49880,0xe39362,0xcbb8a4][index])
 scene.fog.density=[.0068,.007,.008,.006,.007,.0039][index]
 lamp.intensity=index?0:90
}
for(let [i,name] of names.entries()){
 let b=document.createElement('button');b.textContent=i?name:'ساحة عمّان';b.onclick=()=>{if(region!==i)rebuild(i);begin(6)};$('maps').append(b)
}
function preview(){
 if(!garage||!kia)return
 if(compat){showSprite(canvas,kia,angle);return}
 const w=$('stage').clientWidth,h=$('stage').clientHeight
 const rad=(choice===11?7.95:choice===10?7.5:choice===4?8.5:choice===2?7.07:choice>=3?6.83:6.14)*Math.max(1.02,2.03/(w/h))
 camera.fov=35;camera.setViewOffset(w,h,w*.181,0,w,h)
 camera.position.set(Math.sin(angle)*rad,rad*.21+.56,Math.cos(angle)*rad)
 camera.lookAt(0,choice===11?1.11:choice===4?1.02:choice===2?.89:.7,0);renderer.render(room,camera)
}
function labels(){
 const f=fleet[choice]
 $('carName').textContent=f.name;$('year').textContent=f.year;$('desc').textContent=f.desc+(compat?' · وضع التوافق':'')
 $('page').textContent=String(choice+1).padStart(2,'0')+' / '+fleet.length
 $('specs').querySelectorAll('i').forEach((b,i)=>b.style.width=f.stats[i]+'%')
 for(let id of ['cars','qualities'])Array.from($(id).children).forEach((b,i)=>b.classList.toggle('chosen',i===(id==='cars'?choice:mode)))
 $('apply').textContent=choice!==s.car&&started?'تبديل وإعادة الجولة':started?'كمّل':'انطلق'
}
let testFrame=0
function hush(){
 cancelAnimationFrame(testFrame);testFrame=0;$('audition').classList.remove('chosen');$('audition').textContent='اسمع المحرّك'
 if(audio&&garage)master.gain.setTargetAtTime(0,audio.currentTime,.025)
}
$('audition').onclick=()=>{
 if(testFrame){hush();return}
 if(busy)return
 soundOn(true)
 if(!audio)return
 const t0=audio.currentTime
 for(const ch of [wind,tires,rush])ch.gain.setTargetAtTime(0,t0,.01)
 $('audition').classList.add('chosen');$('audition').textContent='إيقاف الصوت'
 function rev(){
 const t=audio.currentTime-t0
 if(!garage||t>=5){hush();return}
 const r=t<.49?0:t<2.39?.9*(t-.49)/1.9:t<3.6?.51+.39*(t-2.39)/1.21:.9-(t-3.6)*.68
 const red=fleet[choice].rev
 mix?.(choice,Math.max(idleRpm[choice],r*red),red,t>.49&&t<3.6,false,t<2.39?1:2)
 master.gain.setTargetAtTime(.54,audio.currentTime,.034)
 testFrame=requestAnimationFrame(rev)
 }
 rev()
}
async function select(id,q){
 hush()
 if(busy)return
 busy=true;$('apply').disabled=true
 try{
 if(choice!==id||(mode===2)!==(q===2)){
 let next=await (compat?sprite:vehicle)(id,q)
 kia.dispose();kia=next;room.add(kia.car);choice=id
 }
 mode=q;quality=1;resize();labels();preview()
 }catch(e){console.error(e);$('desc').textContent='تعذّر تحميل السيارة'}
 finally{busy=false;$('apply').disabled=false}
}
for(let i=0;i<fleet.length;i++){
 $('cars').children[i].onclick=()=>select(i,mode)
 if(i<3)$('qualities').children[i].onclick=()=>select(choice,i)
}
$('copyright').onclick=()=>$('sources').hidden=false
$('closeSources').onclick=()=>$('sources').hidden=true
$('pit').onclick=()=>{
 if(!ready||paused||s.loss)return
 pause(true);garage=true;$('pauseScreen').hidden=true;$('garage').hidden=false;$('dash').hidden=true
 room??=compat?new T.Scene():studio();room.add(kia.car);kia.car.position.set(0,0,0);kia.car.rotation.set(0,0,0)
 kia.update(0,{speed:0,steering:0,slip:0},false)
 angle=2.34;labels();preview()
}
$('show').onpointerdown=e=>{
 let ctl=$('show');ctl.setPointerCapture(e.pointerId)
 let x=e.clientX,y=e.clientY
 ctl.onpointermove=ev=>{
 if(!ctl.hasPointerCapture(ev.pointerId))return
 angle+=.011*(innerWidth>=innerHeight?ev.clientX-x:(ev.clientY-y)*($('stage').classList.contains('flipped')?-1:1))
 x=ev.clientX;y=ev.clientY;preview()
 }
}
$('apply').onclick=()=>{
 if(busy)return
 hush();garage=false;camera.clearViewOffset();$('garage').hidden=true;scene.add(kia.car)
 let changed=s.car!==choice
 s.car=choice
 if(s.q!==mode){s.q=mode;rebuild(region)}
 $('qualityLabel').textContent=compat?'توافق':$('qualities').children[mode].textContent
 if(changed)begin(run.i);else pause(false)
 view(0);drawGame();last=performance.now()
}
async function boot(){
 let gl=canvas.getContext('webgl2',{alpha:true,antialias:false})
 compat=!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2048
 if(gl&&compat){
 const fresh=document.createElement('canvas');fresh.id='game';canvas.replaceWith(fresh);canvas=fresh
 }
 renderer=compat?{setPixelRatio(k){this.r=k},setSize(w,h){canvas.width=w*this.r;canvas.height=h*this.r},render(){}}:new T.WebGLRenderer({canvas,context:gl,antialias:false,alpha:true})
 if(compat){$('qualityLabel').textContent='توافق';$('desc').textContent='وضع التوافق'}
 if(!compat)post=speedPass(renderer)
 camera=new T.PerspectiveCamera(50,1,.034,520);scene=new T.Scene()
 scene.fog=new T.FogExp2(0x364767,.009)
 resize();window.addEventListener('resize',resize);new ResizeObserver(resize).observe($('stage'))
 lamp=lighting(scene);rebuild(0)
 kia=await (compat?sprite:vehicle)(0,0);scene.add(kia.car);effects=compat?()=>{}:trails(scene)
 await Promise.race([connect(),new Promise(resolve=>setTimeout(resolve,3200))]);startStage(scene,kia,0);spawn(true);stageHud(s);view(0);hud(0)
 renderer.render(scene,camera)
 $('load').hidden=true;ready=true;last=performance.now();requestAnimationFrame(frame)
}
boot().catch(e=>{console.error(e);$('loading').textContent='تعذّر التحميل. افتح اللعبة بمتصفح يدعم WebGL 2.'})
