const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url')
fs.writeFileSync('walk.html',require('./bundle.cjs')(`
window.carView=async(id,cabin)=>{
 if(!cabin){
 $('pit').click();await select(id,0);if(choice!==id)throw Error('load '+id);angle=.72;preview()
 }else{
 $('apply').click();rebuild(1);startStage(scene,kia,6);spawn(true);opening=0;inside=true;view(.01);drawGame()
 }
 return canvas.toDataURL('image/jpeg',.92).split(',')[1]
}
`))
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,280))})
await p.goto(pathToFileURL(require('path').resolve('walk.html')).href)
await p.waitForSelector('#load',{state:'hidden',timeout:30000})
for(let id of [3,4,5,6]){
 for(let cabin of [false,true]){
 const result=await p.evaluate(a=>carView(...a),[id,cabin]);fs.writeFileSync((cabin?'cab':'ext')+id+'.jpg',Buffer.from(result,'base64'))
 if(!cabin&&id===3)await p.screenshot({path:'shop.jpg'})
 }
 console.log(id)
}
}finally{await b.close()}})()
