// Uniform grid for solid scenery. Positions are in metres.
const grid=new Map(),tall=[]
export const blocks=[]
const cell=v=>Math.floor(v/16)
export function clearMap(){grid.clear();tall.length=0;blocks.length=0}
export function register(list,kind='house',factor=1){
 for(const [p,a,w,h,d] of list){
 const rad=.5*Math.hypot(w,d)*factor+4
 const box={x:p.x,z:p.z,c:Math.cos(a),s:Math.sin(a),w:w*factor*.5,d:d*factor*.5,h:p.y+h*.5,kind}
 blocks.push(box);if(box.h>=1.4)tall.push(box)
 for(let i=cell(p.x-rad);i<=cell(p.x+rad);i++)for(let j=cell(p.z-rad);j<=cell(p.z+rad);j++){
 const k=i*4096+j
 if(!grid.has(k))grid.set(k,[])
 grid.get(k).push(box)
 }
 }
}
export function walls(s,dt,hit){
 const list=grid.get(cell(s.p.x)*4096+cell(s.p.z))
 s.wallDelay=Math.max(0,(s.wallDelay||0)-dt)
 if(!list)return
 const fx=Math.sin(s.a),fz=-Math.cos(s.a),rad=s.car===4?1.14:s.car===11?1:.94
 for(const b of list){
 if(s.height>b.h)continue
 for(let t of [-1,0,1]){
 const r=t*(s.car===4||s.car===11?1.67:s.car===2||s.car===10?1.42:1.07)
 const dx=s.p.x+r*fx-b.x,dz=s.p.z+r*fz-b.z
 const x=dx*b.c+dz*b.s,z=dz*b.c-dx*b.s
 const ax=Math.abs(x)-b.w,az=Math.abs(z)-b.d
 if(ax>=rad||az>=rad)continue
 let u=Math.max(0,ax)*Math.sign(x),v=Math.max(0,az)*Math.sign(z)
 let dist=Math.hypot(u,v)
 if(dist>=rad)continue
 if(dist<.000001){
 if(ax>az)u=Math.sign(x)||1;else v=Math.sign(z)||1
 dist=Math.max(ax,az)
 }else{u/=dist;v/=dist}
 const nx=u*b.c-v*b.s,nz=u*b.s+v*b.c
 s.p.x+=nx*(rad-dist);s.p.z+=nz*(rad-dist)
 const inward=-(nx*Math.sin(s.course)-nz*Math.cos(s.course))*s.speed
 if(inward>0){
 if(inward>3&&!s.wallDelay){hit('wall',Math.min(1,inward/15));s.wallDelay=.4}
 s.speed*=Math.max(0,1-1.08*inward/Math.max(.01,Math.abs(s.speed)))
 s.combo=0
 }
 }
 }
}
export function chaseDistance(p,back,dist){
 let limit=dist
 for(const b of tall){
 if(Math.abs(b.x-p.x)>dist+b.w+b.d||Math.abs(b.z-p.z)>dist+b.w+b.d||b.h<1.4)continue
 const dx=p.x-b.x,dz=p.z-b.z
 const x=dx*b.c+dz*b.s,z=dz*b.c-dx*b.s
 const u=back.x*b.c+back.z*b.s||1e-6,v=back.z*b.c-back.x*b.s||1e-6
 const a=(-b.w-x)/u,c=(b.w-x)/u,f=(-b.d-z)/v,g=(b.d-z)/v
 const near=Math.max(Math.min(a,c),Math.min(f,g)),far=Math.min(Math.max(a,c),Math.max(f,g))
 if(near<far&&near>0)limit=Math.min(limit,near-.22)
 }
 return Math.max(1.2,limit)
}
