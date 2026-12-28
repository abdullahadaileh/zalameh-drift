import * as T from 'three'
import {register} from './roam.js'
import {at,N,track,V,tex,basic,inst,mesh} from './world.js'

// Two linked hairpins and two satellite practice circles. All sizes in metres.
const pi=Math.PI
export const pads=[[20,95,1,0],[98,95,1,pi],[-48,-178,.77,pi/2],[204,-250,.85,0]]
export function layout(){
 let wall=[],towers=[],red=[],white=[]
 for(let i=0;i<N;i+=3){
 const a=at(i,-21,.57),b=at(Math.min(i+3,N),-21,.57)
 wall.push([a.clone().lerp(b,.5),Math.atan2(b.z-a.z,b.x-a.x),a.distanceTo(b)+.42,1.24,1.06])
 }
 for(let i=0;i<N;i+=14){
 let p=at(i,-43-6*Math.cos(i*4))
 if(track.some(t=>t.p.distanceToSquared(p)<38**2)||towers.some(([v])=>(p.x-v.x)**2+(p.z-v.z)**2<27**2))continue
 let h=22+12*(1+Math.sin(i*2.7))+(i%5?0:14)
 towers.push([p.setY(h/2-.1),track[i].a+pi/2,20+3*Math.cos(i),h,14])
 }
 for(let [x,z,k,a] of pads){
 function arc(r,start,count){
 for(let i=0;i<count;i++){
 let theta=a+start+(i-(count-1)*.5)*2.13/(k*r)
 ;(i%2?white:red).push([new V(x+k*r*Math.cos(theta),.36,z+k*r*Math.sin(theta)),theta+pi/2,2.06,.8,.69])
 }}
 for(let j=0;j<4;j++)arc(14.6,j*pi*.5,5)
 for(let t of [-2.33,2.33])arc(40,t,8)
 }
 register(wall,'outer');register(red,'red');register(white,'white')
 return {wall,towers,red,white}
}
function facade(){
 const map=tex(512,1024,(c,w,h)=>{
 let seed=7,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const rect=(col,...p)=>{c.fillStyle=col;c.fillRect(...p)}
 rect('#677282',0,0,w,h)
 for(let i=0;i<63000;i++)rect(i%2?'#ffffff16':'#10132427',rand()*w,rand()*h,2,2)
 for(let y=0;y<h;y+=102){
 rect('#25344c',0,y+9,w,76);rect('#9aa3a9',0,y+86,w,2)
 for(let x=0;x<w;x+=64){
 rect('#31394a',x,y+86,1,25)
 rect('#455162',x+7,y+95,2,2)
 const lit=rand()<.48
 let g=c.createLinearGradient(0,y+12,0,y+82)
 g.addColorStop(0,lit?'#fff3c2':'#567293')
 g.addColorStop(.22,lit?(rand()<.6?'#ffd399':'#cbeaff'):'#293e60')
 g.addColorStop(1,lit?'#875747':'#101d32')
 rect(g,x+2,y+12,60,70)
 if(lit){
 rect('#483d484f',x+2,y+12,rand()*27,70)
 rect('#43363a99',x+14,y+63,36,19)
 rect('#ffecc8',x+18,y+18,27,3)
 if(rand()<.5)for(let j=0;j<7;j++)rect('#2825366a',x+2,y+15+j*5,60,2)
 }
 rect('#141f32',x+31,y+12,3,70)
 rect('#263146',x+1,y+24,62,2)
 }
 rect('#1a2635',0,y+8,w,5)
 }
 for(let x of [0,244,496]){rect('#798596',x,0,16,h);rect('#404d60',x+14,0,3,h)}
 })
 const m=basic(0xffffff,{map})
 // Reflect the stylised horizon in view space. Avoid a reflection render pass on mobile.
 m.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec3 facadeP,facadeN;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 if(mod(floor(instanceMatrix[3].x),2.)>0.)vMapUv.x=1.-vMapUv.x;
 if(mod(floor(instanceMatrix[3].z),2.)>0.)vMapUv.y=1.-vMapUv.y;
 facadeP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 facadeN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);`)
 sh.fragmentShader='varying vec3 facadeP,facadeN;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float lighted=smoothstep(.17,.65,diffuseColor.r);
 vec3 V=normalize(cameraPosition-facadeP), R=reflect(-V,facadeN);
 vec2 uv=vMapUv*vec2(512.,1024.);
 float pane=step(12.,mod(1024.-uv.y,102.))*step(mod(1024.-uv.y,102.),82.)*step(16.,uv.x)*step(uv.x,496.)*step(10.,abs(uv.x-252.));
 float u=atan(R.x,R.z)*16.;
 float horizon=fract(sin(floor(u)*13.17)*1464.)*.36-.09;
 float sky=smoothstep(horizon-.01,horizon+.01,R.y);
 vec3 env=mix(vec3(.012,.026,.06),mix(vec3(.72,.42,.27),vec3(.062,.18,.37),smoothstep(-.05,.53,R.y)),sky);
 float shine=pow(1.-abs(dot(V,normalize(facadeN))),3.);
 diffuseColor.rgb*=.58+.16*facadeN.x;
 diffuseColor.rgb+=pane*lighted*vec3(.89,.6,.29);
 diffuseColor.rgb+=env*(.045+pane*(.35+.6*shine))+vec3(.29,.33,.38)*pow(max(0.,dot(R,normalize(vec3(.3,.4,.6)))),48.)*(.08+pane);`).replace('#include <fog_fragment>',`#include <fog_fragment>\n gl_FragColor.rgb+=pane*lighted*vec3(.55,.35,.15)*smoothstep(45.,168.,length(cameraPosition-facadeP));`)
 }
 return m
}
function paint(c,w,h){
 c.translate(w/2,h/2);c.scale(w/84,h/84)
 let seed=1,rand=()=>((seed=seed*48271%2147483647)/2147483647)
 function ring(r,width,col,a=0,b=pi*2,x=0,z=0){
 c.beginPath();c.arc(x,z,r,a,b);c.strokeStyle=col;c.lineWidth=width;c.stroke()
 }
 ring(14,27,'#19243970');ring(14,2,'#121722a0')
 for(let i=0;i<135;i++){
 let x=rand()*8-4,z=rand()*8-4,r=22+rand()*11,a=rand()*pi*2,b=a+.3+rand()*2
 for(let j of [0,1.58])ring(r+j,.18+rand()*.2,'#0a101e4b',a,b,x,z)
 }
 ring(16.7,1.9,'#eeece0')
 for(let j=0;j<40;j++)ring(16.7,1.9,'#de3436',j*pi/20,j*pi/20+pi/40)
 ring(18.4,.28,'#efb22e');ring(19,.16,'#fff7de')
 ring(38.6,.33,'#fff6e7',.81,2*pi-.81);ring(39.2,.27,'#f6a52c',.81,2*pi-.81)
 c.setLineDash([3,3]);ring(28,.22,'#eee9cead',.82,2*pi-.82);c.setLineDash([])
 for(let i=0;i<16;i++){
 c.rotate(pi/8)
 if(i<2||i>12)continue
 c.fillStyle='#f4ac26';c.beginPath();c.moveTo(35,-1.7);c.lineTo(37,0);c.lineTo(35,1.7);c.lineTo(34,1.7);c.lineTo(36,0);c.lineTo(34,-1.7);c.fill()
 }
 c.fillStyle='#f0b226';c.textAlign='center';c.font='bold 5px Arial';c.fillText('عمّان',0,1)
 c.fillStyle='#e0e8e8';c.font='bold 1.7px Arial';c.fillText('Z A L A M E H   /   D R I F T',0,4)
}
export function buildAmman(scene,q){
 const {wall,towers,red,white}=layout(),box=new T.BoxGeometry()
 const concrete=tex(256,64,(c,w,h)=>{
 c.fillStyle='#6c7785';c.fillRect(0,0,w,h)
 c.fillStyle='#28303f';c.fillRect(0,51,256,13);c.fillRect(0,0,2,64)
 c.fillStyle='#f2b84a';c.fillRect(1,4,255,6)
 c.fillStyle='#c4c8c0';c.fillRect(0,0,256,3)
 for(let i=0;i<3100;i++){c.fillStyle=i%2?'#0002':'#fff2';c.fillRect((i*157)%256,(i*i*463%1451)%64,1,1)}
 })
 inst(scene,box,basic(0xffffff,{map:concrete}),wall)
 inst(scene,box,facade(),towers)
 inst(scene,box,basic(0x233047),towers.map(([p,a,w,h,d])=>[p.clone().setY(h),a,w+.6,.68,d+.6]))
 // Moulded, tapered plastic barriers with a broad foot and a narrow top.
 let b=box.clone(),pos=b.attributes.position
 for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setZ(i,pos.getZ(i)*.51)
 b.computeVertexNormals()
 let stripe=tex(128,64,c=>{
 let g=c.createLinearGradient(0,0,0,64)
 g.addColorStop(0,'#fff');g.addColorStop(.7,'#ced2db');g.addColorStop(1,'#878da0')
 c.fillStyle=g;c.fillRect(0,0,128,64);c.fillStyle='#0003'
 for(let x of [15,52,89])c.fillRect(x,14,22,27)
 c.fillRect(0,57,128,6)
 })
 for(let [col,list] of [[0xf42c32,red],[0xfff8ee,white]])inst(scene,b,basic(col,{map:stripe}),list)
 const size=q?2048:1024
 let markings=basic(0xffffff,{map:tex(size,size,paint),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 let plane=new T.PlaneGeometry(84,84).rotateX(-pi/2)
 markings.onBeforeCompile=sh=>{
 sh.vertexShader='varying float padSide;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npadSide=instanceMatrix[0][0];')
 sh.fragmentShader='varying float padSide;\n'+sh.fragmentShader.replace('#include <map_fragment>', 'vec2 padUV=padSide<0. && length(vMapUv-.5)<.155 ? 1.-vMapUv : vMapUv;\n diffuseColor*=texture2D(map,padUV);')
 }
 const cross=tex(512,512,(c,w,h)=>{
 c.translate(w/2,h/2);c.scale(8,8)
 for(let a of [-.8,.8]){
 c.save();c.rotate(a)
 let g=c.createLinearGradient(-34,0,34,0)
 for(let t of [0,.35,.65,1])g.addColorStop(t,t===0||t===1?'#0b142200':'#0b1422de')
 c.fillStyle=g
 for(let i=0;i<68;i++)c.fillRect(-34,Math.sin(i*34.6)*Math.sin(i*.22)*6,68,.23)
 c.strokeStyle='#efb138';c.lineWidth=.49
 for(let x of [-22,-19,17,20]){c.beginPath();c.moveTo(x,-1.6);c.lineTo(x+1.5,0);c.lineTo(x,1.6);c.stroke()}
 c.strokeStyle='#e7e8e9ae';c.lineWidth=.23;c.setLineDash([2.5,2.5]);c.beginPath();c.moveTo(-14,0);c.lineTo(14,0);c.stroke()
 c.restore()
 }
 })
 const link=mesh(scene,new T.PlaneGeometry(64,64).rotateX(-pi/2),basic(0xffffff,{map:cross,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),59,-.022,95)
 link.renderOrder=1
 inst(scene,plane,markings,pads.map(([x,z,k,a])=>[new V(x,-.028,z),a,k,1,k]))
}
