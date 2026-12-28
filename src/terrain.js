import * as T from 'three'
import {region,track,at,N,pi,noise,tex,mesh,clamp,V,asphaltUniforms as U} from './world.js'
import {coast,groundY} from './hazards.js'
let shadow,common
function hdri(){
 const w=256,h=128,data=new Uint16Array(w*h*4),sun=new V(coast()?-.72:.59,.42,-.68).normalize()
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const a=(x/w-.5)*2*pi,b=(y/h-.5)*pi,dir=new V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)),d=Math.max(0,dir.dot(sun))
 const horizon=new T.Color(coast()?0xffe3bd:0xffb16e),top=new T.Color(coast()?0x6cbdff:0x6f81bb)
 const sky=b<0?new T.Color(coast()?0x967e6b:0xcc7440):horizon.lerp(top,Math.pow(Math.sin(b),.57))
 const energy=34*d**440+2*d**15
 let k=4*(x+y*w)
 for(let v of [sky.r+energy,sky.g+energy*.79,sky.b+energy*.46,1])data[k++]=T.DataUtils.toHalfFloat(v)
 }
 let t=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true
 return t
}
// RG tangent normal, B roughness, A displacement. Wind ripples wrap in both axes.
function rippleMap(size){
 const buf=new Uint8Array(size*size*4),h=new Float32Array(size*size)
 let z=14098,rand=()=>((z=z*16807%2147483647)/2147483647)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 let x=i/size*2*pi,y=j/size*2*pi
 let phase=x*5+y*19+2.14*Math.sin(x+y*2)+.49*Math.sin(4*x-3*y)+.15*Math.sin(x*9+y*6)
 h[j*size+i]=.5+.19*Math.sin(phase)+.053*Math.cos(phase*2)+.089*Math.sin(3*x+y*2)+.04*Math.sin(9*x-y*7)+.055*(rand()-.5)
 }
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 let k=j*size+i,v=h[k],dx=h[j*size+(i+1)%size]-v,dy=h[(k+size)%h.length]-v
 buf[k*4]=clamp(128-dx*size*1.44,0,255);buf[k*4+1]=clamp(128-dy*size*1.44,0,255)
 buf[k*4+2]=160+rand()*62+v*24;buf[k*4+3]=v*255
 }
 let t=new T.DataTexture(buf,size,size);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
 return t
}
export function shadeStamp(p,w,h){
 if(!shadow)return
 let c=shadow.image.getContext('2d'),k=shadow.image.width/896
 c.save();c.scale(k,k);c.translate(448+p.x,448+p.z);c.rotate(coast()?.75:2.42);c.translate(h*.49,0)
 c.scale(w*1.16+h*.65,w*1.11)
 let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#000000c9');g.addColorStop(.72,'#00000099');g.addColorStop(1,'#00000000')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();shadow.needsUpdate=true
}
const defs=`
 varying vec3 P;varying vec2 st;
 uniform sampler2D grain,sand,shade,ruts,skyLight;
 uniform float lift;uniform vec3 car;uniform vec2 dir;uniform float clock,blur,desert,marine,hi;
 float n(vec2 p){return texture2D(grain,p/512.).r;}
 float fbm(vec2 p){return .52*n(p)+.29*n(p*2.13)+.14*n(p*4.21)+.05*n(p*8.47);}
 vec3 atmosphere(vec3 col,vec3 p){
 vec3 ray=p-cameraPosition;float dist=length(ray);
 float dens=dist*(desert>.5?.0059:.005);
 vec3 haze=mix(vec3(1.02,.806,.64),vec3(1.02,.426,.195),desert);
 if(hi>.5&&dist>9.){
 float v=0.;
 for(int j=0;j<5;j++){
 vec3 q=cameraPosition+ray*(float(j)+.5)*.2;
 float mist=n(q.xz*.094+vec2(q.y*.17-clock*.24,q.y*.22));
 v+=mist*exp(-max(0.,q.y)*.19);
 }
 dens*=.55+.23*v;haze+=vec3(.28,.14,.04)*pow(max(dot(normalize(ray),normalize(vec3(.7,.21,-.72))),0.),6.);
 }
 return mix(col,haze,1.-exp(-dens*dens-.14*dens));
 }
`
const out=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
const landVert=`
 varying vec3 P;varying vec2 st;
 uniform sampler2D sand,ruts;
 uniform float desert;
 void main(){
 P=position;st=uv;
 if(abs(st.x)<.499){
 float h=texture2D(sand,P.xz*.106).a;
 float r=texture2D(ruts,vec2(st.x+.5,st.y)).r;
 P.y+=(h-.5)*.057-r*.035;
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`
const ground=defs+`
 void main(){
 vec2 uv=P.xz,rel=uv-car.xz;
 float along=dot(rel,dir),side=dot(rel,vec2(-dir.y,dir.x)),d=length(P-cameraPosition);
 float area=1.-step(.499,abs(st.x)),x=abs(st.x)*44.;
 vec2 flow=uv*.106+vec2(.015,.02)*n(uv*.42);
 vec4 m=texture2D(sand,flow);
 vec2 sh=vec2(.5)+vec2(uv.x,-uv.y)/896.;
 float occ=texture2D(shade,sh).r;
 vec2 ru=vec2(st.x+.5,st.y);
 float rut=texture2D(ruts,ru).r*area;
 float f=fbm(uv*.47),dust=n(uv*175.);
 if(blur>.01&&d<30.){
 vec2 b=.008*blur*dir;
 m=(m+texture2D(sand,flow-b)+texture2D(sand,flow+b))*.3333;
 dust=mix(dust,.5,blur*.73);
 }
 float path=desert*area*(1.-smoothstep(6.,9.,x));
 float groove=1.-smoothstep(.04,.22,abs(abs(x-2.15+sin(st.y*95.)*.5)-.74));
 float rx=texture2D(ruts,ru+vec2(.0035,0.)).r-texture2D(ruts,ru-vec2(.0035,0.)).r;
 vec3 slope=normalize(cross(dFdx(P),dFdy(P)));if(slope.y<0.)slope=-slope;vec3 normal=normalize(slope+vec3((m.x-.5)*.8+rx*.6,0.,(m.y-.5)*.92));
 vec3 light=normalize(vec3(desert>.5?.59:-.72,.42,-.68));
 vec3 view=normalize(cameraPosition-P);
 float diff=max(0.,dot(normal,light));
 float sheen=pow(max(dot(normal,normalize(view+light)),0.),mix(79.,5.,m.b))*(1.-m.b);
 float scatter=.37*pow(max(dot(-view,light),0.),4.)*(.4+m.a);
 vec3 albedo=mix(vec3(.85,.55,.26),vec3(.8,.236,.068),desert);
 if(marine>.5&&st.x<0.)albedo*=mix(1.,.55,smoothstep(13.,16.,x));
 albedo*=.52+.65*f+.17*m.a+.29*(dust-.5);
 albedo*=1.-.14*path-.16*groove*path-.29*rut;
 vec3 sky=texture2D(skyLight,vec2(.62,.73)).rgb;
 vec3 col=albedo*(.24+.22*sky+occ*(diff*1.47+.07))+(sheen*.21+scatter)*vec3(1.,.55,.21)*occ;
 float cs=length(vec2(max(abs(side)-.56,0.)*1.74,max(abs(along)-1.28,0.)));
 col*=1.-.8*(1.-smoothstep(.32,1.19+lift*.29,cs))/(1.+lift*.29);
 col+=vec3(.25,.013,.001)*exp(-lift*4.)*exp(-abs(along+2.18)*2.-abs(abs(side)-.65)*3.);
 gl_FragColor=vec4(atmosphere(col,P),1.);
 `+out
export function rockMaterial(q){
 return new T.ShaderMaterial({uniforms:common,vertexShader:`
 varying vec3 P;varying vec2 st;
 void main(){P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:defs+`
 void main(){
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 vec2 uv=vec2(P.x+P.z*.64,P.y);
 float broad=fbm(uv*.8);
 float seams=fbm(uv*vec2(.47,5.)+broad*.87);
 float grains=n(uv*21.);
 float lines=sin(P.y*8.+broad*4.+seams*3.);
 float d=max(0.,dot(N,normalize(vec3(desert>.5?.59:-.72,.55,-.64))));
 vec3 color=mix(vec3(.56,.392,.27),vec3(.72,.221,.092),desert);
 color*=(.29+seams*.55+broad*.49+grains*.17+lines*.051)*(.37+d*1.18);
 color*=.69+.31*smoothstep(.04,1.6,P.y);
 gl_FragColor=vec4(atmosphere(color,P),1.);
 `+out})
}
function ocean(world,q){
 // The shore and open water share world-space wave functions.
 const mat=new T.ShaderMaterial({uniforms:common,side:T.DoubleSide,vertexShader:`
 varying vec3 P;varying vec2 st;
 uniform float clock;
 void main(){
 P=position;st=uv;
 P.y+=.055*sin(P.z*1.42+clock*1.6+P.x*.55)+.04*sin(P.x*2.21-clock*2.1+P.z*.36);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:defs+`
 void main(){
 vec2 p=P.xz;
 float t=clock;
 vec2 u=p*vec2(.81,3.15)+vec2(-.62*t,.19*t);
 float a=n(u)+.48*n(u*3.8-t*.48)+.22*n(u*9.+t);
 float b=n(p*vec2(1.24,5.6)-t*.32)+.36*n(u*5.1+t);
 vec3 normal=normalize(vec3((b-.69)*.31,1.,(a-.87)*.4));
 vec3 view=normalize(cameraPosition-P);
 vec3 light=normalize(vec3(-.72,.32,-.68));
 float fresnel=.035+.67*pow(1.-clamp(dot(view,normal),0.,1.),4.);
 float glint=pow(max(dot(normalize(view+light),normal),0.),290.);
 float depth=st.x>0.?st.x:48.;
 float shallows=exp(-depth*.08)*(1.-smoothstep(12.,19.9,depth));
 vec3 c=mix(vec3(.002,.072,.162),vec3(.011,.54,.52),shallows);
 c=mix(c,vec3(.125,.16,.29)+vec3(.43,.16,.095)*shallows,float(${region===3?1:0}));
 c*=.82+.24*b;
 vec3 reflection=mix(vec3(.045,.34,.59),vec3(.27,.58,.83),fresnel);
 c=mix(c,reflection,fresnel*.72)+glint*vec3(5.,3.8,1.8);
 float breaker=sin(depth*3.6+t*1.96+1.34*b);
 float foam=(1.-smoothstep(.02,2.5,depth))*smoothstep(.39,1.19,a*.74+.45*breaker);
 foam+=smoothstep(.81,1.,breaker)*smoothstep(.91,1.4,b)*exp(-depth*.22);
 c=mix(c,vec3(1.3),clamp(foam,0.,1.));
 gl_FragColor=vec4(mix(c,vec3(.32,.47,.57),smoothstep(58.,310.,length(P-cameraPosition))*.73),1.);
 `+out})
 const g=new T.PlaneGeometry(990,990,q?125:64,q?125:64);g.rotateX(-pi/2);g.translate(0,-1.175,0)
 g.attributes.uv.array.fill(-1);mesh(world,g,mat)
 ribbon(world,mat,-15,-36,18,true)
}
function ribbon(world,mat,from,to,width,water=false){
 for(let start=0;start<N;start+=52){
 let p=[],uv=[],index=[]
 for(let j=start;j<=Math.min(N,start+52);j++)for(let i=0;i<=width;i++){
 let x=from+(to-from)*i/width,pt=at(j,x,water?-.886-.24*clamp((-x-25)/11,0,1):groundY(j,x))

 p.push(...pt.toArray());uv.push(water?Math.max(.001,-x-16):x/44,j/N)
 let k=(j-start)*(width+1)+i
 if(j>start&&i)index.push(k-width-2,k-1,k,k-width-2,k,k-width-1)
 }
 let g=new T.BufferGeometry()
 g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh(world,g,mat)
 }
}
export function surface(world,scene,renderer,q){
 shadow=null
 let hot=region===4,wet=coast()
 renderer.toneMapping=(hot||wet)?T.ACESFilmicToneMapping:T.NoToneMapping
 renderer.toneMappingExposure=1.05
 scene.environment=null
 if(!hot&&!wet)return null
 let env=hdri(),detail=rippleMap(q?256:128)
 if(q===2)scene.environment=env
 let sz=q?1024:512
 shadow=tex(sz,sz,(c,w,h)=>{c.fillStyle='white';c.fillRect(0,0,w,h)},false)
 const marks=tex(q?320:192,q?1536:768,()=>{},false),ctx=marks.image.getContext('2d')
 marks.flipY=false;marks.generateMipmaps=false;marks.minFilter=T.LinearFilter;marks.wrapT=T.RepeatWrapping
 const uni=common={...U,lift:{value:0},sand:{value:detail},shade:{value:shadow},skyLight:{value:env},ruts:{value:marks},clock:{value:0},desert:{value:+hot},marine:{value:+wet},hi:{value:q}}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:uni,vertexShader:landVert,fragmentShader:ground})
 if(hot){
 ribbon(world,mat,-22,22,[36,66,96][q])
 let base=new T.PlaneGeometry(12000,12000,12,12);base.rotateX(-pi/2);base.translate(0,-.125,0)
 base.attributes.uv.array.fill(1);mesh(world,base,mat)
 }else{
 ribbon(world,mat,-9.6,-20,14);ribbon(world,mat,9.6,21,14)
 // Fill the land enclosed by the circuit, leaving the seaward slope open.
 let g=new T.ShapeGeometry(new T.Shape(track.map(t=>new T.Vector2(t.p.x,-t.p.z))))
 g.rotateX(-pi/2);g.translate(0,-.14,0);g.attributes.uv.array.fill(1)
 mesh(world,g,mat);ocean(world,q)
 }
 let previous=null
 const stamp=shadow
 world.userData.free=()=>{detail.dispose();env.dispose();stamp.dispose();marks.dispose()}
 return {lift(){previous=null},clear(){ctx.clearRect(0,0,marks.image.width,marks.image.height);marks.needsUpdate=true;previous=null},
 update(s,time){
 uni.clock.value=time;uni.lift.value=s.clearance||0
 if(Math.abs(s.offset)>21||!s.sand||s.loss||s.inFlight||Math.abs(s.speed)<.9){previous=null;return}
 let t=track[s.index],delta=s.p.clone().sub(t.p),along=s.index+delta.dot(t.f)/2
 let w=marks.image.width,h=marks.image.height
 let coords=[-1,1].map(d=>{
 if(s.rig){
 const wheel=s.rig.wheels[d<0?2:3]
 return wheel.contact?[(wheel.x/44+.5)*w,wheel.u/N*h]:null
 }
 let a=s.a-t.a,x=s.offset-1.25*Math.sin(a)+d*.765*Math.cos(a)
 let y=along-(1.25*Math.cos(a)+d*.765*Math.sin(a))/2
 return [(x/44+.5)*w,y/N*h]})
 if(previous)for(let j=0;j<2;j++){
 if(s.rig&&!s.rig.wheels[2+j].contact){coords[j]=null;continue}
 if(!previous[j])continue
 let [x,y]=coords[j],[px,py]=previous[j]
 if(Math.abs(y-py)>h/2)py+=Math.sign(y-py)*h
 for(let shift of y<8?[0,h]:y>h-8?[0,-h]:[0]){
 ctx.beginPath();ctx.moveTo(px,py+shift);ctx.lineTo(x,y+shift)
 ctx.lineCap='round';ctx.strokeStyle='#ffffffaa';ctx.lineWidth=w*.0064;ctx.stroke()
 }}
 marks.needsUpdate=true;previous=coords
 }}
}

