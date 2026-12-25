import {type Controls,empty} from './sim.ts'
export type Pad={index:number,id:string,mapping:string,axes:readonly number[],buttons:readonly {pressed:boolean,value:number}[],connected:boolean}
export const deviceKeys=[
 ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyX','KeyZ','KeyC','Slash'],
 ['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyR','ShiftLeft']
]
export class Devices {
 slots:(number|null)[]=[null,null]
 held=new Set<string>()
 tapped=new Set<string>()
 states=new Map<number,boolean[]>()
 axes=[{x:0,y:0},{x:0,y:0}]
 ready=[false,false]
 sticks=[false,false]
 names=['','']
 // Ignore the A used to join or resume until it returns to neutral.
 muted=new Set<number>()
 armPlay(){
  for(const slot of this.slots)if(slot!==null&&this.states.get(slot)?.[0])this.muted.add(slot)
 }
 apiError=false
 edges=[empty(),empty()]
 clear(){this.held.clear();this.tapped.clear();this.edges=[empty(),empty()]}
 reset(){this.slots=[null,null];this.ready=[false,false];this.sticks=[false,false];this.clear()}
 swap(){this.slots.reverse();this.names.reverse();this.ready.reverse();this.sticks.reverse();this.clear()}
 disconnect(index:number){
  this.states.delete(index);this.muted.delete(index)
  const slot=this.slots.indexOf(index)
  if(slot<0)return -1
  this.slots[slot]=null;this.ready[slot]=false;this.sticks[slot]=false;this.axes[slot]={x:0,y:0};this.clear()
  return slot
 }
 scan(list:readonly (Pad|null)[]){
  const pads=list.filter((d):d is Pad=>!!d&&d.connected)
  const live=new Set(pads.map(p=>p.index))
  let lost=-1,menu=false,ok=false,swap=false,help=false,back=false,joined=false,view=false,skip=0,free=false,restart=false,quick=false
  for(const k of this.states.keys())if(!live.has(k)){
    const old=this.disconnect(k);if(old!==-1)lost=old
  }
  const arr=[empty(),empty()]
  for(const p of pads){
   const ix=p.index,prev=this.states.get(ix)||[]
   const keys=p.buttons.map(b=>!!b&&(b.pressed||b.value>.55))
   const tap=(n:number)=>keys[n]&&!prev[n]
   this.states.set(ix,keys)
   let i=this.slots.indexOf(ix),isNew=false
   if(i<0&&(tap(0)||tap(9))&&this.slots.includes(null)){
    i=this.slots.indexOf(null);this.slots[i]=ix;this.sticks[i]=false
    isNew=true;joined=true;this.names[i]=p.id;this.ready[i]=p.mapping==='standard'
   }
   if(i<0)continue
   const x=p.axes[0]||0,z=p.axes[1]||0,m=Math.hypot(x,z)
   const d=m>.19?Math.min(1,(m-.19)/.81)/m:0
   const c=arr[i]
   c.x=keys[14]?-1:keys[15]?1:x*d;c.z=keys[12]?-1:keys[13]?1:z*d
   c.digital=keys.slice(12,16).some(Boolean)
   this.axes[i].x=c.x;this.axes[i].y=c.z
   if(Math.hypot(c.x,c.z)>.34)this.sticks[i]=true
   if(!keys[0])this.muted.delete(ix)
   if(isNew){if(keys[0])this.muted.add(ix);continue}
   c.act=!!keys[0]&&!this.muted.has(ix);c.pressed=!!tap(0)&&!this.muted.has(ix);c.cancel=!!tap(1);c.net=!!keys[2];c.run=!!keys[5]
   if(tap(8))view=true
   if(tap(5))free=true
   if(tap(4))restart=true
   if(tap(6))quick=true
   if(tap(14)||tap(15))skip=tap(14)?-1:1
   if(tap(9))menu=true
   if(tap(0))ok=true
   if(tap(3))swap=true
   if(tap(2))help=true
   if(tap(1))back=true
  }
  for(let i=0;i<2;i++){
   const keys=deviceKeys[i],h=(j:number)=>this.held.has(keys[j]),p=(j:number)=>this.tapped.has(keys[j])
   const c=arr[i],old=this.edges[i]
   const dx=+h(1)-+h(0),dz=+h(3)-+h(2)
   if(dx||dz){c.x=dx;c.z=dz;c.digital=true}
   c.act||=h(4);c.pressed||=p(4)||old.pressed;c.cancel||=p(5)||old.cancel;c.net||=h(6)||p(6);c.run||=h(7)
  }
  this.tapped.clear();this.edges=arr
  return {lost,menu,ok,swap,help,back,joined,view,skip,free,restart,quick}
 }
 consume(){
  for(const c of this.edges)c.pressed=c.cancel=false
 }
}
