import type {Angler} from './sim.ts'

export const bankBoxes=[[-1.26,.06],[2.59,1.68]]
export const pierBoxes=[[1.35,2.87],[2.77,1.56]]
export const packSize=12
export type TackleSave={boxes:number[],bait:boolean[],luck:'first'|'next'|'show'|'found'}
export type BaitAction={kind:'worm'|'dig'|'needBait',id:number}
export const fullPack=():TackleSave=>({boxes:[packSize,packSize],bait:[false,false],luck:'first'})
export function readTackle(value:unknown){
 if(!value||typeof value!=='object')return null
 const {boxes,bait,luck}=value as TackleSave
 if(!Array.isArray(boxes)||boxes.length!==2||!boxes.every(v=>Number.isInteger(v)&&v>=0&&v<=packSize))return null
 if(!Array.isArray(bait)||bait.length!==2||!bait.every(v=>typeof v==='boolean'))return null
 if(!['first','next','show','found'].includes(luck)||boxes[0]+boxes[1]+Number(bait[0])+Number(bait[1])>24)return null
 return {boxes:[...boxes],bait:[...bait],luck}
}

export class Tackle{
 state=fullPack()
 age=0
 get showing(){return this.state.luck==='show'}
 get special(){return this.state.luck==='next'}
 // A real fish advances the story only after the keep/release decision.
 // Aborted casts, the key and the other angler never advance the sequence.
 settle(p:Angler){
  this.state.bait[p.index]=false
  if(p.index===0&&this.state.luck==='first')this.state.luck='next'
 }
 near(p:Angler,pier:boolean):BaitAction{
  const points=pier?pierBoxes:bankBoxes
  const d=(i:number)=>Math.hypot(p.x-points[i][0],p.z-points[i][1])
  const nearest=d(0)<=d(1)?0:1
  const id=this.state.boxes[nearest]||!this.state.boxes[1-nearest]?nearest:1-nearest
  return {kind:d(id)>(pier?1.23:1.21)?'needBait':this.state.boxes[id]?'worm':'dig',id}
 }
 take(p:Angler,a:BaitAction){
  const s=this.state
  if(s.bait[p.index]||a.kind==='needBait')return
  if(a.kind==='dig'&&!s.boxes.some(Boolean))s.boxes[a.id]=1
  else if(a.kind==='worm'&&s.boxes[a.id]>0){s.boxes[a.id]--;s.bait[p.index]=true}
 }
}
