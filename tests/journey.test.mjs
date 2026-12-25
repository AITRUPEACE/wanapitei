import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,empty,CY,SY,shore} from '../src/sim.ts'
import {morningStart,checkpoint,resume,readCheckpoint} from '../src/checkpoint.ts'
import {Voyage,rocks,island,center,bounds} from '../src/journey/route.ts'
import {byDoor,atBoat,atBox,pierValid,roomValid} from '../src/journey/story.ts'

const tap={act:true,pressed:true},hold={act:true},back={cancel:true}
function tick(w,n=1,a={},b={}){
 const controls=[{...empty(),...a},{...empty(),...b}]
 for(let k=0;k<n;k++)w.step(controls)
}
function dawn(spawn){
 const w=new World()
 morningStart(w);tick(w,1,tap)
 if(spawn)w.journey.restore(spawn,w.ps)
 return w
}
function bait(w,i){
 assert.equal(w.interaction(w.ps[i]).kind,'worm')
 tick(w,1,i===0?tap:{},i===1?tap:{})
 tick(w)
 assert.equal(w.tackle.state.bait[i],true)
 assert.equal(w.ps[i].f,null)
}
function walk(w,i,...points){
 const p=w.ps[i]
 for(const [x,z]of points){
  for(let n=0;n<240;n++){
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
   if(d<.039)break
   const k=Math.min(1,4*d)/d
   const ctl={x:(dx*CY-dz*SY)*k,z:(dx*SY+dz*CY)*k}
   tick(w,1,i===0?ctl:{},i===1?ctl:{})
  }
  tick(w,12)
  assert.ok(Math.hypot(x-p.x,z-p.z)<.12,'seat '+i+' stalled at '+[p.x,p.z]+' going to '+[x,z])
 }
}
function board(w,i){
 walk(w,i,[2.2,-.82],[3.95,-1.19],[4.68,-.69],[5.74,-.68],[7.45,-.74],[8.9+i*.91,.45])
 assert.ok(atBoat(w.ps[i]))
}
function toDoor(w,i=0){
 walk(w,i,[2.06,1.58],[2.06,-.35],[.36,-3.38],[.24,-4.72])
 assert.ok(byDoor(w.ps[i]))
}
function toBox(w){
 for(const i of [0,1])walk(w,i,[i?.71:-.71,-.91])
 assert.ok(w.ps.every(atBox))
}
function roundTrip(w,id){
 const save=readCheckpoint(JSON.stringify(checkpoint(w)))
 assert.equal(save.spawn,id)
 const copy=new World()
 resume(copy,save)
 assert.equal(copy.journey.waiting,null)
 assert.equal(copy.stock,w.stock)
 assert.ok(copy.ps.every(p=>!p.f&&!p.river))
 assert.deepEqual(checkpoint(copy),save)
 return copy
}

test('Walk from dawn, board in both orders and cancel. Shared presses cannot skip the other seat',()=>{
 for(const i of [0,1]){
  const w=dawn(),j=w.journey
  board(w,i)
  tick(w,1,i?{}:tap,i?tap:{})
  assert.equal(j.waiting,i)
  tick(w,8,back)
  assert.equal(j.waiting,null)
  board(w,1-i)
  tick(w,1,tap,tap)
  assert.equal(j.stage,'bank')
  assert.equal(j.waiting,0)
  w.pause()
  assert.equal(j.request,null)
  tick(w,1,i?{}:tap,i?tap:{})
  tick(w,1,i?tap:{},i?{}:tap)
  assert.equal(j.stage,'ride')
  tick(w,192,hold)
  const saved=roundTrip(w,'launch')
  assert.equal(saved.journey.boat.s,0)
  tick(w,3400)
  assert.equal(j.stage,'pier')
  assert.equal(j.request,null)
  assert.ok(w.ps.every(p=>pierValid(p.x,p.z,shore(p.x))))
  assert.notEqual(w.ps[0].z,w.ps[1].z)
  assert.equal(roundTrip(w,'dock').journey.stage,'pier')
 }
})

test('One paddler on either side, drifting, opposing sticks and guide mode all reach the landing',()=>{
 const sides=new Set()
 for(const [x,y,help] of [[-1,0],[0,1],[0,0],[1,-1],[1,1,true],[-1,-1,true]]){
  const b=new Voyage()
  let landed=false
  for(let i=0;i<4200;i++){
   if(help&&b.s>110)b.assist=true
   const before=b.x
   const steer=b.water&&!help?0:1
   landed=b.advance([{...empty(),x:x*steer,act:x!==0},{...empty(),x:y*steer}])
   const {min,max}=bounds(b.s,b.side)
   assert.ok(b.x>=min-1e-5&&b.x<=max+1e-5)
   assert.ok(Math.abs(b.x-before)<.26,'sideways jump at '+b.s)
   if(island(b.s)>.01)assert.ok(Math.abs(b.x-center(b.s))>island(b.s))
   for(const rock of rocks)assert.ok(Math.hypot(b.x-rock.x,(b.s-rock.s)/1.14)>rock.r+1)
   if(landed)break
  }
  assert.ok(landed&&b.distance<1.64)
  assert.ok(b.bumps>0)
  sides.add(b.side)
 }
 assert.deepEqual(sides,new Set([-1,1]))
})

test('A first cast can pick up the fob without the clue and without spending or awarding fish',()=>{
 const w=dawn('dock')
 bait(w,0)
 tick(w,1,tap);tick(w,35,hold);tick(w,80)
 assert.equal(w.journey.hooked,0)
 tick(w,330,hold)
 assert.equal(w.journey.key,false)
 tick(w,1,tap)
 assert.ok(w.journey.key)
 assert.equal(w.ps[0].f,null)
 assert.equal(w.ps[0].caught,1)
 assert.equal(w.stock,0)
 assert.equal(roundTrip(w,'key').journey.key,true)
 tick(w,1,tap)
 assert.equal(w.ps[0].f.phase,'aim')
})

test('Door first, two long casts, pickup fallback and an independent net route',()=>{
 const w=dawn('dock'),j=w.journey
 toDoor(w,1);tick(w,1,{},tap)
 assert.ok(j.clue&&!j.key)
 bait(w,0)
 assert.equal(j.request,null)
 for(let i=0;i<2;i++){
  tick(w,1,tap);tick(w,90,hold);tick(w,78)
  assert.equal(w.ps[0].f.phase,'drift')
  tick(w,1,back)
 }
 assert.equal(j.action(w.ps[0]),'lift')
 tick(w,1,tap)
 assert.ok(j.key)
 assert.equal(w.ps[0].f,null)
 const other=dawn('dock')
 tick(other,1,{net:true})
 assert.ok(other.journey.key&&!other.journey.clue)
})

test('The two-player joke waits for the dock. The key, room, ending and dock remain replayable',()=>{
 const w=dawn('dock'),j=w.journey
 tick(w,685)
 assert.match(j.line,/Be right there, darling!/)
 tick(w,1,{net:true})
 for(let i=0;i<2;i++){
  toDoor(w)
  tick(w,1,tap)
  tick(w,1,{},back)
  assert.equal(j.request,null)
  tick(w,1,tap);tick(w,1,{},tap)
  assert.equal(j.stage,'room')
  assert.ok(w.ps.every(p=>roomValid(p.x,p.z)))
  assert.equal(roundTrip(w,'inside').journey.stage,'room')
  walk(w,0,[-1.81,-.19])
  assert.equal(j.action(w.ps[0]),'read')
  tick(w,1,tap)
  assert.match(j.line,/map/)
  toBox(w)
  tick(w,1,tap,tap);tick(w,150,hold,hold)
  assert.equal(j.stage,'room')
  tick(w,1,{},back)
  assert.equal(j.waiting,null)
  tick(w,1,{},tap);tick(w,1,tap)
  assert.equal(j.stage,'gift')
  tick(w,1,tap);tick(w,7200,hold,hold)
  assert.equal(j.stage,'gift')
  assert.equal(roundTrip(w,'inside').journey.stage,'room')
  tick(w,1,{},tap)
  assert.equal(j.stage,'pier')
  assert.ok(j.key&&w.ps.every(p=>!p.f))
 }
 bait(w,0)
 tick(w,1,tap)
 assert.equal(w.ps[0].f.phase,'aim')
})

test('Using the landing net to help an angler takes priority over a nearby float',()=>{
 const w=dawn('dock')
 bait(w,1)
 tick(w,1,{},tap);tick(w,21,{},hold);tick(w,280)
 assert.equal(w.ps[1].f.phase,'bite')
 tick(w,1,{},tap);tick(w,3,{net:true})
 assert.ok(w.ps[0].help)
 assert.ok(!w.journey.key)
})

test('The room exit supports a decline and a second invitation, with no rod input leaking through',()=>{
 const w=dawn('inside')
 walk(w,0,[0,2.01])
 assert.equal(w.interaction(w.ps[0]).kind,'leave')
 tick(w,1,tap)
 tick(w,1,back,tap)
 assert.equal(w.journey.request,null)
 assert.equal(w.journey.stage,'room')
 tick(w,1,tap);tick(w,1,{},tap)
 assert.equal(w.journey.stage,'pier')
 assert.ok(w.ps.every(p=>!p.f))
})

test('An assisted approach can be cancelled. Free fishing and a new trip clear travel state',()=>{
 const w=dawn('launch')
 w.journey.boat.assist=true
 tick(w,1,{},back)
 assert.equal(w.journey.boat.assist,false)
 const earlier=w.journey.boat
 w.startTrip()
 assert.notEqual(w.journey.boat,earlier)
 assert.equal(w.journey.stage,'bank')
 assert.equal(checkpoint(w),null)
})
