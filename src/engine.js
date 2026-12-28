// Four speed ranges per engine. No oscillator is used for the exhaust.
export async function recordings(){
 const tag=document.getElementById('motors')
 const bytes=tag?Uint8Array.from(atob(tag.textContent),c=>c.charCodeAt(0)):new Uint8Array(await(await fetch('./engines.bin')).arrayBuffer())
 const view=new DataView(bytes.buffer)
 let k=0
 return Array.from({length:7},()=>Array.from({length:4},()=>{
 const length=view.getUint16(k,true),rpm=view.getUint16(k+2,true);k+=4
 const pcm=new Float32Array(length)
 for(let i=0;i<length;i++){
 const value=bytes[k++]-128
 pcm[i]=Math.sign(value)*(Math.pow(256,Math.abs(value)/127)-1)/255
 }
 return {pcm,rpm}
 }))
}
export function mixer(ctx,out,bank){
 let id=-1,sources=[],prev=0,nowRpm=0,load=0,gear=0,cut=0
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
 sources=bank[id].map(({pcm,rpm})=>{
 const buf=ctx.createBuffer(1,pcm.length,24000)
 buf.getChannelData(0).set(pcm)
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
 let rate=Math.pow(Math.max(.5,nowRpm/base),id===3||id===6?.73:.89)
 rate=Math.min(id===3||id===6?1.63:1.83,Math.max(.65,rate))
 src.playbackRate.setTargetAtTime(rate,t,.035)
 gain.gain.setTargetAtTime(Math.sqrt(weights[i]/norm)*.92,t,.035)
 }
 const boosted=id===3||id===4||id===6||id===2
 turbo.Q.value=id===3?13:2.3
 turbo.frequency.setTargetAtTime((id===3?540:930)+speed*(id===3?2200:1730),t,.06)
 air.gain.setTargetAtTime(boosted?speed*load*(id===3?.38:.13):0,t,.05)
 body.gain.setTargetAtTime([1,.3,-1,2,1,0,1.6][id],t,.05)
 low.frequency.setTargetAtTime((inside?.5:1)*(1190+speed*3850+load*2900),t,.045)
 vol.gain.setTargetAtTime((inside?.84:1)*(t<cut?.62:1)*(.68+.42*speed+load*.63),t,.024)
 }
}
