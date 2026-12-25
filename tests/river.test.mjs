import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,ground,valid,waterHere,newCast,landingRange,clearWater,empty,frameFor,WORLD_LIMIT,
  CY,SY,SP,CP} from '../src/sim.ts'
import {MAX_LINE} from '../src/feel.ts'
import {riverPlane} from '../src/river/surface.ts'
import {DX,N,X0,bankSamples,riverEdge,farEdge,steps,first,last,crossing,
  shoals,mooring,safeSpots,trees,FIRE,openBank} from '../src/river/layout.ts'

function evening(){
 const w=new World()
 w.startTrip(false) // v0.5 save compatibility
 w.step([{...empty(),pressed:true},empty()])
 return w
}

test('water vertices, physics and both edges of the fork share the same rock profile',()=>{
 const mesh=riverPlane(),bank=mesh.getAttribute('bank'),pos=mesh.getAttribute('position')
 assert.equal(bank.count,(N+1)*2)
 for(let i=0;i<=N;i++){
  for(const j of [2*i,2*i+1]){
   assert.equal(pos.getX(j),X0+DX*i)
   assert.equal(bank.getX(j),bankSamples[i])
  }
  if(i<N)assert.equal(riverEdge(X0+DX*(i+.5)),(bankSamples[i]+bankSamples[i+1])/2)
 }
 mesh.dispose()
 assert.ok(Math.abs(farEdge(-1)-riverEdge(-1)-25)<2)
 assert.ok(valid(1.1,5.45,true)&&valid(3,4.68,true))
 assert.ok(!valid(2.22,4.8,true)&&!valid(5.5,1.81,true))
 assert.ok(clearWater(5.5,1.81,0,true))
 assert.ok(ground(1.1,5.45,true)<ground(1.1,.75,true))
 assert.ok(ground(-14,-2,true)-ground(-14,3,true)>1.2)
 for(const [x,z] of [FIRE,...trees])assert.ok(!valid(x,z,true))
 for(const [x,z] of [...shoals,[mooring.x,mooring.z]])assert.ok(!clearWater(x,z,0,true))
 assert.ok(valid(2.22,4.36)&&!valid(2.22,4.36,true),'old boards only exist in Free fishing')
})

test('each seat can reach every chore, both tips, the pool, ridge and crossing from either save',()=>{
 const w=evening()
 // Flood fill a fine walking lattice from one spawn. All destinations must be
 // in the same connected component, including each of the other spawns.
 const stride=.12,origin=safeSpots.bank[0],points=[origin],seen=new Set(['0,0'])
 const cells=[[0,0]]
 for(const [i,j] of cells){
  for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
   const id=a+','+b
   if(seen.has(id))continue
   seen.add(id)
   const x=origin[0]+a*stride,z=origin[1]+b*stride
   if(valid(x,z,true)){points.push([x,z]);cells.push([a,b])}
  }
 }
 function reachable(x,z){
  assert.ok(valid(x,z,true)&&points.some(([u,v])=>Math.hypot(x-u,z-v)<stride),'cannot reach '+[x,z])
 }
 for(const [x,z] of [...Object.values(safeSpots).flat(),...steps,[-9.47,3.75]])reachable(x,z)
 for(const p of w.ps){
  const after=(x,z,kind,id)=>{
   reachable(x,z)
   Object.assign(p,{x,z})
   assert.deepEqual(w.interaction(p),id===undefined?{kind}:{kind,id})
  }
  const initial=w.camp
  after(-4.68,-.68,'collect',0)
  after(1.15,-.83,'collect',1)
  w.camp={...initial,wood:[true,true]}
  after(-4.68,-2.47,'pitch',0)
  after(.28,-2.86,'pitch',1)
  after(-.92,-1.76,'ignite')
  for(const [x,z] of [[1.1,5.45],[3,4.68],[5.5,-.04],[-14,3],[-11.81,3.15]])after(x,z,'water')
  w.camp={...w.camp,fireLit:true,tents:[true,true]}
  p.kept=p.caught=1
  after(-.92,-1.76,'cook')
  w.camp={...w.camp,supper:true}
  after(-4.68,-2.47,'rest')
  after(.28,-2.86,'rest')
  w.camp=initial
 }
})

test('two casting preferences clear both banks, shoals, stepping stones, tree trunks and the raft',()=>{
 const w=evening()
 let count=0
 for(let x=-20.58;x<=11.59;x+=.119)for(let z=-1.9;z<=6.24;z+=.117){
  if(!valid(x,z,true))continue
  for(const p of w.ps){
   Object.assign(p,{x,z})
   if(!waterHere(p))continue
   const f=newCast(p)
   assert.ok(f&&f.low<f.high&&f.bearing>=f.low&&f.bearing<=f.high)
   count++
   for(let i=0;i<=15;i++){
    const a=f.low+(f.high-f.low)*i/15,dx=Math.sin(a),dz=Math.cos(a)
    assert.ok(openBank(x,z,dx,dz))
    for(let d=landingRange(p,a);d<MAX_LINE+.068;d+=.068){
     const r=Math.min(d,MAX_LINE)
     if(!clearWater(x+r*dx,z+r*dz,0,true))assert.fail('blocked line '+[p.index,x,z,a,r])
    }
   }
  }
 }
 assert.ok(count>3600,'lost too much fishable shoreline')
})

test('the crossing guides both sticks in both directions and respects the shared camera leash',()=>{
 const w=evening()
 for(const p of w.ps)Object.assign(p,{x:first[0],z:3.71})
 function walk(ticks,a,b){
  for(let i=0;i<ticks;i++){
   w.step([{...empty(),z:a},{...empty(),z:b}])
   const [m,c]=w.ps
   assert.ok(Math.hypot(m.x-c.x,m.z-c.z)<=WORLD_LIMIT+.001)
   const box=frameFor(w.ps,16/9)
   for(const p of w.ps){
    assert.ok(valid(p.x,p.z,true))
    if(crossing(p.x,p.z))assert.equal(w.interaction(p).kind,'stones')
    const u=p.x*CY-p.z*SY,v=(p.x*SY+p.z*CY)*SP-ground(p.x,p.z,true)*CP
    assert.ok(u>=box.minX&&u<=box.maxX&&v<=box.maxZ&&v-1.89*CP>=box.minZ-1e-7)
   }
  }
 }
 walk(260,1,0)
 assert.ok(w.ps[0].z>10&&w.ps[0].z<last[1]-5)
 walk(415,1,1)
 for(const p of w.ps)assert.ok(p.z>=last[1]&&p.z<=last[1]+.47)
 walk(415,-1,-1)
 for(const p of w.ps)assert.ok(p.z<first[1]-.5)
})

test('both campers can walk from spawn to separate tips and land a fish at the same time',()=>{
 const w=evening()
 // Use full stick vectors in screen coordinates. No teleports or prop removal.
 const tips=[[1.1,5.45],[3,4.68]]
 for(let tick=0;tick<175;tick++)w.step(w.ps.map((p,i)=>{
  const dx=tips[i][0]-p.x,dz=tips[i][1]-p.z
  const r=Math.max(.35,Math.hypot(dx,dz))
  return {...empty(),x:(dx*CY-dz*SY)/r,z:(dx*SY+dz*CY)/r}
 }))
 for(const [i,p] of w.ps.entries()){
  assert.ok(Math.hypot(tips[i][0]-p.x,tips[i][1]-p.z)<.06)
  assert.equal(w.interaction(p).kind,'water')
 }
 for(let tick=0;tick<390;tick++)w.step(w.ps.map((_,i)=>({...empty(),pressed:tick===0,act:tick<(i?75:48)})))
 for(const p of w.ps){
  assert.equal(p.f.phase,'bite')
  assert.ok(p.f.bearing<p.f.launchAngle,'drift should go downstream')
 }
 for(let tick=0;tick<2400;tick++){
  w.step(w.ps.map(p=>({...empty(),pressed:tick===0,act:true,x:-p.f.side})))
  for(const p of w.ps){
   if(p.f.phase==='land')continue
   const {bearing:a,distance:d}=p.f
   assert.ok(clearWater(p.x+d*Math.sin(a),p.z+d*Math.cos(a),0,true))
  }
  if(w.ps.every(p=>p.f.phase==='land'))break
 }
 assert.deepEqual(w.ps.map(p=>p.caught),[1,1])
})
