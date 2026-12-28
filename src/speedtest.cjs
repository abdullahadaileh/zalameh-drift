const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert')
fs.writeFileSync('speed.html',require('./bundle.cjs')(`
window.start=(i,q=0)=>{
 mode=s.q=q;quality=1;resize();rebuild(i);startStage(scene,kia,6);spawn(true);stageHud(s);$('stageName').textContent=names[i]+' · جولة حرّة';clearKeys();inside=false
}
window.advance=(n,boost=false,gas=true,render=false)=>{
 keys.gas=gas;keys.nitro=boost
 for(let j=0;j<n;j++){drive(1/120);time+=1/120}
 if(render){view(n/120);hud(n/120);drawGame()}
 return [s.speed,s.offset,s.clearance,s.inFlight,s.landing,s.compression,s.pitch,s.vy,s.fuel,s.loss]
}
window.check=()=>{
 let runs=[]
 for(let v of [0,1,2]){
 s.car=v
 for(let boost of [false,true]){
 spawn(true)
 let started=0,max=0,impact=0,compression=0,air=0,span=0
 for(let j=0;j<620;j++){
 let [speed,x,height,inAir,landing,shock,pitch,vy,fuel,loss]=advance(1,boost)
 if(inAir){if(!air)started=j;air++;span=Math.max(span,air);max=Math.max(max,height)}
 else air=0
 impact=Math.max(landing,impact);compression=Math.min(compression,shock)
 if(loss||x>11||x<-11)break
 }
 runs.push({v,boost,started,max,impact,compression,span})}}
 s.car=0;spawn(true);return runs
}
window.cockpit=()=>{inside=true}
`))
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 let p=await b.newPage({viewport:{width:884,height:408},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 let errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.text().includes('INVALID'))console.log(m.text().slice(0,200));if(m.type()==='error'){console.log(m.text().slice(0,1000));errors.push(m.text())}})
 await p.goto(pathToFileURL(require('path').resolve('speed.html')).href)
 await p.waitForSelector('#load',{state:'hidden',timeout:22000})
 await p.evaluate(()=>start(4));let jumps=await p.evaluate(()=>check());console.log(jumps)
 if(process.argv.includes('--numbers'))return
 const snap=async n=>{await p.screenshot({path:n+'.jpg',quality:95});console.log(n)}
 await p.evaluate(()=>advance(0,false,false,true));await snap('hud')
 for(let j=0;j<34;j++){
 let state=await p.evaluate(()=>advance(12,true,true,true))
 console.log(j,...state.slice(0,7).map(v=>+Number(v).toFixed(2)),state[9])
 if([9,14,17,19,21,23,25].includes(j))await snap('r'+j)
 if(state[9])break
 }
 await p.evaluate(()=>{start(1,1);advance(230,true,false,true)});await snap('road')
 await p.evaluate(()=>{cockpit();advance(2,true,true,true)});await snap('cockpit')
 console.log('Errors',errors.length);assert.equal(errors.length,0)
}finally{await b.close()}})()
