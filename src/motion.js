import * as T from 'three'
import {clamp} from './world.js'
// Sample the finished frame, before HTML controls. Use the projected car as an exclusion mask.
export function speedPass(renderer){
 const plane=new T.PlaneGeometry(2,2),screen=new T.Scene(),eye=new T.Camera()
 const uniforms={shot:{value:null},origin:{value:new T.Vector2()},center:{value:new T.Vector2()},power:{value:0},boost:{value:0},samples:{value:5},inCar:{value:false},aspect:{value:2}}
 const filter=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`varying vec2 v;
 void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D shot;uniform vec2 origin,center;
 uniform float power,boost,aspect;uniform int samples;uniform bool inCar;
 void main(){
 vec2 ray=v-origin;
 float radius=length(ray*vec2(1.32,1.));
 float edge=smoothstep(.12,.63,radius);
 float mask=inCar?smoothstep(.32,.51,v.y):smoothstep(.26,.49,length((v-center)*vec2(aspect,1.33)));
 float mixAmt=mask*edge*power;
 vec3 col=texture2D(shot,v).rgb;
 if(inCar){
 mixAmt*=1.-smoothstep(.345,.464,abs(v.x-.5));
 if(v.x>.641&&v.x<.847&&v.y>.595&&v.y<.82)mixAmt*=.1;
 }
 if(mixAmt>.004){
 vec2 d=ray*mixAmt*.124;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 vec3 sum=vec3(0.);
 float wsum=0.;
 for(int i=0;i<12;i++){
 if(i>=samples)break;
 float t=(float(i)+grain)/float(samples);
 float w=1.-.55*t;
 sum+=texture2D(shot,v-d*t).rgb*w;
 wsum+=w;
 }
 col=mix(col,sum/wsum,min(1.,mixAmt*2.6));
 col+=vec3(.006,.07,.12)*edge*edge*boost;
 }
 gl_FragColor=vec4(col,1.);
 }`})
 screen.add(new T.Mesh(plane,filter))
 return (camera,s,car,interior)=>{
 if(s.blur<.018||s.loss)return
 const w=renderer.domElement.width,h=renderer.domElement.height
 let tex=uniforms.shot.value
 if(!tex||tex.image.width!==w||tex.image.height!==h){
 tex?.dispose()
 tex=uniforms.shot.value=new T.FramebufferTexture(w,h)
 tex.magFilter=tex.minFilter=T.LinearFilter
 }
 renderer.copyFramebufferToTexture(tex)
 const c=car.position.clone();c.y+=s.car===2?.88:.7;c.project(camera)
 uniforms.center.value.set(c.x*.5+.5,c.y*.5+.5)
 uniforms.origin.value.set(.5+clamp(s.slip*.14,-.09,.09),interior?.56:.66)
 uniforms.inCar.value=interior;uniforms.aspect.value=camera.aspect
 uniforms.power.value=s.blur;uniforms.boost.value=s.push
 uniforms.samples.value=[6,9,12][s.q]
 renderer.render(screen,eye)
 }
}
let backup
export function speed2D(ctx,w,h,s){
 if(s.blur<.018||s.loss)return
 backup??=document.createElement('canvas')
 if(backup.width!==w||backup.height!==h){backup.width=w;backup.height=h}
 backup.getContext('2d').drawImage(ctx.canvas,0,0)
 ctx.save()
 for(let k=1;k<=5;k++){
 const d=k*.026*s.blur;ctx.globalAlpha=.18
 ctx.drawImage(backup,-w*d*.5,-h*d*.37,w*(1+d),h*(1+d))
 }
 ctx.restore()
}

