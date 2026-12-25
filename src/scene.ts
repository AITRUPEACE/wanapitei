import * as T from 'three'
import {CY,SY,SP,CP,clamp,frameFor,mix,shotTicks,World} from './sim.ts'
import {makeCamp,loadProps,extent,focus} from './art.ts'
import {riverView,pierViews,roomViews} from './river/views.ts'
import {campGear} from './campArt.ts'
import {eveningView} from './eveningView.ts'
import {riverCut} from './arrival.ts'
import {companion} from './companion.ts'
import {rideSet} from './journey/ride.ts'
import {beacon,landing,interior} from './journey/camper.ts'
import {findView} from './journey/find.ts'
import {baitArt} from './baitArt.ts'
import {closeUp} from './journey/ending.ts'
import type {Stage} from './journey/story.ts'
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
 const hemi=new T.HemisphereLight(0xfff4dd,0xb9d4e2,1.65)
 scene.add(hemi,sun)
 await loadProps()
 const environment=makeCamp(scene,world),gear=campGear(scene,world)
 const boxes=baitArt(world)
 let find:ReturnType<typeof findView>|undefined
 const river=riverView(scene,world)
 const still=new T.PerspectiveCamera(48,1,.045,96)
 const shots=eveningView(scene,world,sun,hemi)
 const actors=new T.Group()
 const catRoot=new T.Group()
 scene.add(actors,catRoot)
 const drawCat=companion(catRoot,world)
 const characters=[playerView(actors,0),playerView(actors,1)]
 const marker=beacon()
 marker.visible=false;scene.add(marker)
 let ride:ReturnType<typeof rideSet>,pier:ReturnType<typeof landing>,room:ReturnType<typeof interior>,end:ReturnType<typeof closeUp>
 let prevStage:Stage='bank'
 let previousShot:T.Scene|null=null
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
 const draw=(dt:number,t:number,alpha:number,title:boolean,snap=false,photo=-1)=>{
  const j=world.journey,stage=j.stage
  if(stage!==prevStage){
   prevStage=stage;snap=true;r.shadowMap.needsUpdate=true
  }
  if(stage==='ride'||stage==='gift'||world.tackle?.showing){
   if(world.tackle?.showing){
    find??=findView()
    find.update(world.tackle.age/60,aspect)
    r.render(find.scene,find.camera)
   }else if(stage==='ride'){
    ride??=rideSet()
    ride.update(j.boat,world.time,aspect)
    r.render(ride.scene,ride.camera)
   }else{
    end??=closeUp()
    end.update(j.age/60,aspect)
    r.render(end.scene,end.camera)
   }
   const heads=stage==='ride'?ride.heads.map(p=>({x:(1+p.x)*width*.5,y:(1-p.y)*height*.5})):[]
   return {heads,floats:[],height:0,calls:r.info.render.calls,triangles:r.info.render.triangles,quality}
  }
  const trip=title||!!world.camp
  const atCamp=stage==='bank'
  let current=scene
  if(stage==='pier'){
   pier??=landing()
   current=pier.scene
   pier.update(t,j.key,Math.min(...world.ps.map(p=>Math.hypot(p.x,p.z+5.47))),photo>=0,j.darts)
  }else if(stage==='room'){
   room??=interior()
   current=room.scene;room.update(t,photo>=0)
  }
  boxes(current,stage==='pier',t,photo>=0)
  if(actors.parent!==current)current.add(actors)
  marker.visible=world.camp?.phase==='morning'&&atCamp&&photo<0&&!world.shot
  marker.position.set(9.14,1.43+.12*Math.sin(t*4),1.15)
  if(atCamp){
   environment(t,trip,photo===0||world.shot==='arrival'&&world.shotTick<riverCut)
   drawCat()
  }
  const changed=atCamp&&gear(t)
  const shot=atCamp?shots.frame(aspect):null
  const vista=photo>=0||!!shot&&world.shot==='arrival'
  let interlude=atCamp?river(t,trip,vista,photo,aspect)??shot:null
  if(!atCamp&&photo>=0){
   const view=(stage==='pier'?pierViews:roomViews)[photo]
   still.position.fromArray(view.eye)
   still.lookAt(view.look[0],view.look[1],view.look[2])
   still.aspect=aspect;still.fov=view.lens*Math.min(1.48,Math.max(1,1.55/aspect))
   still.updateProjectionMatrix()
   interlude={scene:current,camera:still}
  }
  if(changed||previousShot!==(interlude?.scene??null))r.shadowMap.needsUpdate=true
  previousShot=interlude?.scene??null
  actors.visible=world.shot!=='sleep'&&(!vista||atCamp&&[1,2,4].includes(photo))
  for(let i=0;i<2;i++)characters[i].update(world.ps[i],t,alpha,world.toastTime[i]>0,i===0&&world.tackle?.special,world.tackle?.state.luck==='found',j.darts.aim[i])
  const box=frameFor(world.ps,aspect)
  const front=title&&aspect>1.15
  const arrival=world.shot==='arrival'?clamp((shotTicks.arrival-world.shotTick)/(shotTicks.arrival-riverCut),0,1):0
  const campOffset=world.camp&&!world.ps.some(p=>p.f)?.51:0
  let uh=front?-2.95:box.u,vh=front?-1.50:box.v-arrival*.54-campOffset,hh=front?11.43:box.view+arrival*2.7+(trip?.79:0)
  if(stage==='room'){
   uh=0;vh=-1.01;hh=Math.max(8.45,10.6/aspect)
  }else if(stage==='pier'&&!world.ps.some(p=>p.f)){
   uh=box.u*.57+.44;vh=box.v*.49-1.24;hh=Math.max(13.66,box.view+.77)
  }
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
  if(interlude){
   // Gameplay occlusion cutouts are unnecessary while both campers are under canvas.
   for(const point of focus)point.set(-10000,-10000,0)
   r.render(interlude.scene,interlude.camera)
  }else r.render(current,camera)
  return {heads:characters.map(ch=>screen(ch.anchor)),floats:characters.map(ch=>screen(ch.floatAnchor)),
    height:h,calls:r.info.render.calls,triangles:r.info.render.triangles,quality}
 }
 return {draw,resize,renderer:r,riverSet:shots.riverSet}
}
