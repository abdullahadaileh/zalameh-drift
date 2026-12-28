import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {read} from './read.mjs'
import * as T from 'three'
import {MeshoptEncoder as enc,MeshoptSimplifier as opt} from 'meshoptimizer'
import {zlibSync} from 'fflate'
await Promise.all([opt.ready,enc.ready])
const ff=(fs.existsSync('node_modules')?'./':'../')+'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const compact=process.argv.includes('--compact')
for(let id of (process.argv.includes('--raptor')?[4]:[3,4,5,6])){
 const b=fs.readFileSync('car'+id+'.glb'),offset=b.readUInt32LE(12)+28,g=JSON.parse(b.toString('utf8',20,offset-8))
 const {parts,m}=await read('car'+id)
 const groups={},maps=[],chunks=[],meta={groups:[],materials:[],textures:[]}
 const tire=[[1,0],[15,16,17],[18],[24,26,27,28,29,30]][id-3]
 for(let {geo,i,name,parent} of parts){
 if(id!==4)geo.scale(100,100,100).rotateY(Math.PI)
 if(id===3)geo.translate(0,-.008,0)
 const bb=geo.boundingBox,mid=bb.getCenter(new T.Vector3())
 const swivel=id===4&&[15,16,17,18].includes(i)&&mid.z<0
 if(swivel)geo.translate(-mid.x,-mid.y,-mid.z).rotateY(-24.85*Math.PI/180).translate(mid.x,mid.y,mid.z)
 if(!geo.attributes.normal)geo.computeVertexNormals()
 const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv
 const wheel=tire.includes(i),rotor=id===6&&/steering/i.test(parent+name)
 const key=i+(wheel?100+(mid.x>0?100:0)+(mid.z>0?200:0):rotor?500:0)
 const o=groups[key]??={i,v:[],ix:[],map:new Map()}
 const tr=m[i].pbrMetallicRoughness?.baseColorTexture?.extensions?.KHR_texture_transform
 const remap=[]
 for(let j=0;j<p.count;j++){
 let u=uv?.getX(j)||0,v=uv?.getY(j)||0
 if(tr){u=u*(tr.scale?.[0]??1)+(tr.offset?.[0]||0);v=v*(tr.scale?.[1]??1)+(tr.offset?.[1]||0)}
 const vert=[p.getX(j),p.getY(j),p.getZ(j),n.getX(j),n.getY(j),n.getZ(j),u,v]
 const label=vert.map((x,k)=>Math.round(x*(k<3?30000:k<6?32:4096))).join(',')
 if(!o.map.has(label)){o.map.set(label,o.v.length/8);o.v.push(...vert)}
 remap.push(o.map.get(label))
 }
 for(let j of geo.index.array)o.ix.push(remap[j])
 }
 let faces=0,bytes=0
 for(let [key,{i,v,ix}] of Object.entries(groups)){
 let ind=new Uint32Array(ix),p=new Float32Array(v)
 const ratio=(compact?[.34,.12,.17,.52]:[.84,.38,.49,1])[id-3]
 if(ix.length>240&&ratio<1)ind=opt.simplify(ind,p,8,Math.floor(ix.length*ratio/3)*3,compact?.009:.003,['Prune'])[0]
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
 const src=g.textures[idx]?.source
 let color=new T.Color(...(a.baseColorFactor||[1,1,1])).getHex()
 meta.materials.push([color,src??-1])
 if(src==null||maps.includes(src))continue
 maps.push(src)
 const view=g.bufferViews[g.images[src].bufferView],start=offset+(view.byteOffset||0)
 const major=[[1,8,9,22],[15,16,21,27,34],[6,12,17,18],[10,12,14,24]][id-3].includes(i)
 const size=compact?(major?384:128):(major?768:256)
 const file='tex'+id+'-'+src+'-'+size+'.webp'
 if(!fs.existsSync(file))execFileSync(ff,['-loglevel','error','-y','-i','pipe:0','-vf','scale=min(iw\\,'+size+'):-1','-c:v','libwebp','-quality',compact?'77':'88',file],{input:b.subarray(start,start+view.byteLength)})
 let img=fs.readFileSync(file);meta.textures.push([src,img.length]);chunks.push(img)
 }
 const json=Buffer.from(JSON.stringify(meta)),h=Buffer.alloc(4);h.writeUInt32LE(json.length)
 const buf=zlibSync(Buffer.concat([h,json,...chunks]),{level:7})
 fs.writeFileSync((compact?'mini':'auto')+id+'.bin',buf)
 console.log(id,faces,bytes,buf.length)
}
