// Deterministic work counters. Run node profile.cjs from src after installing dependencies.
const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url')
const file= require('path').resolve('profile.html')
fs.writeFileSync(file,require('./bundle.cjs')(`
window.measure=()=>{
 let info=renderer.info,gl=renderer.getContext(),sent=0
 const sub=gl.bufferSubData.bind(gl)
 gl.bufferSubData=function(...a){sent+=(a[4]||a[2].length)*a[2].BYTES_PER_ELEMENT;return sub(...a)}
 const stats=()=>({...info.render,textures:info.memory.textures,geometries:info.memory.geometries})
 let out={}
 view(0);drawGame();out.start=stats()
 const ob=new MutationObserver(()=>{});ob.observe($('mission'),{subtree:true,childList:true})
 for(let i=0;i<120;i++)stageHud(s)
 out.rewritten=ob.takeRecords().length;ob.disconnect()
 startStage(scene,kia,6);spawn(true);clearKeys()
 let distances=0,old=V.prototype.distanceToSquared
 V.prototype.distanceToSquared=function(p){distances++;return old.call(this,p)}
 for(let i=0;i<120;i++)drive(1/120)
 V.prototype.distanceToSquared=old
 out.queries=distances
 toast=0;idle=3;let n=info.render.frame;frame(last+16);out.parkedFrame=info.render.frame-n
 s.skidding=true;s.speed=20;s.a=0;s.p.set(59,0,75)
 for(let i=0;i<4;i++){
 s.p.z--;effects(s,1/60,5+i/60,canvas.height);sent=0;renderer.render(scene,camera)
 }
 out.steadySkidBytes=sent
 out.skid=stats()
 s.skidding=false;s.speed=0;effects(s,1/60,9,canvas.height);renderer.render(scene,camera);out.afterSmoke=stats()
 if(typeof nearestRoad==='function'){
 let checked=0
 for(let map=0;map<6;map++){
 route(map)
 let prev=0
 for(let i=0;i<2500;i++){
 const p=new V(33+130*Math.sin(.013*i),0,-41+170*Math.sin(.019*i))
 let target=prev,d=Infinity
 for(let j=0;j<N;j++){let k=(prev+j)%N,r=track[k].p.distanceToSquared(p);if(r<d){d=r;target=k}}
 if(nearestRoad(p,prev)!==target)throw Error('Nearest road mismatch')
 checked++;prev=target
 }
 }
 out.checked=checked
 }
 return out
}
`))
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
p.setDefaultTimeout(90000)
await p.goto(pathToFileURL(file).href)
await p.waitForSelector('#load',{state:'hidden'})
console.log(await p.evaluate(()=>measure()))
}finally{await b.close()}})()
