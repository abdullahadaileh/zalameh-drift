import * as T from 'three'
// Split shared edges on the upper fender lips. Interpolate a cubic with
// endpoint tangents projected onto the original surface and cap displacement.
export function roundArches(g){
 const pos=g.attributes.position,norm=g.attributes.normal,ix=g.index.array
 const xyz=Array.from(pos.array),ns=Array.from(norm.array),tri=[],split=new Map()
 const V=T.Vector3,inside=i=>{
 let x=pos.getX(i),y=pos.getY(i),z=Math.abs(pos.getZ(i))
 let r=Math.hypot(x-(x<0?-1.294:1.242),y-.321)
 return z>.72&&y>.293&&r>.298&&r<.408
 }
 const key=(i,j)=>Math.max(i,j)*pos.count+Math.min(i,j)
 function edge(i,j){
 if(!inside(i)||!inside(j)||split.has(key(i,j)))return
 let a=new V().fromBufferAttribute(pos,i),b=new V().fromBufferAttribute(pos,j),d=b.clone().sub(a)
 if(d.length()<.01||d.length()>.105)return
 let n=new V().fromBufferAttribute(norm,i),m=new V().fromBufferAttribute(norm,j)
 let mid=a.lerp(b,.5),shift=n.clone().multiplyScalar(-d.dot(n)).addScaledVector(m,d.dot(m)).multiplyScalar(.125)
 if(m.dot(n)>.84)mid.add(shift.clampLength(0,.0018))
 split.set(key(i,j),xyz.length/3);xyz.push(...mid.toArray());ns.push(...n.add(m).normalize().toArray())
 }
 for(let i=0;i<ix.length;i+=3){
 let [a,b,c]=ix.subarray(i,i+3);edge(a,b);edge(b,c);edge(c,a)
 }
 function cut(a,b,c,ab,bc,ca){
 if(ab&&bc&&ca)tri.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)
 else if(ab&&!bc&&!ca)tri.push(a,ab,c,ab,b,c)
 else if(ab&&bc)tri.push(ab,b,bc,a,ab,bc,a,bc,c)
 else if(ab||bc||ca)cut(b,c,a,bc,ca,ab)
 else tri.push(a,b,c)
 }
 for(let i=0;i<ix.length;i+=3){
 let [a,b,c]=ix.subarray(i,i+3);cut(a,b,c,split.get(key(a,b)),split.get(key(b,c)),split.get(key(c,a)))
 }
 g.setIndex(tri);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(ns,3))
}
