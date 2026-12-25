import * as T from 'three'
import type {World} from '../sim.ts'
import {riverLand} from './land.ts'
import {riverSurface,sky} from './surface.ts'

// Views into the actual playspace. None of these cameras update the players or the clock.
export const views = [
 {name:'At the firepit',eye:[-2.22,1.37,-3.69],look:[-1.57,.61,9.1],lens:69},
 {name:'The granite point',eye:[-1.46,2.37,9.52],look:[3.96,.88,2.76],lens:58},
 {name:'Across the rapids',eye:[1.54,2.64,16.74],look:[-1.71,1.41,-1],lens:47},
 {name:'Into the lake',eye:[-6.5,30.3,19.76],look:[-23.2,.34,14.36],lens:56},
 {name:'Camp from above',overhead:true}
] as const

export function riverView(scene:T.Scene,w:World){
 const land=riverLand(),water=riverSurface(),air=sky(water.uni.dusk)
 const camera=new T.PerspectiveCamera(54,1,.045,150)
 // North is +x, across the water is +z. No perspective shift on the map.
 const map=new T.OrthographicCamera(-1,1,1,-1,.1,80)
 map.up.set(1,0,0);map.position.set(-4.6,34,9.7);map.lookAt(-4.6,0,9.7)
 const distance=new T.FogExp2(0xb9dbe0,.0126)
 land.group.add(water.ocean,air)
 scene.add(land.group)
 return (t:number,active:boolean,wide:boolean,index:number,aspect:number)=>{
  land.group.visible=active
  if(!active)return null
  air.visible=wide
  land.overhead.visible=wide
  land.distant.visible=wide||w.ps.some(p=>p.z>7||p.x< -9.9||p.f&&p.z>2.3)
  water.uni.clock.value=t
  water.uni.dusk.value=w.dusk
  water.uni.mist.value=w.camp?.phase==='morning'?1:0
  if(wide)scene.fog=distance
  if(index<0)return null
  const view=views[index]
  if('overhead' in view){
   const span=Math.max(16.6,18.4/aspect)
   map.left=-span*aspect;map.right=span*aspect;map.top=span;map.bottom=-span
   map.updateProjectionMatrix()
   scene.fog=null
   return {scene,camera:map}
  }
  camera.aspect=aspect;camera.fov=view.lens*Math.min(1.42,Math.max(1,1.46/aspect))
  camera.position.fromArray(view.eye)
  camera.lookAt(view.look[0],view.look[1],view.look[2])
  camera.updateProjectionMatrix()
  return {scene,camera}
 }
}
