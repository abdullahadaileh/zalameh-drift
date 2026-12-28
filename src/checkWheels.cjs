const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert')
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`import * as T from 'three';import {vehicle} from './vehicle.js';import {studio} from './studio.js'
let r=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true}),c=new T.PerspectiveCamera(29,2,.01,100),room=studio()
r.setSize(860,430)
window.check=async()=>{
let car=await vehicle(1,0);room.add(car.car)
let max=0,low=10,high=0,camber=0
for(let k=0;k<80;k++){
 const steer=Math.sin(k*.31)
 car.update(.0067,{steering:steer,speed:k<40?17:-17,slip:0},false)
 room.updateMatrixWorld(true)
 for(let i=0;i<4;i++){
 let wheel=car.car.getObjectByName('spin'+i),hub=wheel.parent
 let geo=wheel.getObjectByName('part11').geometry
 if(!geo.boundingBox)geo.computeBoundingBox()
 let v=geo.boundingBox.getCenter(new T.Vector3()).applyMatrix4(wheel.matrixWorld)
 max=Math.max(max,v.distanceTo(hub.position))
 let normal=new T.Vector3(1,0,0).transformDirection(wheel.matrixWorld)
 camber=Math.max(camber,Math.abs(normal.y))
 if(car.car.getObjectByName('caliper'+i).parent!==hub)throw Error('Caliper failed')
 const p=geo.attributes.position
 for(let j=0;j<p.count;j++){let y=new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(wheel.matrixWorld).y
 low=Math.min(low,y);high=Math.max(high,y)}
 }}
 window.shot=(k,steer)=>{car.update(1/24,{steering:steer,speed:1.23*Math.cos(k*Math.PI/96),slip:0},false)
 c.position.set(2.37,.48,-2.35);c.lookAt(.7,.36,-1.35);r.render(room,c);return r.domElement.toDataURL("image/jpeg",.95).split(",")[1]}
 return {max,low,high,camber}
}`},bundle:true,write:false}).outputFiles[0].text
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{let p=await b.newPage({viewport:{width:860,height:430}});p.on('pageerror',console.error)
await p.setContent('<style>body{margin:0}</style><canvas></canvas><script id="data1" type="application/octet-stream">'+fs.readFileSync('auto1.bin').toString('base64')+'</script><script>'+code+'</script>')
let result=await p.evaluate(()=>check());console.log(result)
for(let k=0;k<3;k++){await p.evaluate(k=>shot(k,[0,.86,-.86][k]),k);await p.screenshot({path:'wheel'+k+'.jpg',quality:93})}
if(process.argv.includes('--clip')){
fs.mkdirSync('wheels',{recursive:true})
for(let k=0;k<96;k++){
 let jpg=await p.evaluate(k=>shot(k,.89*Math.sin(k*Math.PI/48)),k)
 fs.writeFileSync('wheels/'+k+'.jpg',Buffer.from(jpg,'base64'))
}
require('child_process').execFileSync('../node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe',['-y','-loglevel','error','-framerate','24','-i','wheels/%d.jpg','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','../../outputs/BMW-Wheel-v6.mp4'])}
assert(result.max<.0003&&result.low>-.002&&result.camber<.00001)
}finally{await b.close()}})()
