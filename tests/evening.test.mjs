import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World, CY, SY, empty, valid, pitchTicks, strikeTicks, shotTicks} from '../src/sim.ts'
import {canRest} from '../src/trip.ts'

const tap={pressed:true,act:true},hold={act:true},back={cancel:true}
function step(w,n=1,first={},second={}){
 for(let i=0;i<n;i++)w.step([{...empty(),...first},{...empty(),...second}])
}
function evening(){
 const w=new World()
 w.startTrip(false) // v0.5 save compatibility
 step(w,1,tap)
 assert.equal(w.shot,null)
 return w
}
function position(w,seat,x,z){
 assert.ok(valid(x,z,true),'valid test location')
 Object.assign(w.ps[seat],{x,z,px:x,pz:z,vx:0,vz:0})
}
function both(w,x,z){
 position(w,0,x,z)
 position(w,1,x,z)
}
function task(w,seat=0){return w.interaction(w.ps[seat]).kind}
function fuel(w){
 position(w,0,-4.63,-.83)
 position(w,1,1.15,-.83)
 step(w,1,tap,tap)
 assert.deepEqual(w.camp.wood,[true,true])
}
function workTogether(w,ticks){
 step(w,1,tap,tap)
 step(w,ticks-1,hold,hold)
}
function prepared(){
 const w=evening()
 fuel(w)
 position(w,0,-4.68,-2.47)
 position(w,1,.28,-2.86)
 workTogether(w,pitchTicks)
 both(w,-.92,-1.76)
 workTogether(w,strikeTicks)
 w.ps[0].kept=1
 step(w,1,tap,tap)
 assert.ok(canRest(w.camp))
 return w
}

test('Trip opening can play or skip. Free fishing keeps its original fire and no story',()=>{
 const w=new World()
 assert.equal(w.camp,null)
 both(w,-.92,-1.76)
 w.ps[0].kept=2
 step(w,1,tap,tap)
 assert.equal(w.cooked,2)
 const trip=new World()
 trip.startTrip()
 step(trip,shotTicks.arrival,{x:1},{z:-1})
 const skipped=evening()
 assert.equal(trip.shot,null)
 assert.equal(trip.time,0)
 assert.deepEqual(trip.ps,skipped.ps)
 assert.equal(task(trip),'worm')
 step(trip,1,tap);step(trip)
 assert.equal(task(trip),'water')
 assert.equal(task(trip,1),'collect')
})

test('Pitch requires 48 continuous ticks and the fire needs 60, never a partial or paused hold',()=>{
 const w=evening()
 both(w,.25,-2.84)
 workTogether(w,47)
 assert.equal(w.camp.tents[1],false)
 step(w)
 assert.ok(w.ps.every(p=>p.work===null))
 step(w,55,hold,hold)
 assert.equal(w.camp.tents[1],false)
 workTogether(w,48)
 assert.deepEqual(w.camp.tents,[false,true])
 assert.ok(w.ps.every(p=>p.work===null&&valid(p.x,p.z)))
 both(w,-1.1,-1.46)
 workTogether(w,61)
 assert.equal(w.camp.fireLit,false)
 fuel(w)
 both(w,-1.1,-1.46)
 workTogether(w,59)
 assert.equal(w.camp.fireLit,false)
 w.pause()
 step(w,60,hold,hold)
 assert.equal(w.camp.fireLit,false)
 workTogether(w,60)
 assert.equal(w.camp.fireLit,true)
 assert.deepEqual(w.camp.wood,[true,true])
})

test('Picking up one bundle together cannot turn the other press into a cast',()=>{
 const w=evening()
 both(w,-4.63,-.83)
 assert.equal(task(w),'collect')
 step(w,1,tap,tap)
 assert.deepEqual(w.camp.wood,[true,false])
 assert.equal(task(w),'water')
 assert.ok(w.ps.every(p=>!p.f))
})

test('An unfinished dinner cannot start rest. The shared meal survives expiry of the toast',()=>{
 const w=prepared()
 assert.equal(w.cooked,1)
 assert.equal(w.stock,0)
 w.ps[1].kept=1
 step(w,310,tap,tap)
 assert.equal(w.meal,0)
 assert.ok(canRest(w.camp))
 assert.equal(w.cooked,1)
 assert.equal(w.stock,1)
})

test('New consent is required after simultaneous input, decline, or pausing',()=>{
 const w=prepared()
 both(w,.25,-2.84)
 step(w,1,tap,tap)
 assert.deepEqual(w.camp.restVotes,[true,false])
 step(w,40,hold,hold)
 assert.equal(w.shot,null)
 step(w,1,back,tap)
 assert.equal(w.invited,false)
 assert.equal(w.shot,null)
 step(w,1,{},tap)
 assert.deepEqual(w.camp.restVotes,[false,true])
 w.pause()
 assert.equal(w.invited,false)
 step(w,1,tap)
 assert.equal(w.shot,null)
 step(w,1,{},back)
 assert.equal(w.invited,false)
})

test('A sleep invite leaves the other rod live. Keeping the fish cannot accept it',()=>{
 const w=prepared()
 position(w,0,.28,-2.86)
 position(w,1,-.4,-.25)
 step(w,1,{},tap)
 step(w,1)
 step(w,1,{},tap)
 step(w,290)
 assert.equal(w.ps[1].f.phase,'bite')
 step(w,1,tap,tap)
 assert.equal(w.ps[1].f.phase,'reel')
 assert.ok(w.invited)
 step(w,2000,{},hold)
 assert.equal(w.ps[1].f.phase,'land')
 step(w,1,{},tap)
 assert.equal(w.ps[1].kept,1)
 assert.ok(w.invited)
 assert.equal(task(w,1),'answer')
 assert.equal(w.shot,null)
 step(w,1,{},tap)
 assert.equal(w.shot,'sleep')
})

test('The night is modal. Watching and skipping end on the same dawn without a cast',()=>{
 const watched=prepared(), skipped=prepared()
 for(const w of [watched,skipped]){
  both(w,.26,-2.85)
  step(w,1,{},tap)
  step(w,1,tap)
  assert.equal(w.shot,'sleep')
  assert.equal(w.camp.fireLit,false)
  const time=w.time
  if(w===skipped)step(w,1,{},tap)
  else step(w,shotTicks.sleep,{...hold,x:-1},hold)
  assert.equal(w.shot,'dawn')
  step(w,200,hold,hold)
  assert.equal(w.shot,'dawn')
  assert.equal(w.time,time)
 }
 assert.deepEqual(watched.ps,skipped.ps)
 step(watched,1,tap)
 step(watched,20,hold)
 assert.equal(watched.ps[0].f,null)
 step(watched,1,tap)
 assert.equal(watched.ps[0].f.phase,'aim')
})

test('Walk from spawn to both tent rolls, bundles, supper and dawn while a real cast drifts',()=>{
 const w=evening(),[mish,cris]=w.ps
 function walk(x,z){
  for(let i=0;i<200;i++){
   const dx=x-cris.x,dz=z-cris.z,d=Math.hypot(dx,dz)
   if(d<.045)break
   const speed=Math.min(1,d*4)/d
   step(w,1,{},{x:(dx*CY-dz*SY)*speed,z:(dx*SY+dz*CY)*speed})
   assert.ok(valid(cris.x,cris.z,true))
  }
  step(w,12)
  assert.ok(Math.hypot(x-cris.x,z-cris.z)<.12,'Cris can reach '+[x,z]+' from '+[cris.x,cris.z])
 }
 step(w,1,tap,tap) // Mish takes out her rod. Cris picks up the first bundle.
 step(w,1)
 step(w,1,tap)
 step(w,38,hold)
 step(w,1)
 walk(-4.68,-.68)
 step(w,1,{},tap)
 walk(-4.68,-2.47)
 step(w,1,{},tap);step(w,47,{},hold)
 walk(-4.68,-.68)
 walk(.28,-.68)
 walk(.28,-2.86)
 step(w,1,{},tap);step(w,47,{},hold)
 assert.deepEqual(w.camp.tents,[true,true])
 assert.equal(mish.f.phase,'bite')
 walk(-.92,-1.76)
 assert.equal(task(w,1),'ignite')
 step(w,1,tap,tap)
 step(w,59,hold,hold)
 assert.ok(w.camp.fireLit)
 step(w,2000,hold)
 assert.equal(mish.f.phase,'land')
 step(w,1,tap)
 step(w,1,{},tap)
 assert.ok(canRest(w.camp))
 assert.equal(w.stock,0)
 walk(.28,-2.86)
 step(w,1,{},tap)
 step(w,1,tap)
 step(w,360)
 assert.equal(w.shot,'dawn')
})
