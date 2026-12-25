import type {TravelSave} from './journey/story.ts'
import type {World} from './sim.ts'
import type {Pair} from './trip.ts'
import {safeSpots} from './river/layout.ts'

export const saveKey='wanapitei.camp.v1'
type Catch=Readonly<{caught:number,kept:number}>
export type Checkpoint=Readonly<{
 version:1
 spawn:keyof typeof safeSpots|TravelSave
 tents:Pair
 creels:readonly [Catch,Catch]
}>
type StorageAccess=Pick<Storage,'getItem'|'setItem'|'removeItem'>

function counts(value:unknown):Catch|null{
 if(!value||typeof value!=='object')return null
 const {caught,kept}=value as Catch
 if(!Number.isSafeInteger(caught)||!Number.isSafeInteger(kept)||kept<0||caught<kept||caught>1e7)return null
 return {caught,kept}
}

export function readCheckpoint(text:string|null):Checkpoint|null{
 if(!text||text.length>1024)return null
 try{
  const data=JSON.parse(text)
  if(data?.version!==1)return null
  const {spawn,tents,creels}=data
  if(!['hearth','bank','launch','dock','key','inside'].includes(spawn))return null
  if(!Array.isArray(tents)||tents.length!==2||!tents.every(x=>typeof x==='boolean'))return null
  if(spawn!=='hearth'&&!tents.every(Boolean))return null
  if(!Array.isArray(creels)||creels.length!==2)return null
  const a=counts(creels[0]),b=counts(creels[1])
  if(!a||!b||a.kept+b.kept<1)return null
  return {version:1,spawn,tents:[tents[0],tents[1]],creels:[a,b]}
 }catch{return null}
}

export function checkpoint(w:World):Checkpoint|null{
 const c=w.camp
 if(!c?.supper||w.shot==='sleep')return null
 // A landed fish still awaiting the keep/release decision belongs to a live rod.
 const settled=(i:number)=>{
  const p=w.ps[i]
  return {caught:p.caught-Number(p.f?.phase==='land'),kept:p.kept}
 }
 return {version:1,spawn:w.journey.save??(c.phase==='morning'?'bank':'hearth'),tents:[...c.tents],creels:[settled(0),settled(1)]}
}

export function resume(w:World,saved:Checkpoint){
 const dawn=saved.spawn!=='hearth'
 w.startTrip()
 w.camp={phase:dawn?'morning':'evening',tents:[...saved.tents],wood:[true,true],
         fireLit:!dawn,supper:true,restVotes:[false,false]}
 w.cooked=1
 w.dusk=dawn?0:1
 w.fireAge=dawn?0:8
 w.shot=saved.spawn==='bank'?'dawn':null
 for(const p of w.ps){
  const [x,z]=safeSpots[dawn?'bank':'hearth'][p.index]
  p.px=p.x=x;p.pz=p.z=z
  Object.assign(p,saved.creels[p.index])
 }
 if(saved.spawn!=='hearth'&&saved.spawn!=='bank')w.journey.restore(saved.spawn,w.ps)
}

export const saveNames={hearth:'After supper',bank:'Morning',launch:'On the river',dock:'At the dock',key:'By the camper',inside:'Inside the camper'}
export function morningStart(w:World){
 resume(w,{version:1,spawn:'bank',tents:[true,true],creels:[{caught:1,kept:1},{caught:0,kept:0}]})
}

// Only write at stable changes. Storage permission, privacy mode or a full quota
// can change during play. The game always remains available without storage.
export function campSaves(access:()=>StorageAccess){
 let saved:Checkpoint|null=null,available=true,last='',message='',until=0
 try{saved=readCheckpoint(access().getItem(saveKey))}catch{available=false}
 function erase(){
  try{access().removeItem(saveKey)}catch{available=false}
  saved=null;last='';message=''
 }
 function track(w:World){
  const c=w.camp
  if(!c?.supper||!available||w.shot==='sleep')return
  const a=w.ps[0],b=w.ps[1]
  const key=[c.phase,w.journey.save,...c.tents,a.caught-Number(a.f?.phase==='land'),a.kept,b.caught-Number(b.f?.phase==='land'),b.kept].join('/')
  if(key===last)return
  const next=checkpoint(w)!
  const text=JSON.stringify(next)
  if(text!==JSON.stringify(saved)){
   try{
    access().setItem(saveKey,text)
    if(!saved||saved.spawn!==next.spawn){
     message=next.spawn==='bank'?'Morning saved':next.spawn==='hearth'?'Supper saved':'Trip saved'
     until=w.time+5
    }
    saved=next
   }catch{available=false}
  }
  last=key
 }
 return {erase,track,get saved(){return saved},get available(){return available},
  status(w:World){
   if(!available)return 'This trip is in memory only'
   if(message&&w.time<until)return message
   return saved?'Saved on this device':'First save after supper'
  }}
}
