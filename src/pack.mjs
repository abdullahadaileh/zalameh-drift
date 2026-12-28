import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {read} from './read.mjs'
import * as T from 'three'
import {MeshoptEncoder as enc,MeshoptSimplifier as opt} from 'meshoptimizer'
import {zlibSync} from 'fflate'
await Promise.all([opt.ready,enc.ready])
import {fileURLToPath} from 'node:url'
const ff=fileURLToPath(import.meta.resolve('@ffmpeg-installer/win32-x64/ffmpeg.exe'))
const compact=process.argv.includes('--compact')
for(let id of process.argv.slice(2).map(Number).filter(Boolean)){
 const b=fs.readFileSync('car'+id+'.glb'),offset=b.readUInt32LE(12)+28,g=JSON.parse(b.toString('utf8',20,offset-8))
 const {parts,m}=await read('car'+id)
 const groups={},maps=[],chunks=[],meta={groups:[],materials:[],textures:[]}
 const tire=[[42,43,44,45],[28,29,30],[0,1,2,3],[5,14,15],[10,11,12,13,14,15]][id-7]
 const scale=[1,100,100,.01,100][id-7]
 for(let {geo,i,name,parent} of parts){
 if(id===11&&i>=16&&i<=20)continue
 geo.scale(scale,scale,scale).rotateY(Math.PI)
 geo.translate(id===7?-.0565:0,[-.003,.013,.022,0,.052][id-7],id===7?.146:0)
 if(!geo.attributes.normal)geo.computeVertexNormals()
 const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv
 const wheel=tire.includes(i)
 const tr=m[i].pbrMetallicRoughness?.baseColorTexture?.extensions?.KHR_texture_transform
 const buckets={}
 for(let j=0;j<geo.index.count;j+=3){
 const a=geo.index.array[j]
 const key=i+(wheel?100+(p.getX(a)>0?100:0)+(p.getZ(a)>0?200:0):0)
 const ix=buckets[key]??=[]
 ix.push(a,geo.index.array[j+1],geo.index.array[j+2])
 }
 for(const [key,indices] of Object.entries(buckets)){
 const o=groups[key]??={i,v:[],ix:[]}
 const remap=new Int32Array(p.count).fill(-1)
 for(let j of indices){
 if(remap[j]>=0){o.ix.push(remap[j]);continue}
 let u=uv?.getX(j)||0,v=uv?.getY(j)||0
 if(tr){u=u*(tr.scale?.[0]??1)+(tr.offset?.[0]||0);v=v*(tr.scale?.[1]??1)+(tr.offset?.[1]||0)}
 const vert=[p.getX(j),p.getY(j),p.getZ(j),n.getX(j),n.getY(j),n.getZ(j),u,v]
 remap[j]=o.v.length/8;o.ix.push(remap[j]);o.v.push(...vert)
 }
 }
 }
 let faces=0,bytes=0
 for(let [key,{i,v,ix}] of Object.entries(groups)){
 let ind=new Uint32Array(ix),p=new Float32Array(v)
 const ratio=(compact?[.15,.08,.23,.042,.014]:[.56,.29,.84,.15,.042])[id-7]
 if(ix.length>240&&ratio<1)ind=opt.simplify(ind,p,8,Math.floor(ix.length*ratio/3)*3,compact?.014:.005,['Prune'])[0]
 if(!ind.length)continue
 const [map,nv]=enc.reorderMesh(ind,true,true),arr=Buffer.alloc(nv*12)
 for(let j=0;j<map.length;j++){
 const l=map[j]*12;if(l>=arr.length)continue
 const k=j*8
 for(let a=0;a<3;a++)arr.writeInt16LE(Math.round(v[k+a]*(compact?2200:6400)),l+2*a)
 const norm=Math.abs(v[k+3])+Math.abs(v[k+4])+Math.abs(v[k+5])||1
 let x=v[k+3]/norm,y=v[k+4]/norm
 if(v[k+5]<0)[x,y]=[(1-Math.abs(y))*(x<0?-1:1),(1-Math.abs(x))*(y<0?-1:1)]
 arr.writeInt8(Math.round(x*127),l+6);arr.writeInt8(Math.round(y*127),l+7)
 for(let a=0;a<2;a++)arr.writeInt16LE((Math.round(v[k+6+a]*2048)<<16)>>16,l+8+2*a)
 }
 let vb=enc.encodeVertexBuffer(arr,nv,12),ib=enc.encodeIndexBuffer(new Uint8Array(ind.buffer,ind.byteOffset,ind.byteLength),ind.length,4)
 meta.groups.push([+key,nv,ind.length,vb.length,ib.length]);chunks.push(vb,ib);faces+=ind.length/3;bytes+=vb.length+ib.length
 }
 meta.scale=compact?2200:6400
 for(let [i,mat] of m.entries()){
 const a=mat.pbrMetallicRoughness||{},idx=a.baseColorTexture?.index
 const src=g.textures?.[idx]?.source
 let color=new T.Color(...(a.baseColorFactor||[1,1,1])).getHex()
 meta.materials.push([color,src??-1])
 if(src==null||maps.includes(src))continue
 maps.push(src)
 const view=g.bufferViews[g.images[src].bufferView],start=offset+(view.byteOffset||0)
 const major=[[2,3,6,18,36],[4,18,19,25,29,30],[0,11,12,15],[0],[26]][id-7].includes(i)
 const size=compact?(major?256:96):(major?512:192)
 const file='tex'+id+'-'+src+'-'+size+'.webp'
 if(!fs.existsSync(file))execFileSync(ff,['-loglevel','error','-y','-i','pipe:0','-vf','scale=min(iw\\,'+size+'):-1','-c:v','libwebp','-quality',compact?'77':'88',file],{input:b.subarray(start,start+view.byteLength)})
 let img=fs.readFileSync(file);meta.textures.push([src,img.length]);chunks.push(img)
 }
 const json=Buffer.from(JSON.stringify(meta)),h=Buffer.alloc(4);h.writeUInt32LE(json.length)
 const buf=zlibSync(Buffer.concat([h,json,...chunks]),{level:7})
 fs.writeFileSync((compact?'mini':'auto')+id+'.bin',buf)
 console.log(id,faces,bytes,buf.length)
}
