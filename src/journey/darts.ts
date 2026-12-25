import type {Angler,Controls} from '../sim.ts'
import type {Seat} from '../trip.ts'

export const board=[-7.86,2.088,-3.02]
export const atBoard=(p:Angler)=>Math.hypot(p.x-board[0],p.z-board[2])<2.04&&p.z>board[2]+.32
export const atSling=(p:Angler)=>Math.hypot((p.x+5.86)*.74,p.z+3.54)<1.44
export function aimPoint(tick:number){
 // The sight crosses the centre every second, with time to line up another throw.
 const x=.399*Math.cos(tick*Math.PI/60),y=.168*Math.sin(tick*Math.PI/30)
 const d=Math.hypot(x,y)
 return {x,y,score:d<.073?50:d<.153?25:d<.278?15:5}
}
type Dart=ReturnType<typeof aimPoint>&{age:number,x0:number,z0:number}

export class Darts{
 aim=[0,0]
 arrows:(Dart|null)[]=[null,null]
 swing=0
 best=[0,0]
 cancel(){this.aim.fill(0)}
 advance(){
  if(this.swing>0)this.swing--
  for(const a of this.arrows)if(a&&a.age<18)a.age++
 }
 play(p:Angler,c:Controls){
  const i=p.index
  p.angle=Math.atan2(board[0]-p.x,board[2]-p.z)
  p.vx=p.vz=0;p.ttl=0
  if(c.cancel){this.aim[i]=0;return}
  if(c.act||!this.aim[i]){this.aim[i]++;return}
  const hit=aimPoint(this.aim[i])
  this.aim[i]=0
  this.arrows[i]={...hit,x0:p.x,z0:p.z,age:0}
  this.best[i]=Math.max(hit.score,this.best[i])
  p.toast=hit.score===50?'Bullseye!  ·  50 points':hit.score+' points  ·  Best '+this.best[i]
  p.ttl=2.12
 }
 get impact(){return this.arrows.some(a=>a?.age===12)}
 score(i:Seat){return this.best[i]?'  ·  Best '+this.best[i]:''}
}
