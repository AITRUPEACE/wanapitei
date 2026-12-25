import * as T from 'three'
import {river} from './river.ts'
import {miniature} from './lake.ts'
import {clearing} from './camper.ts'
import {lengthSeconds,locate,shots,startTime} from './timeline.ts'
import {clamp} from '../sim.ts'

export function createShow(renderer:T.WebGLRenderer,onExit:()=>void,riverSet:typeof river){
 const $=(name:string)=>document.getElementById(name)!
 const stages=[riverSet,miniature,clearing],sets:ReturnType<typeof river>[]=[]
 const path=(a:number[][])=>new T.CatmullRomCurve3(a.map(p=>new T.Vector3(p[0],p[1],p[2])))
 const routes=shots.map(s=>[path(s.camera),path(s.look)])
 const camera=new T.PerspectiveCamera(50,1,.038,177)
 const target=new T.Vector3(),canvas=renderer.domElement
 let active=false,index=-1,paused=false,time=0,pan=0,tilt=0,zoom=1
 let hand:{x:number,y:number}|null=null
 const seek=$('scrub') as HTMLInputElement
 const buttons=Array.from(document.querySelectorAll('#chapters button')) as HTMLButtonElement[]
 function setPause(state:boolean){
  paused=state
  $('freeze').textContent=time>=lengthSeconds?'Replay':paused?'Play':'Pause'
 }
 function jump(t:number){
  time=locate(t).time
  pan=0;tilt=0;zoom=1
  setPause(paused)
 }
 function play(){
  if(time>=lengthSeconds){jump(0);setPause(false)}else setPause(!paused)
 }
 function exit(){
  active=false;hand=null;index=-1;$('travel').hidden=true;renderer.shadowMap.needsUpdate=true;onExit()
 }
 function open(){
  active=true;index=-1;jump(0);setPause(false)
  $('travel').hidden=false;$('panel').hidden=true;$('stats').hidden=true
 }
 function next(dir:number){
  jump(startTime((locate(time).i+dir+shots.length)%shots.length))
 }
 buttons.forEach((button,i)=>button.onclick=()=>jump(startTime(i)))
 $('leave').onclick=exit;$('freeze').onclick=play
 seek.max=String(lengthSeconds)
 seek.oninput=()=>{setPause(true);jump(Number(seek.value))}
 canvas.addEventListener('pointerdown',e=>{
  if(!active)return
  hand={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);setPause(true)
 })
 canvas.addEventListener('pointerup',()=>hand=null)
 canvas.addEventListener('pointercancel',()=>hand=null)
 canvas.addEventListener('pointermove',e=>{
  if(!hand||!active)return
  pan=clamp(pan+(hand.x-e.clientX)*.005,-.95,.95)
  tilt=clamp(tilt+(e.clientY-hand.y)*.003,-.09,.39)
  hand={x:e.clientX,y:e.clientY}
 })
 canvas.addEventListener('wheel',e=>{
  if(!active)return
  zoom=clamp(zoom*Math.exp(e.deltaY*.00082),.55,1.28)
  setPause(true)
 })
 function key(k:string){
  if(k==='Escape'||k==='KeyT')exit()
  else if(k==='Space'||k==='Enter'||k==='KeyP')play()
  else if(k==='ArrowLeft'||k==='ArrowRight')next(k==='ArrowLeft'?-1:1)
  else if(k==='Home')jump(0)
 }
 function draw(dt:number){
  if(!paused){time=Math.min(lengthSeconds,time+dt);if(time===lengthSeconds)setPause(true)}
  const {i,local,frac}=locate(time),shot=shots[i]
  if(index!==i){
   index=i;pan=0;tilt=0;zoom=1
   sets[i]??=stages[i]()
   renderer.shadowMap.needsUpdate=true
   buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
   $('placeTitle').textContent=shot.title
  }
  const stage=sets[i],k=.5-.5*Math.cos(frac*Math.PI)
  camera.aspect=innerWidth/innerHeight
  camera.fov=2*Math.atan(Math.tan(shot.lens*Math.PI/360)*clamp(1.52/camera.aspect,1,1.9))*180/Math.PI
  camera.updateProjectionMatrix()
  routes[i][0].getPoint(k,camera.position);routes[i][1].getPoint(k,target)
  const sphere=new T.Spherical().setFromVector3(camera.position.sub(target))
  sphere.theta+=pan;sphere.phi=clamp(sphere.phi-tilt,.032,1.53);sphere.radius*=zoom
  camera.position.setFromSpherical(sphere).add(target);camera.lookAt(target)
  stage.update(local);renderer.render(stage.scene,camera)
  seek.value=String(time);$('seconds').textContent='0:'+String(Math.floor(time)).padStart(2,'0')+' / 0:'+lengthSeconds
  $('quote').textContent=shot.line
  $('quote').style.opacity=String(+!!shot.line*clamp((local-6.1)*1.86,0,1)*clamp((shot.seconds-local)*1.82,0,1))
  $('fade').style.opacity=String(Math.max(0,i===0?0:1-local*3,i===shots.length-1?0:1-(shot.seconds-local)*3))
 }
 return {open,exit,key,next,play,draw,stop:()=>setPause(true),get active(){return active},
  seek:(t:number)=>{setPause(true);jump(t)}}
}
