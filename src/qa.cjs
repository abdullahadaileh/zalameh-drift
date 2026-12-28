const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url')
fs.writeFileSync('qa.html',require('./bundle.cjs')(`
window.demo=async(i,id,q,cam=false)=>{
 $('pit').click();await select(id,q);$('apply').click();rebuild(i);startStage(scene,kia,i);spawn(true);stageHud(s);inside=cam;view(.02);hud(.02);renderer.render(scene,camera);return [N,renderer.info.render.triangles,renderer.info.render.calls,renderer.info.memory]
}
window.draw=()=>{view(0);renderer.render(scene,camera)}
window.spin=(a)=>{angle=a;preview()}
window.sim=(id)=>{
 s.car=id
 return levels.slice(0,6).map((l,i)=>{
 route(i);startStage(scene,kia,i);spawn(true)
 let high=0,crashes=0
 for(let j=0;j<l.secs*60;j++){
 let o=track[s.index].r.dot(s.p.clone().sub(track[s.index].p)),a=at(s.index+Math.max(4,Math.abs(s.speed)*.32),i===1||i===4||i===5?[2,-1,-3,1][Math.max(0,Math.round((s.progress-22)/30))%4]:i===2?Math.sin(j*.049)*4.4:0)
 let err=wrap(Math.atan2(a.x-s.p.x,s.p.z-a.z)-s.course)
 keys.gas=s.speed<(i===2?(id===5?16:18):i===4?21:i===5?30:i===3&&id===4?25:31)
 keys.left=err<-.05;keys.right=err>.05;keys.hand=id===5&&i===5&&s.speed>13&&Math.abs(err)>.09&&j%15<11
 if(i===0){keys.gas=true;if(j%130<34&&Math.abs(o)<4&&Math.abs(err)<.1){keys.left=j%260<130;keys.right=!keys.left}}
 let prev=s.speed;drive(1/120);drive(1/120);if(prev-s.speed>1)crashes++
 if(s.loss||tickStage(s,1/60,()=>{}))break
 }
 return [run.won,Math.floor(s.score),run.count,run.dist,run.longest.toFixed(1),crashes,Math.ceil(run.remaining)]
 })
}
`))
;(async()=>{
let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))})
await p.addInitScript(()=>{localStorage.setItem('zd-stages','[1,1,1,1,1,1]')})
p.setDefaultNavigationTimeout(100000);await p.goto(pathToFileURL(require('path').resolve('qa.html')).href)
await p.waitForSelector('#load',{state:'hidden',timeout:90000})
async function snap(n){await p.waitForTimeout(160);await p.screenshot({path:n+'.jpg',quality:94})}
if(!process.argv.includes('--sim')){
await p.evaluate(()=>draw());await snap('start')
for(let [i,id,q,cam] of [[5,0,0],[5,1,2],[4,0,0]]){
console.log(i,await p.evaluate(a=>demo(...a),[i,id,q,cam]));await snap('demo'+i+id+(cam?'c':''))
}
await p.tap('#pit');await snap('garage');await p.evaluate(()=>spin(.69));await snap('rear')
await p.tap('#apply');await p.tap('#pause');await snap('pause')
}
for(let id of [0,1,2,3,4,5,6,7,8,9,10,11])console.log(id,(await p.evaluate(id=>sim(id),id)).map((r,i)=>r[0]?'OK':[i,...r]))
}finally{await b.close()}
})()
