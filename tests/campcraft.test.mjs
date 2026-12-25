import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,empty,valid} from '../src/sim.ts'
import {checkpoint,readCheckpoint,resume,morningStart} from '../src/checkpoint.ts'
import {allPins,caches} from '../src/craft.ts'
import {bankBoxes} from '../src/tackle.ts'
import {aimPoint} from '../src/journey/darts.ts'
import {canRest} from '../src/trip.ts'
import {lines} from '../src/journey/lines.ts'

const press={act:true,pressed:true},keep={act:true},cancel={cancel:true}
function step(w,n=1,a={},b={}){
 for(let i=0;i<n;i++)w.step([{...empty(),...a},{...empty(),...b}])
}
function start(){
 const w=new World()
 w.startTrip()
 step(w,1,press)
 assert.equal(w.shot,null)
 return w
}
function both(w,x,z){
 assert.ok(valid(x,z,true))
 for(const p of w.ps)Object.assign(p,{x,z,px:x,pz:z,vx:0,vz:0})
}
function work(w,n){
 step(w,1,press,press)
 step(w,n-1,keep,keep)
 step(w)
}
function restored(w){
 const data=readCheckpoint(JSON.stringify(checkpoint(w)))
 assert.ok(data)
 const other=new World()
 resume(other,data)
 return other
}

test('The stone pairs, foam boxes and every stake are on legal ground',()=>{
 for(const [x,z] of [...allPins,...caches,...bankBoxes])assert.ok(valid(x,z,true),String([x,z]))
 for(const [x,z] of caches){
  const w=start()
  both(w,x,z)
  assert.equal(w.interaction(w.ps[0]).kind,'pickup')
  work(w,2)
  assert.equal(w.craft.gathered,2)
  assert.equal(w.ps[1].f,null)
 }
})
test('Canvas, individual stakes and the interruption between two hammer blows survive Continue correctly',()=>{
 let w=start()
 both(w,-4.68,-2.47)
 work(w,12)
 assert.equal(w.craft.state.canvas,0)
 work(w,37)
 assert.equal(w.craft.state.canvas,1)
 step(w,1,press);step(w,20,keep);w.pause()
 assert.equal(w.ps[0].work,null)
 assert.equal(w.craft.state.pins,0)
 work(w,44)
 assert.equal(w.craft.state.pins,1)
 assert.equal(w.camp.tents[0],false)
 w=restored(w)
 assert.equal(w.craft.state.pins,1)
 both(w,-2.32,-4.68)
 work(w,45)
 assert.deepEqual(w.camp.tents,[true,false])
 both(w,.28,-2.86)
 work(w,37)
 for(const [x,z] of [[-.74,-3.13],[1.42,-3.45]]){
  both(w,x,z)
  work(w,46)
 }
 assert.deepEqual(w.camp.tents,[true,true])
 assert.equal(w.craft.state.pins,15)
})
test('No double spending, one piece per tap, one layer per hold, separate ignition, supper and roasting',()=>{
 let w=start()
 for(const [x,z] of [[1.15,-.83],[-4.93,-1.54],...caches.slice(0,3)]){
  both(w,x,z)
  work(w,2)
 }
 assert.deepEqual(w.camp.wood,[true,true])
 assert.equal(w.craft.gathered,6)
 both(w,-.92,-1.76)
 step(w,1,press);step(w,24)
 assert.equal(w.craft.state.ring,1)
 w=restored(w)
 assert.equal(w.craft.state.ring,1)
 both(w,-.92,-1.76)
 work(w,240)
 assert.equal(w.craft.state.ring,6)
 assert.equal(w.craft.state.logs,0)
 assert.equal(w.craft.stock,0)
 work(w,240)
 assert.equal(w.craft.state.logs,4)
 assert.equal(w.camp.fireLit,false)
 work(w,69)
 assert.ok(w.camp.fireLit)
 w.ps[1].caught=w.ps[1].kept=1
 work(w,74);assert.equal(w.cooked,0)
 work(w,116)
 assert.equal(w.stock,0)
 assert.equal(w.cooked,1)
 assert.ok(w.camp.supper)
 assert.equal(canRest(w.camp),false)
 w=restored(w)
 assert.equal(w.craft.state.logs,4)
 both(w,-.92,-1.76)
 work(w,2)
 assert.ok(w.toastTime.every(t=>t>4))
 step(w,6,{x:1})
 assert.equal(w.toastTime[0],0);assert.ok(w.toastTime[1]>0)
})
test('Partial firepit saves reject impossible resources, malformed tackle and planted tent flags',()=>{
 const w=start()
 step(w,1,press,press)
 const data=checkpoint(w)
 const read=edited=>readCheckpoint(JSON.stringify(edited))
 for(const patch of [{canvas:1,pins:3},{pins:2},{ring:1},{logs:1},{lit:true},{piles:15}]){
  assert.equal(read({...data,kit:{...data.kit,...patch}}),null)
 }
 for(const patch of [{boxes:[-1,12]},{boxes:[12,12]},{bait:[true]},{luck:'show'},{luck:1}]){
  assert.equal(read({...data,tackle:{...data.tackle,...patch}}),null)
 }
 assert.equal(read({...data,heard:99999}),null)
 assert.equal(read({...data,kit:undefined}),null)
})
test('Both seats can bait from the same box, cannot fish without a worm and keep it if aim is cancelled',()=>{
 const w=start()
 assert.deepEqual(w.tackle.state.boxes,[12,12])
 both(w,1.34,4.87)
 assert.equal(w.interaction(w.ps[0]).kind,'needBait')
 work(w,42)
 assert.ok(w.ps.every(p=>!p.f))
 both(w,-.40,-.25)
 work(w,1)
 assert.deepEqual(w.tackle.state.bait,[true,true])
 assert.deepEqual(w.tackle.state.boxes,[10,12])
 assert.ok(w.ps.every(p=>!p.f))
 step(w,1,press,press)
 assert.ok(w.ps.every(p=>p.f?.phase==='aim'))
 step(w,1,cancel,cancel)
 assert.deepEqual(restored(w).tackle.state,w.tackle.state)
})
test('The last worm can only go on one hook. An empty pack has a repeatable recovery',()=>{
 const w=start()
 both(w,-.40,-.25)
 w.tackle.state.boxes=[1,0]
 work(w,1)
 assert.deepEqual(w.tackle.state.bait,[true,false])
 assert.deepEqual(w.tackle.state.boxes,[0,0])
 assert.equal(w.interaction(w.ps[1]).kind,'dig')
 step(w,1,{},press)
 assert.deepEqual(w.tackle.state.boxes,[1,0])
 step(w);step(w,1,{},press)
 assert.deepEqual(w.tackle.state.bait,[true,true])
})

function cast(w,i){
 const c=i?[{},press]:[press,{}]
 step(w,1,...c)
 step(w,36,...(i?[{},keep]:[keep,{}]))
 step(w,280)
 assert.equal(w.ps[i].f?.phase,'bite')
}
function land(w,i,decision){
 cast(w,i)
 step(w,1,...(i?[{},press]:[press,{}]))
 step(w,2000,...(i?[{},keep]:[keep,{}]))
 assert.equal(w.ps[i].f?.phase,'land')
 step(w,1,...(i?[{},decision]:[decision,{}]))
 step(w)
}
for(const [name,decision] of [['keep',press],['release',cancel]]){
 test('Mish’s next actual cast after '+name+' brings up one find, survives reload, then returns to fishing',()=>{
  let w=start()
  step(w,1,press);step(w)
  land(w,0,decision)
  assert.equal(w.tackle.state.luck,'next')
  assert.equal(w.ps[0].caught,1)
  w=restored(w)
  step(w,1,press);step(w)
  step(w,1,press);step(w,1,cancel)
  assert.equal(w.ps[0].casts,0)
  assert.ok(w.tackle.special)
  cast(w,0)
  step(w,1,press);step(w,185,keep)
  assert.ok(w.tackle.showing)
  const t=w.time
  step(w,7200,keep,keep)
  assert.equal(w.time,t)
  assert.equal(w.ps[0].caught,1)
  assert.equal(w.stock,name==='release'?0:1)
  assert.equal(w.cooked,0)
  step(w,1,{},press)
  assert.ok(w.tackle.showing)
  w=restored(w)
  assert.ok(w.tackle.showing)
  step(w,1,press);step(w,340,keep)
  assert.ok(w.tackle.showing)
  step(w);step(w,1,press)
  assert.equal(w.tackle.state.luck,'found')
  assert.equal(w.ps[0].f,null)
  step(w);step(w,1,press);step(w)
  land(w,0,press)
  assert.equal(w.ps[0].caught,2)
  assert.equal(w.tackle.state.luck,'found')
  assert.deepEqual(w.tackle.state.boxes,[9,12])
 })
}
test('Cris can catch fish first. His casts never take the other find, and both rods resume independently',()=>{
 const w=start()
 both(w,-.40,-.25)
 work(w,1)
 land(w,1,press)
 assert.equal(w.tackle.state.luck,'first')
 step(w,1,{},press);step(w)
 cast(w,1)
 land(w,0,press)
 step(w,1,press);step(w)
 cast(w,0)
 step(w,1,press);step(w,240,keep)
 assert.ok(w.tackle.showing)
 assert.equal(w.ps[1].f.phase,'bite')
 const age=w.ps[1].f.age
 step(w,400)
 assert.equal(w.ps[1].f.age,age)
 step(w,1,press);step(w,1,{},press)
 assert.equal(w.ps[1].f.phase,'reel')
})
test('The special catch takes priority over a key at the same spot, then leaves the key available',()=>{
 const w=start()
 step(w,1,press);step(w)
 land(w,0,press)
 w.camp={...w.camp,phase:'morning',supper:true,tents:[true,true]}
 w.journey.restore('dock',w.ps)
 step(w,1,press);step(w)
 cast(w,0)
 assert.equal(w.journey.hooked,null)
 step(w,1,press);step(w,210,keep)
 assert.ok(w.tackle.showing)
 step(w,400);step(w,1,press);step(w,1,{net:true})
 assert.equal(w.journey.key,true)
})
test('Ambient talk follows the location, waits for bites, and once heard stays quiet after Continue',()=>{
 const w=start()
 step(w,155)
 assert.deepEqual(w.chat.speaking(w),lines.water[0])
 step(w,1,press);step(w)
 cast(w,0)
 assert.equal(w.chat.speaking(w),null)
 step(w,1,cancel);step(w,200)
 both(w,-5.08,-.92)
 const spoken=[]
 for(let i=0;i<2750;i++){
  step(w)
  const line=w.chat.speaking(w)
  if(line&&spoken.at(-1)!==line[1])spoken.push(line[1])
 }
 assert.deepEqual(spoken,[...lines.woods,...lines.bass].map(row=>row[1]))
 const other=restored(w)
 assert.equal(other.chat.heard,w.chat.heard)
 step(other,470)
 assert.equal(other.chat.speaking(other),null)
})
test('Darts use separate sights, release to throw, cancel on pause, and leave the dock quest alone',()=>{
 const w=new World()
 morningStart(w);step(w,1,press)
 w.journey.restore('dock',w.ps)
 w.ps.forEach((p,i)=>Object.assign(p,{x:-7.85+i*.51,z:-1.9}))
 const darts=w.journey.darts
 assert.equal(aimPoint(30).score,50)
 assert.ok(w.ps.every(p=>w.interaction(p).kind==='darts'))
 step(w,1,press,press);step(w,29,keep,keep)
 step(w,1,{},keep);step(w,12,{},keep)
 assert.equal(darts.best[0],50)
 assert.ok(darts.impact)
 assert.ok(darts.aim[1]>0)
 w.pause();step(w)
 assert.equal(darts.arrows[1],null)
 assert.equal(w.journey.key,false)
 assert.equal(w.journey.request,null)
})
