import {FIRE,tents,woodPiles} from './river/layout.ts'
import type {Camp,Seat} from './trip.ts'

export const caches=[[-5.42,-.11],[1.69,2.76],[4.82,-.02],[-8.41,1.93]]
export const stoneNames=['by the big pine ←','on the granite point ↓','by the pool →','on the high ledge ←']
export const allPins=tents.flatMap(([x,z,a])=>[-1,1].map(side=>
 [x+side*1.34*Math.cos(a)+.98*Math.sin(a),z+.98*Math.cos(a)-side*1.34*Math.sin(a)]))
export const targetRocks=6,targetLogs=4
export const countBits=(n:number)=>(n&1)+((n>>1)&1)+((n>>2)&1)+((n>>3)&1)
export const splitLogs=(c:Camp)=>2*(Number(c.wood[0])+Number(c.wood[1]))
export const pinned=(pins:number,id:number)=>((pins>>(2*id))&3)===3
export type CraftState={canvas:number,pins:number,piles:number,ring:number,logs:number}
export type Task='unroll'|'stake'|'stone'|'log'|'grill'
export type CraftAction={kind:Task|'pickup',id:number}|{kind:'findStone'|'findWood'|'findStake'|'roast'}
export type BuildWork={kind:Task,id:number,ticks:number,total:number}
export type Addition={x:number,z:number,at:number,seat:number}
export const duration={unroll:37,stake:44,stone:21,log:28,grill:112}
export const goal=(work:Pick<BuildWork,'kind'|'id'>)=>work.kind==='unroll'?tents[work.id]:work.kind==='stake'?allPins[work.id]:FIRE

// The shared pack is derived from the collection masks. Two players cannot
// spend the same bundle twice, even if they act in the same simulation step.
export class Craft {
 state:CraftState={canvas:0,pins:0,piles:0,ring:0,logs:0}
 arrivals: Array<Addition|undefined>=[]
 lastChange=0
 get gathered(){return countBits(this.state.piles)*2}
 get complete(){return this.state.pins===15&&this.state.logs===targetLogs}
 get started(){const s=this.state;return !!(s.piles||s.canvas)}
 get stock(){return this.gathered-this.state.ring}
 opened(id:number){return !!(this.state.canvas&(1<<id))}
 pinned(id:number){return !!(this.state.pins&(1<<id))}
 collected(id:number){return !!(this.state.piles&(1<<id))}
 nextCache(ps:readonly {x:number,z:number}[]){
  let id=0,best=Infinity
  for(const [i,[x,z]]of caches.entries()){
   if(this.collected(i))continue
   const d=Math.min(...ps.map(p=>Math.hypot(p.x-x,p.z-z)))
   if(d<best){id=i;best=d}
  }
  return id
 }
 nearby(x:number,z:number,c:Camp):CraftAction|{kind:'collect',id:Seat}|null{
  const dist=([a,b]:number[])=>Math.hypot(a-x,b-z)
  let best=Infinity,action:CraftAction|{kind:'collect',id:Seat}|null=null
  const offer=(a:NonNullable<typeof action>,where:number[],reach:number)=>{
   const d=dist(where)
   if(d<reach&&d<best){best=d;action=a}
  }
  if(this.gathered<targetRocks)caches.forEach((point,id)=>{
   if(!this.collected(id))offer({kind:'pickup',id},point,1.16)
  })
  for(const id of [0,1] as const){
   if(!c.wood[id])offer({kind:'collect',id},woodPiles[id],1.28)
   if(!this.opened(id)&&dist(tents[id])-.73<dist(FIRE))offer({kind:'unroll',id},tents[id],2.45)
   if(!this.opened(id)||c.tents[id])continue
   for(const i of [id*2,id*2+1])if(!this.pinned(i))offer({kind:'stake',id:i},allPins[i],1.55)
  }
  return action
 }
 atFire(c:Camp,stock:number):CraftAction|null{
  if(this.state.ring<targetRocks)return this.stock?{kind:'stone',id:0}:{kind:'findStone'}
  if(this.state.logs<targetLogs)return splitLogs(c)>this.state.logs?{kind:'log',id:0}:{kind:'findWood'}
  if(c.supper)return {kind:'roast'}
  if(c.fireLit&&stock>0)return {kind:'grill',id:0}
  return null
 }
}
