import * as T from 'three'
import {Batch,flat,v} from '../art.ts'
import {dice} from '../places/woods.ts'
import {smooth} from './route.ts'
import {riverToken} from './token.ts'

// A caught object on the line. The background, droplets and ripples use
// their own clock. Neither rod nor the current moves during the close-up.
export function findView(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,60)
 const trophy=new T.Group(),sky=new Batch(),hills=new Batch(),lake=new Batch(),r=dice(135)
 const {glints,top}=riverToken(trophy)
 trophy.scale.setScalar(.895)
 const line=new Batch()
 line.bar(v(0,top,0),v(0,7,0),.006,0xffeabc)
 trophy.add(line.mesh(flat,false))
 const backdrop=new T.Mesh(new T.PlaneGeometry(42,26),new T.ShaderMaterial({
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;
   void main(){
    float h=st.y-.5;
    vec3 c=mix(vec3(.99,.565,.39),vec3(.18,.29,.45),smoothstep(-.074,.114,h));
    c=mix(c,vec3(.045,.098,.205),smoothstep(.06,.3,h));
    vec2 d=(st-.5)*vec2(42.,26.)-vec2(-5.17,1.96);
    float moon=1.-smoothstep(.508,.523,length(d));
    float shadow=smoothstep(.472,.492,length(d-vec2(.161,.149)));
    c+=vec3(.21,.116,.044)*exp(-1.77*length(d));
    c=mix(c,vec3(1.,.937,.737),moon*shadow);
    gl_FragColor=vec4(c,1.);
   }`
 }))
 backdrop.position.set(0,0,-10)
 scene.add(backdrop)
 for(let i=0;i<236;i++){
  const a=r()*22-11,y=r()*6,z=-9.1+r()*.6,s=.007+r()**3*.028
  if(Math.hypot(a+4.7,y-1.7)>.76)sky.oval(a,y,z,s,s,.009,i%3?0xfff1cb:0xadc9fc)
 }
 for(let i=0;i<3;i++){
  const z=-7+i*2.28,tint=[0x304660,0x18354a,0x0c2936][i]
  for(let j=0;j<144;j++){
   const x=-13+j*.181
   const h=.23+Math.min(1,Math.abs(x)/5)*(.4+r()*.78)+.12*Math.cos(x*1.95+i*3)
   const foot=-1.027+.28*(2-i)+Math.sin(.81*x-i)*.128
   hills.box(x,(foot-1.3)*.5,z,.21,foot+1.44,.21,tint)
   hills.box(x,foot+.26*h,z,.027,.7*h,.023,tint)
   for(let k=0;k<5;k++){
    const y=foot+h*(.113+k*.151),s=h*(.221-k*.028)
    hills.tri([x-s,y-.03,z],[x+s,y+.01,z],[x,y+h*.323,z],tint)
   }
  }
 }
 lake.box(0,-1.32,-1,44,.27,24,0x13344b)
 for(let i=0;i<835;i++){
  const z=r()*8-5.6,x=r()*15-7.5
  const path=Math.abs(x+3.19-z*.256)<r()*.62
  lake.box(x,-1.179,z,.046+r()*.274,.008,.02+r()*.041,path?0xf7c789:i%3?0x22556a:0x33748a)
 }
 const light=new T.DirectionalLight(0xfff9ed,2.13),rim=new T.DirectionalLight(0x9edaff,2.05)
 light.position.set(3,5,6);rim.position.set(-4,-1,2)
 scene.add(trophy,sky.mesh(flat,false),hills.mesh(flat,false),lake.mesh(flat,false),light,rim,new T.HemisphereLight(0xf4fbff,0xaec7ee,1.15))
 const highlights=glints.map(([x,y,z],i)=>{
  const b=new Batch()
  for(let j=0;j<4;j++)b.oval(0,0,0,.013,j%2?.071:.161,.009,0xfffee2,0,0,j*Math.PI/4)
  const glint=b.mesh(flat,false)
  glint.position.set(x,y,z+.05);trophy.add(glint)
  return glint
 })
 const drops=Array.from({length:37},()=>{
  const m=new Batch().oval(0,0,0,.014,.034,.01,0xb1efff).mesh(flat,false)
  scene.add(m)
  return {m,x:r()*2-1,z:.16+r()*.41,s:r()}
 })
 const circles=Array.from({length:4},()=>{
  const m=new T.Mesh(new T.RingGeometry(.971,1,64),new T.MeshBasicMaterial({color:0xc7ffef,transparent:true,side:T.DoubleSide}))
  m.rotation.x=-Math.PI/2;m.position.y=-1.16;scene.add(m)
  return m
 })
 return {scene,camera,update(t:number,aspect:number){
  const u=smooth(.06,2.13,t),ease=smooth(.12,3.57,t)
  trophy.position.set(.048*Math.sin(2*t),-2.18+u*2.58+.035*Math.sin(t*2.4),0)
  trophy.rotation.y=.36*Math.sin(t*1.83)*Math.exp(-.34*t)+.142*Math.cos(t*.92)
  trophy.rotation.z=.041*Math.sin(t*1.49)*u
  for(const [i,glint] of highlights.entries()){
   const sparkle=Math.max(0,Math.cos(t*2.83+i*4.92))**24
   glint.scale.setScalar(.065+.91*sparkle)
   glint.rotation.z=t*.83+i
  }
  for(const {m,x,z,s} of drops){
   const a=t-.71-s*1.06
   m.position.set(x*(.5+a*.8),-1.15+(s+1.7)*a-3.28*a*a,z)
   m.visible=a>0&&m.position.y> -1.17
  }
  circles.forEach((m,i)=>{
   const a=Math.max(0,t-.52-i*.348)
   m.scale.setScalar(.31+a*1.34);m.material.opacity=a>0?.61*(1-smooth(0,2,a)):0
  })
  camera.position.set(0,1.43-.83*ease,6.21-1.43*ease)
  camera.lookAt(0,-.784+.784*ease,0)
  camera.aspect=aspect;camera.fov=36*Math.max(1,Math.min(1.8,.81/aspect));camera.updateProjectionMatrix()
 }}
}
