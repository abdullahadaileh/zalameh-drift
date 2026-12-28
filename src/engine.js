// Four speed ranges per engine. The W140 uses a synthetic firing pattern.
// Render whole four-stroke cycles once on selection. Offset the two banks
// by 60 crank degrees, with small port and combustion variations.
function m120(ctx,rpm,band,samples,decode){
 const cycles=Math.round(.92*rpm/120),length=Math.round(cycles*2880000/rpm)
 const buf=ctx.createBuffer(1,length,24000),a=buf.getChannelData(0)
 const interval=length/(12*cycles),tau=2*Math.PI
 let seed=93
 const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296-.5)
 for(let j=0;j<cycles*12;j++){
 const bank=j%2,offset=Math.round((j+random()*.018)*interval)+bank*9
 const gain=(bank?.76:1)*(.96+random()*.15+.09*Math.sin(tau*j/12))
 for(let k=0;k<470;k++){
 const t=k/24000
 const p=Math.exp(-t*215)*Math.sin(tau*(bank?149:132)*t)
 const bark=Math.exp(-t*430)*(Math.sin(tau*361*t)+.45*Math.sin(tau*815*t))
 a[(offset+k+length)%length]+=gain*(p+(.21+.07*band)*bark+random()*Math.exp(-t*600)*.38)
 }
 }
 let rms=0
 for(let i=0;i<length;i++)rms+=a[i]*a[i]
 const scale=.175/Math.sqrt(rms/length)
 for(let i=0;i<length;i++){
 // Retain a quiet layer of recorded induction and mechanical noise.
 const b=decode[samples[Math.floor(i*samples.length/length)]]
 a[i]=Math.tanh(a[i]*scale+b*.38)
 }
 return buf
}
export async function recordings(){
 const tag=document.getElementById('motors')
 const bytes=tag?Uint8Array.from(atob(tag.textContent),c=>c.charCodeAt(0)):new Uint8Array(await(await fetch('./engines.bin')).arrayBuffer())
 const view=new DataView(bytes.buffer)
 let k=0
 return Array.from({length:7},()=>Array.from({length:4},()=>{
 const length=view.getUint16(k,true),rpm=view.getUint16(k+2,true);k+=4
 const samples=bytes.subarray(k,k+length);k+=length
 return {samples,rpm}
 }))
}
export function mixer(ctx,out,bank){
 let id=-1,sources=[],prev=0,nowRpm=0,load=0,gear=0,cut=0
 // Decode the active car directly into Web Audio, using the same PCM values.
 const decode=Float32Array.from({length:256},(_,i)=>{
 const value=i-128
 return Math.sign(value)*(Math.pow(256,Math.abs(value)/127)-1)/255
 })
 const low=ctx.createBiquadFilter(),body=ctx.createBiquadFilter(),vol=ctx.createGain()
 low.type='lowpass';low.Q.value=.55;body.type='lowshelf';body.frequency.value=215
 low.connect(body).connect(vol).connect(out)
 const noise=ctx.createBuffer(1,24000,24000),a=noise.getChannelData(0)
 for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
 const induction=ctx.createBufferSource(),turbo=ctx.createBiquadFilter(),air=ctx.createGain()
 induction.buffer=noise;induction.loop=true;turbo.type='bandpass';air.gain.value=0
 induction.connect(turbo).connect(air).connect(low);induction.start()
 function change(index,t){
 for(const [src,gain] of sources){gain.gain.setTargetAtTime(0,t,.009);src.stop(t+.07)}
 id=index;gear=0;nowRpm=0;cut=0;load=0
 turbo.Q.value=id===3?13:2.3
 body.gain.setTargetAtTime([1,.3,-1,2,1,0,1.6,.8,2.7,1.9,2.1,2.4][id],t,.05)
 const source=[1,6,3,4,4][id-7]??id
 sources=bank[source].map(({samples,rpm},band)=>{
 let buf
 if(id===10){
 rpm=[660,1960,3700,5490][band]
 buf=m120(ctx,rpm,band,samples,decode)
 }else{
 buf=ctx.createBuffer(1,samples.length,24000)
 const pcm=buf.getChannelData(0)
 const drive=[1.03,1.21,1.65,1,1.14][id-7]
 for(let i=0;i<samples.length;i++){
 const value=decode[samples[i]]
 pcm[i]=drive?Math.tanh(value*drive)/Math.sqrt(drive):value
 }
 rpm*=[.908,1.14,.97,1,1.19][id-7]||1
 }
 const src=ctx.createBufferSource(),gain=ctx.createGain()
 src.buffer=buf;src.loop=true;gain.gain.value=0;src.connect(gain).connect(low);src.start(t)
 return [src,gain,rpm]
 })
 }
 return function update(index,rpm,red,throttle,inside,shift,t=ctx.currentTime){
 if(index!==id)change(index,t)
 const dt=Math.max(.001,Math.min(.12,t-prev));prev=t
 if(shift>gear&&gear)cut=t+.067
 gear=shift
 load+=((throttle?1:0)-load)*(1-Math.exp(-dt*11))
 nowRpm=nowRpm?nowRpm+(rpm-nowRpm)*(1-Math.exp(-dt*14)):rpm
 const speed=Math.min(1,nowRpm/red)
 const ramps=[.12,.36,.64,.93]
 const weights=ramps.map((x,i)=>Math.max(0,1-Math.abs(speed-x)/(speed>x?(ramps[i+1]||1.42)-x:x-(ramps[i-1]||-.4))))
 const norm=Math.hypot(...weights)||1
 for(const [i,[src,gain,base]] of sources.entries()){
 let rate=Math.pow(Math.max(.5,nowRpm/base),id===10?1:id===3||id===6||id===8||id===9?.73:.89)
 rate=Math.min(id===3||id===6?1.63:1.83,Math.max(.65,rate))
 src.playbackRate.setTargetAtTime(rate,t,.035)
 gain.gain.setTargetAtTime(Math.sqrt(weights[i]/norm)*.92,t,.035)
 }
 const boosted=id===3||id===4||id===6||id===2
 turbo.frequency.setTargetAtTime((id===3?540:930)+speed*(id===3?2200:1730),t,.06)
 air.gain.setTargetAtTime(boosted?speed*load*(id===3?.38:.13):0,t,.05)
 low.frequency.setTargetAtTime((inside?.5:1)*(1190+speed*3850+load*2900)*([1.07,.8,1.14,.69,.73][id-7]||1),t,.045)
 vol.gain.setTargetAtTime((inside?.84:1)*(t<cut?.62:1)*(.68+.42*speed+load*.63),t,.024)
 }
}
