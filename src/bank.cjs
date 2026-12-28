const fs=require('fs')
// Source recording, start and end in seconds, tracked partial at the two
// ends, reference RPM. Flatten the glissando before crossfading the seam.
const cars=[
 [[106487,2,3.32,1,1,1040],[33192,1.85,2.21,100,102,2980],[33192,2,2.22,108,101,3340],[415275,4.22,5.26,171,216,5650]],
 [[415275,.49,.97,56,55,1470],[415275,1.06,1.88,65,97,2230],[415275,4.1,5.19,165,213,4720],[415275,5.47,6.64,222,272,6390]],
 [[379914,49.03,50.15,1,1,780],[379914,30.29,31.33,1,1,1520],[379914,28.64,28.89,1,1,2910],[379914,27.19,27.395,1,1,3290]],
 [[49988,9.75,10.73,67,57,865],[49988,7.45,8.5,148,142,2150],[651534,3.49,3.72,95,103,3020],[127981,1.05,1.31,163,165,3630]],
 [[840305,4.7,5.48,1,1,936],[840305,.64,1.38,71,141,2140],[840305,1.79,2.37,166,170,3230],[755999,1.24,1.66,241,220,4540]],
 [[90404,2.57,3.91,60,57,1160],[90404,4.23,4.88,151,217,3520],[90404,4.9,5.64,219,259,4810],[570256,1.37,3.68,267,315,6070]],
 [[755507,1.5,3.1,1,1,807],[755507,8.4,9,84,84,1770],[755507,10.56,10.78,108,112,2720],[755507,13.03,13.24,131,141,3990]]
]
const blocks=[]
for(let [i,car] of cars.entries())for(let [f,t0,t1,f0,f1,rpm] of car){
 const src=fs.readFileSync(f+'.f32'),a=new Float32Array(src.buffer,src.byteOffset,src.length/4),n=Math.floor((t1-t0)*24000),wave=new Float32Array(n)
 let rms=0,pos=t0*24000
 for(let k=0;k<n;k++){
 let j=Math.floor(pos),u=pos-j
 const x=a[j]*(1-u)+a[j+1]*u
 wave[k]=x;rms+=x*x
 pos+=(f0+f1)*.5/(f0+(f1-f0)*(pos-t0*24000)/n)
 }
 // Suppress recorded throttle pulses while retaining cylinder transients.
 const squares=new Float64Array(n+1)
 for(let k=0;k<n;k++)squares[k+1]=squares[k]+wave[k]*wave[k]
 for(let k=0;k<n;k++){
 const a=Math.max(0,k-830),b=Math.min(n,k+830)
 wave[k]*=.206/Math.sqrt(.015*rms/n+(squares[b]-squares[a])/(b-a))
 }
 let gain=1
 const overlap=Math.min(3100,Math.floor(n*.24))
 let best=-Infinity,period=0
 for(let j=n-overlap-1900;j<n-overlap;j++){
 let score=0
 for(let k=0;k<overlap;k+=5)score-=(wave[k]-wave[j+k])**2
 if(score>best){best=score;period=j}
 }
 const buf=Buffer.alloc(period+4);buf.writeUInt16LE(period);buf.writeUInt16LE(rpm,2)
 for(let j=0;j<period;j++){
 const u=j<overlap?.5-.5*Math.cos(j/overlap*Math.PI):1
 const x=Math.tanh(gain*(wave[j]*u+(j<overlap?wave[period+j]*(1-u):0)))
 buf[4+j]=128+Math.round(Math.sign(x)*127*Math.log1p(Math.abs(x)*255)/Math.log(256))
 }
 blocks.push(buf)
}
const bank=Buffer.concat(blocks);fs.writeFileSync('engines.bin',bank);console.log(bank.length)
