import {read} from './read.mjs'
import fs from 'fs'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import {zlibSync} from 'fflate'
import * as T from 'three'
import {roundArches} from './arches.js'
await opt.ready
for(let [car,f] of ['Sephia_Game','E30','035'].entries()){
const {parts,m}=await read(f),groups={}
for(let {geo,i,parent} of parts){
 if(!car&&!i)roundArches(geo)
 if(car===2)geo.translate(-43.57,1.52,110.08).scale(.0318,.0318,.0318)
 geo.rotateY(car?Math.PI:-Math.PI/2)
 if(!geo.attributes.normal)geo.computeVertexNormals()
 let p=geo.attributes.position,n=geo.attributes.normal,ix=new Uint32Array(geo.index.array)
 const rotating=car===2?i>=41:car?i>=10:i===26||/Wheel|Hub/.test(parent)
 if(car===2){
 let seen=new Set(),a=[]
 for(let k=0;k<ix.length;k+=3){
 let key=[...ix.slice(k,k+3)].map(j=>[p.getX(j),p.getY(j),p.getZ(j)].map(x=>Math.round(x*10000)).join(',')).sort().join('|')
 if(!seen.has(key)){seen.add(key);a.push(ix[k],ix[k+1],ix[k+2])}}
 ix=new Uint32Array(a)}
 if(car===2&&ix.length>1800)ix=opt.simplify(ix,p.array,3,Math.floor(ix.length*[.37,.83,.55][car]/3)*3,.0035,['Prune'])[0]
 let map=new Map()
 for(let k=0;k<ix.length;k+=3){
 let x=p.getX(ix[k]),z=p.getZ(ix[k]),y=p.getY(ix[k])
 // Replace the old triangulated slogan and its underline with a glass-fitted decal.
 if(!car&&parent==='Chassis'&&(i===10||i===9)&&Math.abs(x)<.54&&z>1.20&&z<1.5&&y>1.05)continue
 let wheel=parent==='Steering'?5:rotating?1+(x>0?1:0)+(z>0?2:0):0
 let id=i
 if(car===1&&(i===9||i===6))id=z>0?(y>.661&&Math.abs(x)>.59?15:16):17
 let key=wheel*100+id
 let g=groups[key]??={v:[],ix:[]}
 for(let l=k;l<k+3;l++){
 let j=ix[l],idx=j*1000+key
 if(!map.has(idx)){map.set(idx,g.v.length/6);g.v.push(p.getX(j),p.getY(j),p.getZ(j),n.getX(j),n.getY(j),n.getZ(j))}
 g.ix.push(map.get(idx))
 }
 }
}
if(!car){
 const surfaces=[0,2].map(id=>{
 const {v,ix}=groups[id],geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(v.filter((_,i)=>i%6<3),3));geo.setIndex(ix)
 return new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}))
 })
 const probe=new T.Raycaster(),points=[]
 for(let k=0;k<=128;k++){
 const a=k*2*Math.PI/128,u=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.257,v=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.257
 for(let j=0;j<4;j++){
 let y=1.103+v*(.134+.009*j),x=u*(.607-.31*(y-1.10)+.013*j)
 probe.set(new T.Vector3(x,y,1.77),new T.Vector3(0,0,-1))
 let h=probe.intersectObjects(surfaces,false)[0]
 points.push(x,y,(h&&h.point.z>.91?h.point.z:1.38-(y-1.1)*1.64-.19*x*x)+.005)
 }}
 fs.writeFileSync('seal.json',JSON.stringify(points.map(v=>+v.toFixed(5))))
}
let out=[],tris=0
for(let [key,{v,ix}] of Object.entries(groups)){
 let nv=v.length/6,b=Buffer.alloc(12+nv*9+ix.length*(nv>65535?4:2))
 b.writeUInt32LE(+key,0);b.writeUInt32LE(nv,4);b.writeUInt32LE(ix.length,8)
 for(let i=0;i<v.length;i++)if(i%6<3)b.writeInt16LE(Math.round(v[i]*10000),12+2*(Math.floor(i/6)*3+i%6));else b.writeInt8(Math.round(v[i]*127),12+nv*6+Math.floor(i/6)*3+i%6-3)
 for(let i=0;i<ix.length;i++)if(nv>65535)b.writeUInt32LE(ix[i],12+nv*9+i*4);else b.writeUInt16LE(ix[i],12+nv*9+i*2)
 out.push(b);tris+=ix.length/3
}
let bytes=zlibSync(Buffer.concat(out),{level:9});fs.writeFileSync('auto'+car+'.bin',bytes)
console.log(car,tris,bytes.length)
}
