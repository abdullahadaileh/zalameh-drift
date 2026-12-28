const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert')
fs.writeFileSync('physics.html',require('./bundle.cjs')(`
window.test=()=>{
 rebuild(4);startStage(scene,kia,6)
 let all=[],trace=[]
 for(s.car of [0,1,2])for(const mode of [0,1,2,3]){
  spawn(true);clearKeys()
  const r=s.rig,dt=1/120
  let max=0,maxPitch=0,maxRoll=0,launch=null,air=0,err=0,landed=0,span=0,maxCompress=0,top=0,maxFlightSpeed=0,contact=''
  function cm(a,b){return (r.ms*r[a]+r.mu*r.wheels.reduce((z,w)=>z+w[b],0))/r.m}
  if(mode===3){
    s.speed=32;r.cv=s.speed*Math.tan(s.pitch)
    for(let w of r.wheels)w.v=r.cv
   }
  for(let j=0;j<1180;j++){
   keys.gas=mode===0?s.speed<8:mode!==3
   keys.nitro=mode===2
   const o=s.offset
   drive(dt)
   const y=cm('cy','y'),vy=cm('cv','v'),pitch=s.pitch*180/Math.PI,roll=s.roll*180/Math.PI
   maxPitch=Math.max(maxPitch,Math.abs(pitch));maxRoll=Math.max(maxRoll,Math.abs(roll))
   top=Math.max(top,s.speed)
   if(s.inFlight){
    if(!launch){launch={j,y,vy,v:s.speed};air=0}
    air+=dt;span=Math.max(air,span)
    const t=(j-launch.j)*dt
    err=Math.max(err,Math.abs(y-(launch.y+launch.vy*t-4.905*t*t)))
    maxFlightSpeed=Math.max(maxFlightSpeed,s.speed-launch.v)
    max=Math.max(max,s.clearance)
   }else if(launch){
    if(air>.07){landed++;contact+=r.wheels.map(w=>+w.contact).join('')+' '}
    launch=null
   }
   maxCompress=Math.max(maxCompress,...r.wheels.map(w=>w.travel))
   if((j%12===0||s.landing>.89)&&mode>=2)trace.push([s.car,mode,j/120,-s.p.z,s.speed,s.clearance,pitch,roll,s.vy,r.pitchRate,s.compression,r.load,r.contacts,r.slope,s.offset,s.landing].map(a=>+a.toFixed(3)))
   if(s.loss||-s.p.z>64||Math.abs(o)>9||j>1100)break
  }
  all.push({id:s.car,mode,top,max,span,landed,maxPitch,maxRoll,maxCompress,err,maxFlightSpeed,contact})
 }
 return {all,trace}
}
`))
;(async()=>{
 let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage()
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(pathToFileURL(require('path').resolve('physics.html')).href)
 await p.waitForSelector('#load',{state:'hidden',timeout:30000})
 const {all,trace}=await p.evaluate(()=>test())
 fs.writeFileSync('trace.csv','car,mode,t,dist,speed,gap,pitch,roll,vy,angular,travel,load,wheels,hill,offset,impact\n'+trace.join('\n'))
 console.table(all.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(4):v]))))
 for(let r of all){
 assert(r.err<1e-6,'vertical center of mass must follow gravity')
 assert(r.maxFlightSpeed<1e-5,'no propulsion in air')
 assert(r.mode!==0||r.max<.01,'no low-speed launch')
 if(r.mode===2)assert(r.landed&&r.span>.12)
 }
 }finally{await b.close()}
})()
