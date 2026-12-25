import type {Group} from 'three'
import type {World, Angler} from './sim.ts'
import {createCat} from './cat/index.ts'

// Pass values only. The companion never gets references to the simulation or inputs.
function observe(p:Angler){
  return {x:p.x, z:p.z, rod:p.f?.phase??null, kept:p.kept} as const
}
export function catFrame(w:World){
  if(!w.camp || w.shot || w.journey.stage!=='bank')return null
  return {
    seconds:w.time, phase:w.camp.phase, fireLit:w.camp.fireLit, supper:w.camp.supper,
    campers:[observe(w.ps[0]),observe(w.ps[1])]
  } as const
}
export type CatFrame = NonNullable<ReturnType<typeof catFrame>>

export function companion(root:Group, w:World){
  const update=createCat(root)
  root.visible=false
  return ()=>{
    if(!update)return
    const frame=catFrame(w)
    root.visible=!!frame
    if(frame)update(frame)
  }
}
