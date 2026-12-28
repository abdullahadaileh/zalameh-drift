const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert')
const http=require('http')
const files=require('fflate').unzipSync(fs.readFileSync('outputs/Zalameh-Drift-WebLens-v12.zip'))
let server=http.createServer((req,res)=>{
 const f=req.url.slice(1)||'index.html'
 if(!Object.hasOwn(files,f)){res.writeHead(204);res.end();return}
 res.setHeader('Content-Type',f.endsWith('html')?'text/html; charset=utf-8':f.endsWith('js')?'text/javascript':'application/octet-stream')
 res.setHeader('Content-Security-Policy',"default-src 'self' data: blob: 'unsafe-inline' 'wasm-unsafe-eval'");res.end(files[f])
}).listen(0,'127.0.0.1')
;(async()=>{
let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
for(let compat of [false,true]){
let p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
let errors=[]
p.on('pageerror',e=>{errors.push(e);console.error(e)})
p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text())}})
if(compat)await p.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:f.call(this,t,...a)}})
p.setDefaultNavigationTimeout(100000);await p.goto('http://127.0.0.1:'+server.address().port+'/')
p.setDefaultTimeout(90000)
await p.waitForSelector('#load',{state:'hidden'})
const snap=async name=>{await p.waitForTimeout(200);await p.screenshot({path:'test'+Number(compat)+name+'.jpg',quality:92});console.log(name)}
await p.waitForTimeout(2450)
if(process.argv.includes('--fleet')){
 await p.setViewportSize({width:844,height:390})
 await p.tap('#pit')
 assert.equal(await p.locator('#cars button').count(),12)
 for(let id=0;id<12;id++){
 await p.locator('#cars button').nth(id).tap()
 await p.waitForFunction(id=>document.getElementById('page').textContent.startsWith(String(id+1).padStart(2,'0')),id)
 await snap('fleet'+id)
 }
 await p.tap('#audition')
 await p.waitForTimeout(500)
 await p.tap('#apply')
 await p.tap('#cam')
 await snap('J79Inside')
 assert.equal(errors.length,0)
 await p.close();continue
}
if(process.argv.includes('--amman')){
 await p.setViewportSize({width:844,height:390})
 await p.tap('#pause');await p.locator('#maps button').first().tap();await snap('lowAmman')
 await p.tap('#pit');await snap('navy')
 await p.locator('#cars button').nth(4).tap();await p.waitForFunction(()=>document.getElementById('page').textContent.startsWith('05'))
 await snap('black')
 await p.tap('#apply');await snap('lowRaptor')
 await p.keyboard.down('ArrowUp');await p.waitForFunction(()=>Number(document.getElementById('speed').textContent)>25);await p.keyboard.up('ArrowUp')
 assert(!errors.length);await p.close();continue
}
await snap('arabic')
let aspect=await p.evaluate(()=>document.querySelector('#game').width/document.querySelector('#game').height)
assert(aspect>2)
await p.setViewportSize({width:844,height:390});await snap('normalWide')
await p.tap('#pit');await p.locator('#cars button').nth(2).tap();await p.waitForFunction(()=>document.getElementById('carName').textContent.includes('هايلكس'));await snap('hilux')
await p.tap('#audition');await p.waitForFunction(()=>document.getElementById('audition').classList.contains('chosen'))
await p.tap('#audition')
for(let j of [3,4,5,6]){
 await p.locator('#cars button').nth(j).tap()
 await p.waitForFunction(n=>document.getElementById('page').textContent.startsWith('0'+(n+1)),j)
 await snap('vehicle'+j)
}
await p.locator('#cars button').nth(2).tap();await p.waitForFunction(()=>document.getElementById('carName').textContent.includes('هايلكس'))
await p.locator('#qualities button').nth(1).tap();await p.tap('#apply')
await p.tap('#cam');await snap('inside');await p.tap('#cam')
await p.setViewportSize({width:390,height:844})
await p.addStyleTag({content:'#stage{--leftInset:120px!important;--rightInset:38px!important}'})
await snap('inset')
await p.tap('#pause');await snap('menu')
assert.equal(await p.locator('#levelList button:disabled').count(),5)
assert.equal(await p.locator('#board').isHidden(),true)
await p.tap('#flip');await snap('flipped');await p.tap('#flip')
await p.locator('#maps button').nth(4).tap();await snap('rum')
await p.tap('#pit');await p.locator('#cars button').nth(1).tap();await p.waitForFunction(()=>document.getElementById('carName').textContent.includes('دبليو'))
await snap('bmw');await p.tap('#apply')
let c=await p.context().newCDPSession(p)
async function press(...ids){
 let touchPoints=await Promise.all(ids.map(async(id,i)=>{let r=await p.locator('#'+id).boundingBox();return {id:i+1,x:r.x+r.width/2,y:r.y+r.height/2}}))
 await c.send('Input.dispatchTouchEvent',{type:ids.length?'touchStart':'touchEnd',touchPoints})
}
await press('nitro')
await p.waitForFunction(()=>document.getElementById('nitro').classList.contains('live'))
await p.waitForFunction(()=>Number(document.getElementById('speed').textContent)>31)
await press()
await press('gas')
await p.waitForFunction(()=>Number(document.getElementById('speed').textContent)>53)
await press('gas','left','hand')
await p.waitForFunction(()=>Number(document.getElementById('score').textContent)>20)
await press();await p.tap('#pit');let score=Number(await p.locator('#score').textContent())
await p.locator('#qualities button').first().tap();await p.tap('#apply')
assert(Number(await p.locator('#score').textContent())>=score)
await p.tap('#pause');await p.locator('#levelList button').first().tap()
assert.equal(await p.locator('#mission').isHidden(),false)
await p.tap('#pause');await p.locator('#maps button').first().tap()
await p.waitForFunction(()=>document.getElementById('stageName').textContent.includes('عمّان'))
await snap('amman')
await press('gas');await p.waitForFunction(()=>Number(document.getElementById('speed').textContent)>28);await press()
assert.equal(errors.length,0)
await p.close()
}
console.log(process.argv.includes('--fleet')?'12 cars selected in WebGL and compatibility mode.':process.argv.includes('--amman')?'Amman touch tests passed on WebGL and fallback.':'Passed WebGL and fallback touch, garage, pause and score checks.')
}finally{await b.close();server.close()}
})()
