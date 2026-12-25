import {byMooring,riverEdge,last} from './river/layout.ts'
import {World,type Angler,clamp,shotTicks} from './sim.ts'
import {riverCut} from './arrival.ts'
import {canRest,type Pair} from './trip.ts'

const el=(id:string)=>document.getElementById(id)!
const count=(pair:Pair)=>Number(pair[0])+Number(pair[1])
const stamp=(id:string,s:string)=>{
 const node=el(id)
 if(node.textContent!==s)node.textContent=s
}
let expanded=false
export function toggleJournal(){
 expanded=!expanded
 el('journal').setAttribute('aria-expanded',String(expanded))
}
export function storyHUD(w:World,pad:boolean){
 const shot=w.shot
 el('story').hidden=!shot
 el('hud').hidden=!!shot
 if(!shot)return false
 const dawn=shot==='dawn',arrival=shot==='arrival',frame=w.shotTick
 const prompt=(dawn?'Keep fishing':'Skip')+' <kbd>'+(pad?'A':'Space')+'</kbd>'
 const story=el('story')
 story.dataset.shot=shot
 stamp('stamp',arrival?'WANAPITEI RIVER   /   DAY ONE':dawn?'DAY TWO   /   WANAPITEI RIVER':'NIGHTFALL')
 stamp('sceneTitle',arrival?'The first evening':dawn?'Good morning':'Just us and the stars')
 stamp('memory',dawn?'The river’s all yours.':'')
 if(el('forward').innerHTML!==prompt)el('forward').innerHTML=prompt
 const fade=arrival?Math.max(1-frame/21,1-Math.abs(frame-riverCut)/19)
  :dawn?1-frame/21:Math.max(1-frame/24,1-(shotTicks.sleep-frame)/27)
 el('veil').style.opacity=String(clamp(fade,0,1))
 el('caption').style.opacity=String(arrival?clamp((riverCut-frame)/24,0,1):1)
 return true
}

export function campNotice(w:World,pad:boolean){
 const c=w.camp
 el('journal').hidden=!c
 el('location').hidden=!!c
 el('list').hidden=!c||!expanded
 const usual=w.ps.some(p=>p.limited)?'Stay within sight of each other':''
 if(!c)return w.meal>0?'Supper for two!':usual
 const morning=c.phase==='morning'
 const ready=canRest(c)
 stamp('chapter',morning?'Morning':c.supper?'Twilight':'Evening')
 stamp('listKey',pad?'Y':'L')
 const next=morning?'Try casting from the granite point'
  :!c.tents.every(Boolean)?'Hold '+(pad?'A':'X or F')+' near either tent roll'
  :!c.wood.every(Boolean)?'Gather the two bundles of dry wood'
  :!c.fireLit?'Strike the flint at the stone ring'
  :!c.supper&&w.stock===0?'Keep a fish for supper'
  :!c.supper?'Cook your catch at the fire':'Visit a tent when you’re ready to sleep'
 if(expanded){
  const check=(text:string,done:boolean,progress='')=>'<div class="'+(done?'done':'')+'"><i>'+(done?'✓':'')+'</i>'+text+'<b>'+progress+'</b></div>'
  const rows=check('Pitch the tents',c.tents.every(Boolean),count(c.tents)+' / 2')
   +check('Gather wood',c.wood.every(Boolean),count(c.wood)+' / 2')
   +check('Light the fire',morning||c.fireLit)
   +check('Keep a fish',c.supper||w.stock>0)
   +check('Cook supper',c.supper)
   +check('Rest until morning',morning)
  if(el('tasks').dataset.rows!==rows){el('tasks').innerHTML=rows;el('tasks').dataset.rows=rows}
  stamp('hint',next)
 }
 if(morning)return usual
 if(w.invited)return (c.restVotes[0]?'Mish':'Cris')+' wants to sleep until morning'
 if(w.meal>0)return 'Supper for two!'
 if(usual)return usual
 if(expanded||w.ps.every(p=>p.f))return ''
 if(ready)return 'Visit a tent to sleep'
 if(!c.tents.every(Boolean))return 'Pitch the tents   ·   '+count(c.tents)+' / 2'
 if(!c.wood.every(Boolean))return 'Gather wood   ·   '+count(c.wood)+' / 2'
 return next
}

export function campPrompt(w:World,p:Angler,use:string,back:string,other:string){
 const a=w.interaction(p)
 const c=w.camp!
 if(a.kind==='answer')return use+' Sleep until morning   '+back+' Stay'
 if(a.kind==='waiting')return 'Waiting for '+other+'   '+back+' Stay a little longer'
 if(p.ttl>0&&!p.work)return p.toast
 switch(a.kind){
  case 'pitch':return 'Hold '+use+' Pitch '+(a.id?'teal':'gold')+' tent'
  case 'collect':return use+' Gather dry wood'
  case 'gather':return 'Find dry wood · '+count(c.wood)+' / 2'
  case 'ignite':return 'Hold '+use+' Strike flint'
  case 'catch':return 'Keep a fish for supper'
  case 'cook':return use+' Cook supper'
  case 'supper':return canRest(c)?'Head to a tent to rest':'Finish pitching the tents'
  case 'rest':return use+' Invite '+other+' to sleep'
  case 'stones':return p.z>last[1]-.43?'↑ Back to camp':'↑ Camp · ↓ Across the stones'
  case 'water':return use+' Aim  ·  Hold to cast'
  default:
   if(byMooring(p.x)&&p.z>riverEdge(p.x)-1.46)return 'Cast clear of the mooring'
   return p.limited?'Wait for '+other:c.phase==='morning'?'Walk to the water':'Look for a golden glint'
 }
}
