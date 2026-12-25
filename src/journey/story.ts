import type {Angler,Controls} from '../sim.ts'
import type {Seat} from '../trip.ts'
import {H} from '../feel.ts'
import {byMooring,riverEdge} from '../river/layout.ts'
import {Darts,atBoard,atSling} from './darts.ts'
import {Voyage} from './route.ts'

export type TravelSave='launch'|'dock'|'key'|'inside'
export type Stage='bank'|'ride'|'pier'|'room'|'gift'
export const fob={x:2.02,z:8.05}
export const pierSpawn=[[1.62,3.54],[2.43,2.32]] as const
export const roomSpawn=[[-.97,1.28],[1.05,1.28]] as const
export const atBoat=(p:Angler)=>byMooring(p.x)&&p.z>riverEdge(p.x)-2.15
export const onDeck=(p:Angler)=>p.z>1.23&&Math.abs(p.x-2.06)<1.03
export const lastBoards=(p:Angler)=>onDeck(p)&&p.z>3.41
export const byDoor=(p:Angler)=>Math.hypot(p.x,p.z+5.47)<1.56
export const atBox=(p:Angler)=>Math.hypot(p.x,p.z+1.86)<1.69
export const pierProps=[
 [-2.37,-4.46,.42],[-.88,-4.46,.42],[-1.63,-4.03,.4],
 [-7.99,-3.42,.32],[-4.21,-3.75,.25],[6.19,-3.64,.32],
 [-5.75,-3.48,.58],[-6.84,-3.48,.49],[-4.85,-3.48,.47],
 [4.57,-5.56,.54],[-3.61,-5.66,.32],[5.132,-5.005,.508],
 [1.62,-4.67,.67],[1.48,-3.67,.384],[2.46,-3.45,.228],[-3.31,-3.53,.22]
]
export function pierValid(x:number,z:number,shore:number){
 if(x< -8.55||x>7.75||z< -5.41)return false
 if(z>shore-.19&&(Math.abs(x-2.06)>.89||z>4.55))return false
 if(Math.abs(x-2.06)>.55&&Math.abs(Math.abs(x-2.06)-.9)<.32&&[.13,2.31,4.49].some(a=>Math.abs(a-z)<.32))return false
 return pierProps.every(([a,b,r])=>Math.hypot(x-a,z-b)>=r+.24)
}
export function roomValid(x:number,z:number){
 return Math.abs(x)<3.43&&z<2.17&&z> -1.29&&(Math.abs(x)<=1.92||z>.83&&z<1.13)
}
export const memories=[
 {x:-2.48,z:-.36,action:'Look at the map',line:'That tiny blue line on the map. We finally took the boat down it.'},
 {x:2.48,z:-.36,action:'Pick up a mug',line:'Two mugs, two folding chairs. I’d call that a pretty good living room.'},
 {x:-2.62,z:1.93,action:'Turn the page',line:'Two kids. A tuxedo cat. A whole universe. Remember our first adventure?'}
]
export const memoryAt=(p:Angler)=>memories.find(m=>Math.hypot(p.x-m.x,p.z-m.z)<1.33)
export type TravelAction='darts'|'swing'|'board'|'wait'|'inspect'|'enter'|'box'|'read'|'leave'|'lift'|'accept'

export class Journey{
 stage:Stage='bank'
 boat=new Voyage()
 darts=new Darts()
 waiting:Seat|null=null
 request:'board'|'enter'|'box'|'leave'|null=null
 key=false
 clue=false
 misses=0
 hooked:Seat|null=null
 line='';lineTime=0
 dockTime=0;joke=0
 age=0
 consumed=0
 get save():TravelSave|null{
  switch(this.stage){
   case 'ride':return 'launch'
   case 'pier':return this.key?'key':'dock'
   case 'room':case 'gift':return 'inside'
   default:return null
  }
 }
 say(line:string,seconds=4){this.line=line;this.lineTime=seconds}
 cancel(){this.waiting=null;this.request=null;this.darts.cancel()}
 restore(id:TravelSave,ps:Angler[]){
  this.key=id==='key'||id==='inside'
  this.place(id==='launch'?'ride':id==='inside'?'room':'pier',ps)
 }
 private place(stage:Stage,ps:Angler[]){
  this.stage=stage;this.age=0;this.cancel();this.hooked=null
  this.lineTime=0;this.line='';this.dockTime=0
  if(stage==='ride')this.boat=new Voyage()
  if(stage==='pier'&&this.key)this.joke=4
  for(const p of ps){
   const [x,z]=(stage==='room'||stage==='gift'?roomSpawn:pierSpawn)[p.index]
   Object.assign(p,{x,z,px:x,pz:z,vx:0,vz:0,angle:stage==='room'?Math.PI:.33,
    river:false,work:null,f:null,help:false,limited:false,toast:'',ttl:0})
  }
 }
 action(p:Angler):TravelAction|null{
  if(this.waiting===p.index)return 'wait'
  if(this.request==='enter'||this.request==='leave')return 'accept'
  switch(this.stage){
   case 'bank':return atBoat(p)?'board':null
   case 'pier':
    if(atBoard(p))return 'darts'
    if(atSling(p))return 'swing'
    if(byDoor(p))return this.key?'enter':'inspect'
    if(lastBoards(p)&&!this.key&&this.misses>=2)return 'lift'
    break
   case 'room':
    if(atBox(p))return 'box'
    if(this.request==='box')return null
    if(memoryAt(p))return 'read'
    if(p.z>1.78&&Math.abs(p.x)<1.15)return 'leave'
  }
  return null
 }
 private found(ps:Angler[]){
  if(this.hooked!==null){
   this.consumed|=1<<this.hooked
   ps[this.hooked].f=null
  }
  this.hooked=null;this.key=true;this.joke=4
  this.say('A little brass key! Try the steps under the awning.')
 }
 splash(p:Angler){
  if(this.stage!=='pier'||this.key||this.hooked!==null||!p.f)return
  const f=p.f
  const d=Math.hypot(p.x+f.cast*Math.sin(f.bearing)-fob.x,p.z+f.cast*Math.cos(f.bearing)-fob.z)
  if(d<=1.2){
   this.hooked=p.index;f.phase='bite';f.age=0
   f.distance=Math.hypot(fob.x-p.x,fob.z-p.z)
   f.bearing=Math.atan2(fob.x-p.x,fob.z-p.z)
   this.say('Something’s caught on the line…',2.5)
  }else if(onDeck(p))this.misses++
 }
 // Handle modal transitions before regular walking. A single input edge can
 // never dismiss a scene or resolve a second vote on the tick that opens it.
 step(ps:Angler[],inputs:Controls[],partnerNet:(p:Angler,q:Angler)=>boolean){
  this.age++
  this.consumed=0
  this.lineTime=Math.max(0,this.lineTime-H)
  if(this.stage==='ride'){
   if(this.boat.advance(inputs))this.place('pier',ps)
   return true
  }
  if(this.stage==='gift'){
   if(this.age>=246&&inputs.some(c=>c.pressed))this.place('pier',ps)
   return true
  }
  if(this.stage==='pier')this.darts.advance()
  if(this.stage==='pier'&&this.joke<4&&ps.every(onDeck)){
   this.dockTime+=H
   if(this.dockTime>[1.2,4.8,8.7,11][this.joke]){
    this.say(['Cris  ·  Hey, neighbour! You see what’s going on in the world?',
     'Cris  ·  Remember when we were kids? Out here till the sun went down.',
     'Mish  ·  Darling?','Cris  ·  Be right there, darling!'][this.joke],this.joke===2?2.2:3.6)
    this.joke++
   }
  }
  if(this.request&&inputs.some(c=>c.cancel)){this.cancel();return true}
  const already=this.waiting
  for(const p of ps){
   const i=p.index,c=inputs[i]
   if(this.hooked===i){
    this.consumed|=1<<i
    if(c.cancel){this.hooked=null;p.f=null;this.misses++}
    else if(c.pressed)this.found(ps)
    continue
   }
   if(p.f||p.help||(this.consumed&(1<<i)))continue
   if(this.stage==='pier'&&!this.key&&lastBoards(p)&&c.net&&!partnerNet(p,ps[1-i])){this.consumed|=1<<i;this.found(ps);continue}
   if(this.stage==='pier'&&!this.request&&atBoard(p)&&(this.darts.aim[i]||c.pressed)){
    this.darts.play(p,c);this.consumed|=1<<i
    continue
   }
   if(!c.pressed||c.cancel||this.waiting===i)continue
   const action=this.action(p)
   if(!action)continue
   this.consumed|=1<<i
   if(action==='swing'){
    this.darts.swing=313
    this.say('Just one little push…',2.4)
   }
   if(action==='lift'){this.found(ps);continue}
   if(action==='inspect'){
    this.clue=true;this.joke=4
    this.say('Locked. A little sketch shows a red float just past the end of the dock.',5)
   }
   if(action==='read')this.say(memoryAt(p)!.line,5)
   if(action==='accept'||action==='board'||action==='enter'||action==='box'||action==='leave'){
    if(this.waiting===null&&action!=='accept'){
     this.darts.cancel()
     this.waiting=i;this.request=action;this.lineTime=0
     p.vx=p.vz=0
    }else if(already!==null&&this.waiting!==i){
     const next=this.request==='board'?'ride':this.request==='enter'?'room':this.request==='leave'?'pier':'gift'
     this.place(next,ps)
     return true
    }
   }
  }
  return false
 }
}
