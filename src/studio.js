import * as T from 'three'
import {mesh,tex,basic,pi,glow} from './world.js'
import {lighting} from './vehicle.js'
export function studio(){
 let room=new T.Scene();lighting(room).position.set(1,5,-4)
 room.fog=new T.FogExp2(0x101a28,.08);room.background=new T.Color(0x101a28)
 let t=tex(512,512,(c,w,h)=>{
 c.fillStyle='#344152';c.fillRect(0,0,w,h);c.fillStyle='#243140';c.fillRect(0,0,2,h);c.fillRect(0,0,w,2)
 for(let i=0;i<22000;i++){c.fillStyle=i%2?'#FFFFFF0B':'#00000011';c.fillRect(Math.random()*512,Math.random()*512,3,2)}
 })
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(36,36)
 mesh(room,new T.PlaneGeometry(100,100),basic(0xffffff,{map:t})).rotation.x=-pi/2
 for(let r of [3.12,3.19])mesh(room,new T.RingGeometry(r,r+.024,120),basic(0xf7c347),0,.003,0).rotation.x=-pi/2
 for(let i=0;i<32;i++){
 let a=i*pi/16
 let wall=mesh(room,new T.BoxGeometry(1.79,6,.1),basic(i%2?0x223347:0x1f2c3b),Math.sin(a)*9,2.98,Math.cos(a)*9);wall.rotation.y=a
 let line=mesh(room,new T.BoxGeometry(1.8,.05,.05),basic(i%8<3?0xffbe3c:0xe6f7ff),Math.sin(a)*8.91,1.11,Math.cos(a)*8.91);line.rotation.y=a
 }
 let sh=tex(128,256,(c,w,h)=>{c.filter='blur(9px)';c.fillRect(16,26,96,204)})
 mesh(room,new T.PlaneGeometry(2.83,5.7),basic(0x010207,{map:sh,transparent:true,opacity:.92}),0,.01,0).rotation.x=-pi/2
 return room
}
