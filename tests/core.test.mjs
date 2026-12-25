import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,valid,empty,waterHere,actionHere,frameFor,SP,CP,SY,CY,ground} from '../src/sim.ts'
import {fixedLoop} from '../src/feel.ts'
import {Devices} from '../src/input.ts'
const pad=(index,buttons=[],axes=[0,0])=>({connected:true,index,id:'Xbox Wireless Controller',mapping:'standard',axes,buttons:Array.from({length:16},(_,j)=>({pressed:buttons.includes(j),value:Number(buttons.includes(j))}))})
const c=()=>[empty(),empty()]
function run(w,frames,a={},b={}){for(let i=0;i<frames;i++)w.step([{...empty(),...a},{...empty(),...b}])}
function dock(){
 const w=new World()
 Object.assign(w.ps[0],{x:1.73,z:4.2});Object.assign(w.ps[1],{x:2.42,z:4.2})
 for(const p of w.ps)assert(valid(p.x,p.z)&&waterHere(p))
 return w
}
test('first A owns Mish even if the other controller has a lower index and identical ID',()=>{
 const d=new Devices()
 d.scan([pad(0),null,pad(2,[0])]);d.scan([pad(0,[0]),null,pad(2)])
 assert.deepEqual(d.slots,[2,0])
 d.scan([pad(0,[],[-1,0]),null,pad(2,[],[1,0])])
 assert.equal(d.edges[0].x,1);assert.equal(d.edges[1].x,-1)
 assert.deepEqual(d.sticks,[true,true])
 const stopped=d.scan([pad(0)])
 assert.equal(stopped.lost,0);assert.deepEqual(d.slots,[null,0])
 d.scan([pad(0),pad(1,[0])]);assert.deepEqual(d.slots,[1,0])
 d.swap();assert.deepEqual(d.slots,[0,1])
})
test('pad held from join cannot hook. A down and up between steps is consumed once',()=>{
 const d=new Devices()
 d.scan([pad(1,[0])]);d.scan([pad(1,[0])]);assert(!d.edges[0].pressed)
 d.scan([pad(1)]);d.scan([pad(1,[0])]);d.scan([pad(1)])
 assert(d.edges[0].pressed);d.consume();assert(!d.edges[0].pressed)
 d.scan([pad(1,[],[.12,.12])]);assert.equal(Math.hypot(d.edges[0].x,d.edges[0].z),0)
})
test('a pad and the second keyboard lane both work at once',()=>{
 const d=new Devices();d.scan([pad(0,[0])]);d.held.add('KeyS');d.scan([pad(0,[],[0,-1])]);assert.equal(d.edges[1].z,1);assert.equal(d.edges[0].z,-1)
})
test('two starting positions work, walk down the pier, then back',()=>{
 const w=new World();assert(w.ps.every(p=>valid(p.x,p.z)));assert(waterHere(w.ps[0]))
 run(w,115,{},{z:1});assert(w.ps[1].z>3.7);assert(waterHere(w.ps[1]))
 run(w,130,{},{z:-1});assert(w.ps[1].z<0)
})
test('both anglers can fish at once. Hook edges are independent and release keeps counts correct',()=>{
 const w=dock()
 const tap={act:true,pressed:true}
 run(w,1,tap,tap);run(w,54);run(w,1,tap,tap);run(w,265)
 assert(w.ps.every(p=>p.f.phase==='bite'))
 run(w,1,tap);run(w,25,{act:true});assert.equal(w.ps[1].f.phase,'bite')
 run(w,1,{act:true},tap);run(w,1520,{act:true},{act:true})
 assert(w.ps.every(p=>p.f.phase==='land'&&p.caught===1))
 run(w,1,tap,{cancel:true});assert.deepEqual(w.ps.map(p=>p.kept),[1,0])
 run(w,2);assert(w.ps.every(p=>p.f===null))
})
test('either player can assist, release a catch and cast again',()=>{
 for(const i of [0,1]){
  const w=dock(),pair=c();pair[i].pressed=true
  w.step(pair);w.step(pair);run(w,305);w.step(pair)
  pair[i].pressed=false;pair[i].act=true;pair[1-i].net=true
  for(let k=0;k<1750;k++)w.step(pair)
  assert.equal(w.ps[1-i].helped,1);assert.equal(w.ps[i].caught,1)
  pair[i].cancel=true;w.step(pair);assert.equal(w.ps[i].kept,0)
 }
})
test('cancel works from a bite with no catch and no forced stop for partner',()=>{
 const w=dock();run(w,2,{pressed:true});run(w,255,{}, {z:-1})
 assert.equal(w.ps[0].f.phase,'bite');assert(w.ps[1].z<1)
 run(w,1,{cancel:true});assert(!w.ps[0].f);assert.equal(w.ps[0].caught,0)
})
test('kept fish cooks once, and the fire cannot trigger a cast',()=>{
 const w=new World(); Object.assign(w.ps[0],{x:-1.08,z:-.85,kept:1})
 assert(valid(w.ps[0].x,w.ps[0].z));assert.equal(actionHere(w.ps[0]),'fire')
 run(w,3,{pressed:true});assert.equal(w.cooked,1);assert.equal(w.ps[0].f,null)
})
test('camera expands, tether permits return, both stay on safe ground',()=>{
 const w=new World();const start=frameFor(w.ps,16/9)
 run(w,230,{x:-1},{x:1})
 assert(frameFor(w.ps,16/9).view>start.view)
 assert(w.ps.every(p=>valid(p.x,p.z)))
 const d=()=>Math.hypot(w.ps[0].x-w.ps[1].x,w.ps[0].z-w.ps[1].z)
 assert(d()<11.52);const before=d();run(w,35,{x:1},{x:-1});assert(d()<before)
})
test('swept routes and varying frame rates agree within the fixed clock',()=>{
 function trace(rate){
  const w=new World();let k=0
  const step=fixedLoop(()=>{k++;run(w,1,{x:Math.sin(k/77),z:Math.cos(k/67),run:true},{x:Math.cos(k/56),z:Math.sin(k/59),run:true})
    assert(w.ps.every(p=>valid(p.x,p.z)))
    assert(Math.hypot(w.ps[0].x-w.ps[1].x,w.ps[0].z-w.ps[1].z)<11.51)
    const cam=frameFor(w.ps,16/9)
    assert(cam.view>=(cam.maxX-cam.minX)/(16/9))
  })
  for(let i=0;i<=30*rate;i++)step(i/rate)
  return w.ps
 }
 assert.deepEqual(trace(30),trace(60));assert.deepEqual(trace(60),trace(120))
})
