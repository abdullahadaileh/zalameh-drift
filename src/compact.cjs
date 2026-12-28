// Preserve each material, pivot and index type while reducing legacy meshes for the mobile bundle.
const fs=require('fs'),{unzlibSync,zlibSync}=require('fflate')
const {MeshoptEncoder:enc,MeshoptSimplifier:opt}=require('meshoptimizer')
;(async()=>{
await Promise.all([enc.ready,opt.ready])
for(let id=0;id<3;id++){
 const b=Buffer.from(unzlibSync(fs.readFileSync('auto'+id+'.bin'))),chunks=[]
 let faces=0
 for(let k=0;k<b.length;){
 const key=b.readUInt32LE(k),nv=b.readUInt32LE(k+4),ni=b.readUInt32LE(k+8);k+=12
 const v=k,n=v+6*nv;k+=9*nv
 const pos=new Float32Array(nv*3)
 for(let j=0;j<pos.length;j++)pos[j]=b.readInt16LE(v+j*2)/10000
 let ix=new Uint32Array(ni)
 for(let j=0;j<ni;j++){ix[j]=nv>65535?b.readUInt32LE(k):b.readUInt16LE(k);k+=nv>65535?4:2}
 if(ni>360)ix=opt.simplify(ix,pos,3,3*Math.floor(ni*.52/3),.006,['Prune'])[0]
 if(!ix.length)continue
 const [remap,num]=enc.reorderMesh(ix,true,true),stride=num>65535?4:2
 const buf=Buffer.alloc(12+9*num+ix.length*stride)
 buf.writeUInt32LE(key);buf.writeUInt32LE(num,4);buf.writeUInt32LE(ix.length,8)
 for(let j=0;j<remap.length;j++){
 const l=remap[j]
 if(l>=num)continue
 b.copy(buf,12+6*l,v+6*j,v+6*j+6)
 b.copy(buf,12+6*num+3*l,n+3*j,n+3*j+3)
 }
 for(let j=0;j<ix.length;j++)buf.writeUIntLE(ix[j],12+num*9+j*stride,stride)
 chunks.push(buf);faces+=ix.length/3
 }
 const out=zlibSync(Buffer.concat(chunks),{level:9})
 fs.writeFileSync('mini'+id+'.bin',out);console.log(id,faces,out.length)
}
})()
