const fs=require('fs'),ff=(fs.existsSync('node_modules')?'./':'../')+'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
for(let i of process.argv.slice(2)){
 let b=require('child_process').execFileSync(ff,['-loglevel','error','-i',i+'.mp3','-ac','1','-ar','24000','-af','highpass=f=34','-f','f32le','-'],{maxBuffer:3e7})
 fs.writeFileSync(i+'.f32',b)
 let p=new Float32Array(b.buffer,b.byteOffset,b.length/4),out=[]
 for(let t=0;t<p.length-5000;t+=6000){
 let e=0,best=0,freq=0
 for(let j=t;j<t+4800;j++)e+=p[j]*p[j]
 for(let f=35;f<480;f+=2){
 let a=2*Math.cos(2*Math.PI*f/24000),x=0,y=0
 for(let j=t;j<t+4800;j+=3){let z=p[j]+(a*a*a-3*a)*x-y;y=x;x=z}
 let k=y*y+x*x-(a*a*a-3*a)*x*y
 if(k>best){best=k;freq=f}
 }
 out.push([Math.round(10*Math.log10(e/4800)),freq])
 }
 fs.writeFileSync(i+'.analysis',out.map(([e,f],j)=>j*.25+' '+e+' '+f).join('\n'))
 console.log(i,out.length/4,out.filter((v,k)=>k%Math.ceil(out.length/30)===0).map(v=>v.join('/')).join(' '))
}
