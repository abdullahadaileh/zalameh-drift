import {buildAmman} from './amman.js'
import {register,clearMap} from './roam.js'
import {groundY,chasms,ravine} from './hazards.js'
import {karak} from './karak.js'
import {rockMaterial,shadeStamp} from './terrain.js'
import * as T from 'three'
export const pi=Math.PI, V=T.Vector3, clamp=T.MathUtils.clamp
let seed=738
export function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
export function tex(w,h,draw,color=true){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace
 t.anisotropy=4;return t
}
export function basic(color,options={}){return new T.MeshBasicMaterial({color,...options})}
export function mesh(parent,g,m,x=0,y=0,z=0){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj
}
function noiseMap(n){
 let t=tex(n,n,(c,w,h)=>{
 let im=c.createImageData(w,h)
 for(let i=0;i<im.data.length;i+=4){for(let j=0;j<3;j++)im.data[i+j]=rnd()*255;im.data[i+3]=255}
 c.putImageData(im,0,0)
 },false);t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
export const noise=noiseMap(512)
function skyline(c,w,h){
 function box(x,y,b,d,col){c.fillStyle=col;c.fillRect(x,y,b,d)}
 function hill(x,k){return h*(.68+.042*k)+Math.sin(x*.005+k*8)*36+Math.cos(.015*x+k)*14+Math.sin(.022*x-k*3)*9}
 for(let i=0;i<2200;i++){let x=rnd()*w,y=rnd()*h*.55;box(x,y,1.4,1.4,'rgba(230,245,255,'+rnd()*.8+')')}
 for(let k=0;k<6;k++){
 let col=['#535274','#414669','#2f3a59','#202e46','#162035','#0b1629'][k]
 for(let x=0;x<w;){let y=hill(x,k)-rnd()*13,b=4+rnd()*14
 box(x,y,b+1,h,col)
 if(k<5)for(let z=0;z<10;z++){let size=rnd()*2.5+.8
 box(x+rnd()*b,y+2+rnd()*54,size,size*.74,['#ffd28f','#ffdb94','#ffffff','#fd8d49','#92cfff','#ffd593'][Math.floor(6*rnd())])}
 x+=b}
 if(k==1)for(let [angle,hh,b] of [[.41,87,27],[.435,105,23],[.58,133,36],[.64,79,28],[.70,99,26],[.79,64,18],[-.77,116,34],[-.8,104,33],[2.4,122,44],[2.44,111,33],[-2,88,21]]){
 let x=w*(.5+angle/(2*pi)),y=hill(x,2)-hh
 box(x,y,b,hh+60,'#1d2940');box(x+4,y-6,b-9,6,'#2b3956');box(x+6,y-14,1,10,'#141d37');box(x+6,y-14,2,2,'#ff4433')
 for(let j=3;j<hh;j+=5)for(let i=3;i<b-2;i+=4)if(rnd()<.55)box(x+i,y+j,2,2,rnd()<.5?'#ffd990':'#78c8ff')
 box(x,y,2,hh,angle==.58?'#ffbe76':'#7a99d8');box(x,y,b,2,'#ffcc88')}
 }
}
export function makeSky(renderer,scene){
 const rt=new T.WebGLRenderTarget(3072,640,{minFilter:T.LinearFilter,depthBuffer:false,wrapS:T.RepeatWrapping})
 let bake=new T.Scene()
 const full='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
 mesh(bake,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{n:{value:noise}},vertexShader:full,fragmentShader:`
 varying vec2 v;uniform sampler2D n;
 float noise3(vec3 p){
 vec3 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 vec2 uv=i.xy+vec2(37,17)*i.z+f.xy;
 vec2 a=textureLod(n,(uv+.5)/512.,0.).rg;
 float b=textureLod(n,(uv+vec2(37,17)+.5)/512.,0.).r;
 return mix(a.r,b,f.z);}
 float fb(vec3 p){return .55*noise3(p)+.26*noise3(p*2.15)+.13*noise3(p*4.5)+.06*noise3(p*9.);}
 void main(){
 float a=(v.x-.5)*6.2831853;
 float y=v.y*1.3-.23;
 vec3 rd=normalize(vec3(sin(a),y,-cos(a)));
 vec3 moon=normalize(vec3(sin(.818),.157,-cos(.818)));
 float d=length(moon-rd);
 vec3 col=mix(vec3(.047,.088,.202),vec3(.21,.43,.7),exp(-max(0.,y-.08)*4.));
 col=mix(col,vec3(.98,.54,.35),.65*exp(-abs(y-.02)*10.));
 col+=vec3(.52,.68,.81)*(.6*exp(-d*6.)+.5*exp(-d*22.));
 float rock=fb(rd*96.)+.17*noise3(rd*300.);
 col=mix(col,vec3(1.02,1.07,1.14)-.4*max(0.,rock-.36),1.-smoothstep(.042,.044,d));
 if(y>.024){
 float light=0.,alpha=0.;
 for(int i=0;i<13;i++){
 float h=float(i)/12.;
 vec3 p=rd*((.67+h*.35)/rd.y);
 float den=smoothstep(.47,.66,fb(p*vec3(1.1,3.,.9)+4.)-.16*abs(2.*h-1.));
 light+=(1.-alpha)*den*(.55+h*.85);
 alpha+=(1.-alpha)*den;
 if(alpha>.985)break;}
 vec3 cloud=(vec3(.12,.19,.35)+vec3(.48,.63,.81)*exp(-d*5.))*light;
 col=mix(col,col*(1.-alpha)+cloud,smoothstep(.035,.27,y)*.68);}
 gl_FragColor=vec4(col,1.);
 }`}))
 renderer.setRenderTarget(rt);renderer.render(bake,new T.Camera());renderer.setRenderTarget(null)
 const width=Math.min(4096,renderer.capabilities.maxTextureSize)
 const city=tex(width,768,c=>{c.scale(width/8192,1);skyline(c,8192,768)},false)
 city.wrapS=T.RepeatWrapping
 let sky=mesh(scene,new T.SphereGeometry(450,48,24),new T.ShaderMaterial({
 uniforms:{cloud:{value:rt.texture},city:{value:city}},side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;uniform sampler2D cloud,city;
 void main(){float u=atan(p.x,-p.z)/6.2831853+.5;float y=p.y/length(p.xz);
 vec3 c=texture2D(cloud,vec2(u,(y+.23)/1.3)).rgb;
 vec4 b=texture2D(city,vec2(u,y/.59+.275));
 gl_FragColor=vec4(mix(c,b.rgb,b.a),1.);}`
 }))
 sky.userData.free=()=>{rt.dispose();city.dispose();bake.children[0].geometry.dispose();bake.children[0].material.dispose()}
 sky.renderOrder=-10
 return sky
}
export let length,N,step,lamps,period,track,region=0
export const names=['عمّان','العقبة','جرش','البحر الميت','وادي رم','الكرك']
const routes=[[[0,0],[0,-43],[-29,-92],[-109,-132],[-139,-205],[-72,-263],[35,-212],[118,-231],[188,-312],[269,-310],[304,-247],[254,-177],[142,-135],[111,-48],[188,46],[178,126],[76,184],[-36,160],[-70,106],[-19,55]],
 [[0,0],[0,-110],[25,-171],[86,-198],[132,-171],[154,-112],[136,-58],[142,19],[207,72],[214,153],[167,216],[90,191],[64,115],[18,81]],
 [[0,0],[0,-58],[43,-92],[109,-84],[147,-133],[140,-199],[185,-225],[233,-199],[256,-130],[203,-37],[222,26],[175,77],[118,39],[106,-15],[69,-25],[46,33],[-3,58]],
 [[0,0],[0,-71],[54,-151],[36,-206],[73,-271],[51,-354],[118,-413],[198,-395],[211,-314],[156,-241],[183,-169],[133,-110],[129,-48],[179,37],[129,113],[38,97]],
 [[0,0],[0,-50],[-44,-111],[-15,-160],[69,-193],[127,-159],[103,-103],[57,-77],[69,-18],[143,-33],[195,-88],[248,-44],[243,19],[184,65],[164,119],[100,139],[43,105],[50,59],[9,39]],
 [[0,0],[0,-49],[-47,-106],[-114,-140],[-112,-215],[-46,-265],[25,-249],[95,-304],[172,-282],[186,-209],[154,-146],[204,-87],[184,-12],[114,20],[91,94],[26,143],[-36,110],[-25,58]]]
export function route(i){
 clearMap();region=i;seed=738+i
 const path=new T.CatmullRomCurve3(routes[i].map(([x,z])=>new V(x,0,z)),true)
path.arcLengthDivisions=3000;path.updateArcLengths()
length=path.getLength();N=Math.round(length/2);step=length/N;lamps=Math.round(length/38);period=length/lamps;asphaltUniforms.per.value=period;asphaltUniforms.day.value=i?1:0
track=Array.from({length:N},(_,i)=>{
 let p=path.getPointAt(i/N),f=path.getTangentAt(i/N),r=new V(-f.z,0,f.x)
 return {p,f,r,a:Math.atan2(f.x,-f.z)}
})
}
export function at(i,offset=0,y=0){
 let j=((i%N)+N)%N,k=Math.floor(j),a=track[k],b=track[(k+1)%N]
 return a.p.clone().lerp(b.p,j-k).addScaledVector(a.r,offset*(1-j+k)).addScaledVector(b.r,offset*(j-k)).setY(y)
}
export function inst(scene,g,m,poses){
 let obj=new T.InstancedMesh(g,m,poses.length),o=new T.Object3D()
 poses.forEach(([p,a=0,x=1,y=1,z=1,pitch=0],i)=>{o.position.copy(p);o.rotation.set(pitch,-a,0,'YXZ');o.scale.set(x,y,z);o.updateMatrix();obj.setMatrixAt(i,o.matrix)})
 scene.add(obj);return obj
}
function strip(scene,coords,m){
 const v=[],uv=[],idx=[],n=coords.length
 for(let i=0;i<=N;i++)for(let j=0;j<n;j++){
 let [x,y,u=x]=coords[j]
 v.push(...at(i,x,y).toArray());uv.push(u,i*step)
 let k=i*n+j;if(j>0&&i>0)idx.push(k-n-1,k-n,k,k-n-1,k,k-1)
 }
 let g=new T.BufferGeometry();g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 m.side=T.DoubleSide;return mesh(scene,g,m)
}
export const asphaltUniforms={
 day:{value:0},car:{value:new V()},dir:{value:new T.Vector2()},grain:{value:noise},per:{value:period},stop:{value:0},blur:{value:0}
}
function asphalt(sz){
 let t=tex(sz,sz,(c,w,h)=>{
 let d=c.createImageData(w,h)
 for(let i=0;i<d.data.length;i+=4){let q=128+(rnd()+rnd()-1)*128;d.data[i]=q;d.data[i+1]=q;d.data[i+2]=q;d.data[i+3]=255}
 c.putImageData(d,0,0)
 for(let k=0;k<80;k++){let x=rnd()*w,y=rnd()*h;c.strokeStyle='#0b0f1c55';c.beginPath();c.moveTo(x,y)
 for(let i=0;i<13;i++)c.lineTo(x+=15*rnd()-6,y+=rnd()*12);c.stroke()}
 },false);t.wrapS=t.wrapT=T.RepeatWrapping
 asphaltUniforms.road={value:t}
 return new T.ShaderMaterial({uniforms:asphaltUniforms,vertexShader:`
 varying vec2 v;varying vec3 p;
 void main(){v=uv;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`
 varying vec2 v;varying vec3 p;
 uniform vec3 car;uniform vec2 dir;uniform sampler2D grain,road;
 uniform float day,per,stop,blur;
 float line(float x,float width){float e=min(.45,fwidth(x)*.6);return 1.-smoothstep(width-e,width+e,abs(x));}
 void main(){
 float x=v.x,s=v.y,ax=abs(x),dist=distance(p,cameraPosition);
 vec2 rel=p.xz-car.xz;
 float z=dot(rel,dir),r=dot(rel,vec2(-dir.y,dir.x));
 vec2 u=v*vec2(.25,.22);
 vec2 delta=vec2(0.,blur*.019);
 float t=texture2D(road,u).r;
 if(blur>0.01){
 t=(t+texture2D(road,u+delta).r+texture2D(road,u-delta).r+texture2D(road,u+delta*2.).r+texture2D(road,u-delta*2.).r)/5.;
 }
 vec3 n=texture2D(grain,v*vec2(.008,.002)).rgb;
 float rough=texture2D(grain,v*.025).r;
 float grainy=(t-.5)*.19+(rough-.5)*.048+(n.g-.5)*.04;
 float tracks=smoothstep(.87,1.,sin(x*3.1+sin(s*.07)*1.9+.5))*.028;
 vec3 col=vec3(.15,.189,.258)+grainy-tracks;
 float dash=1.-smoothstep(1.47-blur*.32,1.53+blur*.32,abs(mod(s+4.,8.)-4.));
 float stripe=line(ax-8.38,.095)+line(ax-4.24,.09)*dash;
 float yellow=line(ax-.149,.063);
 col=mix(col,vec3(.77,.78,.77)+grainy*1.5,stripe*.87);
 col=mix(col,vec3(.98,.68,.18)+grainy*1.2,yellow);
 if(ax>8.94)col=mix(col,vec3(.14,.14,.165)+grainy,.8);
 if(day>0.5)col+=vec3(.185,.151,.106);else {
 float j=mod(s+per*.5-7.,per)-per*.5;
 float lamp=1./(1.+j*j*.037+pow(abs(x+7.)*.155,2.));
 float wet=clamp(.56+(n.b-.5)*.7+(rough-.5)*1.4+(t-.5)*2.,0.,1.);
 col+=vec3(.5,.294,.12)*lamp*(.23+wet);
 float streak=exp(-abs(x+6.7+grainy*6.)*.94)*exp(-abs(j)*.076);
 col+=vec3(.94,.55,.24)*streak*wet;
 col+=vec3(.23,.32,.43)*exp(-abs(x-5.+grainy*9.)*.57)*wet*.52;
 float beam=smoothstep(1.65,3.,z)*(1.-smoothstep(20.,42.,z))/(1.+.004*z*z);
 float edges=1.-smoothstep(.22*z+.82,.47*z+1.,abs(r));
 col+=vec3(.36,.44,.49)*beam*edges*(.74+.33*wet);
 }
 float wetness=day>.5?.02:.6;
 float shadow=1.-smoothstep(.8,1.45,length(vec2(max(abs(r)-.48,0.)*1.78,max(abs(z)-1.36,0.)*1.13)));
 col*=1.-mix(.94,.76,day)*shadow;
 float red=exp(-abs(abs(r)-.65+grainy*2.)*2.7)*exp(-abs(z+2.2)*.56)*smoothstep(1.83,2.17,-z);
 col+=vec3(1.,.045,.015)*red*(.13+wetness)*(.82+.74*stop);
 col=mix(col,mix(vec3(.24,.3,.43),vec3(.84,.74,.65),day),smoothstep(24.,220.,dist)*.97);
 gl_FragColor=vec4(col,1.);
 }`})
}
export function glowTex(){
 return tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);['#ffffffff','#ffffffaa','#ffffff40','#ffffff18','#ffffff00'].forEach((s,i)=>g.addColorStop([0,.06,.23,.53,1][i],s));c.fillStyle=g;c.fillRect(0,0,128,128)})
}
export const glow=glowTex()
export function halo(parent,color,size,x,y,z,opacity=1){
 let obj=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity,fog:false}))
 parent.add(obj);obj.scale.set(size,size,1);obj.position.set(x,y,z);return obj
}
function pine(c,w,h){
 c.fillStyle='#101a27';c.fillRect(w*.46,65,w*.08,h-65)
 for(let j=0;j<160;j++){
 let y=j/160*h*.91,l=(.07+.86*j/160)*w*.5*(.45+rnd()*.55),dir=j%2?1:-1
 c.strokeStyle=['#142337','#091524','#0d1b2a','#162737'][j%4];c.lineWidth=2
 c.beginPath();c.moveTo(w/2,y);c.lineTo(w/2+dir*l,y+20);c.stroke()
 for(let k=0;k<30;k++){let t=rnd(),x=w/2+dir*l*t,u=y+20*t
 c.beginPath();c.moveTo(x,u);c.lineTo(x+dir*rnd()*12,u-5+rnd()*22);c.stroke()}
 }
}
function flag(c,w,h){
 c.fillStyle='#030711';c.fillRect(0,0,w,h);c.fillStyle='#ffffff';c.fillRect(0,h/3,w,h/3)
 c.fillStyle='#008445';c.fillRect(0,h*2/3,w,h/3)
 c.fillStyle='#d91b38';c.beginPath();c.moveTo(0,0);c.lineTo(w/2,h/2);c.lineTo(0,h);c.fill()
 c.fillStyle='#fff';c.beginPath();for(let i=0;i<14;i++){let a=i*pi/7,r=h*(i%2?.073:.144);c.lineTo(w/6+Math.sin(a)*r,h/2-Math.cos(a)*r)}c.fill()
 for(let i=0;i<w;i++){c.fillStyle='rgba(0,0,30,'+(.13+.13*Math.sin(i*.041))+')';c.fillRect(i,0,1,h)}
}
function sign(c,w,h){
 c.fillStyle='#0a466e';c.fillRect(0,0,w,h);c.strokeStyle='white';c.lineWidth=12;c.beginPath();c.roundRect(12,12,w-24,h-24,25);c.stroke()
 c.fillStyle='#fff';c.textAlign='center';c.font='bold 151px Arial';c.fillText(names[region],585,175,675);c.font='bold 127px Arial';c.font='bold 94px Arial';c.fillText('طريق الحلبة',590,315)
 c.lineWidth=29;c.lineJoin='round';c.beginPath();c.moveTo(191,311);c.lineTo(191,102);c.moveTo(102,202);c.lineTo(191,101);c.lineTo(280,202);c.stroke()
}
export function landscape(scene,q){
 if(region!==4)strip(scene,[[-9.6,0],[9.6,0]],asphalt([256,512,1024][q]))
 const cube=new T.BoxGeometry(),bar=basic(0x52637b),black=basic(0x131e2d)
 const stands=[],reflect=[],bright=[],posts=[],arms=[],bulbs=[],trees=[],signs=[],bends=[],flags=[],poles=[]
 const ground=basic([0x131f30,0xd8b783,0xc9ad71,0xe1d3ba,0xc27543,0xbb9a66][region])
 if(!region){
 const plateau=new T.Shape([[-1400,-1400],[-1400,1400],[1400,1400],[1400,-1400]].map(p=>new T.Vector2(...p)))
 const warning=[]
 for(const center of chasms()){
 const rim=[],verts=[],ix=[]
 for(let j=-12;j<=12;j++){
 let k=center+j,cross=[9.6,14,21,28,32]
 for(let x of cross){
 const p=at(k,x,-.035-.55*ravine(k,x)),n=verts.length/3
 verts.push(...p.toArray())
 if(j>-12&&x>9.6)ix.push(n-6,n-5,n,n-6,n,n-1)
 }
 const a=at(k,9.6),b=at(k,32)
 rim.push(new T.Vector2(a.x,-a.z));rim.unshift(new T.Vector2(b.x,-b.z))
 if(j%2===0)for(let x of [9.7,32.3])warning.push([at(k,x,.28),0,.22,.56,.22])
 }
 const basin=new T.BufferGeometry();basin.setIndex(ix);basin.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 mesh(scene,basin,basic(0x090d18,{side:T.DoubleSide}))
 plateau.holes.push(new T.Path(rim))
 }
 inst(scene,cube,basic(0xff7518),warning)
 const pad=new T.ShapeGeometry(plateau)
 pad.rotateX(-pi/2);pad.translate(0,-.035,0)
 const paving=tex(512,512,(c,w,h)=>{
 c.fillStyle='#384052';c.fillRect(0,0,w,h)
 for(let k=0;k<32000;k++){c.fillStyle=k%2?'#ffffff11':'#00000029';c.fillRect(rnd()*w,rnd()*h,2,2)}
 })
 paving.wrapT=paving.wrapS=T.RepeatWrapping
 const pos=pad.attributes.position,uv=pad.attributes.uv
 for(let j=0;j<pos.count;j++)uv.setXY(j,pos.getX(j)/30,pos.getZ(j)/30)
 const asphaltCity=basic(0xffffff,{map:paving,side:T.DoubleSide})
 asphaltCity.onBeforeCompile=shader=>{
 shader.uniforms.posCar=asphaltUniforms.car;shader.uniforms.dirCar=asphaltUniforms.dir
 shader.vertexShader='varying vec3 blockPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nblockPos=position;')
 shader.fragmentShader='uniform vec3 posCar;uniform vec2 dirCar;varying vec3 blockPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec2 dif=blockPos.xz-posCar.xz;
 float fwd=dot(dif,dirCar),across=abs(dot(dif,vec2(dirCar.y,-dirCar.x)));
 float shadow=1.-smoothstep(.12,1.,length(max(vec2(across-.67,abs(fwd)-1.78),0.)));
 float beam=smoothstep(1.75,3.,fwd)*(1.-smoothstep(10.,32.,fwd))*(1.-smoothstep(.19*fwd+.9,.38*fwd+1.,across));
 diffuseColor.rgb=diffuseColor.rgb*(1.-.88*shadow)+vec3(.135,.132,.11)*beam+vec3(.14,.006,.001)*exp(-1.6*abs(fwd+2.26)-3.5*abs(across-.67));`)
 }
 mesh(scene,pad,asphaltCity)
 buildAmman(scene,q)
 }else if(region===5)karak(scene,q,flag);else sights(scene,q,ground)
 let tree=!region?tex(128,256,pine):null
 for(let i=0;i<N;i++){
 let a=track[i].a
 if(!region&&(q||i%3===0))for(let j=0;j<(q===2?3:2);j++){
 let side=j>1?1:-1,off=12+rnd()*30
 if(side<0 && i>80&&i<270)continue
 if(side>0 && (i<40||i>N-15||Math.sin(i*.049)>-.2))continue
 if(off<16||side<0||!ravine(i,off))continue
 let h=3+rnd()*10,w=h*(.25+rnd()*.3),p=at(i+rnd(),side*off,h*.5+(side<0?.033:-.55)*(off-9)-.4)
 trees.push([p,a,w,h,1],[p,a+pi*.5,w,h,1])
 }
 let delta=track[(i+7)%N].a-a
 if(i%5==0&&Math.abs(Math.sin(delta))>.16){
 let side=-Math.sign(Math.sin(delta))
 bends.push([at(i,9.83*side,1.38+groundY(i,side*9.83)),a,.94*side,1,1])
 }
 }
 if(!region)for(let i=0;i<lamps;i++){
 let j=(i*period+7)/step,a=track[Math.floor(j)].a
 posts.push([at(j,-9.95,4.12),a,.145,8.24,.145])
 arms.push([at(j,-8.5,8.18),a,3.04,.119,.13])
 bulbs.push([at(j,-6.98,8.08),a,1.26,.14,.43])
 bright.push([at(j,-6.98,7.96),a,7.5,7.5,1])
 }
 let flagMat=basic(0xffffff,{map:tex(512,256,flag),side:T.DoubleSide})
 const geo=new T.PlaneGeometry(4.6,2.3,28,4)
 let pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){let x=pos.getX(i)+2.3;pos.setXYZ(i,x,pos.getY(i)-x*.08+Math.sin(x*2)*.08,x*.11*Math.sin(x*2))}
 for(let j of [region===5?43:6,region===5?120:18,72,155,260,320,400,470,525,600,684,760]){
 let a=track[j%N].a
 poles.push([at(j,-10.7,4.1+groundY(j,-10.7)),a,.082,8.2,.082]);flags.push([at(j,-10.7,6.93+groundY(j,-10.7)),a-.42])
 }
 for(let j of [region===5?6:14,Math.floor(.32*N),Math.floor(.67*N)]){
 let a=track[j%N].a
 signs.push([at(j,10.6,3.7+groundY(j,10.6)),a+.26,6,2.4,1])
 for(let k of [9.82,12.3])poles.push([at(j,k,1.25+groundY(j,k)),a,.13,2.5,.13])
 }
 poles.push([at(2.68,10.5,2.51+groundY(2.68,10.5)),0,.075,5.02,.075]);flags.push([at(2.68,10.5,4.04+groundY(2.68,10.5)),.79,.74,.8,1]);inst(scene,cube,bar,poles);inst(scene,geo,flagMat,flags)
 const plane=new T.PlaneGeometry()
 inst(scene,plane,basic(0xffffff,{map:tex(1024,410,sign),side:T.DoubleSide}),signs)
 inst(scene,plane,basic(0xffffff,{map:tex(128,128,(c,w,h)=>{c.fillStyle='#ffb622';c.fillRect(0,0,w,h);c.fillStyle='#111622';c.beginPath();c.moveTo(8,64);c.lineTo(61,0);c.lineTo(119,0);c.lineTo(66,64);c.lineTo(119,128);c.lineTo(61,128);c.fill()}),side:T.DoubleSide}),bends.filter(b=>b[2]>0))
 inst(scene,plane,basic(0xffffff,{map:tex(128,128,(c)=>{c.fillStyle='#ffb622';c.fillRect(0,0,128,128);c.strokeStyle='#111622';c.lineWidth=44;c.beginPath();c.moveTo(28,-10);c.lineTo(96,64);c.lineTo(28,138);c.stroke()}),side:T.DoubleSide}),bends.filter(b=>b[2]<0).map(([p,a])=>[p,a,.94,1,1]))
 const foliage=basic(0xffffff,{map:tree,alphaTest:.47,side:T.DoubleSide})
 // Partition the forest into batches so hidden clusters can be culled as a unit.
 for(let j=0;j<trees.length;j+=192)inst(scene,plane,foliage,trees.slice(j,j+192))

 if(region)return
 inst(scene,cube,black,posts);inst(scene,cube,bar,arms)
 inst(scene,cube,basic(0xfff3cd),bulbs)
 let mat=basic(0xff9845,{map:glow,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false})
 mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);mvPosition.xy+=position.xy*7.;gl_Position=projectionMatrix*mvPosition;')}
 inst(scene,plane,mat,bright)
}
export function panorama(renderer,scene,q){
 if(q===2&&!region)return makeSky(renderer,scene)
 const w=q?3072:2048,h=w/4
 let map=tex(w,h,(c)=>{
 c.scale(w/4096,h/1024)
 let palette=[['#0c183f','#355381','#ef946a'],['#186bb5','#72cbe8','#fff4c9'],['#285e97','#72b5d8','#fff4c9'],['#4b4a89','#eb8964','#ffdc99'],['#823752','#e7774a','#ffce85'],['#245892','#8dc6e6','#ffe7bd']][region]
 let grad=c.createLinearGradient(0,130,0,532)
 palette.forEach((x,i)=>grad.addColorStop(i/2,x));c.fillStyle=grad;c.fillRect(0,0,4096,1024)
 let x=2048+(region===1||region===3?-490:420),y=389,flare=c.createRadialGradient(x,y,18,x,y,202)
 flare.addColorStop(0,region?'#ffeda2b0':'#cbe6ffaa');flare.addColorStop(1,'#ffffff00')
 c.fillStyle=flare;c.fillRect(x-205,y-205,410,410)
 c.fillStyle=region?'#fff6c2':'#f5fbff';c.beginPath();c.arc(x,y,region?29:23,0,pi*2);c.fill()
 if(!region){c.scale(.5,.54);c.translate(0,408);skyline(c,8192,768);return}
 for(let j=0;j<75;j++){let x=rnd()*4096,y=210+rnd()*190
 c.fillStyle='#fffcf014';for(let l=0;l<9;l++){c.beginPath();c.ellipse(x+rnd()*120,y+rnd()*9,rnd()*88+20,rnd()*9,0,0,pi*2);c.fill()}}
 for(let layer=0;layer<3;layer++){
 c.fillStyle=[[],['#ccb299','#aa9390','#816e6b'],['#adad90','#858765','#697342'],['#d4967b','#9d6662','#765359'],['#e38a56','#bf5943','#853837'],['#baa698','#937e71','#736052']][region][layer]
 c.beginPath();c.moveTo(0,1024)
 let z=0
 for(let j=0;j<=4096;j+=3){
 z=z*.86+(rnd()-.5)*10
 let t=j/4096*pi*2,a=Math.sin(t*16+layer*5)+Math.sin(t*33+layer)*.5+Math.sin(t*70)*.24
 let height=(region===4?122:90)-layer*27+a*26+z
 if(region===4)height+=Math.tanh(4*Math.cos(t*22+layer))*25
 if(region===1||region===3)height*=.13+.69*clamp(.55+Math.sin(t),0,1)
 c.lineTo(j,520-height)}
 c.lineTo(4096,1024);c.fill()
 }
 },false)
 let sky=mesh(scene,new T.SphereGeometry(445,40,20),new T.ShaderMaterial({uniforms:{img:{value:map}},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform sampler2D img;void main(){gl_FragColor=texture2D(img,vec2(.5+atan(v.x,-v.z)/6.283185,.5+atan(v.y,length(v.xz))*.637));}'}))
 sky.renderOrder=-10;sky.userData.free=()=>map.dispose();return sky
}
function sights(scene,q,ground){
 const coastal=region===1||region===3,rock=region===4,cube=new T.BoxGeometry(),pillars=[],caps=[],stones=[],leaves=[],logs=[],boats=[]
 if(coastal){
 if(region===1){
 for(let j=0;j<7;j++)boats.push([new V(-57-rnd()*51,-.86,100-j*56),rnd()*1.2-.6])
 boats.push([new V(-41,-.82,-57),.22],[new V(-78,-.86,-18),-.44])
 let hull=new T.CylinderGeometry(1,.63,.94,10);hull.scale(1.07,1,4.5)
 inst(scene,hull,new T.MeshLambertMaterial({color:0x405d76}),boats)
 const deck=boats.map(([p,a])=>[p.clone().setY(-.27),a,1.65,.21,6.4])
 inst(scene,cube,basic(0xf9ebd9),deck)
 inst(scene,cube,basic(0x73534a),boats.map(([v,a])=>[v.clone().setY(3.27),a,.11,7.1,.11]))
 const sail=new T.BufferGeometry()
 sail.setAttribute('position',new T.Float32BufferAttribute([0,.43,.12,0,6.61,.12,0,.43,3.39,0,.32,-.14,0,5.75,-.14,0,.32,-3.18],3))
 inst(scene,sail,basic(0xfff1d6,{side:T.DoubleSide}),boats)
 const ribbon=new T.BufferGeometry()
 ribbon.setAttribute('position',new T.Float32BufferAttribute([.025,1.06,.12,.025,1.83,.12,.025,1.06,3.09,.025,1.83,.12,.025,1.83,2.67,.025,1.06,3.09],3))
 ribbon.translate(-.06,0,0)
 inst(scene,ribbon,basic(0xeb6839,{side:T.DoubleSide}),boats)
 }
 }else if(!rock)mesh(scene,new T.PlaneGeometry(12000,12000),ground,0,-.06,0).rotation.x=-pi/2
 for(let i=0;i<N;i+=2){
 let a=track[i].a
 for(let side of [-1,1]){
 if(coastal&&side===-1&&region!==1)continue
 if(region===2&&i%3===0&&Math.sin(i*.047)>-.4){
 let h=(i%7===0?3.1:8.3)+rnd()*.3
 pillars.push([at(i,side*17,h/2),a,1,h,1])
 for(let y of [.28,h-.14,h+.3])caps.push([at(i,side*17,y),a,1.74,.49,1.74])
 if(h>7&&i%9!==0)caps.push([at(i,side*17,h+1.04),a,1.48,.99,6.2])
 }
 if(region===1&&i%(side<0?24:12)===0&&!(side<0&&i<4)){
 let h=rnd()*2.8+5
 shadeStamp(at(i,side<0?-12.7:16.8),1.9,h)
 logs.push([at(i,side<0?-12.7:16.8,h*.5-(side<0?.51:0)),a,.27,h,.27])
 for(let l=0;l<9;l++)leaves.push([at(i,side<0?-12.7:16.8,h-.35),l*2.4+i,1,1+rnd(),.63+rnd()*.52])
 }
 if(coastal&&side===-1){if(i%10===0)for(let j=0;j<4;j++){let b=.36+rnd()*.88;stones.push([at(i+rnd()*3,-(14+rnd()*2),-.77),a+j,b,b*.7,b*.72])}continue}
 let size=rock?7+rnd()*16:2+rnd()*8
 if(i%(q?4:8)===0){
 let p=at(i,side*(size+14+rnd()*23))
 if(track.every(t=>t.p.distanceTo(p)>size+15)){
 let height=rock?size*(.55+rnd()):size*.54
 stones.push([p,a,size,height,size*.9])
 if(rock)stones.push([p.clone().setY(height*.62),a+.17,size*.74,height*.77,size*.69])
 }}
 }}

 register(stones.filter(([p])=>p.y===0),"rock",1.48);register(pillars,"column");register(logs,"tree")
 let stone=(rock||coastal)?rockMaterial(q):new T.MeshStandardMaterial({color:rock?0xbb552e:region===2?0x827542:0xb78560,flatShading:true,roughness:1})
 for(let [p,a,x,y] of stones)shadeStamp(p,x,y)
 let form=rock?new T.CylinderGeometry(.82,1.16,2,q?17:10,q?10:5):new T.DodecahedronGeometry(1,q?1:0)
 const pts=form.attributes.position
 for(let j=0;j<pts.count;j++){
 let x=pts.getX(j),y=pts.getY(j),z=pts.getZ(j),a=Math.atan2(z,x)
 let scale=1+.087*Math.sin(a*7+y*.7)+.06*Math.sin(12*y+z*2)+.057*Math.cos(a*5+1.8*y)
 pts.setXYZ(j,x*scale,y+.096*Math.sin(x*4+z*7),z*scale)
 }
 form.computeVertexNormals()
 for(let j=0;j<stones.length;j+=26)inst(scene,form,stone,stones.slice(j,j+26))
 if(region===2){
 let limestone=new T.MeshLambertMaterial({color:0xe2c28d})
 inst(scene,new T.CylinderGeometry(.56,.71,1,12),limestone,pillars);inst(scene,cube,limestone,caps)
 }
 if(region===1){
 inst(scene,new T.CylinderGeometry(.58,1,1,7),basic(0x6b4934),logs)
 let leaf=new T.PlaneGeometry(.98,3.48,2,9),p=leaf.attributes.position
 for(let j=0;j<p.count;j++){let t=p.getY(j)/3.48+.5;p.setXYZ(j,p.getX(j)*Math.sin(t*pi),Math.sin(t*pi)*.63-t*t*.71,t*3.48)}
 inst(scene,leaf,basic(0x316639,{side:T.DoubleSide}),leaves)
 }
 if(rock){
 let spans=[]
 for(let j of [24,Math.floor(N*.41),Math.floor(N*.72)]){
 let a=track[j].a
 for(let side of [-1,1])for(let n=0;n<4;n++)spans.push([at(j,side*(19-n*1.62),n*3.1),a,5-n*.49,3.7,6.2])
 spans.push([at(j,0,12.3),a,16,1.93,4.1])}
 for(let [p,a,x,y] of spans)shadeStamp(p,x*.76,y+p.y)
 inst(scene,new T.DodecahedronGeometry(1,1),stone,spans)
 }
}
