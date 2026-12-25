import * as T from 'three'
import {CY,SY,SP,CP,clamp,frameFor,mix,World} from './sim.ts'
import {makeCamp,loadProps,extent,focus} from './art.ts'
import {playerView} from './people.ts'

export async function makeView(canvas:HTMLCanvasElement,world:World){
 const r=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:true})
 r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;r.shadowMap.type=T.PCFShadowMap
 r.setClearColor(0x1f6358)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,4.5,-4.5,.1,100)
 const sun=new T.DirectionalLight(0xffe1ac,2.13)
 sun.position.set(-8.2,16.7,8.7);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-16,top:16,near:.05,far:60})
 sun.shadow.normalBias=.023;sun.shadow.bias=-.00027;sun.shadow.radius=2.6
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(new T.HemisphereLight(0xfff4dd,0xb9d4e2,1.65),sun)
 await loadProps()
 const environment=makeCamp(scene),characters=[playerView(scene,0),playerView(scene,1)]
 let width=1,height=1,aspect=1,quality=1
 const resize=(q=quality)=>{
  quality=q;width=window.innerWidth;height=window.innerHeight;aspect=width/height
  const target=Math.min(width*devicePixelRatio,[640,1024,1504][q],Math.round(1050*aspect))
  r.setSize(Math.round(target),Math.round(target/aspect),false)
  sun.castShadow=q>0;r.shadowMap.needsUpdate=true
 }
 resize()
 let u=0,v=0,h=0
 const p=new T.Vector3()
 const screen=(point:T.Vector3)=>{
  p.copy(point).project(camera)
  return {x:(p.x+1)*width*.5,y:(1-p.y)*height*.5}
 }
 const draw=(dt:number,t:number,alpha:number,title:boolean,snap=false)=>{
  environment(t)
  for(let i=0;i<2;i++)characters[i].update(world.ps[i],t,alpha)
  const box=frameFor(world.ps,aspect)
  const front=title&&aspect>1.15
  const uh=front?-2.95:box.u,vh=front?-1.50:box.v,hh=front?10.48:box.view
  if(h===0||snap){u=uh;v=vh;h=hh}
  const ease=(period:number)=>1-Math.pow(2,-dt/period)
  u=mix(u,uh,ease(.116));v=mix(v,vh,ease(.117));h=mix(h,hh,ease(hh>h?.107:.31))
  if(!title){
    // Screen safe area allows for the two TV banners. Keep both avatars in frame.
    // Constrain the eased centre to the interval that still fits both heads and rigs.
    // This avoids a one-frame zoom-out when a new preview appears at the edge.
    h=Math.max(h,(box.maxX-box.minX)/(aspect*.88),(box.maxZ-box.minZ)/.724)
    u=clamp(u,box.maxX-h*aspect*.44,box.minX+h*aspect*.44)
    v=clamp(v,box.maxZ-h*.316,box.minZ+h*.408)
  }
  const fx=u*CY+v/SP*SY,fz=-u*SY+v/SP*CY
  const xh=h*.5*aspect
  camera.left=-xh;camera.right=xh;camera.top=h*.5;camera.bottom=-h*.5
  camera.position.set(fx+30*SY*CP,30*SP,fz+30*CY*CP);camera.lookAt(fx,0,fz);camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  for (const i of [0,1]){
   const point=focus[i].copy(characters[i].anchor)
   point.y-=1.01;point.project(camera)
   point.set((point.x+1)*canvas.width/2,(point.y+1)*canvas.height/2,(point.z+1)/2)
  }
  extent.set(h/(canvas.height*.69),h/(canvas.height*1.12))
  r.render(scene,camera)
  return {heads:characters.map(ch=>screen(ch.anchor)),floats:characters.map(ch=>screen(ch.floatAnchor)),
    height:h,calls:r.info.render.calls,triangles:r.info.render.triangles,quality}
 }
 return {draw,resize,renderer:r}
}
