const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url')
const data=fs.readFileSync('engines.bin').toString('base64')
const code=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
import {recordings,mixer} from './engine.js'
window.run=async id=>{
 let red=[6900,7850,4600,6400,6100,9000,7200,7700,6450,7200,6050,5400][id],idle=[850,955,780,790,840,930,800,865,720,800,660,790][id]
 let ctx=new OfflineAudioContext(1,24000*5,24000),g=ctx.createGain();g.connect(ctx.destination);g.gain.value=.54
 let mix=mixer(ctx,g,await recordings())
 for(let i=0;i<300;i++){
 let t=i/60,r=t<.49?0:t<2.39?.9*(t-.49)/1.9:t<3.6?.51+.39*(t-2.39)/1.21:.9-(t-3.6)*.68
 mix(id,Math.max(idle,r*red),red,t>.49&&t<3.6,false,t<2.39?1:2,t)
 }
 const a=(await ctx.startRendering()).getChannelData(0)
 let b=new Int16Array(a.length)
 for(let j=0;j<b.length;j++)b[j]=Math.max(-32767,Math.min(32767,Math.round(a[j]*32767*Math.min(1,j/600,(b.length-j)/3000))))
 return Array.from(b)
}
`},bundle:true,write:false}).outputFiles[0].text
;(async()=>{let b=await chromium.launch({channel:'chrome'})
try{let p=await b.newPage()
await p.setContent('<script id="motors" type="application/octet-stream">'+data+'</script><script>'+code+'</script>')
let raw=[]
for(let i=0;i<12;i++){
 const a=await p.evaluate(i=>run(i),i)
 console.log(i,Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length).toFixed(0),a.filter(x=>Math.abs(x)===32767).length)
 raw.push(Buffer.from(new Int16Array(a).buffer))
}
fs.mkdirSync('outputs',{recursive:true});fs.writeFileSync('outputs/demo.raw',Buffer.concat(raw))
}finally{await b.close()}
const ff=require.resolve('@ffmpeg-installer/win32-x64/ffmpeg.exe')
require('child_process').execFileSync(ff,['-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i','outputs/demo.raw','-b:a','128k','outputs/demo.mp3'])
require('child_process').execFileSync(ff,['-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i','outputs/demo.raw','-ss','50','-t','5','-b:a','128k','outputs/M120.mp3'])
})()
