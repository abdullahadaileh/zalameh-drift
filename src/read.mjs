import fs from 'fs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
global.ProgressEvent=class{}
export async function read(f){
let b=fs.readFileSync(f+'.glb'),l=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+l)),m=g.materials
g.materials=m.map((_,i)=>({name:String(i)}));g.textures=[];g.images=[]
g.buffers[0].uri='data:application/octet-stream;base64,'+b.subarray(28+l).toString('base64')
let {scene}=await new GLTFLoader().parseAsync(g,'');scene.updateMatrixWorld(true)
let groups=m.map(()=>({b:new T.Box3(),n:0,k:new Set()})),parts=[]
scene.traverse(o=>{if(!o.isMesh)return
let geo=o.geometry.clone().applyMatrix4(o.matrixWorld)
// Baking a mirrored node loses Three's runtime front-face adjustment.
// Preserve the transformed vertex normals and restore winding before merging.
if(o.matrixWorld.determinant()<0){
 const ix=geo.index.array
 for(let j=0;j<ix.length;j+=3){const t=ix[j+1];ix[j+1]=ix[j+2];ix[j+2]=t}
}
let i=+o.material.name,p=groups[i];geo.computeBoundingBox();p.b.union(geo.boundingBox);p.n+=geo.index.count/3;p.k.add(o.parent.name);parts.push({geo,i,name:o.name,parent:o.parent.name})})
if(process.argv[1].endsWith('read.mjs')){
console.log(f,parts.length,g.asset.extras)
groups.forEach(({b,n,k},i)=>{if(n)console.log(i,m[i].name,new T.Color(...(m[i].pbrMetallicRoughness?.baseColorFactor||[1,1,1])).getHexString(),n,...[...b.min,...b.max].map(x=>+x.toFixed(2)),k.size,[...k][0]?.slice(0,19))})}
return {parts,m}}
if(process.argv[1].endsWith('read.mjs'))for(let f of process.argv.slice(2))await read(f)
