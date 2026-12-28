import {additions,loadModel} from './imports.js'
import seal from './seal.json'
import {groundY} from './hazards.js'
import * as T from 'three'
import {unzlibSync} from 'fflate'
import {region,pi,tex,halo,mesh,basic,V,asphaltUniforms,glow,rnd,clamp} from './world.js'
export const fleet=[
 {name:'كيا سيفيا',year:'1997',desc:'خفيفة ومتوازنة',acc:10.5,yaw:1,slide:.91,grip:3.1,top:44,rev:6900,r:.321,axles:[-1.294,1.242],w:.763,tail:[.65,.75,2.11],plate:[.303,2.149],stats:[74,88,62]},
 {name:'بي إم دبليو',year:'M3 · E30',desc:'دفع خلفي وانزلاق أسرع',acc:13.1,yaw:1.09,slide:1.22,grip:2.4,top:52,rev:7850,r:.3116,axles:[-1.35025,1.2409],w:.6973,tail:[.6,.63,2.162],plate:[.616,2.174],stats:[97,79,96]},
 {name:'تويوتا هايلكس',year:'2007',desc:'عزم قوي ووزن أثقل',acc:9.7,yaw:.88,slide:1.08,grip:1.98,top:39,rev:4600,r:.354,axles:[-1.719,1.29],w:.77,tail:[.813,.84,2.49],plate:[.5,2.615],stats:[65,62,78]}]
fleet.push(...additions)
function radius(id,i){return id===1?.3107:id===5&&i>=2?.364:id===6&&i>=2?.36:id===9&&i>=2?.322:fleet[id].r}
const colors=[
 '0a2352 0a0a0e 18273a 242634 515365 560110 c5cbd7 31313f 121c35 ef0123 f7f8ff 0737cf 3f8bff ff8501 ff8501 ff9906 873302 50020a 524d46 221c27 d3ecff 78777c a2b7c9 cbdff4 8793a4 0d0c17 141419 8d95a3 94c0d3 edf5ff 4f474e 4f4a40 940006 910005 63050b 4f4a40',
 'b90b12 17181a bbc2ca 0b1926 060810 7e8799 800000 e4edff 202331 ffffff c2b597 141519 565860 e72200 000000 ff870c 960208 ffe8b4',
 '000000 393641 000000 151719 000000 333335 000000 d1d1d4 000000 81848a 000000 c0c2c5 000000 555a60 000000 eb7c00 000000 888889 000000 c7c7c7 bcbcbc 000000 000000 dcdcdc 000000 101117 000000 e7e7df 000000 444448 000000 28292a 000000 777779 000000 0b1623 000000 a30306 bbbbbb 000000 000000 babac4 000000 17181a'
].map(s=>s.split(' ').map(t=>parseInt(t,16)))
const reflect=new T.CubeTexture(Array.from({length:6},(_,i)=>{
 let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,128)
 for(let [k,col] of [[0,'#405578'],[.28,'#9cbbdf'],[.43,'#fafbff'],[.485,'#f6cc9f'],[.49,'#1e2736'],[1,'#171b23']])g.addColorStop(k,col)
 ctx.fillStyle=i===2?'#556d91':i===3?'#121621':g;ctx.fillRect(0,0,128,128)
 if(i!==2&&i!==3)for(let j=0;j<24;j++){ctx.fillStyle=j%2?'#192435':'#2e3a4a';ctx.fillRect(j*6,50+rnd()*14,7,25);ctx.fillStyle='#ffefcd';ctx.fillRect(j*6,62,2,1)}
 return c}))
reflect.colorSpace=T.SRGBColorSpace;reflect.needsUpdate=true
export function lighting(scene){
 scene.add(new T.HemisphereLight(0xe4efff,0xa09498,1.52))
 let sun=new T.DirectionalLight(0xfff5e5,2.02);sun.position.set(-4,6,3);scene.add(sun)
 let lamp=new T.PointLight(0xffc288,90,17,2);scene.add(lamp);return lamp
}
export async function vehicle(id,q){
 const f=fleet[id],el=document.getElementById('data'+id)
 let bytes=el?Uint8Array.from(atob(el.textContent),c=>c.charCodeAt(0)):new Uint8Array(await (await fetch('./auto'+id+'.bin')).arrayBuffer())
 let data=unzlibSync(bytes),d=new DataView(data.buffer,data.byteOffset,data.length),car=new T.Group(),body=new T.Group(),stop=[],glass=[],mats={},rear=[]
 car.add(body)
 const wheels=Array.from({length:4},(_,i)=>{
 let hub=new T.Group(),wheel=new T.Group();wheel.name='spin'+i;hub.position.set((i%2?1:-1)*(i>1?([0,.70945,0,.848,.902,.772,.786,.728,.748,.765,.796,.733][id]||f.w):f.w),radius(id,i),f.axles[i>>1]);body.add(hub);hub.add(wheel);return wheel})
 const column=new T.Group(),steeringWheel=new T.Group()
 column.position.set(...(id===6?[-.396,.947,-.411]:[-.37,.735,-.19]));body.add(column);column.add(steeringWheel);wheels.push(steeringWheel)
 let lens=id>=3?null:tex(128,32,(c,w,h)=>{
 c.fillStyle='#ffdfdc';c.fillRect(0,0,w,h);c.fillStyle='#902320';for(let i=1;i<w;i+=4)c.fillRect(i,0,1,h);for(let j=0;j<h;j+=3)c.fillRect(0,j,w,1)
 })

 if(id>=3)await loadModel(data,id,q,body,wheels,stop,glass,mats,reflect)
 else for(let k=0;k<data.length;){
 let key=d.getUint32(k,true),nv=d.getUint32(k+4,true),ni=d.getUint32(k+8,true),i=key%100,w=(key/100|0)-1;k+=12
 let g=new T.BufferGeometry(),p=new Float32Array(nv*3),uv=[]
 let brake=[[32,33],[16],[37]][id].includes(i)
 for(let j=0;j<p.length;j++)p[j]=d.getInt16(k+j*2,true)/10000
 k+=nv*6
 if(brake){for(let j=0;j<p.length;j+=3)uv.push(Math.abs(p[j])*3,p[j+1]*6);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(data.buffer,data.byteOffset+k,nv*3).slice(),3,true));k+=nv*3
 const Type=nv>65535?Uint32Array:Uint16Array,b=Type.BYTES_PER_ELEMENT*ni;g.setIndex(new T.BufferAttribute(new Type(data.slice(k,k+b).buffer),1));k+=b
 let mat=mats[i]
 if(!mat){
 let paint=i===[0,0,27][id],window=i===[2,3,35][id],chrome=[[6,23],[2,5,10],[7,11,38,41]][id].includes(i)
 let color=colors[id][i],props={color,side:id===2?T.DoubleSide:T.FrontSide}
 mat=mats[i]=paint&&q===2?new T.MeshPhysicalMaterial({...props,envMap:reflect,metalness:.38,roughness:.21,clearcoat:1,clearcoatRoughness:.14}):new T.MeshPhongMaterial({...props,specular:paint?0x686868:chrome?0x888888:0x151515,shininess:paint?60:32,...(paint||window||chrome?{envMap:reflect,combine:T.MixOperation,reflectivity:window?.34:chrome?.4:id===1?.15:id===0?.095:.24}:{})})
 if(id===0&&[2,24,25].includes(i)){mat.transparent=true;mat.depthWrite=false;mat.opacity=i===2?.72:.29;mat.side=T.DoubleSide;glass.push(mat)}
 if(id===2&&i===20){mat.transparent=true;mat.depthWrite=false;mat.opacity=.19;mat.color.set(0x89b7db)}
 if(id===2&&i===1)mat.color.set(0x101b2a)
 if(brake){mat.emissive.set(0xff1204);mat.emissiveMap=lens;stop.push(mat)}
 if([[20,27,29],[7,17],[19,23,9]][id].includes(i))mat.emissive.set(0xcde1ff)
 if(!id&&[5,17].includes(i))mat.emissive.set(0x72050c)
 }
 if(w>=0){let v=wheels[w].parent.position;g.translate(-v.x,-v.y,-v.z);if(id===1&&w<2)g.rotateY(28.7*pi/180)}
 let caliper=id===1&&i===13
 let part=mesh(caliper?wheels[w].parent:w>=0?wheels[w]:body,g,mat)
 part.name=caliper?'caliper'+w:'part'+i
 if(!id&&i===2){mat.opacity=.85;mat.reflectivity=.16;mat.color.setHex(0x101c2f);mat.depthWrite=true}
 
 }
 for(let sign of [-1,1]){
 let [x,y,z]=f.tail
 rear.push(halo(body,0xff1807,.99,sign*x,y,z))
 let h=halo(body,0xff260b,1.24,sign*x,y,z);h.scale.y=.11;rear.push(h)
 }
 if(id<3){let plate=tex(512,144,(c,w,h)=>{
 c.fillStyle='#fffef0';c.fillRect(0,0,w,h);c.fillStyle='#10141a';c.fillRect(0,0,99,h)
 c.fillStyle='#fff';c.textAlign='center';c.font='bold 32px Arial';c.fillText('الأردن',50,60);c.font='bold 21px Arial';c.fillText('خاص',49,100)
 c.fillStyle='#151822';c.font='bold 92px Arial';c.fillText(['17 │ 1997','30 │ 1990','24 │ 2007'][id],300,104,380)
 })
 mesh(body,new T.PlaneGeometry(.51,.128),basic(0xffffff,{map:plate}),0,...f.plate)}

 if(!id){
 // Project the vinyl onto the actual window. The old lettering was a thin mesh.
 // Fit a smooth dark rubber seal over the stepped boundary of the original shell.
 const faces=[]
 for(let l=5;l<seal.length/3;l++)if(l%4)faces.push(l-5,l-4,l,l-5,l,l-1)
 const trimGeo=new T.BufferGeometry()
 trimGeo.setAttribute('position',new T.Float32BufferAttribute(seal,3));trimGeo.setIndex(faces)
 mesh(body,trimGeo,basic(0x101721,{side:T.DoubleSide}))
 const slogan='عينك يا لوح شاريها بطلوع الروح'
 const vinyl=tex(1536,256,(c,w,h)=>{
 c.textAlign='center';c.direction='rtl';c.textBaseline='middle'
 c.font='bold 135px Arial';c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#101823'
 c.strokeText(slogan,w/2,h/2,1460);c.fillStyle='#ffffff';c.fillText(slogan,w/2,h/2,1460)
 })
 const decal=new T.PlaneGeometry(1.04,.143,28,5),p=decal.attributes.position
 const ray=new T.Raycaster(),rear=body.getObjectByName('part2')
 for(let j=0;j<p.count;j++){
 let x=p.getX(j),y=1.146+p.getY(j)
 ray.set(new V(x,y,1.78),new V(0,0,-1))
 let hit=ray.intersectObject(rear,false)[0]
 let z=hit?.point.z??(1.32-(y-1.146)*1.5-.26*x*x)
 p.setXYZ(j,x,y,z+.005)
 }
 let ink=basic(0xffffff,{transparent:true,map:vinyl,toneMapped:false,depthWrite:false})
 mesh(body,decal,ink).renderOrder=2;glass.push(ink)
 const badge=tex(512,256,(c,w,h)=>{
 c.fillStyle='#090d14';c.beginPath();c.ellipse(256,128,250,122,0,0,2*pi);c.fill()
 c.lineWidth=19;c.strokeStyle='#ecf5ff';c.beginPath();c.ellipse(256,128,235,109,0,0,2*pi);c.stroke()
 c.fillStyle='#fff';c.textBaseline='middle';c.textAlign='center';c.font='900 172px Arial';c.fillText('KIA',255,137,341)
 })
 mesh(body,new T.PlaneGeometry(.154,.077),basic(0xffffff,{map:badge,transparent:true,toneMapped:false}),0,.728,2.131)
 }
 // The supplied S600 has a blank instrument binnacle.
 const needles=[]
 if(id===10){
 const gauges=tex(768,256,c=>{
 c.fillStyle='#0e1012';c.beginPath();c.roundRect(0,0,768,256,56);c.fill()
 c.textAlign='center';c.textBaseline='middle'
 for(const [x,r,count,max] of [[162,96,8,120],[384,122,13,260],[606,96,7,7]]){
 c.fillStyle='#191c20';c.strokeStyle='#83888b';c.lineWidth=5
 c.beginPath();c.arc(x,128,r,0,2*pi);c.fill();c.stroke()
 for(let j=0;j<=count*4;j++){
 const a=-2.32+j*4.64/(4*count)
 c.save();c.translate(x,128);c.rotate(a)
 c.fillStyle=max===7&&j>=24?'#ef4828':'#ffefcf';c.fillRect(-2,-r+6,4,j%4?7:17);c.restore()
 if(!(j%4)){c.font='bold 17px Arial';c.fillText(Math.round(max*j/count/4),x+Math.sin(a)*(r-36),128-Math.cos(a)*(r-36))}
 }
 c.font='16px Arial';c.fillStyle='#ddd5be';c.fillText(max===260?'km/h':max===7?'×1000':'°C',x,170)
 }
 })
 mesh(body,new T.PlaneGeometry(.36,.12),basic(0xffffff,{transparent:true,map:gauges,alphaTest:.5}),-.4,1.002,-.566)
 for(let j of [-1,0,1]){
 const pivot=new T.Group();body.add(pivot);pivot.position.set(-.4+j*.104,1.002,-.564)
 const len=j?.036:.048
 mesh(pivot,new T.PlaneGeometry(.0027,len),basic(0xff6026),0,len*.47,0);needles.push(pivot)
 }
 needles[0].rotation.z=-.69
 }
 const physical=Object.values(mats).filter(m=>m.isMeshPhysicalMaterial)
 let spin=0
 return {car,body,dispose(){car.removeFromParent();car.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();if(o.material?.map&&o.material.map!==glow)o.material.map.dispose();o.material?.dispose()});lens?.dispose()},
 update(dt,s,interior){
 body.visible=!((id===1||id===2)&&interior)
 for(let mat of physical){
 let map=car.parent?.environment?null:reflect
 if(mat.envMap!==map){mat.envMap=map;mat.needsUpdate=true}
 }
 for(let m of glass)m.visible=!interior
 if(needles.length){
 needles[1].rotation.z=2.32-4.64*Math.min(1,Math.abs(s.speed)*3.6/260)
 needles[2].rotation.z=2.32-4.64*(s.rpm||660)/7000
 }
 spin-=s.speed*dt/f.r
 wheels.forEach((w,i)=>{if(i===4){w.rotation.z=-s.steering*2.35;return}w.rotation.x=spin;w.parent.rotation.y=i<2?-s.steering*(id===1?.385:.45):0})
 for(let i=0;i<4;i++){
 const w=s.rig?.wheels[i]
 wheels[i].parent.position.y=(radius(id,i))+(w?clamp(w.travel,-s.rig.droop-.012,s.rig.bump+.015):0)
 }
 for(let m of stop)m.emissiveIntensity=s.braking?4.4:1.45
 for(let h of rear){h.visible=!interior;h.material.opacity=s.braking?1:.49}
 asphaltUniforms.stop.value=s.braking?1:0
 }}
}
export function trails(scene){
 const count=1024,arr=new Float32Array(count*18),geo=new T.BufferGeometry(),attr=new T.BufferAttribute(arr,3)
 geo.setAttribute('position',attr);attr.setUsage(T.DynamicDrawUsage)
 let skid=mesh(scene,geo,basic(0x070a10,{opacity:.66,transparent:true,depthWrite:false,side:T.DoubleSide}))
 skid.frustumCulled=false;skid.renderOrder=1;skid.visible=false;skid.material.forceSinglePass=true
 let last=null,idx=0,n=672,head=0,expires=0,used=0,emitted=0
 // Upload only the changed sections of each circular buffer, including wrap-around.
 function upload(attr,from,to){
 const size=attr.itemSize,length=attr.count
 if(from===to)return
 attr.clearUpdateRanges()
 attr.addUpdateRange(from*size,((to>from?to:length)-from)*size)
 if(to<from&&to)attr.addUpdateRange(0,to*size)
 attr.needsUpdate=true
 }
 let g=new T.BufferGeometry()
 const start=new Float32Array(n*3),vel=new Float32Array(n*3),birth=new Float32Array(n).fill(-99)
 for(let [name,a,size] of [['position',start,3],['velocity',vel,3],['born',birth,1]])g.setAttribute(name,new T.BufferAttribute(a,size).setUsage(T.DynamicDrawUsage))
 const dust=tex(128,128,c=>{
 for(let i=0;i<115;i++){
 const a=rnd()*2*pi,r=41*Math.sqrt(rnd()),x=64+Math.sin(a)*r,y=64+Math.cos(a)*r
 let g=c.createRadialGradient(x,y,0,x,y,9+rnd()*16)
 g.addColorStop(0,'rgba(255,255,255,'+(.11+.28*(1-r/41))+')');g.addColorStop(1,'rgba(255,255,255,0)')
 c.fillStyle=g;c.fillRect(x-26,y-26,52,52)
 }
 })
 let mat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{sand:{value:0},clock:{value:0},smoke:{value:glow},scale:{value:1}},
 vertexShader:`attribute float born;attribute vec3 velocity;uniform float clock,scale,sand;varying float life;
 void main(){
 float t=clock-born;life=clamp(t*mix(.63,.78,sand),0.,1.);
 vec3 p=position+velocity*t+vec3(.43*t*t,.65*t*t,0.);
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 if(life>=1.)gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=min(340.,scale*mix(1.18+life*5.,1.09+life*5.4,sand)/max(1.,-v.z));}`,
 fragmentShader:`uniform float sand;uniform sampler2D smoke;varying float life;
 void main(){float a=texture2D(smoke,gl_PointCoord).a;
 gl_FragColor=vec4(mix(mix(vec3(.88,.75,.8),vec3(.65,.74,.84),life),mix(vec3(.90,.54,.27),vec3(1.,.82,.57),min(1.,life*2.8)),sand),pow(a,.83)*mix(.71,.52,sand)*(1.-life)*(1.-life*.75));}`
 })
 let cloud=new T.Points(g,mat);cloud.visible=false;scene.add(cloud);cloud.frustumCulled=false;cloud.renderOrder=4
 return (s,dt,time,height,reset=false)=>{
 mat.uniforms.sand.value=s.sand?1:0;mat.uniforms.smoke.value=s.sand?dust:glow
 mat.uniforms.clock.value=time;mat.uniforms.scale.value=height
 if(reset){
 last=null;idx=head=used=emitted=expires=0
 skid.visible=cloud.visible=false
 return
 }
 cloud.visible=time<expires
 if(s.loss||s.inFlight||!s.burst&&!s.skidding&&(!s.sand||Math.abs(s.speed)<3)){last=null;return}
 if(!s.burst&&last&&s.p.distanceTo(last.p)<(s.sand?.27:s.q?.18:.39))return
 const prevHead=head,prevIdx=idx
 let f=new V(Math.sin(s.a),0,-Math.cos(s.a)),r=new V(-f.z,0,f.x),ends=[]
 for(let sign of [-1,1]){
 const rearWheel=s.rig?.wheels[sign<0?2:3],frontWheel=s.rig?.wheels[sign<0?0:1]
 const tire=rearWheel?.contact?rearWheel:frontWheel
 if(rearWheel&&!rearWheel.contact&&(!s.burst||!frontWheel.contact))continue
 let p=s.p.clone().addScaledVector(f,-fleet[s.car].axles[1]).addScaledVector(r,sign*.764).setY(.014)
 if(!s.sand){
 let a=p.clone().addScaledVector(r,-.105),b=p.clone().addScaledVector(r,.105)
 if(last&&!last.sand){
 let j=ends.length
 for(let q of [last.ends[j],a,b,b,last.ends[j+1],last.ends[j]]){q.toArray(arr,idx);idx=(idx+3)%arr.length}
 }
 ends.push(a,b)
 }
 const wake=clamp(Math.abs(s.speed)/27,.25,1.4)
 let count=rearWheel&&!rearWheel.contact?0:s.sand?Math.min(10,Math.ceil(dt*60*(1.76+wake*1.5+(s.skidding?1:0))*(s.q?1.1:.83))):s.q?2:1
 const burst=s.burst?Math.ceil((s.q?20:12)*s.burst):0
 for(let k=0;k<count+burst;k++){
 if(s.sand){
 let blast=k>=count,offset=blast?(frontWheel?.contact&&(!rearWheel.contact||rnd()<.5)?fleet[s.car].axles[1]-fleet[s.car].axles[0]:0)+(rnd()-.5)*.44:0
 let y=(region===4?(offset>1?frontWheel:tire).ground:groundY(s.index,s.offset))+.12
 start.set([p.x+f.x*offset,y+rnd()*.11,p.z+f.z*offset],head*3)
 const lateral=sign*(1.08+rnd()*2.45+wake*.83+(blast?4*s.burst:0))+s.slip*1.33
 const kick=Math.sign(s.speed)*rnd()*2.4*wake-s.speed*(.21+rnd()*.34)
 vel.set([r.x*lateral-f.x*kick,.58+rnd()*(.92+wake*1.6+(blast?2.3*s.burst:0)),r.z*lateral-f.z*kick],3*head)
 }else{
 p.clone().setY(.12+groundY(s.index,s.offset)).toArray(start,3*head)
 vel.set([rnd()*1.5-.75-f.x*2,rnd()*.8+.26,rnd()*1.5-.75-f.z*2],3*head)
 }
 birth[head]=time-rnd()*.08;head=(head+1)%n
 }
 }
 s.burst=0;last={ends,p:s.p.clone(),sand:s.sand}
 if(idx!==prevIdx){
 used=Math.min(arr.length,used+(idx-prevIdx+arr.length)%arr.length)
 geo.setDrawRange(0,used/3);skid.visible=true
 upload(attr,prevIdx/3,idx/3)
 }
 if(head!==prevHead){
 emitted=Math.min(n,emitted+(head-prevHead+n)%n)
 g.setDrawRange(0,emitted);cloud.visible=true;expires=time+1.6
 for(const a of Object.values(g.attributes))upload(a,prevHead,head)
 }
 }
}
