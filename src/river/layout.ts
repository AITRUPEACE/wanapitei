// Metres in the local playable set. +z looks across the water, -x is downstream.
// Both layouts keep the same camp anchors so two players can share one set of chores.
export const FIRE=[-2.19,-2.03]
export const tents=[[-3.95,-4.52,.38],[.28,-4.87,-.24]]
export const woodPiles=[[-4.99,-1.57,.23],[1.97,-1.62,-.42]]
export const chairs=[[-3.52,-2.39,1.2],[-1.71,-3.37,-.15]]
export const traySpot=[-3.01,-3.3]
export const arrivals=[[-.40,-.25],[1.15,-.83]] as const
export const safeSpots={
  bank:arrivals,
  hearth:[[-1.1,-1.42],[.52,-2.65]]
} as const
export const campSolids=[
 [...FIRE,.71],...chairs.map(([x,z])=>[x,z,.39]),[...traySpot,.4],
 ...tents.flatMap(([x,z])=>[[x,z-.45,1.04],[x,z+.45,1.04]])]

// A broad granite point, a scoop of still water and a little mooring upstream.
// Earth and water share these exact cross sections, including the gaps between samples.
export const X0=-56, DX=.125, N=768
const profile=[
 [-56,-12],[-45,-23],[-36,-17],[-31,-8],[-27,-3],[-23,.41],[-20,1.4],[-17.2,2.19],
 [-15.1,3.24],[-13.47,3.64],[-12,4.08],[-10.75,4.02],[-9.58,4.4],[-8.6,3.98],
 [-7.85,3.27],[-7.44,1.87],[-6.45,.85],[-5.5,.63],[-4.65,.41],[-3.7,.39],
 [-2.45,.66],[-1.17,.57],[-.57,.73],[-.18,1.45],[.06,3.92],[.46,5.52],
 [1.24,6.18],[1.78,5.79],[2.06,4.25],[2.33,4.17],[2.65,5.11],[3.28,5.26],
 [3.69,4.75],[3.83,3.49],[4.11,2.05],[4.74,.82],[5.43,.44],[6.31,.27],
 [7.38,.62],[8.57,1.45],[9.86,1.76],[11,2.02],[14,1.26],[17,.27],[22,2.38],
 [31,1.42],[40,3.41]
]
const saturate=(t:number)=>Math.max(0,Math.min(1,t))
export const bankSamples=Float32Array.from({length:N+1},(_,i)=>{
 const x=X0+DX*i
 const j=Math.max(1,profile.findIndex(q=>q[0]>=x))
 const [a,h]=profile[j-1],[b,k]=profile[j]
 return h+(k-h)*(x-a)/(b-a)+.061*Math.sin(x*4)+.021*Math.cos(x*11)
})
export function riverEdge(x:number){
 const u=Math.min(N,Math.max(0,(x-X0)/DX)),i=Math.min(N-1,Math.floor(u))
 return bankSamples[i]+(bankSamples[i+1]-bankSamples[i])*(u-i)
}
// The downstream shoulder rises inland. Both bare rock shelves have a low wet toe.
export const onPoint=(x:number,z:number)=>x>-.28&&x<4.61&&z>.46
export const onRidge=(x:number,z:number)=>x< -7.15&&x> -23.5&&z> -4.6
export const mooring={x:9.33,z:3.58,yaw:-.24}
export const bounds={left:-20.6,right:11.65,back:-8.12}
export const farEdge=(x:number)=>25+1.14*Math.sin(x*.34)+.52*Math.cos(x*.18)

// A low diagonal line of stone runs from the downhill shelf to the far waterline.
// The same knots locate each step, its walking surface and its casting exclusion.
export const steps=Array.from({length:15},(_,i)=>{
 const t=i/14
 const x=-9.47+10.82*t+.37*Math.sin(i*1.36)+.49*Math.sin(i*.46),z=3.92+18.75*t
 const height=.19+.087*Math.sin(i*1.7)+.15*t+(i===14?.28:0)
 const r=i===14?1.86:1+.21*Math.cos(i*2)
 return [x,z,r,1.16+.23*Math.sin(i*2.32),height]
})
export const first=steps[0],last=steps[steps.length-1]
export function bridge(z:number){
 const f=saturate((z-first[1])/(last[1]-first[1]))*(steps.length-1)
 const i=Math.min(steps.length-2,Math.floor(f)),a=steps[i],b=steps[i+1],t=f-i
 return {x:a[0]+(b[0]-a[0])*t,y:a[4]+(b[4]-a[4])*t-.034*Math.sin(t*Math.PI)}
}
export function crossing(x:number,z:number){
 return z>=first[1]&&z<=last[1]+.47&&Math.abs(x-bridge(z).x)<(z>last[1]-.34?.83:.39)
}
export function bankHeight(x:number,z:number){
 if(crossing(x,z))return bridge(z).y
 const inland=riverEdge(x)-z
 const lip=saturate(inland/(onPoint(x,z)?4.7:1.46))
 const hill=saturate((-z-4.65)/4)*saturate((Math.abs(x+1.7)-2.6)/4)
 const ridge=saturate((-x-7.3)*.38)*saturate((x+22.3)*.24)
 const slope=saturate((inland-.19)/5.3)
 return .092+.268*lip*(2-lip)+hill*(.39+.12*Math.sin(x*.88))
  +ridge*(1.49*slope*slope+.09*Math.sin(x*1.8)*slope)
}
// x, z, radius at the base, height, bark (0 pine, 1 birch, 2 cedar).
export const trees=[
 [-5.92,.36,.38,8.9,0],[-6.74,-.36,.15,7.4,1],[3.32,.71,.24,9.6,0],[4.17,-.53,.14,8.2,2],
 [-7.36,-3.19,.26,10,2],[-10.07,-4.8,.24,7.3,0],[-8.85,-6.3,.18,8.6,1],[-7.08,-6.67,.23,8,0],
 [4.48,-3.61,.25,10.1,0],[4.95,-4.09,.16,8.2,1],[7.61,-2.63,.28,9.2,2],
 [10.38,-.35,.25,7.7,0],[10.72,-.71,.14,7.4,1],[9.33,-6.6,.22,8.2,2],
 [6.01,-6.83,.2,8.8,0],[2.14,-7.08,.25,9.2,0],[-2.51,-7.78,.29,9.4,0],
 [-5.62,-7.51,.14,7.6,1],[-11.58,-4.66,.23,10,1],[-15.82,-4.27,.21,9,1],[-20.4,-2.74,.25,8.6,0],[6.33,.01,.24,8,2]
]
// Broken granite in the river. Each entry is x, z, horizontal radii, height above water.
export const rib=Array.from({length:14},(_,i)=>[
 -15.6-i*1.1,13.47-.21*i+Math.sin(i*.55)*.61,1.17+.33*Math.sin(i*2.7),.93+.15*Math.cos(i),.42+.16*Math.cos(i*2.2)])
export const shoals=[
 [11.6,18.92,1.06,.87,.32],[10.68,17.32,.89,.8,.46],[9.74,16.5,.73,.57,.32],
 [9.35,15.61,.54,.47,.25],[8.1,14.99,.81,.68,.6],[6.47,13.3,.67,.51,.39],
 [4.56,12.39,.53,.46,.21],[3.85,11.6,.93,.71,.53],[2.7,11.02,.61,.47,.39],
 [1.14,10.5,.51,.36,.28],[-.84,10.1,.69,.42,.29],[-2.37,9.36,.64,.44,.19],
 [-3.32,9.24,.58,.46,.21],[-4.78,8.84,.44,.31,.12],
 [-13.43,8.35,.76,.37,.31],[-14.47,8.75,.54,.51,.18],[-16.64,8.8,1.01,.58,.31],
 ...steps,...rib
]
export const outcrops=[
 [-13.44,-3.71,.53],[-8.66,-4.97,.66],[-6.3,-4.21,.61],
 [-10.6,-6.85,.7],[3.57,-4.84,.63],[8.67,-3.86,.82],[10.4,-4.5,.53],[6.9,-7.36,.6],[5.34,-1.54,.45]
]
export const obstacles=[...campSolids,...trees.map(([x,z,r])=>[x,z,r]),
 ...outcrops.map(([x,z,r])=>[x,z,r])]
export function onBank(x:number,z:number){
 if(crossing(x,z))return true
 if(x<bounds.left||x>bounds.right||z<bounds.back||z>riverEdge(x)-.23)return false
 for(const [a,b,r] of obstacles)if((x-a)**2+(z-b)**2<(r+.243)**2)return false
 return true
}
// The tip of the rod and the first metres of line need a corridor to the pool.
export function openBank(x:number,z:number,dx:number,dz:number){
 for(const [a,b,r] of trees){
  if(b<z||Math.abs(x-a)>3.28)continue
  const t=Math.max(0,Math.min(2.8,(a-x)*dx+(b-z)*dz))
  if((x+dx*t-a)**2+(z+dz*t-b)**2<(r+.117)**2)return false
 }
 if(z>1.1&&x< -5.7)for(const [a,b,u,v]of steps){
  if(Math.abs(x-a)>4.6||Math.abs(z-b)>4.6)continue
  const t=Math.max(0,Math.min(2.8,(a-x)*dx+(b-z)*dz))
  if(((x+dx*t-a)/(u+.09))**2+((z+dz*t-b)/(v+.09))**2<1)return false
 }
 if(Math.abs(x-mooring.x)<4.7){
  const u=(x-mooring.x)/1.28,w=(z-mooring.z)/2.01
  const a=dx/1.28,b=dz/2.01
  const k=Math.max(0,Math.min(2.8,-(a*u+b*w)/(a*a+b*b)))
  if((u+k*a)**2+(w+k*b)**2<1)return false
 }
 return true
}
// The line runs between this tree and the raft. Keep the tethered strip for walking.
export function byMooring(x:number){
 return x>mooring.x-1.92&&x<mooring.x+1.57
}
// Bin the reef by metre so a cast sweep only sees the nearby stones.
const bins=Array.from({length:60},(_,i)=>shoals.filter(([x,,r])=>Math.abs(x-(i-29.5))<r+1.23))
export function inRiver(x:number,z:number,pad=0){
 if(z<riverEdge(x)+.21+pad)return false
 // Bound the yawed hull and its two paddles with room for drift.
 if(((x-mooring.x)/(1.35+pad))**2+((z-mooring.z)/(2.10+pad))**2<1)return false
 if(z>2.1)for(const [a,b,w,d] of bins[Math.floor(x)+30]??shoals){
  if(Math.abs(x-a)>w+.18+pad)continue
  if(((x-a)/(w+.18+pad))**2+((z-b)/(d+.18+pad))**2<1)return false
 }
 return true
}
