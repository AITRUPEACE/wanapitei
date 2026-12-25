import {heardMask} from './chatter.ts'
import {Tackle,readTackle,fullPack,type TackleSave} from './tackle.ts'
import {countBits,pinned,type CraftState} from './craft.ts'
import type {TravelSave} from './journey/story.ts'
import type {World} from './sim.ts'
import type {Pair} from './trip.ts'
import {safeSpots} from './river/layout.ts'

export const saveKey='wanapitei.camp.v1'
type Catch=Readonly<{caught:number,kept:number}>
export type Checkpoint=Readonly<{
 version:1
 spawn:keyof typeof safeSpots|TravelSave|'setup'
 heard?:number
 tackle?:TackleSave
 kit?:CraftState & {wood:number,lit:boolean}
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

function validKit(value:unknown,tents:Pair,supper:boolean):Checkpoint['kit']{
 if(!value||typeof value!=='object')return
 const {canvas,pins,piles,ring,logs,wood,lit}=value as NonNullable<Checkpoint['kit']>
 const within=(x:number,n:number)=>Number.isInteger(x)&&x>=0&&x<=n
 if(!within(canvas,3)||!within(pins,15)||!within(piles,15)||!within(wood,3)||typeof lit!=='boolean')return
 if(countBits(piles)>3||!within(ring,countBits(piles)*2)||!within(logs,countBits(wood)*2))return
 if((logs>0&&ring!==6)||(lit&&logs!==4)||(supper&&!lit))return
 for(const i of [0,1]){
  if(pinned(pins,i)!==tents[i]||((pins&(3<<(2*i)))&&!(canvas&(1<<i))))return
 }
 return {canvas,pins,piles,ring,logs,wood,lit}
}

export function readCheckpoint(text:string|null):Checkpoint|null{
 if(!text||text.length>1024)return null
 try{
  const data=JSON.parse(text)
  if(data?.version!==1)return null
  const {spawn,tents,creels}=data
  if(!['setup','hearth','bank','launch','dock','key','inside'].includes(spawn))return null
  if(!Array.isArray(tents)||tents.length!==2||!tents.every(x=>typeof x==='boolean'))return null
  const early=spawn==='setup'||spawn==='hearth'
  if(!early&&!tents.every(Boolean))return null
  const heard=data.heard
  if(heard!==undefined&&(!Number.isInteger(heard)||heard<0||heard>heardMask))return null
  const tackle=readTackle(data.tackle)
  if(data.tackle!==undefined&&(!tackle||tackle.luck==='show'&&['inside','launch'].includes(spawn)))return null
  const kit=validKit(data.kit,[tents[0],tents[1]],spawn==='hearth')
  if((spawn==='setup'&&!kit)||(data.kit!==undefined&&(!kit||!early)))return null
  if(!Array.isArray(creels)||creels.length!==2)return null
  const a=counts(creels[0]),b=counts(creels[1])
  if(!a||!b||tackle&&tackle.luck!=='first'&&a.caught<1||(spawn!=='setup'&&a.kept+b.kept<1))return null
  return {version:1,spawn,tents:[tents[0],tents[1]],creels:[a,b],...(tackle?{tackle,heard:heard??0}:{}),...(kit?{kit}:{})}
 }catch{return null}
}

function growing(w:World){
 const c=w.camp
 return c&&w.craft&&(w.craft.started||w.tackle?.state.boxes.some(n=>n<12)||c.wood.some(Boolean)||w.ps.some(p=>p.caught>Number(p.f?.phase==='land')))
}
export function checkpoint(w:World):Checkpoint|null{
 const c=w.camp
 if(!c||(!c.supper&&!growing(w))||w.shot==='sleep')return null
 const tackle=readTackle(w.tackle?.state)
 const kit=w.craft&&c.phase==='evening'?{...w.craft.state,wood:+c.wood[0]+2*(+c.wood[1]),lit:c.fireLit}:null
 // A landed fish still awaiting the keep/release decision belongs to a live rod.
 const settled=(i:number)=>{
  const p=w.ps[i]
  return {caught:p.caught-Number(p.f?.phase==='land'),kept:p.kept}
 }
 return {version:1,spawn:w.journey.save??(c.phase==='morning'?'bank':c.supper?'hearth':'setup'),tents:[...c.tents],creels:[settled(0),settled(1)],...(tackle?{tackle,heard:w.chat.heard}:{}),...(kit?{kit}:{})}
}

export function resume(w:World,saved:Checkpoint){
 const kit=saved.kit,setup=saved.spawn==='setup',dawn=saved.spawn!=='hearth'&&!setup
 w.startTrip(!!kit)
 if(saved.tackle){
  w.tackle=new Tackle()
  w.chat.heard=saved.heard??0
  w.tackle.state=readTackle(saved.tackle)??fullPack()
 }
 if(kit&&w.craft){
  const {canvas,pins,piles,ring,logs}=kit
  w.craft.state={canvas,pins,piles,ring,logs}
 }
 w.camp={phase:dawn?'morning':'evening',tents:[...saved.tents],wood:kit?[!!(kit.wood&1),!!(kit.wood&2)]:[true,true],
         fireLit:kit?kit.lit:!dawn,supper:!setup,restVotes:[false,false]}
 w.cooked=setup?0:1
 w.dusk=dawn?0:setup?(kit?.lit ? .55 : .16):1
 w.fireAge=w.camp.fireLit?8:0
 w.shot=saved.spawn==='bank'?'dawn':null
 for(const p of w.ps){
  const [x,z]=safeSpots[dawn||setup?'bank':'hearth'][p.index]
  p.px=p.x=x;p.pz=p.z=z
  Object.assign(p,saved.creels[p.index])
 }
 if(saved.spawn!=='hearth'&&saved.spawn!=='bank'&&saved.spawn!=='setup')w.journey.restore(saved.spawn,w.ps)
}

export const saveNames={setup:'Setting up camp',hearth:'After supper',bank:'Morning',launch:'On the river',dock:'At the dock',key:'By the camper',inside:'Inside the camper'}
export function morningStart(w:World){
 resume(w,{version:1,spawn:'bank',tackle:fullPack(),tents:[true,true],creels:[{caught:1,kept:1},{caught:0,kept:0}]})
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
  if(!c||(!c.supper&&!growing(w))||!available||w.shot==='sleep')return
  const a=w.ps[0],b=w.ps[1]
  const s=w.craft?.state
  const tackle=w.tackle?.state
  const key=[c.phase,w.chat.heard,tackle?.luck,tackle?.boxes[0],tackle?.boxes[1],tackle?.bait[0],tackle?.bait[1],w.journey.save,...c.tents,...c.wood,+c.fireLit,+c.supper,s?.canvas,s?.pins,s?.piles,s?.ring,s?.logs,a.caught-Number(a.f?.phase==='land'),a.kept,b.caught-Number(b.f?.phase==='land'),b.kept].join('/')
  if(key===last)return
  const next=checkpoint(w)!
  const text=JSON.stringify(next)
  if(text!==JSON.stringify(saved)){
   try{
    access().setItem(saveKey,text)
    if(!saved||saved.spawn!==next.spawn){
     message=next.spawn==='setup'?'Camp saved':next.spawn==='bank'?'Morning saved':next.spawn==='hearth'?'Supper saved':'Trip saved'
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
   return saved?'Saved on this device':w.craft?'Saves as you build':'First save after supper'
  }}
}
