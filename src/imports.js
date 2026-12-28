import * as T from 'three'
import {MeshoptDecoder as decoder} from 'meshoptimizer/meshopt_decoder_reference.js'
import {mesh,tex} from './world.js'
export const additions=[
 {name:'دودج تشالنجر',year:'SRT Hellcat · 2015',desc:'سوبرتشارج • 6.2 V8',acc:16.4,yaw:.92,slide:1.36,grip:2.28,top:62,rev:6400,r:.369,axles:[-1.401,1.58],w:.85,tail:[.65,.74,2.59],stats:[94,68,99],eye:[-.38,1.136,.49]},
 {name:'فورد رابتر',year:'F-150 · Raptor',desc:'إيكوبوست • 3.5 V6',acc:12.2,yaw:.81,slide:.97,grip:2.6,top:48,rev:6100,r:.477,axles:[-1.822,1.927],w:.902,tail:[.94,1.13,3.08],stats:[79,65,70],eye:[-.449,1.763,-.017]},
 {name:'بورش 911',year:'992 GT3 · 2022',desc:'بوكسر • 4.0 سداسي',acc:17.4,yaw:1.19,slide:.96,grip:4.1,top:66,rev:9000,r:.346,axles:[-1.196,1.256],w:.789,tail:[.64,.82,2.19],stats:[98,98,72],eye:[-.35,1.054,.35]},
 {name:'بي إم دبليو M5',year:'F90 · 2018',desc:'توين تيربو • 4.4 V8',acc:16.9,yaw:1.025,slide:1.15,grip:3.16,top:60,rev:7200,r:.353,axles:[-1.622,1.373],w:.81,tail:[.65,.93,2.36],stats:[96,89,91],eye:[-.39,1.234,.18]},
 {name:'مرسيدس 190E',year:'EVO · W201',desc:'أربع أسطوانات • دفع خلفي',acc:11.9,yaw:1.12,slide:1.16,grip:2.65,top:50,rev:7700,r:.31,axles:[-1.466,1.206],w:.728,tail:[.54,.716,2.105],stats:[84,93,89],eye:[-.346,1.10,.22]},
 {name:'مرسيدس E50',year:'AMG · W210 · 1996',desc:'ثماني أسطوانات • 5.0 V8',acc:14.1,yaw:.99,slide:1.17,grip:2.78,top:56,rev:6450,r:.323,axles:[-1.56,1.256],w:.76,tail:[.7,.78,2.34],stats:[87,83,90],eye:[-.36,1.15,-.044]},
 {name:'مرسيدس C63',year:'AMG · Edition 507 · 2014',desc:'ثماني أسطوانات • 6.2 V8',acc:16.2,yaw:1.06,slide:1.31,grip:2.62,top:64,rev:7200,r:.325,axles:[-1.48,1.28],w:.768,tail:[.676,.767,2.223],stats:[96,89,97],eye:[-.366,1.084,.29]},
 {name:'مرسيدس S600',year:'S 600 · W140',desc:'اثنتا عشرة أسطوانة • 6.0 V12',acc:13.6,yaw:.88,slide:1.05,grip:2.74,top:58,rev:6050,r:.347,axles:[-1.671,1.368],w:.796,tail:[.658,.83,2.49],stats:[83,74,82],eye:[-.385,1.195,.28]},
 {name:'تويوتا شاص',year:'Land Cruiser · J79',desc:'غمارة • دفع رباعي',acc:11.1,yaw:.86,slide:1.14,grip:2.2,top:44,rev:5400,r:.453,axles:[-1.857,1.345],w:.761,tail:[.742,.772,2.649],stats:[71,69,83],eye:[-.38,1.69,-.127]}
]
// Side projection in metres. Both sides read from the tailgate to the bonnet.
function pickupStripes(){
 return tex(2048,256,c=>{
 c.fillStyle='#c5b598';c.fillRect(0,0,2048,256)
 const gold='#c29352',wine='#760f20',ink='#30171b',cream='#ebcc8d'
 function band(path,fill,edge,width=2){
 const p=new Path2D(path)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
 }
 // Bed and door are separate panels.
 for(const [y,h,color] of [[99,2,gold],[105,4,gold],[113,7,wine],[122,2,ink]]){
 c.fillStyle=color;c.fillRect(36,y,887,h)
 }
 band('M1042 103 Q1220 114 1355 143 Q1410 156 1504 68 Q1534 43 1586 45 L1788 48 Q1850 50 1943 123 Q1857 69 1780 68 L1590 68 C1522 67 1499 171 1451 222 C1310 137 1225 203 1042 103Z',wine,ink,3)
 band('M1045 106 C1226 125 1303 199 1385 167 Q1265 222 1045 106Z',ink,gold)
 band('M1045 99 Q1256 103 1373 138 Q1417 151 1504 65 Q1540 35 1599 40 L1795 43 Q1877 50 1948 122',null,gold,4)
 band('M1070 105 C1285 109 1370 132 1447 200 C1350 143 1296 137 1070 105Z',cream)
 for(let y of [0,10,20])band('M1210 '+(114+y)+' Q1360 '+(131+y)+' 1450 '+(197+y),null,ink,3)
 band('M1394 146 Q1454 129 1514 74 Q1460 154 1436 167Z',cream)
 band('M1505 78 Q1539 51 1594 55 L1787 58 Q1853 59 1910 99',null,cream,3)
 })
}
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
 if(id===11&&i===2){
 uv[j*2]=Math.abs(p[3*j])>.72?(2.6-p[3*j+2])/5.2:0
 uv[j*2+1]=(p[3*j+1]-.70)/.65
 }else {uv[j*2]=a.getInt16(k+8,true)/2048;uv[j*2+1]=a.getInt16(k+10,true)/2048}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1))
 if(!mats[i]){
 let [color,src]=meta.materials[i]
 const paint=i===[13,19,13,5,15,6,16,6,2][car],window=[[12],[2],[14],[0],[24,37],[20,27],[4],[16],[21,23]][car].includes(i),lamp=[[6],[],[],[16],[38],[17],[17],[8],[]][car].includes(i)
 const red=[[5],[39],[15],[15],[0,26],[],[5],[13],[31]][car].includes(i),chrome=[[16],[5,10],[3],[14,22,28],[9,13,19,43],[21,29],[0,12],[7,11,14],[8,12,13,22,26]][car].includes(i)
 if(paint)color=[0x88e706,0x080a0d,0x118ce9,0x902339,0x2c303b,0x496271,0xd5d8da,0x10141b,0xc5b598][car]
 if(id===11)color=({0:0x212126,4:0x46413b,5:0x383432,6:0x92918b,7:0x333238,8:0xb6bec5,9:0x19191e,10:0x393941,11:0x91949b,12:0x4d5053,13:0xb3b6b9,14:0x1b1b1f,15:0x494a50,22:0xabafb1,24:0x344861,27:0x5a5046,28:0xbe1b1d,29:0xed7311,30:0xd9d9cc,31:0xa11015,32:0x262629})[i]??color
 if(id===10&&i===10)color=0x302c2b
 if(id===7&&i===43)color=0xa7aaae
 if(red&&id>=7)color=0xb31415
 if(color===0)color=0x17191e
 if(window||lamp)color=0x1a2c41
 const props={color,side:T.DoubleSide}
 if(src>=0&&!window&&!(id===10&&i===0)){props.map=textures[src];props.alphaTest=.16}
 if(id===11&&paint){props.map=pickupStripes();props.color=0xffffff}
 let mat=mats[i]=paint&&q===2?new T.MeshPhysicalMaterial({...props,envMap:reflect,metalness:.36,roughness:.23,clearcoat:1}):new T.MeshPhongMaterial({...props,specular:paint||chrome?0x646464:0x191919,shininess:paint?63:29,...(paint||window||chrome?{envMap:reflect,combine:T.MixOperation,reflectivity:window?.46:chrome?.38:id===4?.066:.19}:{})})
 if(window||lamp){mat.transparent=true;mat.depthWrite=false;mat.opacity=window?(id>=7?.39:.65):.25;if(window)glass.push(mat)}
 if(red){
 mat.emissive.set(id===4?0x630600:0x860400)
 if(mat.map)mat.emissiveMap=mat.map
 stop.push(mat)
 }
 if([[16,22],[8,27,31,45],[3,17],[10,11,14],[39],[19,25],[15],[],[]][car].includes(i)&&mat.map){mat.emissiveMap=mat.map;mat.emissive.set(0xffffff);mat.emissiveIntensity=.39}
 }
 if(w>=0){const v=wheels[w].parent.position;g.translate(-v.x,-v.y,-v.z)}
 mesh(w>=0?wheels[w]:body,g,mats[i])
 }
 for(const t of Object.values(textures))if(!Object.values(mats).some(m=>m.map===t))t.dispose()
}
