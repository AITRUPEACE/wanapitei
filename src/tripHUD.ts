import {countBits,stoneNames,splitLogs} from './craft.ts'
import {bankBoxes,pierBoxes} from './tackle.ts'
import {closing,findWords} from './journey/token.ts'
import {dock} from './journey/route.ts'
import {lastBoards,memoryAt} from './journey/story.ts'
import {byMooring,riverEdge,last} from './river/layout.ts'
import {World,type Angler,canNet,clamp,shotTicks} from './sim.ts'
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
 const prompt=(dawn?'Explore':'Skip')+' <kbd>'+(pad?'A':'Space')+'</kbd>'
 const story=el('story')
 story.dataset.shot=shot
 stamp('stamp',arrival?'WANAPITEI RIVER   /   DAY ONE':dawn?'DAY TWO   /   WANAPITEI RIVER':'NIGHTFALL')
 stamp('sceneTitle',arrival?'The first evening':dawn?'Good morning':'Just us and the stars')
 stamp('memory',dawn?'The little orange boat is waiting upstream.':'')
 if(el('forward').innerHTML!==prompt)el('forward').innerHTML=prompt
 const fade=arrival?Math.max(1-frame/21,1-Math.abs(frame-riverCut)/19)
  :dawn?1-frame/21:Math.max(1-frame/24,1-(shotTicks.sleep-frame)/27)
 el('veil').style.opacity=String(clamp(fade,0,1))
 el('caption').style.opacity=String(arrival?clamp((riverCut-frame)/24,0,1):1)
 return true
}

export function journeyHUD(w:World,pad:boolean){
 const j=w.journey,ride=j.stage==='ride',find=w.tackle?.showing,end=j.stage==='gift'||!!find
 el('voyage').hidden=!ride
 el('ending').hidden=!end
 if(!ride&&!end)return false
 el('hud').hidden=true
 if(expanded)toggleJournal()
 if(ride){
  const b=j.boat
  stamp('waters',b.name)
  const direction=Math.abs(dock.x-b.x)<2?'↑':b.x<dock.x?'→':'←'
  stamp('course',b.assist?'Following the current to the dock':b.water?
   direction+'  Lanterns on the dock  ·  '+Math.round(b.distance)+' m':
   b.s<8?'We finally got the boat!':b.s<42?'Steer between the rocks':b.s<59?'Which way around the island?':
   b.s<93?(b.side<0?'Left channel':'Right channel'):'Out onto the lake')
  stamp('paddle',b.assist?(pad?'B':'Z or G')+'  Take the paddles':
   'Steer together  ·  Hold '+(pad?'A':'X or F')+' to paddle  ·  Let go to drift')
  ;(el('distance').firstElementChild as HTMLElement).style.width=clamp(b.s/dock.s*100,0,100)+'%'
 }else{
  const age=find?w.tackle!.age:j.age
  for(let i=0;i<3;i++){
   const id='line'+(i+1)+'End'
   stamp(id,find?findWords[i]:closing[i])
   el(id).style.opacity=String(clamp((age-94-i*48)/48,0,1))
  }
  el('return').hidden=age<(find?302:246)
  stamp('return',find?'Mish  ·  Continue  ·  '+(pad?'A':'X'):'Back to the dock  ·  '+(pad?'A':'X or F'))
 }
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
 const j=w.journey
 const place=j.stage==='room'?'Camper':j.stage==='pier'?'The dock':'Morning'
 stamp('chapter',morning?place:c.supper?'Twilight':'Evening')
 stamp('listKey',pad?'Y':'L')
 const goal=j.stage==='bank'?(w.ps.every(p=>j.action(p)==='board')?'Both aboard? Take turns pressing '+(pad?'A':'X and F'):
  w.ps.some(p=>p.x>10.9)?'Meet at the gold marker by the boat':'Follow the shore right to the orange boat →'):
  j.stage==='room'?'Explore together, then meet at the little box':
  j.key?'Try the door under the awning':
  j.misses>=2?'At the end of the dock, lift the float out':
  j.clue?'Cast at the red float or reach with the net':'Visit the camper or fish off the dock'
 const kit=morning?null:w.craft
 const button=pad?'A':'X or F'
 const next=morning?goal
  :kit&&kit.state.canvas!==3?'Hold '+button+' to unroll the tents  ·  '+countBits(kit.state.canvas)+' / 2'
  :kit&&kit.state.pins!==15?'Hammer in the glowing stakes  ·  '+countBits(kit.state.pins)+' / 4'
  :kit&&kit.gathered<6?'Stones '+stoneNames[kit.nextCache(w.ps)]+'  ·  '+kit.gathered+' / 6'
  :kit&&kit.state.ring<6?'Build the circle at the pit  ·  '+kit.state.ring+' / 6'
  :kit&&splitLogs(c)<4?'Dry wood '+(!c.wood[0]?'by the gold tent ←':'by the teal tent →')
  :kit&&kit.state.logs<4?'Stack the logs in the ring  ·  '+kit.state.logs+' / 4'
  :!c.tents.every(Boolean)?'Hold '+(pad?'A':'X or F')+' near either tent roll'
  :!c.wood.every(Boolean)?'Gather the two bundles of dry wood'
  :!c.fireLit?'Strike the flint at the stone ring'
  :!c.supper&&w.stock===0&&w.tackle&&!w.tackle.state.bait.some(Boolean)?'Take a worm from a white box'
  :!c.supper&&w.stock===0?'Keep a fish for supper'
  :!c.supper?'Cook your catch at the fire':'Visit a tent when you’re ready to sleep'
 if(expanded){
  const check=(text:string,done:boolean,progress='')=>'<div class="'+(done?'done':'')+'"><i>'+(done?'✓':'')+'</i>'+text+'<b>'+progress+'</b></div>'
  const rows=morning?check('Board together',j.stage!=='bank')
   +check('Reach the dock',j.stage!=='bank')
   +check('Find the key',j.key)
   +check('Explore the camper',j.stage==='room')
   :(kit?check('Unroll both tents',kit.state.canvas===3,countBits(kit.state.canvas)+' / 2')
    +check('Secure the stakes',kit.state.pins===15,countBits(kit.state.pins)+' / 4')
    +check('Gather stones',kit.gathered===6,kit.gathered+' / 6')
    +check('Build the ring',kit.state.ring===6,kit.state.ring+' / 6')
    +check('Collect firewood',splitLogs(c)===4,splitLogs(c)+' / 4')
    +check('Stack the logs',kit.state.logs===4,kit.state.logs+' / 4')
    :check('Pitch the tents',c.tents.every(Boolean),count(c.tents)+' / 2')
    +check('Gather wood',c.wood.every(Boolean),count(c.wood)+' / 2'))
   +check('Light the fire',morning||c.fireLit)
   +(w.tackle?check('Worms left',false,String(w.tackle.state.boxes[0]+w.tackle.state.boxes[1])):'')
   +check('Keep a fish',c.supper||w.stock>0)
   +check('Cook supper',c.supper)
   +check('Rest until morning',morning)
  if(el('tasks').dataset.rows!==rows){el('tasks').innerHTML=rows;el('tasks').dataset.rows=rows}
  stamp('hint',next)
 }
 if(morning){
  if(j.waiting!==null){
   const who=j.waiting?'Mish':'Cris'
   if(j.request==='board')return who+', join the boat at the gold marker'
   if(j.request==='box')return who+', come to the box to open it together'
   return who+', '+(j.request==='enter'?'come inside?':'head back to the dock?')
  }
  if(j.lineTime>0&&!w.chat.dock(w))return j.line
  if(j.hooked!==null)return 'The red float! Reel it in.'
  if(usual)return usual
  return expanded||w.ps.some(p=>p.f)?'':goal
 }
 if(w.invited)return (c.restVotes[0]?'Mish':'Cris')+' wants to sleep until morning'
 if(w.toastTime.every(t=>t>0))return 'Remember when a tuxedo cat took us past the stars?'
 if(w.toastTime.some(t=>t>0))return 'Room for two by the fire'
 if(w.meal>0)return 'Supper for two!'
 if(usual)return usual
 if(expanded||w.ps.every(p=>p.f))return ''
 if(ready)return kit?'Marshmallows by the fire or sleep at a tent':'Visit a tent to sleep'
 if(kit)return next
 if(!c.tents.every(Boolean))return 'Pitch the tents   ·   '+count(c.tents)+' / 2'
 if(!c.wood.every(Boolean))return 'Gather wood   ·   '+count(c.wood)+' / 2'
 return next
}

export function campPrompt(w:World,p:Angler,use:string,back:string,other:string,net:string){
 const a=w.interaction(p)
 const c=w.camp!
 if(a.kind==='answer')return use+' Sleep until morning   '+back+' Stay'
 if(a.kind==='waiting')return 'Waiting for '+other+'   '+back+' Stay a little longer'
 if(p.ttl>0&&!p.work)return p.toast
 const j=w.journey,kit=w.craft
 if(w.toastTime[p.index]>0)return w.toastTime[p.index]<2?'Golden brown!':'Toasting a marshmallow…'
 switch(a.kind){
  case 'worm':return use+' Take a worm · '+w.tackle!.state.boxes[a.id]+' left'
  case 'dig':return use+' Look under the empty box'
  case 'needBait':{
   const [x,z]=(j.stage==='pier'?pierBoxes:bankBoxes)[a.id]
   const bearing=Math.atan2(z-p.z,x-p.x)+.335
   const arrow='→↘↓↙←↖↑↗'[(Math.round(bearing*4/Math.PI)+8)%8]
   return 'White bait box '+arrow+' '+Math.ceil(Math.hypot(p.x-x,p.z-z))+' m'
  }
  case 'unroll':return 'Hold '+use+' Unroll '+(a.id?'teal':'gold')+' tent'
  case 'stake':return 'Hold '+use+' Hammer stake · '+(kit!.pinned(a.id^1)?'2':'1')+' / 2'
  case 'findStake':return 'Walk to a glowing peg'
  case 'pickup':return use+' Gather two stones'
  case 'findStone':return 'Stones '+stoneNames[kit!.nextCache([p])]
  case 'stone':return use+' Place stone · '+kit!.state.ring+' / 6 · Hold to stack'
  case 'log':return use+' Lay a log · '+kit!.state.logs+' / 4 · Hold to stack'
  case 'findWood':return !c.wood[0]?'← Wood near the gold tent':'Wood near the teal tent →'
  case 'grill':return 'Hold '+use+' Fry the fish'
  case 'roast':return use+' Toast a marshmallow'
  case 'darts':return j.darts.aim[p.index]?'Release '+use+' in the centre · '+back+' Back':'Hold '+use+' Play darts'+j.darts.score(p.index)
  case 'swing':return use+' Push the hammock'
  case 'board':return use+(j.request?' Join the boat':' Board the boat')
  case 'wait':return 'Waiting for '+other+'  '+back+' Cancel'
  case 'accept':return use+(j.request==='enter'?' Enter':' Leave')+'  '+back+' Stay'
  case 'enter':return use+' Go inside together'
  case 'inspect':return use+' Check the lock'
  case 'lift':return use+' Lift it out'
  case 'box':return use+(j.request?' Open it together':' Invite '+other+' to open')
  case 'leave':return use+' Back to the dock'
  case 'read':return use+' '+memoryAt(p)!.action
  case 'pitch':return 'Hold '+use+' Pitch '+(a.id?'teal':'gold')+' tent'
  case 'collect':return use+' Gather dry wood'
  case 'gather':return 'Find dry wood · '+count(c.wood)+' / 2'
  case 'ignite':return 'Hold '+use+' Strike flint'
  case 'catch':return 'Keep a fish for supper'
  case 'cook':return use+' Cook supper'
  case 'supper':return canRest(c)?'Head to a tent to rest':'Finish pitching the tents'
  case 'rest':return use+' Invite '+other+' to sleep'
  case 'stones':return p.z>last[1]-.43?'↑ Back to camp':'↑ Camp · ↓ Across the stones'
  case 'water':
   if(j.stage==='pier'&&!j.key&&lastBoards(p)&&!canNet(p,w.ps[1-p.index]))return use+' Aim  ·  '+net+' Reach with net'
   return use+' Aim  ·  Hold to cast'
  default:
   if(j.stage==='room')return 'Look around the room'
   if(j.stage==='pier')return j.key?'Walk to the camper':'Explore the shore'
   if(byMooring(p.x)&&p.z>riverEdge(p.x)-1.46)return 'Cast clear of the mooring'
   return p.limited?'Wait for '+other:c.phase==='morning'?'Walk to the water':'Look for a golden glint'
 }
}
