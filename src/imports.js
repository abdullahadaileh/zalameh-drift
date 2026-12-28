import * as T from 'three'
import {MeshoptDecoder as decoder} from 'meshoptimizer/meshopt_decoder_reference.js'
import {mesh} from './world.js'
export const additions=[
 {name:'دودج تشالنجر',year:'SRT Hellcat · 2015',desc:'سوبرتشارج • 6.2 V8',acc:16.4,yaw:.92,slide:1.36,grip:2.28,top:62,rev:6400,r:.369,axles:[-1.401,1.58],w:.85,tail:[.65,.74,2.59],stats:[94,68,99],eye:[-.38,1.136,.49]},
 {name:'فورد رابتر',year:'F-150 · Raptor',desc:'إيكوبوست • 3.5 V6',acc:12.2,yaw:.81,slide:.97,grip:2.6,top:48,rev:6100,r:.477,axles:[-1.822,1.927],w:.902,tail:[.94,1.13,3.08],stats:[79,65,70],eye:[-.449,1.763,-.017]},
 {name:'بورش 911',year:'992 GT3 · 2022',desc:'بوكسر • 4.0 سداسي',acc:17.4,yaw:1.19,slide:.96,grip:4.1,top:66,rev:9000,r:.346,axles:[-1.196,1.256],w:.789,tail:[.64,.82,2.19],stats:[98,98,72],eye:[-.35,1.054,.35]},
 {name:'بي إم دبليو M5',year:'F90 · 2018',desc:'توين تيربو • 4.4 V8',acc:16.9,yaw:1.025,slide:1.15,grip:3.16,top:60,rev:7200,r:.353,axles:[-1.622,1.373],w:.81,tail:[.65,.93,2.36],stats:[96,89,91],eye:[-.39,1.234,.18]}
]
export async function loadModel(data,id,q,body,wheels,stop,glass,mats,reflect){
 const car=id-3,dv=new DataView(data.buffer,data.byteOffset,data.byteLength),end=dv.getUint32(0,true)+4
 const meta=JSON.parse(String.fromCharCode(...data.subarray(4,end)))
 let off=end,textures={}
 for(const [key,nv,ni,vb,ib] of meta.groups)off+=vb+ib
 await Promise.all(meta.textures.map(async ([src,sz])=>{
 const url=URL.createObjectURL(new Blob([data.subarray(off,off+sz)],{type:'image/webp'}));off+=sz
 try{const img=new Image();img.src=url;await img.decode()
 const texture=textures[src]=new T.Texture(img);texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.needsUpdate=true}
 finally{URL.revokeObjectURL(url)}
 }))
 off=end
 for(const [key,nv,ni,vb,ib] of meta.groups){
 const i=key%100,w=Math.floor(key/100)-1
 const v=new Uint8Array(nv*12),ix=nv<65536?new Uint16Array(ni):new Uint32Array(ni)
 decoder.decodeVertexBuffer(v,nv,12,data.subarray(off,off+vb));off+=vb
 decoder.decodeIndexBuffer(new Uint8Array(ix.buffer),ni,ix.BYTES_PER_ELEMENT,data.subarray(off,off+ib));off+=ib
 const a=new DataView(v.buffer),p=new Float32Array(nv*3),n=new Float32Array(nv*3),uv=new Float32Array(nv*2)
 for(let j=0;j<nv;j++){
 const k=j*12
 for(let l=0;l<3;l++)p[j*3+l]=a.getInt16(k+l*2,true)/meta.scale
 let x=a.getInt8(k+6)/127,y=a.getInt8(k+7)/127,z=1-Math.abs(x)-Math.abs(y)
 if(z<0)[x,y]=[(1-Math.abs(y))*(x<0?-1:1),(1-Math.abs(x))*(y<0?-1:1)]
 let scale=1/Math.hypot(x,y,z)
 n[3*j]=x*scale;n[3*j+1]=y*scale;n[3*j+2]=z*scale
 uv[j*2]=a.getInt16(k+8,true)/2048;uv[j*2+1]=a.getInt16(k+10,true)/2048
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1))
 if(!mats[i]){
 let [color,src]=meta.materials[i]
 const paint=i===[13,19,13,5][car],window=i===[12,2,14,0][car],lamp=[[6],[],[],[16]][car].includes(i)
 const red=[[5],[39],[15],[15]][car].includes(i),chrome=[[16],[5,10],[3],[14,22,28]][car].includes(i)
 if(paint)color=[0x88e706,0x080a0d,0x118ce9,0x902339][car]
 if(color===0)color=0x17191e
 if(window||lamp)color=0x1a2c41
 const props={color,side:T.DoubleSide}
 if(src>=0&&!window){props.map=textures[src];props.alphaTest=.16}
 let mat=mats[i]=paint&&q===2?new T.MeshPhysicalMaterial({...props,envMap:reflect,metalness:.36,roughness:.23,clearcoat:1}):new T.MeshPhongMaterial({...props,specular:paint||chrome?0x646464:0x191919,shininess:paint?63:29,...(paint||window||chrome?{envMap:reflect,combine:T.MixOperation,reflectivity:window?.46:chrome?.38:id===4?.066:.19}:{})})
 if(window||lamp){mat.transparent=true;mat.depthWrite=false;mat.opacity=window?.65:.25;if(window)glass.push(mat)}
 if(red){
 mat.emissive.set(id===4?0x630600:0x860400)
 if(mat.map)mat.emissiveMap=mat.map
 stop.push(mat)
 }
 if([[16,22],[8,27,31,45],[3,17],[10,11,14]][car].includes(i)&&mat.map){mat.emissiveMap=mat.map;mat.emissive.set(0xffffff);mat.emissiveIntensity=.39}
 }
 if(w>=0){const v=wheels[w].parent.position;g.translate(-v.x,-v.y,-v.z)}
 mesh(w>=0?wheels[w]:body,g,mats[i])
 }
 for(const t of Object.values(textures))if(!Object.values(mats).some(m=>m.map===t))t.dispose()
}
