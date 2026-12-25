// Where a small cat can walk, sit and sleep. Landmarks come straight from the simulation.
import {boulders,chairs,CY,DOCK,FIRE,forest,shore,SY,tents,traySpot,woodPiles} from '../sim.ts'

export type Spot = Readonly<{x:number, z:number}>
export const apart = (a:Spot, b:Spot)=>Math.hypot(a.x-b.x,a.z-b.z)
export const fire:Spot = {x:FIRE[0],z:FIRE[1]}

// The pine nearest the tents. Its trunk and low boughs make a good hiding place.
export const hideout = {
  behind:{x:4.52,z:-3.98}, peek:{x:3.66,z:-3.48}, out:{x:3.34,z:-3.20}, heading:-1.04
}
// Warm places beside the chairs, best first. The last two are for when someone is standing on the others.
export const nooks = [{x:-3.35,z:-1.55},{x:-1.12,z:-2.76},{x:-4.0,z:-1.65},{x:-.86,z:-3.2}]
// Quiet corners with something to look at.
export const haunts = [
  {x:2.86,z:-3.02,to:{x:0,z:-1.4}},   // by the boulder, all of camp in view
  {x:1.62,z:-2.42,to:{x:-1.2,z:-1.2}}, // on the grass between the tents and the wood
  {x:3.62,z:-2.16,to:{x:1.4,z:.6}},
  {x:4.66,z:-.62,to:{x:4.19,z:2.16}},  // over the raft
  {x:5.00,z:-1.66,to:{x:2,z:1}},
  {x:3.72,z:.08,to:{x:4.4,z:3}},       // the bank beside the dock
  {x:.60,z:.34,to:{x:-.6,z:4}},
  {x:-5.16,z:-.32,to:{x:-6.4,z:4}},    // the boulder upstream, facing the rapids
  {...nooks[0],to:fire}, {...nooks[1],to:fire}
]

// What to stay out of. Round things, then boxes with a turn and half a width and depth, guy lines and legs included.
const discs = [[...FIRE,.9],...forest.map(([x,z,s])=>[x,z,.18*s+.06]),...boulders.map(([x,z,s])=>[x,z,s])]
const boxes = [
  ...tents.map(([x,z,a])=>[x,z,a,1.4,1.33]),...woodPiles.map(([x,z,a])=>[x,z,a,.61,.4]),
  ...chairs.map(([x,z,a])=>[x,z,a,.36,.42]),[...traySpot,.36,.65,.33]
]
// The ways people walk between the spawn, the jobs and the water.
const start = [.28,-.68], lanes = [
  [-.4,-.25,...start],[...start,1.15,-.83],[...start,-4.68,-.68],[-4.68,-.68,-4.68,-2.47],[...start,.28,-2.86],
  [...start,-.92,-1.76],[1.15,-.83,2.2,-1.3],[1.15,-.83,2.06,-.1],[2.06,-.1,2.06,4]
]
export function offLane(x:number, z:number){
  return Math.min(...lanes.map(([ax,az,bx,bz])=>{
    const dx = bx-ax, dz = bz-az, k = Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
    return Math.hypot(x-ax-dx*k,z-az-dz*k)
  }))
}

// Metres of clear dry ground around a point. Negative means inside something, or wet.
export function room(x:number, z:number){
  const slope = (shore(x+.05)-shore(x-.05))/.1
  let r = Math.min((shore(x)-.19-z)/Math.hypot(1,slope),7.2-Math.abs(x),z+6.4)
  for(const [a,b,q] of discs)r = Math.min(r,Math.hypot(x-a,z-b)-q)
  for(const [a,b,turn,wide,deep] of boxes){
    const c = Math.cos(turn), s = Math.sin(turn), dx = x-a, dz = z-b
    const u = Math.abs(dx*c-dz*s)-wide, v = Math.abs(dx*s+dz*c)-deep
    r = Math.min(r,Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(0,Math.max(u,v)))
  }
  // The dock belongs to the anglers.
  const plank = Math.abs(x-DOCK)-1.16
  return Math.min(r,z>-.1?plank:Math.hypot(Math.max(plank,0),z+.1))
}

const cell = .2, west = -7.2, north = -6.4, cols = 73, rows = 38
const grid = Float32Array.from({length:cols*rows},(_,i)=>room(west+i%cols*cell,north+Math.floor(i/cols)*cell))
const nodes = Array.from(grid,(_,i):Spot=>({x:west+i%cols*cell,z:north+Math.floor(i/cols)*cell}))
const aside = grid.map((_,i)=>offLane(nodes[i].x,nodes[i].z))
// Clearance between grid points. Close enough for planning, and cheap.
function about(x:number, z:number){
  const u = (x-west)/cell, v = (z-north)/cell, i = Math.floor(u), j = Math.floor(v), k = i+j*cols
  if(i<0||j<0||i>cols-2||j>rows-2)return -1
  return (grid[k]*(i+1-u)+grid[k+1]*(u-i))*(j+1-v)+(grid[k+cols]*(i+1-u)+grid[k+cols+1]*(u-i))*(v-j)
}
export const tight = .17, roomy = .27

// The closest open cell, on this side of any wall.
function nearest(p:Spot){
  let best = 0, close = Infinity
  for(let i=0;i<grid.length;i++)if(grid[i]>=tight){
    const q = nodes[i], d = apart(q,p)
    if(d>=close)continue
    const far = d+(d>.12&&about((p.x+q.x)/2,(p.z+q.z)/2)<.08?1:0)
    if(far<close){close = far; best = i}
  }
  return best
}
// Pockets that no cat can walk out of count as walls. The gap behind the fire is one.
{
  const seen = new Set([nearest(nooks[0])])
  for(const i of seen)for(const j of [i-1,i+1,i-cols,i+cols])if(grid[j]>=tight&&Math.abs(j%cols-i%cols)<2)seen.add(j)
  grid.forEach((q,i)=>{if(q>=tight&&!seen.has(i))grid[i] = -1})
}
// A straight walk, not through anyone. Walking away from someone close is fine.
function clear(a:Spot, b:Spot, people:readonly Spot[]){
  const dx = b.x-a.x, dz = b.z-a.z, n = Math.ceil(Math.hypot(dx,dz)/.09), berth = people.map(q=>Math.min(.8,apart(a,q)-.01))
  for(let i=1;i<=n;i++){
    const x = a.x+dx*i/n, z = a.z+dz*i/n
    if(about(x,z)<tight-.02)return false
    for(let k=0;k<people.length;k++)if(Math.hypot(people[k].x-x,people[k].z-z)<berth[k])return false
  }
  return true
}

// A* over the dry ground with a small heap. It prefers open grass and gives people a wide berth.
const cost = new Float64Array(grid.length), back = new Int32Array(grid.length), shut = new Uint8Array(grid.length)
const ranks:number[] = [], cells:number[] = []
function push(i:number, rank:number){
  let n = ranks.length
  ranks.push(rank); cells.push(i)
  for(let up=n-1>>1;n&&ranks[up]>rank;up=n-1>>1){ranks[n] = ranks[up]; cells[n] = cells[up]; n = up}
  ranks[n] = rank; cells[n] = i
}
function pop(){
  const top = cells[0], rank = ranks.pop()!, i = cells.pop()!, size = ranks.length
  let n = 0
  for(let k=1;k<size;k=n*2+1){
    if(k+1<size&&ranks[k+1]<ranks[k])k++
    if(ranks[k]>=rank)break
    ranks[n] = ranks[k]; cells[n] = cells[k]; n = k
  }
  if(size){ranks[n] = rank; cells[n] = i}
  return top
}
export function path(from:Spot, to:Spot, people:readonly Spot[]):Spot[]{
  if(clear(from,to,people))return [to]
  const a = nearest(from), b = nearest(to), end = nodes[b]
  cost.fill(Infinity); back.fill(-1); shut.fill(0); ranks.length = cells.length = 0
  cost[a] = 0; push(a,0)
  while(ranks.length){
    const i = pop()
    if(i===b)break
    if(shut[i])continue
    shut[i] = 1
    const x = i%cols, y = Math.floor(i/cols)
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const u = x+dx, v = y+dy, j = u+v*cols
      if(!dx&&!dy||u<0||v<0||u>=cols||v>=rows||grid[j]<tight||shut[j])continue
      const p = nodes[j]
      let toll = 1+Math.max(0,.45-grid[j])*2.5
      for(const q of people)toll += Math.max(0,1.15-apart(p,q))*14
      const c = cost[i]+Math.hypot(dx,dy)*cell*toll
      if(c<cost[j]){cost[j] = c; back[j] = i; push(j,c+apart(p,end))}
    }
  }
  const steps:Spot[] = [to]
  for(let i=back[b];i>=0;i=back[i])steps.unshift(nodes[i])
  // Pull the string tight.
  const out:Spot[] = []
  for(let here=from,i=0;i<steps.length;){
    let far = i
    while(far+1<steps.length&&clear(here,steps[far+1],people))far++
    out.push(here = steps[far]); i = far+1
  }
  return out
}

function best(score:(p:Spot, clearance:number, lane:number)=>number, need=roomy){
  let low = Infinity, spot = nodes[0]
  for(let i=0;i<grid.length;i++)if(grid[i]>=need){
    const s = score(nodes[i],grid[i],aside[i])
    if(s<low){low = s; spot = nodes[i]}
  }
  return spot
}
// How much of a spot someone hides from the camera. A grown-up screens about two metres behind them.
export function screened(p:Spot, people:readonly Spot[]){
  return people.reduce((s,q)=>{
    const dx = q.x-p.x, dz = q.z-p.z, front = SY*dx+CY*dz
    return s+(front>-.1&&front<2.1?Math.max(0,.9-Math.abs(CY*dx-SY*dz)):0)
  },0)
}
// A seat beside an angler. On screen it is next to them, never between the rod and the water.
// `facing` keeps level with them instead, so a look up at their face is not a look away from the camera.
export function seatBeside(angler:Spot, other:Spot, from:Spot, facing=false){
  return best((p,_,lane)=>{
    const dx = p.x-angler.x, dz = p.z-angler.z, side = Math.abs(CY*dx-SY*dz), front = SY*dx+CY*dz
    return Math.abs(Math.hypot(dx,dz)-(facing?1.1:1.4))+Math.max(0,1-side)*2.4+Math.max(0,-front-.2)*.8
      +Math.max(0,facing?front+.15:front-side*.8)*1.6
      +Math.max(0,1.2-apart(p,other))*(facing?1.5:3)+screened(p,[angler,other])*2+Math.max(0,.75-lane)*(facing?.8:4)+apart(p,from)*(facing?.85:.13)
  })
}
// Somewhere close by and off the line that someone is walking. Keep to the side the cat is on, unless it is dead ahead.
export function stepAside(from:Spot, people:readonly Spot[], who:Spot, stride:Spot){
  const pace = Math.hypot(stride.x,stride.z), sx = pace>.5?stride.x/pace:0, sz = pace>.5?stride.z/pace:0
  const off = (p:Spot)=>sz*(p.x-who.x)-sx*(p.z-who.z), here = off(from)
  return best((p,clearance,lane)=>{
    const d = apart(p,from)
    return Math.abs(d-1.4)*.6+people.reduce((s,q)=>s+Math.max(0,1.7-apart(p,q))*2,0)
      +(pace>.5?Math.max(0,1.2-(Math.abs(here)<.3?Math.abs(off(p)):off(p)*Math.sign(here)))*2.4:0)+Math.max(0,.75-lane)*1.2-Math.min(clearance,.6)*.5
  })
}
