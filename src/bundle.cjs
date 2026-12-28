const fs=require('fs'),esbuild=require('esbuild'),zip=require('fflate')
const modules=require('path').resolve(require.resolve('three'),'../../..')+'/',out='outputs/',fname='زلمة درفت 12.html'
function build(extra=''){
let main=fs.readFileSync('main.js','utf8')
if(extra)main=main.replace('requestAnimationFrame(frame)\n}', 'requestAnimationFrame(frame)\n}').replace('last=performance.now();requestAnimationFrame(frame)','last=performance.now();')+'\n'+extra
const code=esbuild.buildSync({stdin:{contents:main,resolveDir:__dirname},bundle:true,minify:true,write:false,target:'es2020',legalComments:'inline'}).outputFiles[0].text
const data=f=>fs.readFileSync(f).toString('base64')
let html=fs.readFileSync('ui.html','utf8').replace(/@font\((.*?)\)/g,(_,font)=>data(modules+'@fontsource/'+font.split(/-latin|-arabic/)[0]+'/files/'+font+'.woff2'))
for(let name of ['three','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/cairo','@snap/web-lens-api'])html+='\n<!--\n'+fs.readFileSync(modules+name+'/LICENSE','utf8')+'\n-->'
html+='<!-- '+fs.readFileSync(modules+'meshoptimizer/LICENSE.md','utf8')+' -->'
let standalone=html.replace('<script id="data"', '<script id="motors" type="application/octet-stream">'+data('engines.bin')+'</script><script id="data"').replace('<script id="data" type="application/octet-stream">CAR_DATA</script>',()=>[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>'<script id="data'+i+'" type="application/octet-stream">'+data('auto'+i+'.bin')+'</script><script type="application/octet-stream" id="sprite'+i+'">'+(data('sprite'+i+'.webp'))+'</script>').join('')).replace('SCRIPT_HERE',()=>code.replace(/<\/script/gi,'<\\/script'))
if(extra)return standalone
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+fname,standalone)
let files={'index.html':Buffer.from(html.replace(/<script id="data"[\s\S]*?<\/script><script>SCRIPT_HERE<\/script>/,'<script src="./game.js"></script>')),'game.js':Buffer.from(code),'engines.bin':fs.readFileSync('engines.bin'),};for(let i=0;i<12;i++)files['auto'+i+'.bin']=fs.readFileSync('mini'+i+'.bin')
// Only the compatibility renderer uses these atlases.
const ff=require.resolve('@ffmpeg-installer/win32-x64/ffmpeg.exe')
for(let i=0;i<12;i++){
 const atlas=require('child_process').execFileSync(ff,[
 '-loglevel','error','-i','sprite'+i+'.webp','-vf','scale=960:600:flags=lanczos','-c:v','libwebp','-quality','78','-f','webp','pipe:1'])
 // The bundled Windows ffmpeg appends the RIFF size on a non-seekable pipe.
 const trailing=atlas.readUInt32LE(4)===0 && atlas.readUInt32LE(atlas.length-4)===atlas.length-12
 const webp=trailing?atlas.subarray(0,atlas.length-4):atlas
 webp.writeUInt32LE(webp.length-8,4)
 files['sprite'+i+'.webp']=webp
}
fs.mkdirSync('dist',{recursive:true});for(let [file,bytes] of Object.entries(files))fs.writeFileSync('dist/'+file,bytes)
let bytes=zip.zipSync(files,{level:9})
if(bytes.length>8000000||files['index.html'].length>1000000)throw Error('Size '+bytes.length)
fs.writeFileSync(out+'Zalameh-Drift-WebLens-v12.zip',bytes)
console.log('web lens',bytes.length,'index',files['index.html'].length)
}
if(require.main===module)build()
module.exports=build
