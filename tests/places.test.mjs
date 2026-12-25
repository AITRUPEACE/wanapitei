import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Box3,Group} from 'three'
import {head,limb,leg,jacket} from '../src/campers.ts'
import {trailer} from '../src/places/camper.ts'
import {shots,locate,startTime,lengthSeconds} from '../src/places/timeline.ts'

test('Trip chapters have continuous time and end on the last frame',()=>{
 assert.equal(lengthSeconds,26)
 assert.deepEqual(shots.map((s,i)=>startTime(i)),[0,8,15])
 assert.equal(locate(-.5).time,0)
 for(const [i,shot] of shots.entries()){
  const t=startTime(i)
  assert.equal(locate(t).i,i)
  assert.equal(locate(t).frac,0)
  assert.equal(locate(t+shot.seconds/2).frac,.5)
  assert.equal(locate(t+shot.seconds-.001).i,i)
  for(const path of [shot.camera,shot.look]){
   assert.ok(path.length>=2)
   assert.ok(path.every(v=>v.length===3&&v.every(Number.isFinite)))
  }
 }
 assert.deepEqual(locate(123),{i:2,time:26,local:11,frac:1})
})

test('Both rounded campers fit the existing grip and feet pivots',()=>{
 const heads=[]
 for(const i of [0,1]){
  const body=new Group(),face=head(i)
  heads.push(new Box3().setFromObject(face).max.y)
  body.add(face,jacket(i))
  for(const side of [-1,1]){
   const arm=limb(i,side)
   assert.deepEqual(arm.position.toArray(),[side*.311,.964,0])
   body.add(arm,leg(i,side))
  }
  const box=new Box3().setFromObject(body)
  assert.ok(box.max.y>1.7&&box.max.y<2)
  assert.ok(Math.abs(box.min.y)<.012)
  assert.ok(box.max.x-box.min.x<1)
  for(const mesh of body.children){
   assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite))
   assert.equal(mesh.material.flatShading,false)
  }
 }
 assert.ok(heads[0]>heads[1],'Mish’s pom should rise above Cris’s hat')
})

test('The camper set stays grounded with a +X hitch and +Z porch',()=>{
 const model=trailer(),box=new Box3().setFromObject(model)
 assert.ok(Math.abs(box.min.y)<.02)
 assert.ok(box.max.x>5&&box.max.z>4)
 assert.ok(box.min.x> -3.9&&box.min.z> -1.4)
 assert.ok(model.children.length<=4,'Batch fixed furnishings together')
})
