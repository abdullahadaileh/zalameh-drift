const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('assert')
fs.writeFileSync('check.html',require('./bundle.cjs')(`
window.map=(i,q=0,level=6)=>{
 mode=s.q=q;quality=1;resize();rebuild(i);startStage(scene,kia,level);spawn(true);stageHud(s);if(level===6)$('stageName').textContent=names[region]+' · جولة حرّة';finished=false;paused=false;$('hud').hidden=false;$('pauseScreen').hidden=true
}
window.pose=(k,x,a=0)=>{
 s.index=k;s.p.copy(at(k,x));s.offset=x;s.course=s.a=camAngle=track[k].a+a
}
window.render=(sec=0)=>{
 time+=sec;view(sec);hud(sec);renderer.render(scene,camera)
}
window.go=(n)=>{
 started=true;opening=0
 for(let i=0;i<n;i++){drive(.01);time+=.01;if(!s.loss)tickStage(s,.01,note)}
 return [s.offset,s.outside,s.broken.size,s.loss,s.speed,s.p.y,s.fall]
}
window.returnTest=()=>{map(1);pose(10,12,Math.PI/2);s.outside=true;keys.brake=true;let first=go(140);keys.brake=false;return first}
window.revTest=()=>{map(0);pose(10,0,0);keys.brake=true;let first=go(100),last=go(90);keys.brake=false;return [first[4],last[4]]}
window.reverse=()=>{s.speed=-8;return go(32)}
window.crash=(side,v,k=10)=>{pose(k,side*7.3,side*1.25);s.speed=v;return go(17)}
window.result=()=>{finish();return [$('heading').textContent,finished,run.won]}
window.retry=()=>{$('resume').click();return [s.broken.size,s.loss,s.outside,s.score,region,paused]}
window.sand=()=>{keys.gas=true;for(let j=0;j<16;j++){go(12);land?.update(s,time)}keys.gas=false;return s.speed}
`))
;(async()=>{
let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:940,height:440},hasTouch:true,isMobile:true,deviceScaleFactor:1})
let errs=[]
p.on('pageerror',e=>{console.log(e.message);errs.push(e.message)});p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,1600));errs.push(m.text())}})
await p.goto(pathToFileURL(require('path').resolve('check.html')).href)
await p.waitForSelector('#load',{state:'hidden',timeout:17000})
async function snap(n,dt=.01){await p.evaluate(dt=>render(dt),dt);await p.waitForTimeout(100);await p.screenshot({path:n+'.jpg',quality:96});console.log(n)}
let r=await p.evaluate(()=>returnTest());console.log('intact rail from outside',r);assert(r[2]>=3&&!r[1]&&!r[3])
let speed=await p.evaluate(()=>revTest());console.log('reverse speeds',speed);assert(speed[0]<-8&&speed[1]<-14)
for(let i of [4,1,3,5]){
 await p.evaluate(i=>map(i),i);await snap('low'+i)
 await p.evaluate(i=>map(i,2),i);await snap('high'+i)
 if(i===4){console.log('velocity',await p.evaluate(()=>sand()));await snap('dust')}
 if(i===1){console.log('light',await p.evaluate(()=>crash(-1,5)))
 console.log('heavy',await p.evaluate(()=>crash(-1,25)));await snap('crash',.1)
 console.log('sea',await p.evaluate(()=>go(40)));await snap('water',.3);await p.evaluate(()=>go(115));console.log(await p.evaluate(()=>result()));await snap('lost')
 console.log('reset',await p.evaluate(()=>retry()))
 let back=await p.evaluate(()=>{crash(1,14);return reverse()});console.log('return to track',back);assert(!back[1]&&!back[3])
 }
}
for(let i=0;i<6;i++)for(let sign of [-1,1]){
 let test=await p.evaluate(([i,side])=>{map(i,0,i);let knocked=crash(side,23),state=go(630);return [knocked,state]},[i,sign])
 console.log(i,sign,test[0].slice(1,4),test[1][3]);assert(test[0][2]>=3);assert.equal(test[1][3],(i===1||i===3)&&sign<0?"water":i===0&&sign>0?"drop":"out")
}
assert.equal(errs.length,0)
}finally{await b.close()}
})()
