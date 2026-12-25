// Where a small cat can walk, sit and sleep. Landmarks and the lie of the land come straight from the river layout.
import {arrivals,bankHeight,bankSamples,chairs,DX,FIRE,outcrops,riverEdge,tents,traySpot,trees,woodPiles,X0} from '../river/layout.ts'
import {CP,CY,SP,SY} from '../sim.ts'

export type Spot = Readonly<{x:number, z:number}>
export const apart = (a:Spot, b:Spot)=>Math.hypot(a.x-b.x,a.z-b.z)
export const fire:Spot = {x:FIRE[0],z:FIRE[1]}
const clamp = (n:number)=>Math.max(0,Math.min(1,n))
// From a point to the nearest bit of a straight line.
function beside(x:number, z:number, ax:number, az:number, bx:number, bz:number){
  const dx = bx-ax, dz = bz-az, k = clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))
  return Math.hypot(x-ax-dx*k,z-az-dz*k)
}

// The old pine at the edge of the clearing. Its trunk is just wide enough to hide a cat that faces the camera.
export const hideout = {
  behind:{x:4.36,z:-4.22}, peek:{x:3.88,z:-4.05}, out:{x:3.95,z:-2.95}, heading:-.05
}
// Warm places beside the chairs, best first. The last two are for when someone is standing on the others.
export const nooks = [{x:-3.35,z:-1.55},{x:-1.12,z:-2.76},{x:-4.0,z:-1.65},{x:-.86,z:-3.2}]
// Quiet corners with something to look at.
export const haunts = [
  {x:2.5,z:-3.6,to:{x:0,z:-1.4}},     // between the tall trunks, all of camp in view
  {x:1.35,z:-2.8,to:{x:-1.2,z:-1.2}}, // on the grass between the tent and the wood
  {x:6.2,z:-2.9,to:{x:2,z:-1}},       // the far side of the pines
  {x:-5.9,z:-2.8,to:{x:-3,z:-2}},     // behind the other wood pile
  {x:-2.45,z:-.02,to:{x:-2.2,z:4}},   // where the bank meets the quiet pool
  {x:-7.5,z:.4,to:{x:-5,z:4}},        // past the big pine, facing the point
  {x:1.75,z:.1,to:{x:.4,z:4}},        // the top of the point
  {x:.55,z:1.9,to:{x:-2.5,z:4}},      // its left edge, over the pool
  {x:3,z:2.6,to:{x:9.3,z:3.6}},       // its right edge, facing the raft
  {x:-9.9,z:2.6,to:{x:-12,z:7}},      // the shelf above the rapids
  {...nooks[0],to:fire}, {...nooks[1],to:fire}
]

// What to stay out of. Round things, then boxes with a turn and half a width and depth, guy lines and legs included.
const discs = [
  [...FIRE,.9],...trees.map(([x,z,r])=>[x,z,r*1.2+.07]),...outcrops,
  // Broken steps on either side, where the point leaves the bank.
  [-.12,.62,.2],[4.25,.6,.3]
]
const boxes = [
  ...tents.map(([x,z,a])=>[x,z,a,1.4,1.44]),...woodPiles.map(([x,z,a])=>[x,z,a,.61,.4]),
  ...chairs.map(([x,z,a])=>[x,z,a,.36,.42]),[...traySpot,.36,.65,.33],
  [-12.22,-3.57,-1.3,1.8,.22] // a fallen birch
].map(([x,z,turn,...half])=>[x,z,Math.cos(turn),Math.sin(turn),...half])
// The ways people walk between the spawn, the jobs, both tips of the point, the stepping stones and the raft.
const start = [.28,-.68], lanes = [
  ...arrivals.map(p=>[...p,...start]),[...start,-4.68,-.68],[-4.68,-.68,-4.68,-2.47],[...start,.28,-2.86],
  [...start,-.92,-1.76],[1.15,-.83,2.2,-1.3],[...start,1.2,.8],[1.2,.8,1.2,5.3],[1.2,.8,2.3,2.9],[2.3,2.9,3,4.6],
  [-4.68,-.68,-6.7,-1.7],[-6.7,-1.7,-8.3,.4],[-8.3,.4,-9.47,3.9],[1.15,-.83,4.6,-2.3],[4.6,-2.3,6.7,-1.2],[6.7,-1.2,8.3,.9]
]
export function offLane(x:number, z:number){
  return Math.min(...lanes.map(([ax,az,bx,bz])=>beside(x,z,ax,az,bx,bz)))
}

// Metres to the waterline, up to one. Negative in the river. These are the samples that draw the bank.
function dry(x:number, z:number){
  let near = 1
  for(let i=Math.floor((x-1-X0)/DX),n=0;n<17;n++,i++){
    near = Math.min(near,beside(x,z,X0+DX*i,bankSamples[i],X0+DX*(i+1),bankSamples[i+1]))
  }
  return z<riverEdge(x)?near:-near
}
// Metres of clear dry ground around a point. Negative means inside something, or wet.
export function room(x:number, z:number){
  if(z>riverEdge(x)+.4)return -1
  let r = Math.min(dry(x,z)-.3,x+19.8,11-x,z+6.2)
  for(const [a,b,q] of discs)r = Math.min(r,Math.hypot(x-a,z-b)-q)
  for(const [a,b,c,s,wide,deep] of boxes){
    const dx = x-a, dz = z-b
    const u = Math.abs(dx*c-dz*s)-wide, v = Math.abs(dx*s+dz*c)-deep
    r = Math.min(r,Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(0,Math.max(u,v)))
  }
  return r
}

// How much the scenery hides a cat from the shared camera. Trunks screen a long strip behind them.
// Then the maple that leans over the pool, and the young growth on both sides of the first view.
const leaves = [[4.1,1.75,2,2],[2.7,-.1,.75,1.3],[-5.3,-1.75,.75,1.1]]
export function hidden(x:number, z:number){
  const side = CY*x-SY*z, near = SY*x+CY*z
  let h = 0
  for(const [a,b,r,tall] of trees){
    const back = SY*a+CY*b-near
    if(back>0&&back<tall*CP/SP)h = Math.max(h,clamp((r*.8+.24-Math.abs(CY*a-SY*b-side))/.2))
  }
  for(const [a,b,wide,deep] of leaves)h = Math.max(h,clamp(2.4*(1.15-Math.hypot((side-a)/wide,(near-b)/deep))))
  return h
}

const cell = .2, west = -19.6, north = -6.2, cols = 153, rows = 61
const nodes = Array.from({length:cols*rows},(_,i):Spot=>({x:west+i%cols*cell,z:north+Math.floor(i/cols)*cell}))
export const tight = .17, roomy = .27
const grid = Float32Array.from(nodes,p=>room(p.x,p.z))
const survey = (f:(x:number, z:number)=>number)=>Float32Array.from(nodes,(p,i)=>grid[i]<tight?0:f(p.x,p.z))
const aside = survey(offLane), veil = survey(hidden)
const steep = survey((x,z)=>Math.hypot(bankHeight(x+.1,z)-bankHeight(x-.1,z),bankHeight(x,z+.1)-bankHeight(x,z-.1))/.2)
// Clearance between grid points. Close enough for planning, and cheap.
function about(x:number, z:number){
  const u = (x-west)/cell, v = (z-north)/cell, i = Math.floor(u), j = Math.floor(v), k = i+j*cols
  if(i<0||j<0||i>cols-2||j>rows-2)return -1
  return (grid[k]*(i+1-u)+grid[k+1]*(u-i))*(j+1-v)+(grid[k+cols]*(i+1-u)+grid[k+cols+1]*(u-i))*(v-j)
}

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

// A* over the dry ground with a small heap. It prefers open grass and squeezes past people only if there is no other way.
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
      let toll = 1+Math.max(0,.45-grid[j])*2.5+steep[j]
      for(const q of people){const d = apart(p,q);toll += Math.max(0,1.15-d)*14+(d<.55?60:0)}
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

// Does a walk lead past someone's boots? Walking away from them is fine.
export function barred(from:Spot, legs:readonly Spot[], people:readonly Spot[]){
  return people.some(p=>{
    const berth = Math.min(.5,apart(p,from)-.03)
    return legs.some((b,i)=>{const a = legs[i-1]??from;return beside(p.x,p.z,a.x,a.z,b.x,b.z)<berth})
  })
}

// The cheapest open spot within reach. If there is none, look further.
function best(from:Spot, reach:number, score:(p:Spot, i:number)=>number):Spot{
  let low = Infinity, spot:Spot|null = null
  const i0 = Math.max(0,Math.floor((from.x-reach-west)/cell)), i1 = Math.min(cols-1,Math.ceil((from.x+reach-west)/cell))
  const j0 = Math.max(0,Math.floor((from.z-reach-north)/cell)), j1 = Math.min(rows-1,Math.ceil((from.z+reach-north)/cell))
  for(let j=j0;j<=j1;j++)for(let k=i0+j*cols;k<=i1+j*cols;k++)if(grid[k]>=roomy){
    const s = score(nodes[k],k)
    if(s<low){low = s; spot = nodes[k]}
  }
  return spot??best(from,reach*2,score)
}
// How much of a spot someone hides from the camera. A grown-up and a name tag cover three metres behind them.
export function screened(p:Spot, people:readonly Spot[]){
  return people.reduce((s,q)=>{
    const dx = q.x-p.x, dz = q.z-p.z, front = SY*dx+CY*dz
    return s+(front>-.1&&front<3?Math.max(0,.9-Math.abs(CY*dx-SY*dz)):0)
  },0)
}
// A seat beside an angler. On screen it is next to them, never between the rod and the water.
// `facing` keeps level with them instead, so a look up at their face is not a look away from the camera.
export function seatBeside(angler:Spot, other:Spot, from:Spot, facing=false){
  return best(angler,2.6,(p,i)=>{
    const lane = aside[i], dx = p.x-angler.x, dz = p.z-angler.z, side = Math.abs(CY*dx-SY*dz), front = SY*dx+CY*dz
    return Math.abs(Math.hypot(dx,dz)-(facing?1.1:1.4))+Math.max(0,1-side)*2.4+Math.max(0,-front-.2)*.8
      +Math.max(0,facing?front+.15:front-side*.8)*1.6
      +Math.max(0,1.2-apart(p,other))*(facing?1.5:3)+screened(p,[angler,other])*2+veil[i]*4+steep[i]*2+Math.max(0,.75-lane)*(facing?.8:4)+apart(p,from)*(facing?.85:.13)
  })
}
// Somewhere close by and off the line that someone is walking. Keep to the side the cat is on, unless it is dead ahead.
export function stepAside(from:Spot, people:readonly Spot[], who:Spot, stride:Spot){
  const pace = Math.hypot(stride.x,stride.z), sx = pace>.5?stride.x/pace:0, sz = pace>.5?stride.z/pace:0
  const off = (p:Spot)=>sz*(p.x-who.x)-sx*(p.z-who.z), here = off(from)
  return best(from,3,(p,i)=>{
    const d = apart(p,from)
    return Math.abs(d-1.4)*.6+people.reduce((s,q)=>s+Math.max(0,1.7-apart(p,q))*2,0)
      +(pace>.5?Math.max(0,1.2-(Math.abs(here)<.06?Math.abs(off(p)):off(p)*Math.sign(here)))*2.4:0)+Math.max(0,.75-aside[i])*1.2+veil[i]-Math.min(grid[i],.6)*.5
  })
}
