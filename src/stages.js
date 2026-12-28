import {groundY} from './hazards.js'
import snapchat from '@snap/web-lens-api'
import * as T from 'three'
import {at,N,step,track,mesh,basic,halo} from './world.js'
const $=id=>document.getElementById(id)
export const levels=[
 {name:'تلال عمّان',task:'اجمع 850 نقطة درفت',goal:850,secs:34,start:0},
 {name:'كورنيش العقبة',task:'اعبر 9 بوابات ذهبية',goal:9,secs:38,start:0},
 {name:'أعمدة جرش',task:'اربط الدرفت 5 ثوانٍ',goal:5,secs:33,start:0},
 {name:'طريق البحر الميت',task:'اقطع 950 متر',goal:950,secs:43,start:0},
 {name:'وادي رم',task:'1800 نقطة و8 بوابات',goal:1800,secs:52,start:0},
 {name:'قلعة الكرك',task:'2200 نقطة و10 بوابات',goal:2200,secs:58,start:0},
 {name:'جولة حرّة',task:'خُذ راحتك بدون وقت',start:0}
]
export const run={i:0,level:levels[0],remaining:30,won:false}
let records=[0,0,0,0,0,0],persist=false,social=false,writes=Promise.resolve(),posting=Promise.resolve(),gates=[],saved=0
export function total(){return records.reduce((a,b)=>a+b,0)}
export function unlocked(i){return !i||i===6||!!records[i-1]}
export function bestFor(i){return records[i]||0}
export async function connect(){
 let data
 try{
 await snapchat.init()
 social=!snapchat.isStub&&snapchat.isSupported('leaderboards')
 if(!snapchat.isStub&&snapchat.isSupported('storage')){
 const res=await snapchat.storage.get('career2')
 if(res.found)data=res.value
 persist=true
 }else data=JSON.parse(localStorage.getItem('zd-stages'))
 }catch{}
 if(Array.isArray(data))records=records.map((_,i)=>Number.isSafeInteger(data[i])&&data[i]>0?data[i]:0)
 $('board').hidden=!social
 $('board').onclick=async()=>{
 if(!total()){$('status').textContent='أنهِ مرحلة أولاً لتسجيل نقاطك';return}
 $('board').disabled=true
 try{await posting;if(saved!==total())await send(total());await snapchat.leaderboards.show()}
 catch{$('status').textContent='تعذّر فتح لوحة سناب، جرّب مرة ثانية'}
 finally{$('board').disabled=false}
 }
}
async function send(score){
 const r=await snapchat.leaderboards.submitScore({score})
 saved=score
 $('status').textContent='أفضل مجموع على سناب  '+(r.bestScore??score)
}
export function record(s){
 let result=Math.floor(s.score)+Math.ceil(run.remaining)*20+500
 records[run.i]=Math.max(records[run.i],result)
 let snapshot=records.slice(),score=total()
 try{localStorage.setItem('zd-stages',JSON.stringify(snapshot))}catch{}
 if(persist)writes=writes.then(()=>snapchat.storage.set('career2',snapshot)).catch(()=>{$('status').textContent='تعذّر حفظ التقدّم في سناب'})
 if(social)posting=posting.then(()=>send(score)).catch(()=>{$('status').textContent='تعذّر إرسال النقاط، اضغط على المتصدرين للمحاولة مجدداً'})
 return result
}
export function startStage(scene,kia,i){
 const level=levels[i]
 Object.assign(run,{i,level,remaining:level.secs||0,won:false,count:0,longest:0,dist:0})
 $('stageName').textContent=i===6?level.name:(i+1)+'  ·  '+level.name
 $('task').textContent=level.task
 $('mission').hidden=i===6
 $('timer').hidden=i===6
 for(let gate of gates)gate.visible=false
 if(i===1||i===4||i===5){
 if(!gates.length){
 const gold=basic(0xffcf33),white=basic(0xfff4bc),post=new T.BoxGeometry(.15,3.65,.15)
 for(let j=0;j<22;j++){
 const g=new T.Group();scene.add(g);gates.push(g)
 for(let side of [-1,1]){
 mesh(g,post,gold,3.5*side,1.84)
 halo(g,0xff9500,2.4,3.5*side,1.6,0,.82)
 mesh(g,new T.BoxGeometry(.33,.23,.33),white,3.5*side,3.61)
 }
 mesh(g,new T.BoxGeometry(7,.13,.15),gold,0,3.63)
 mesh(g,new T.BoxGeometry(7,.018,.35),gold,0,.02)
 }
 }
 gates.forEach((g,j)=>{
 const d=22+Math.floor(30*j),k=(level.start+d)%N,off=[2,-1,-3,1][j%4]
 g.userData={d,off,k};g.position.copy(at(k,off,groundY(k,off)));g.rotation.y=-track[k].a;g.visible=d<N
 })
 }
}
export function tickStage(s,dt,note){
 if(run.i===6)return false
 const i=run.i
 run.remaining=Math.max(0,run.remaining-dt)
 if(s.skidding)run.longest=Math.max(run.longest,s.combo)
 if(!s.outside)run.dist=Math.max(run.dist,Math.round(s.progress*step))
 if(i===1||i===4||i===5)for(let g of gates){
 if(!g.visible||s.progress<g.userData.d)continue
 g.visible=false
 let a=track[g.userData.k]
 if(Math.abs(a.r.dot(s.p.clone().sub(a.p))-g.userData.off)<3.5){
 run.count++
 if(i===1)s.score+=150
 note('بوابة  '+run.count+'  ✓')
 }else note('فاتتك البوابة')
 }
 const amount=[Math.floor(s.score),run.count,run.longest,run.dist,Math.floor(s.score),Math.floor(s.score)][i]
 run.won=!s.outside&&amount>=run.level.goal&&(i<4||run.count>=(i===5?10:8))
 return run.won||run.remaining===0
}
let lastSec=-1,lastAmount="",lastProgress=-1
export function stageHud(s){
 const i=run.i
 if(i===6)return
 let sec=Math.ceil(run.remaining)
 if(sec!==lastSec){
 lastSec=sec
 $('timer').textContent=sec+' ث'
 $('timer').style.color=sec<=6?'#ff856d':'#ffda4b'
 }
 let a=[Math.floor(s.score),run.count,run.longest,run.dist,Math.floor(s.score),Math.floor(s.score)][i]
 const progress=Math.min(1,a/run.level.goal,i>=4?run.count/(i===5?10:8):1)*100
 if(progress!==lastProgress){lastProgress=progress;$('statusBar').style.width=progress+'%'}
 const text=i>=4?Math.floor(s.score)+' / '+run.level.goal+'   ·   '+run.count+' / '+(i===5?10:8):(i===2?a.toFixed(1):a)+' / '+run.level.goal
 if(text!==lastAmount){lastAmount=text;$('amount').textContent=text}
}
