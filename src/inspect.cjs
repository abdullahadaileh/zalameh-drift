const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url')
fs.writeFileSync('inspect.html',require('./bundle.cjs')(`
import {blocks as boxes} from './roam.js'
window.show=async(id,angleDeg)=>{
 if(angleDeg){
 if(!garage)$('pit').click()
 if(choice!==id||mode!==2)await select(id,2)
 angle=angleDeg*pi/180;preview()
 camera.clearViewOffset();camera.fov=29;camera.position.multiplyScalar(.95);camera.updateProjectionMatrix();renderer.render(room,camera)
 }else{
 if(garage)$('apply').click()
 if(id==='road'){rebuild(0);startStage(scene,kia,0);spawn(true);opening=0}
 if(id==='free'){startStage(scene,kia,6);spawn(true);opening=0}
 view(.01)
 if(id==='above'){scene.fog.density=.003;camera.position.set(60,84,181);camera.lookAt(59,0,101);camera.fov=46;camera.updateProjectionMatrix()}
 if(id==='buildings'){scene.fog.density=.0068;camera.position.set(-3,2,-52);camera.lookAt(-43,15,-74)}
 renderer.render(scene,camera)
 }
 return [canvas.toDataURL('image/jpeg',.956).split(',')[1],renderer.info.render.calls,renderer.info.render.triangles]
}
window.bump=()=>{
 let report=[]
 for(let b of boxes.filter(b=>b.kind!=='house')){
 let side=b.kind!=='outer'?-1:1
 let dx=-side*b.s,dz=side*b.c
 if(b.kind==='outer'){dx=side*b.s;dz=-side*b.c}
 let near=Infinity
 s.p.set(b.x+dx*6,0,b.z+dz*6)
 for(let i=0;i<N;i++)if(track[i].p.distanceToSquared(s.p)<near){s.index=i;near=track[i].p.distanceToSquared(s.p)}
 s.outside=true;s.a=s.course=Math.atan2(-dx,dz);s.speed=55;s.slip=s.steering=0;s.loss=''
 for(let i=0;i<25;i++)drive(1/120)
 report.push([b.kind,(s.p.x-b.x)*dx+(s.p.z-b.z)*dz,s.loss])
 }
 return [report.length,report.filter(b=>!Number.isFinite(b[1])||b[1]<.5).slice(0,6)]
}
`))
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1280,height:650},hasTouch:true,isMobile:true})
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,360))})
await p.goto(pathToFileURL(require('path').resolve('inspect.html')).href,{timeout:110000})
await p.waitForSelector('#load',{state:'hidden',timeout:90000})
for(let [id,angle] of [[0,-117],[4,-110],[4,110],['road'],['free'],['above'],['buildings']]){
 let [url,c,t]=await p.evaluate(a=>show(...a),[id,angle]);fs.writeFileSync('look'+id+(angle||'')+'.jpg',Buffer.from(url,'base64'))
 console.log(id,angle,c,t)
}
const result=await p.evaluate(()=>bump());console.log('crash tests',result);require('assert').equal(result[1].length,0)
}finally{await b.close()}})()
