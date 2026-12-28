import {clamp,region,track,N,step} from './world.js'
import {groundY} from './hazards.js'
import {fleet} from './vehicle.js'

// SI units. Estimated vehicle setups for gameplay, not factory data.
// mass, unsprung mass per corner, front weight, CG height, radii of gyration,
// ride frequency, damping ratio, jounce, droop, tyre/soil stiffness, Cd*A, traction.
const tune=[
 [1150,35,.59,.51,1.12,.62,1.49,.39,.084,.101,192000,.65,.88],
 [1240,38,.52,.49,1.13,.63,1.74,.43,.078,.092,221000,.68,.92],
 [1790,52,.55,.71,1.35,.76,1.35,.41,.126,.156,245000,.98,.97],
 [2010,47,.57,.54,1.28,.69,1.6,.42,.09,.115,260000,.88,.91],
 [2520,73,.56,.8,1.56,.91,1.23,.46,.19,.21,295000,1.22,1.02],
 [1470,37,.4,.46,1.08,.65,1.94,.46,.067,.082,246000,.71,.89],
 [1940,46,.54,.52,1.26,.73,1.7,.44,.085,.104,254000,.74,.95],
 [1300,36,.52,.47,1.14,.62,1.8,.42,.081,.09,219000,.66,.91],
 [1710,42,.54,.51,1.24,.7,1.58,.42,.09,.113,237000,.73,.92],
 [1730,44,.53,.49,1.2,.67,1.83,.45,.076,.098,248000,.72,.94],
 [2210,46,.54,.55,1.32,.73,1.39,.42,.11,.131,253000,.8,.94],
 [2260,64,.56,.82,1.49,.84,1.33,.44,.17,.196,279000,1.13,1.02]
]
const g=9.81
// Invert the road's longitudinal and transverse coordinates at the tire.
// Interpolate the track normals too, so switching segments cannot kick a wheel.
export function sandAt(index,x,z,out){
 let i=index,t=track[i],a=(x-t.p.x)*t.f.x+(z-t.p.z)*t.f.z
 let dir=a>=0?1:-1
 for(let n=0;n<6;n++){
 const j=(i+dir+N)%N,b=track[j],d=(x-b.p.x)*b.f.x+(z-b.p.z)*b.f.z
 if(dir*d<=0||n===5){
 const k=clamp(a/(a-d||step),0,1)
 const rx=t.r.x+(b.r.x-t.r.x)*k,rz=t.r.z+(b.r.z-t.r.z)*k
 out.u=i+dir*k
 out.x=((x-t.p.x-(b.p.x-t.p.x)*k)*rx+(z-t.p.z-(b.p.z-t.p.z)*k)*rz)/(rx*rx+rz*rz)
 return groundY(out.u,out.x)
 }
 i=j;t=b;a=d
 }
}
function sample(s,r){
 const sn=Math.sin(s.a),cs=Math.cos(s.a)
 for(const w of r.samples){
 const f=w.f+r.cg
 w.to=sandAt(s.index,s.p.x+sn*f+cs*w.r,s.p.z-cs*f+sn*w.r,w)
 }
}
export function resetJump(s){
 Object.assign(s,{rig:null,height:0,vy:0,clearance:0,inFlight:false,flightTime:0,pitch:0,roll:0,compression:0,landing:0,burst:0})
 if(region!==4)return
 const [m,mu,front,h,kp,kr,freq,zeta,bump,droop,kt,area,grip]=tune[s.car]
 const car=fleet[s.car],L=car.axles[1]-car.axles[0],cg=L*front-car.axles[1],ms=m-4*mu
 const r=s.rig={m,ms,mu,cg,h,ip:ms*kp*kp,ir:ms*kr*kr,bump,droop,kt,ct:1.12*Math.sqrt(kt*mu),
  scrape:0,air:.5*1.16*area/m,grip,wheels:[],pitchRate:0,rollRate:0,yawRate:0,load:1,slope:0,force:0,sideForce:0,
  cy:0,cv:0,contacts:4,impact:0,camPitch:0,camY:0}
 for(let i=0;i<4;i++){
 const corner=ms*(i<2?front:1-front)*.5,omega=2*Math.PI*freq
 r.wheels.push({f:-car.axles[i>>1]-cg,r:(i%2?1:-1)*(s.car===1&&i>1?.70945:car.w),
   k:corner*omega*omega,c:2*zeta*corner*omega,pre:corner*g,rest:(corner+mu)*g/kt,
   v:0,travel:0,contact:true,gap:0})
 }
 // Lower bumper corners can land before the rear axle does.
 r.pads=r.wheels.map(w=>({f:w.f+(w.f>0?.77:-.83),r:w.r*.93,clear:s.car===11?.33:s.car===4?.36:s.car===2?.295:s.car===1?.168:w.f>0?.12:.168}))
 r.samples=[...r.wheels,...r.pads]
 sample(s,r)
 const [a,b,c,d]=r.wheels
 s.pitch=Math.atan((a.to+b.to-c.to-d.to)*.5/L)
 s.roll=Math.atan(((b.to-a.to)/b.r+(d.to-c.to)/d.r)*.25)
 r.cy=((a.to+b.to)*front+(c.to+d.to)*(1-front))*.5
 for(const w of r.samples)w.y=w.ground=w.to
 s.height=r.cy-cg*Math.sin(s.pitch)
 r.camPitch=s.pitch;r.camY=s.height;r.slope=Math.tan(s.pitch)*g
}

// The surface can only deliver traction in proportion to the normal load.
// The horizontal component of the sand reaction is -N_vertical * dy/dx.
export function sandSpeed(s,v,drive,resist,dt,boost){
 const r=s.rig,limit=Math.min(r.load,1.25)*g*r.grip
 const pull=clamp(drive,-limit,limit*(boost?1:.77))
 const drag=r.air*v*v
 const hill=Math.abs(v)>.22||drive?r.slope:0
 const next=v+(pull-hill)*dt
 const loss=Math.min(Math.abs(next)/dt,drag+Math.min(limit,resist*r.load)+r.scrape)
 r.force=pull-Math.sign(next)*Math.max(0,loss-drag)
 return next-Math.sign(next)*loss*dt
}
export function jump(s,dt,hit){
 const r=s.rig
 if(!r||dt<=0)return
 sample(s,r)
 const {wheels,ms,mu,m}=r
 const n=Math.ceil(dt*360),h=dt/n
 for(const w of r.samples)w.rate=(w.to-w.ground)/dt
 s.landing*=Math.exp(-dt*9)
 let normal=0,slope=0,scrape=0
 for(let k=0;k<n;k++){
 let force=0,pitch=0,roll=0,load=0,contacts=0,bodyContact=false
 const sp=Math.sin(s.pitch),cp=Math.cos(s.pitch),sr=Math.sin(s.roll),cr=Math.cos(s.roll)
 for(const w of wheels){
 w.ground+=w.rate*h
 // Positive travel compresses the spring. Opposing forces on the hub
 // and body cancel internally, including when the tires hang at full droop.
 const arm=w.f*cp-w.r*sr*sp,side=w.r*cr*cp
 const travel=w.y-(r.cy+w.f*sp+w.r*sr*cp)
 const rate=w.v-(r.cv+arm*r.pitchRate+side*r.rollRate)
 let spring=w.pre+w.k*travel+w.c*rate*(rate>0?.88:1.16)
 const stop=travel>r.bump?travel-r.bump:travel< -r.droop?travel+r.droop:0
 if(stop)spring+=w.k*16*stop+w.c*2.4*rate
 const depth=w.ground+w.rest-w.y
 const tire=depth>0?Math.max(0,r.kt*depth+r.ct*(w.rate-w.v)):0
 w.contact=tire>0
 if(w.contact){
 contacts++
 if(s.inFlight)r.impact=Math.max(r.impact,w.rate-w.v)
 }
 load+=tire
 if(Math.abs(s.speed)>.25)slope+=tire*clamp(w.rate/s.speed,-.6,.6)
 force+=spring;pitch+=spring*arm;roll+=spring*side
 const acc=(tire-spring)/mu-g
 w.y+=(w.v+.5*acc*h)*h;w.v+=acc*h
 }
 for(const pad of r.pads){
 pad.ground+=pad.rate*h
 const penetration=pad.ground-r.cy-pad.f*sp-pad.r*sr*cp-pad.clear
 if(penetration<=0)continue
 const arm=pad.f*cp-pad.r*sr*sp,side=pad.r*cr*cp
 const closing=pad.rate-r.cv-arm*r.pitchRate-side*r.rollRate
 const reaction=ms*Math.max(0,295*penetration+8.2*closing)
 force+=reaction;pitch+=arm*reaction;roll+=side*reaction
 scrape+=reaction*.44
 if(reaction>0){bodyContact=true;r.impact=Math.max(r.impact,closing)}
 }
 normal+=load
 // Load transfer from tire forces, never from driver input in mid-air.
 if(contacts){
 pitch+=ms*r.h*r.force*Math.cos(s.slip)
 roll-=ms*(r.h-.18)*r.sideForce
 }
 const acc=force/ms-g,ap=pitch/r.ip,ar=roll/r.ir
 r.cy+=(r.cv+.5*acc*h)*h;r.cv+=acc*h
 s.pitch+=(r.pitchRate+.5*ap*h)*h;r.pitchRate+=ap*h
 s.roll+=(r.rollRate+.5*ar*h)*h;r.rollRate+=ar*h
 r.contacts=contacts
 if(!contacts&&!bodyContact){
 if(!s.inFlight){s.flightTime=0;r.impact=0}
 s.inFlight=true;s.flightTime+=h
 }else if(s.inFlight){
 if(s.flightTime>.07&&r.impact>.55){
 const strength=clamp(r.impact/7,0,1)
 s.landing=s.burst=Math.max(strength,s.landing)
 if(strength>.13)hit('landing',strength)
 }
 s.inFlight=false
 }
 }
 r.scrape=s.inFlight?0:scrape/(m*n)
 r.load=r.contacts?normal/(m*g*n):0
 r.slope=r.contacts?slope/(m*n):0
 s.height=r.cy-r.cg*Math.sin(s.pitch)
 s.vy=r.cv
 let gap=0,deflection=0
 for(const w of wheels){
 w.travel=w.y-r.cy-w.f*Math.sin(s.pitch)-w.r*Math.sin(s.roll)*Math.cos(s.pitch)
 w.gap=Math.max(0,w.y-w.ground-w.rest)
 gap+=w.gap;deflection+=w.travel
 }
 s.clearance=gap*.25;s.compression=-deflection*.25
 // Chase camera filters chassis pitch so that the horizon does not snap.
 r.camPitch+=(s.pitch-r.camPitch)*(1-Math.exp(-5*dt))
 r.camY+=(s.height-r.camY)*(1-Math.exp(-14*dt))
}

