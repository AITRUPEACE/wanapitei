import type {Group} from 'three'
import type {CatFrame} from '../companion.ts'
import {bankHeight} from '../river/layout.ts'
import {Mind} from './mind.ts'
import {Rig} from './rig.ts'

// The campers' boots stand this far above the rock.
const SOLE = .026

// A cosmetic companion. The scene owns the root and all visibility changes.
// The cat only reads the cues it is handed and only moves with simulation time.
export function createCat(root:Group): ((frame:CatFrame)=>void) | null {
  const rig = new Rig(), mind = new Mind(rig)
  let last:number|null = null
  rig.ground = (x,z)=>bankHeight(x,z)+SOLE
  root.add(rig.model.group)
  return frame=>{
    const tick = Math.round(frame.seconds*60)
    if(tick===last)return
    // A first frame, or a clock that started over.
    if(last===null||tick<last){mind.begin(frame); last = tick-1}
    for(let n=Math.min(tick-last,600);n>0;n--){mind.step(frame); rig.step(1/60)}
    last = tick
    rig.show()
  }
}
