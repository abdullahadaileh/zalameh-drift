const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert')
fs.writeFileSync('roam.html',require('./bundle.cjs')(`
import {blocks} from './roam.js'
window.explore=(i,level=6)=>{
 rebuild(i);startStage(scene,kia,level);spawn(true);clearKeys();opening=0
 const side=i===0?-1:1
 s.p.copy(at(8,side*8));s.a=s.course=track[8].a+Math.PI/2*side
 s.outside=false;s.index=8;s.offset=side*8;s.speed=14;resetJump(s)
 for(let k=0;k<120*11;k++)drive(1/120)
 return [s.loss,s.outside,s.offTime,s.offset,s.p.x,s.p.z,blocks.length]
}
window.city=()=>{
 let b=blocks.filter(b=>b.kind==='outer')
 spawn(true);opening=0;s.speed=5
 drive(1/120);stageHud(s);view(.01);hud(.01);drawGame()
 return [b.length,b.slice(0,3).map(c=>[c.x,c.z]),s.loss,s.offset,canvas.toDataURL('image/jpeg',.95).split(',')[1]]
}
window.fall=i=>{
 rebuild(i);startStage(scene,kia,6);spawn(true);clearKeys()
 const side=i===0?1:-1
 s.index=0;s.outside=false;s.p.copy(at(0,side*7));s.speed=21;s.a=s.course=track[0].a+Math.PI/2*side
 for(let k=0;k<120;k++)drive(1/120)
 return s.loss
}
window.all=async id=>{
 $('pit').click();await select(id,0);$('apply').click()
 if(choice!==id)throw Error('model failed')
 if(region!==4)rebuild(4);startStage(scene,kia,6);spawn(true);clearKeys();keys.nitro=keys.gas=true
 let flight=0
 for(let k=0;k<555;k++){drive(1/120);if(s.inFlight)flight++}
 view(1/60);hud(.01);drawGame()
 return [s.speed,s.pitch,flight,s.loss]
}
`))
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
let errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,340))}})
await p.goto(pathToFileURL(require('path').resolve('roam.html')).href,{waitUntil:'domcontentloaded',timeout:100000})
await p.waitForSelector('#load',{state:'hidden',timeout:90000})
for(let i of [0,1,2,3,4,5]){
 const res=await p.evaluate(i=>explore(i),i);console.log('11 seconds',i,res)
 if(i===0){const a=await p.evaluate(()=>city());fs.writeFileSync('city.jpg',Buffer.from(a.pop(),'base64'));console.log(a)}
 if(!i)assert(res[3]>-21);assert(!res[0]&&!res[2])
}
for(let i of [0,1,3])assert.equal(await p.evaluate(i=>fall(i),i),i?'water':'drop')
let timed=await p.evaluate(()=>explore(2,2));console.log('career',timed);assert.equal(timed[0],'out')
await p.evaluate(()=>explore(4))
for(let id=0;id<12;id++){let a=await p.evaluate(i=>all(i),id);console.log('wadi',id,a);assert(Number.isFinite(a[1])&&a[2]>0)}
assert.equal(errors.length,0)
}finally{await b.close()}})()
