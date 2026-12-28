// Run after node bundle.cjs. Both tests use a local build, without Snapchat.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('url'),path=require('path')
const ids=['gas','left','hand','nitro','right','brake']
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const fallback=process.argv.includes('--lite')
 const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 if(fallback)await p.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:orig.call(this,type,...args)}})
 p.setDefaultTimeout(90000)
 await p.goto(pathToFileURL(path.resolve('outputs/زلمة درفت 11.html')).href)
 await p.waitForSelector('#load',{state:'hidden'})
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:10})
 const dispatch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const active=async expected=>{
 const down=await p.evaluate(()=>Array.from(document.querySelectorAll('#steer button.on,#pedals button.on'),b=>b.id))
 assert.deepEqual(down.sort(),[...expected].sort())
 }
 const layout=async(w,h)=>{
 await p.setViewportSize({width:w,height:h})
 const boxes=await p.evaluate(ids=>Object.fromEntries(ids.map(id=>{
 const b=document.getElementById(id).getBoundingClientRect()
 return [id,{x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}]
 })),[...ids,'pit','speedbox','actions'])
 for(const id of ids){
 let a=boxes[id]
 assert(a.x-a.w/2>=0&&a.y-a.h/2>=0&&a.x+a.w/2<=w&&a.y+a.h/2<=h,id+' outside '+w)
 for(const [k,b] of Object.entries(boxes)){
 if(k!==id)assert(Math.abs(a.x-b.x)>=(a.w+b.w)/2-1||Math.abs(a.y-b.y)>=(a.h+b.h)/2-1,id+' overlaps '+k+' '+w+'x'+h)
 }}
 const {gas:g,hand:b,left:l}=boxes
 assert(w>h?Math.abs(g.x-b.x)<1&&b.y<g.y:Math.abs(g.y-b.y)<1&&b.x>g.x)
 console.log(w,h,'steering',Math.round(l.w),Math.round(l.h))
 return ids.map((id,i)=>({id:i+1,x:boxes[id].x,y:boxes[id].y}))
 }
 if(fallback)for(let size of [[568,320],[640,360],[667,375],[740,320],[915,412],[1024,768],[1366,768],[390,844],[320,568],[480,270]])await layout(...size)
 const points=await layout(844,390)
 await p.screenshot({path:'outputs/controls-'+(fallback?'lite':'webgl')+'.jpg',quality:94})
 for(let i=1;i<=6;i++){
 await dispatch('touchStart',points.slice(0,i))
 await active(ids.slice(0,i))
 if(i===4){
 await p.waitForFunction(()=>document.querySelector('#nitro.live')&&Number(document.querySelector('#speed').textContent)>5)
 await p.screenshot({path:'outputs/held-'+(fallback?'lite':'webgl')+'.jpg',quality:94})
 }
 }
 await dispatch('touchCancel');await active([])
 await dispatch('touchStart',points.slice(0,4));await active(ids.slice(0,4))
 await dispatch('touchEnd');await active([])
 // Release an individual finger and test two independent fingers on one control.
 await p.evaluate(()=>{
 const targets=['gas','right','hand','nitro','gas'].map((id,i)=>new Touch({identifier:i+31,target:document.getElementById(id)}))
 const live=new Set()
 window.pressOne=(i,on)=>{
 const t=targets[i]
 if(on)live.add(t);else live.delete(t)
 t.target.dispatchEvent(new TouchEvent(on?'touchstart':'touchend',{changedTouches:[t],touches:[...live],bubbles:true,cancelable:true}))
 }
 targets.forEach((_,i)=>pressOne(i,true))
 })
 await active(['gas','right','hand','nitro'])
 await p.evaluate(()=>{pressOne(0,false);pressOne(2,false)})
 await active(['gas','right','nitro'])
 await p.evaluate(()=>pressOne(4,false))
 await active(['right','nitro'])
 await p.tap('#pause');await active([])
 await p.tap('#resume');await active([])
 assert.deepEqual(errors,[])
 console.log('PASS: up to six simultaneous controls, active boost with handbrake, release, cancel, pause')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
