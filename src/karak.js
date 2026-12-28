import {register} from './roam.js'
import * as T from 'three'
import {tex,mesh,inst,basic,V,rnd,pi,track} from './world.js'
export function karak(scene,q,flag){
 const stone=tex(512,512,(c,w,h)=>{
 c.fillStyle='#775f48';c.fillRect(0,0,w,h)
 for(let y=0;y<512;y+=22)for(let x=-rnd()*32;x<w;){
 let l=22+Math.floor(30*rnd()),lit=Math.floor(44+rnd()*20)
 c.fillStyle='hsl(34,33%,'+lit+'%)';c.fillRect(x,y,l-2,20)
 c.fillStyle='#ffebba77';c.fillRect(x,y,l-2,2)
 c.fillStyle='#33150755';c.fillRect(x,y+18,l-2,2)
 x+=l
 }
 for(let j=0;j<33000;j++){c.fillStyle=j%2?'#fff5ca26':'#471c0830';c.fillRect(rnd()*w,rnd()*h,2,2)}
 })
 stone.wrapS=stone.wrapT=T.RepeatWrapping
 const sand=new T.MeshLambertMaterial({map:stone,color:0xffefdc})
 sand.onBeforeCompile=m=>{m.vertexShader=m.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 vec3 masonry=(instanceMatrix*vec4(position,1.)).xyz;
 vMapUv=vec2(masonry.x+1.07*masonry.z,masonry.y)*.092;`)}
 const fort=new T.Group()
 scene.add(fort);fort.position.set(49,0,-134);fort.rotation.y=.15
 const blocks=[],slots=[],bricks=[],rocks=[],town=[],base=new T.BoxGeometry()
 const block=(x,y,z,w,h,d)=>blocks.push([new V(x,y+h/2,z),0,w,h,d])
 const slit=(x,y,z,w=.32,h=1.25)=>slots.push([new V(x,y,z),0,w,h,.2])
 function wall(x,z,w,d,h,y=8,merlons=true){
 block(x,y,z,w,h,d)
 for(let j=0;j<5;j++)block(x,y+j*1.1,z,w+(5-j)*.53,1.15,d+(5-j)*.58)
 block(x,y+h-.72,z,w+.37,.42,d+.37)
 if(merlons)for(let l=0;l<w-1;l+=2.25)if(rnd()>.14)block(x-w/2+l+.8,y+h,z+d*.5-.55,1.32,.82+rnd()*.68,1.14)
 for(let l=2;l<w;l+=3.9)slit(x-w/2+l,y+h-2.45,z+d/2)
 }
 wall(-29,3,35,16,11);wall(10,3,43,16,12);wall(41,3,20,16,10)
 wall(-45,5,13,21,17);wall(-14,7,13,19,15);wall(32,6,12,20,16);wall(51,3,15,21,21)
 wall(-21,-10,47,13,16,8,false);wall(20,-13,41,19,19,8,false)
 wall(-32,-7,12,12,11,17,false);wall(14,-9,13,12,13,16,false)
 // Massive vaulted gate, voussoirs and deep-set windows.
 wall(3,10,15,13,15)
 const archTex=tex(256,352,(c)=>{
 c.fillStyle='#352316';c.beginPath();c.moveTo(29,352);c.lineTo(29,146);c.quadraticCurveTo(35,69,128,20);c.quadraticCurveTo(221,69,227,146);c.lineTo(227,352);c.fill()
 c.lineWidth=24;c.strokeStyle='#d5b98a';c.stroke()
 c.lineWidth=5;c.strokeStyle='#93704d';c.stroke()
 for(let i=0;i<17;i++){c.fillStyle='#15100ca0';c.fillRect(46+i*10,147,3,207)}
 })
 mesh(fort,new T.PlaneGeometry(6.2,8.4),basic(0xffffff,{map:archTex,alphaTest:.45}),3,12.08,18.1)
 for(let x of [-48,-45,-42,-17,-14,-11,30,34,48,51,54])slit(x,16.5,x>40?13.51:x>0?16.02:x< -25?15.54:16.55,.52,1.84)
 for(let j=0;j<25;j++)block(rnd()*82-41,24,-11,rnd()*2+1,1+rnd()*3,2)
 inst(fort,base,sand,blocks);inst(fort,base,basic(0x39291e),slots)
 let pole=mesh(fort,new T.CylinderGeometry(.094,.12,13,6),basic(0x393735),22,33,0)
 mesh(fort,new T.PlaneGeometry(8,4),basic(0xffffff,{map:tex(384,192,flag),side:T.DoubleSide}),26,37.5,0)
 const crag=new T.MeshLambertMaterial({color:0xb68960,flatShading:true})
 let mound=new T.CylinderGeometry(.76,1,14,36,4)
 const a=mound.attributes.position
 for(let i=0;i<a.count;i++){let x=a.getX(i),z=a.getZ(i),f=1+.036*Math.cos(23*x+4*z);a.setXYZ(i,78*x*f,a.getY(i)+.55*Math.sin(34*z+4*x),42*z*f)}
 mound.computeVertexNormals();mesh(fort,mound,crag,0,2,0)
 for(let i=0;i<(q?238:145);i++){
 let t=rnd()*2*pi,sz=2+rnd()*4.4,dist=.8+rnd()*.23
 rocks.push([new V(70*dist*Math.sin(t),5-17*(dist-.8),37*dist*Math.cos(t)),t,sz,sz*.75,sz*.66])
 }
 inst(fort,new T.DodecahedronGeometry(1),crag,rocks)
 let apartments=tex(128,128,c=>{c.fillStyle='#ccb18b';c.fillRect(0,0,128,128);c.fillStyle='#524441';for(let x=0;x<4;x++)for(let y=0;y<3;y++)c.fillRect(9+32*x,13+42*y,11,18)})
 for(let i=0;i<270;i++){
 let p=new V((rnd()-.5)*510,0,-95+(rnd()-.5)*550)
 if(track.some(t=>t.p.distanceTo(p)<23)||p.distanceTo(fort.position)<94||Math.abs(p.x)<65&&p.z<0&&p.z> -220)continue
 let h=4+rnd()*10;p.y=h*.46;town.push([p,rnd()*.6,8,h,9])
 }
 register(town);register([[fort.position,-.15,132,22,68]],"castle")
 inst(scene,base,new T.MeshLambertMaterial({map:apartments}),town)
 const soil=tex(256,256,(c,w,h)=>{
 c.fillStyle='#b59b76';c.fillRect(0,0,w,h)
 for(let i=0;i<14000;i++){c.fillStyle=i%2?'#77573938':'#e2bd8b50';c.fillRect(rnd()*w,rnd()*h,2,2)}
 })
 soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.repeat.set(80,80)
 mesh(scene,new T.PlaneGeometry(12000,12000),basic(0xffffff,{map:soil}),0,-.08,0).rotation.x=-pi/2
 const trunks=[],tops=[],bush=[]
 for(let j=0;j<550;j++){
 const a=new V(-180+rnd()*500,.28,-340+rnd()*520)
 if(track.some(t=>t.p.distanceTo(a)<13)||a.distanceTo(fort.position)<58)continue
 let h=1.55+rnd()*1.62
 if(j%3===0){
 trunks.push([a.clone(),0,.24,h,.24])
 tops.push([a.clone().setY(h*.92),j,1.2,h,1.2])
 }else bush.push([a,j,h*.45,h*.23,h*.46])
 }
 inst(scene,base,basic(0x583d22),trunks)
 inst(scene,new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({color:0x4d5c30}),tops)
 inst(scene,new T.IcosahedronGeometry(1),new T.MeshLambertMaterial({color:0x7f813b}),bush)
}
