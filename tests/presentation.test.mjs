import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {arrivalCamera,riverCut} from '../src/arrival.ts'
import {catFrame} from '../src/companion.ts'
import {World,shotTicks,empty} from '../src/sim.ts'

test('The river camera is a deterministic shot with time left to settle into camp',()=>{
  assert.ok(riverCut>0&&riverCut<shotTicks.arrival)
  assert.ok(shotTicks.arrival<=240)
  const camera = new PerspectiveCamera()
  function pose(t){
    arrivalCamera(camera,t)
    camera.updateMatrixWorld()
    return camera.matrixWorld.toArray()
  }
  const start=pose(0)
  for(let t=1;t<=riverCut;t++)assert.ok(pose(t).every(Number.isFinite))
  assert.notDeepEqual(start,pose(riverCut))
  assert.deepEqual(start,pose(0))
})

test('Companion cues are detached from players and absent in free fishing and cutscenes',()=>{
  const w=new World()
  assert.equal(catFrame(w),null)
  w.startTrip()
  assert.equal(catFrame(w),null)
  const tap={...empty(),pressed:true,act:true}
  w.step([tap,empty()])
  w.step([tap,empty()])
  assert.equal(w.tackle.state.bait[0],true)
  w.step([empty(),empty()]);w.step([tap,empty()])
  const a=catFrame(w)
  assert.equal(a.campers[0].rod,'aim')
  assert.equal(a.campers[1].rod,null)
  a.campers[0].x=42
  assert.notEqual(w.ps[0].x,42)
  w.pause()
  assert.equal(catFrame(w).seconds,a.seconds)
  w.shot='sleep'
  assert.equal(catFrame(w),null)
  w.shot='dawn'
  assert.equal(catFrame(w),null)
})
