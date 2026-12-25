import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,empty,newCast,floatPose,clearWater,landingRange,valid,waterHere,YAW,SP,frameFor,CY,SY,CP} from '../src/sim.ts'
import {MAX_CAST,MIN_CAST,POWER_TICKS,COMMIT_TICKS,MAX_LINE,range,cue,fixedLoop} from '../src/feel.ts'
import {Devices} from '../src/input.ts'

const hold={act:true},tap={act:true,pressed:true}
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b)
function dock(casts=0){
 const w=new World()
 w.ps.forEach((p,i)=>Object.assign(p,{x:1.66+i*.8,z:4.17,casts}))
 return w
}
function step(w,n=1,a={},b={}){
 for(let t=0;t<n;t++)w.step([{...empty(),...a},{...empty(),...b}])
}
function cast(frames,seed=0,stick={}){
 const w=dock(seed),p=w.ps[0]
 step(w,1,tap);step(w,2)
 step(w,1,{...tap,...stick})
 step(w,frames-1,{...hold,...stick})
 const target=floatPose(p)
 step(w)
 assert.equal(p.f.phase,'flight')
 assert.deepEqual(floatPose(p),target)
 return w
}
function hook(w){
 step(w,285)
 assert.equal(w.ps[0].f.phase,'bite')
 step(w,1,tap)
 assert.equal(w.ps[0].f.phase,'reel')
 return w
}
test('holding longer makes a longer cast, caps at full power and never cycles',()=>{
 let last=MIN_CAST
 for(const frames of [1,9,21,40,58,71,72,73,300]){
  const w=cast(frames),p=w.ps[0],f=p.f
  assert.ok(f.cast>=last)
  if(frames<=POWER_TICKS)assert(f.cast>last)
  else close(f.cast,MAX_CAST)
  last=f.cast
  step(w,f.airTicks)
  assert.equal(f.phase,'drift')
  const start=floatPose(p)
  step(w,f.biteTicks)
  const end=floatPose(p)
  assert(Math.hypot(start.x-end.x,start.z-end.z)<.325)
  close(Math.hypot(end.x-p.x,end.z-p.z),last)
 }
})
test('one long press casts from walk, a quick tap leaves the rod out to aim',()=>{
 const w=dock()
 step(w,1,tap,tap);step(w,COMMIT_TICKS-1,hold,hold);step(w,1,hold)
 const [a,b]=w.ps
 assert.equal(a.f.phase,'charge');assert.equal(b.f.phase,'aim')
 step(w,40,hold);const meters=range(a.f)
 step(w,1,{},tap);close(a.f.distance,meters)
 assert.equal(a.f.phase,'flight');assert.equal(b.f.phase,'charge')
 step(w,1,{cancel:true},{cancel:true})
 assert(!a.f&&!b.f);assert.equal(a.casts,1);assert.equal(b.casts,0)
})
test('two thumbsticks aim in screen space, retain neutral headings and release independently',()=>{
 const w=dock(),[a,b]=w.ps
 step(w,1,tap,tap)
 step(w,26,{x:-.48,z:.82},{x:.68,z:.66})
 const angles=[a.dir,b.dir]
 close(a.dir,YAW+Math.atan2(-.48,.82/SP))
 close(b.dir,YAW+Math.atan2(.68,.66/SP))
 step(w,19);assert.deepEqual([a.dir,b.dir],angles)
 step(w,1,tap,tap);step(w,11,hold,hold);step(w,1,{},hold)
 const pos=floatPose(a)
 step(w,14,{x:1,z:.5},{...hold,x:.28,z:.99})
 assert.equal(a.f.phase,'flight');assert.equal(b.f.phase,'charge')
 assert.deepEqual(pos,floatPose(a));assert(b.dir<angles[1])
 step(w);assert(a.f.cast<b.f.cast)
})
test('an old reel press cannot hook a new bite, and reeling cannot automatically keep a catch',()=>{
 const w=cast(44),p=w.ps[0]
 step(w,1,tap);step(w,410,hold);assert.equal(p.f.phase,'bite')
 step(w);step(w,1,tap);step(w,1800,hold)
 assert.equal(p.f.phase,'land');assert.equal(p.caught,1);assert.equal(p.kept,0)
 step(w);step(w,1,{cancel:true});assert(!p.f);assert.equal(p.kept,0)
})
test('pause, controller resume and cancelling a charge cannot fire an unintended shot',()=>{
 const w=dock()
 step(w,1,tap,tap);step(w,59,hold,hold)
 w.pause();step(w,2,hold);step(w,4)
 for(const p of w.ps){assert.equal(p.f.phase,'aim');assert.equal(p.f.power,0);assert.equal(p.casts,0)}
 const d=new Devices(),pad=(act)=>({connected:true,index:2,mapping:'standard',id:'Xbox',buttons:[{pressed:act,value:+act}],axes:[0,0]})
 d.scan([pad(true)]);d.scan([pad(false)]);d.scan([pad(true)])
 d.clear();d.armPlay();d.scan([pad(true)])
 assert(!d.edges[0].act&&!d.edges[0].pressed)
 d.scan([pad(false)]);d.scan([pad(true)])
 assert(d.edges[0].act&&d.edges[0].pressed)
})
test('side pressure changes load, travel and fish fatigue in the same run',()=>{
 const states=[1,0,-1].map(k=>{
  const w=hook(cast(65)),f=w.ps[0].f
  const x=cue(f)*k
  step(w,48,{act:true,x})
  return f
 })
 for(const field of ['distance','stamina','tension','velocity']){
  assert(states[0][field]<states[2][field],field+' responds to steering')
  assert(states[0][field]<=states[1][field])
 }
})
test('lifting recovers line faster, lowering unloads the rod, and an overtight drag pays out line',()=>{
 const up=hook(cast(72)),down=hook(cast(72))
 step(up,22,{act:true,z:-1});step(down,22,{act:true,z:1})
 const a=up.ps[0].f,b=down.ps[0].f
 assert(a.lift>0&&b.lift<0&&a.distance<b.distance&&a.tension>b.tension)
 for(let n=0;n<100&&!a.recovery;n++)step(up,1,hold)
 assert(a.slips===1&&a.recovery>0)
 const before=a.distance
 step(up,28,{z:1})
 assert(a.distance>before+.3&&a.tension<.4)
})
function fight(w,lag,steer,net=false){
 const f=w.ps[0].f,queue=[]
 let tick=0
 while(f.phase!=='land'&&tick++<2400){
  const x=cue(f),ease=!!(f.ease||f.recovery)
  queue.push({x,z:x?0:ease?1:-1,act:!ease})
  const answer=queue.length>lag?queue.shift():hold
  step(w,1,steer?answer:hold,{net})
  assert(f.tension>=0&&f.tension<=1&&f.stamina>=0&&f.stamina<=1)
  assert(f.distance<=MAX_LINE&&f.distance>0)
 }
 assert.equal(f.phase,'land')
 return {tick,slips:f.slips,kind:f.kind,assist:w.ps[1].helped}
}
test('across all four species following cues with a 350 ms delay beats simply holding reel',()=>{
 const kinds=new Set()
 let timed=0,passive=0
 for(let i=0;i<40;i++){
  const frames=1+Math.round(71*((i*13%40)/39))
  const good=fight(hook(cast(frames,i)),21,true),idle=fight(hook(cast(frames,i)),0,false)
  kinds.add(good.kind);assert.equal(good.slips,0)
  timed+=good.tick;passive+=idle.tick
 }
 assert.equal(kinds.size,4);assert(timed<passive*.75)
})
test('a nearby second player with a net brings in the same fish sooner',()=>{
 const assisted=fight(hook(cast(72)),12,true,true),solo=fight(hook(cast(72)),12,true)
 assert.equal(assisted.assist,1);assert(assisted.tick<solo.tick)
})
test('throughout the bank and pier, the arc envelope keeps the float in open water',()=>{
 const p=dock().ps[0]
 let count=0
 for(let x=-10.55;x<=10.6;x+=.118)for(let z=-1.8;z<=4.55;z+=.13){
  Object.assign(p,{x,z})
  if(!valid(x,z)||!waterHere(p))continue
  count++
  const f=newCast(p);assert(f&&f.high>f.low)
  for(let i=0;i<=12;i++){
   const theta=f.low+(f.high-f.low)*i/12
   const dx=Math.sin(theta),dz=Math.cos(theta)
   for(let d=landingRange(p,theta);d<=MAX_LINE;d+=.075){
    if(!clearWater(x+dx*d,z+dz*d))assert.fail(JSON.stringify({x,z,d,theta}))
   }
  }
 }
 assert(count>1300)
})
test('full power casts on opposite headings stay in the shared camera across aspect ratios',()=>{
 const w=dock()
 step(w,1,tap,tap);step(w,96,{x:-1,act:true},{x:1,act:true})
 for(const aspect of [4/3,16/10,16/9,21/9]){
  const box=frameFor(w.ps,aspect)
  for(const p of w.ps){
   const q=floatPose(p)
   for(const [x,z,y] of [[p.x,p.z,2.25],[q.x,q.z,0]]){
    const u=x*CY-z*SY,v=(x*SY+z*CY)*SP-y*CP
    assert(Math.abs(u-box.u)<=box.view*aspect*.44)
    assert(v-box.v<=box.view*.316&&v-box.v>=-box.view*.408)
   }
  }
 }
})
test('30, 60 and 120 Hz presentation give identical casts and fish fights',()=>{
 function trace(rate){
  const w=dock()
  let t=0
  const clock=fixedLoop(()=>{
   t++
   const f=w.ps[0].f
   const hit=f?.phase==='bite'&&f.age===24
   step(w,1,{x:f?.phase==='reel'?cue(f):-.6,z:.64,pressed:t===1||hit,act:t<=62||hit||f?.phase==='reel'&&!f.ease})
  })
  for(let i=0;i<=7*rate;i++)clock(i/rate)
  assert.equal(w.ps[0].f.phase,'reel')
  return w.ps[0].f
 }
 assert.deepEqual(trace(30),trace(60));assert.deepEqual(trace(60),trace(120))
})
