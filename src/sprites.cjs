const fs=require('fs'),{chromium}=require('playwright-core')
const ids=process.argv.length>2?process.argv.slice(2).map(Number):Array.from({length:12},(_,i)=>i)
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`import * as T from 'three';import {vehicle,lighting} from './vehicle.js'
let r=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:true}),c=new T.PerspectiveCamera(29,2,.02,100),room=new T.Scene()
lighting(room).position.set(1,6,-3)
r.setSize(720,360)
window.draw=async i=>{
 let car=await vehicle(i,0);room.add(car.car)
 let t=document.createElement('canvas');t.width=1440;t.height=900;let ctx=t.getContext('2d')
 for(let j=0;j<=18;j++){
 let a=j*Math.PI/18,d=i===11?7.65:i===10?6.85:i===4?7.45:i===2?6.5:i>=3?6.18:5.6;c.position.set(Math.sin(a)*d,d*.24+.7,Math.cos(a)*d);c.lookAt(0,i===11?1.1:i===4?.96:i===2?.78:.6,0);r.render(room,c)
 ctx.drawImage(r.domElement,j%4*360,Math.floor(j/4)*180,360,180)}
 car.dispose();return t.toDataURL('image/webp',i===0?.91:.84).split(',')[1]
}`},bundle:true,write:false}).outputFiles[0].text
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{let p=await b.newPage();p.on('pageerror',console.error)
await p.setContent('<canvas></canvas>'+ids.map(i=>'<script id="data'+i+'" type="application/octet-stream">'+fs.readFileSync('auto'+i+'.bin').toString('base64')+'</script>').join('')+'<script>'+code+'</script>')
for(let i of ids){let file=Buffer.from(await p.evaluate(i=>draw(i),i),'base64');fs.writeFileSync('sprite'+i+'.webp',file);console.log(i,file.length)}
}finally{await b.close()}})()
