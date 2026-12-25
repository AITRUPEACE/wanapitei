import type {MaterialSound} from './foley.ts'
import {Chatter} from './chatter.ts'
import {Tackle,type BaitAction} from './tackle.ts'
import {Craft,duration,goal,pinned,type BuildWork,type CraftAction} from './craft.ts'
import {Journey,pierValid,pierProps,roomValid,type TravelAction} from './journey/story.ts'
import {bridge,crossing,first,last,arrivals,bankHeight,campSolids,chairs,FIRE,inRiver,byMooring,obstacles,onBank,openBank,riverEdge,tents,traySpot,woodPiles} from './river/layout.ts'
export {chairs,FIRE,tents,traySpot,woodPiles} from './river/layout.ts'
import {applyCamp,canRest,newCamp,type Camp,type CampEvent,type Seat} from './trip.ts'
import {castStep,line,type Fishing,H,MAX_LINE,MIN_CAST,MAX_CAST,aiming,profiles,range,setRodAside} from './feel.ts'
export const YAW=.335, PITCH=.725, CY=Math.cos(YAW), SY=Math.sin(YAW), SP=Math.sin(PITCH),CP=Math.cos(PITCH)
export const DOCK=2.06, TIP=4.72, WORLD_LIMIT=11.5
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
export const mix=(x:number,y:number,q:number)=>x+(y-x)*q
export const deltaAngle=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const shore=(x:number)=>.56+.28*Math.sin(.99*x+.15)+.18*Math.cos(1.83*x)+.36*Math.sin(.43*x)
export function deck(x:number,z:number){return z>.15&&z<TIP+.1&&Math.abs(x-DOCK)<1.14}
export function ground(x:number,z:number,river=false){return river?bankHeight(x,z):deck(x,z)? .36+.04*clamp((z-.15)*3,0,1):.36}
export const pitchTicks=48, strikeTicks=60
export const shotTicks={arrival:180,sleep:360}
export type Interlude = keyof typeof shotTicks | 'dawn'
export type Work = BuildWork | {kind:'pitch'|'ignite',id:Seat,ticks:number,total:number}
export type Interaction = {kind:'pitch'|'collect',id:Seat}
 | BaitAction | CraftAction | {kind:TravelAction}
 | {kind:'stones'|'ignite'|'cook'|'gather'|'catch'|'supper'|'rest'|'answer'|'waiting'
        |'rod'|'net'|'walk'|'water'|'fire'}
export const forest=[[-6.3,-2.8,1.07],[-6.82,-5.56,.76],[-9.6,-2.45,.95],[4.97,-3.7,.96],[6.55,-1.44,.64],[8.7,-4.3,.91],[.96,-7.53,.95],[-2.93,-7.5,.88]]
export const boulders=[[-6.24,-.59,.71],[-7.91,-.22,.86],[-9.5,-4.2,.71],[3.14,-4.18,.68],[7.22,-4,.51],[9.33,-1.47,.93],[-5.91,-6.46,.62]]
export const blockers:number[][]=[
 ...campSolids,
 ...forest.map(([x,z])=>[x,z,.32]),...boulders.map(([x,z,s])=>[x,z,s*.9])]
for(const side of [-1,1])for (const z of [.13,2.31,4.49]) blockers.push([DOCK+side*.9,z,.10])
export function valid(x:number,z:number,river=false){
 if(river)return onBank(x,z)
 if(x< -10.6||x>10.6||z< -7.33)return false
 if(z>shore(x)-.19&&(Math.abs(x-DOCK)>.89||z>TIP-.17))return false
 for(const [a,b,r]of blockers)if((x-a)**2+(z-b)**2<(r+.243)**2)return false
 return true
}
export type Controls={x:number,z:number,act:boolean,pressed:boolean,cancel:boolean,net:boolean,run:boolean,digital?:boolean}
export const empty=():Controls=>({x:0,z:0,act:false,pressed:false,cancel:false,net:false,run:false})
export const species=profiles.map(p=>p.name)
export type Angler={index:Seat,river:boolean,work:Work|null,x:number,z:number,px:number,pz:number,vx:number,vz:number,angle:number,steps:number,
 f:Fishing|null,dir:number,which:number,cm:number,caught:number,kept:number,helped:number,casts:number,
 limited:boolean,help:boolean,toast:string,ttl:number}
function actor(index:Seat,x:number,z:number):Angler{
 return {index,river:false,work:null,x,z,px:x,pz:z,vx:0,vz:0,angle:YAW+(index?-.23:.12),steps:0,
 f:null,dir:0,which:0,cm:0,caught:0,kept:0,helped:0,casts:0,limited:false,help:false,toast:'',ttl:0}
}
export function waterHere(p:Angler) {
 const side=p.x-DOCK
 if(Math.hypot(p.x-FIRE[0],p.z-FIRE[1])<1.69)return false
 if(p.river){
   if(crossing(p.x,p.z)||byMooring(p.x))return false
   if(p.x> -10.84&&p.x< -8.27&&p.z>1.15)return false
   return p.z>riverEdge(p.x)-1.34&&!!sector(p)
  }
 if(deck(p.x,p.z)&&p.z>.53)return true
 return p.z>shore(p.x)-1.34 && Math.abs(side)>1.21
}
export function actionHere(p:Angler){
 return Math.hypot(p.x-FIRE[0],p.z-FIRE[1])<1.69?'fire':waterHere(p)?'water':'walk'
}
// Rocks visible in the rapids also mask the casting area. One layout for art and simulation.
export const rapids=[
 [-7.68,5.7,.57],[-8.19,6.19,.33],[-7.53,8.03,.42],[-6.91,9.31,.31],
 [-9.48,4.82,.57],[-9.1,5.16,.25],[-10.35,5.81,.58],[-9.15,7.42,.53],
 [-10.64,7.92,.43],[-10.87,8.67,.37],[-9.33,9.31,.46],[-8.93,10.02,.28],
 [-11.8,4.16,.52],[-12.14,5.26,.53],[-12.34,6.41,.44],[-12.55,9.52,.57],
 [-13.29,3.03,.46],[-13.65,3.76,.67],[-14.21,4.45,.37],[-14.88,6.72,.47],
 [-15.61,3.88,.38],[-16.2,5.6,.71],[-15.63,7.92,.44],[-16.82,9.43,.6]
]
export function clearWater(x:number,z:number,pad=0,river=false){
 if(river)return inRiver(x,z,pad)
 if(z<shore(x)+.34+pad||z<TIP+.22+pad&&Math.abs(x-DOCK)<1.29+pad)return false
 if(((x-4.19)/(1.15+pad))**2+((z-2.16)/(1.97+pad))**2<1)return false
 if(x< -6.1&&z>2.18)for(const [a,b,s] of rapids)if((x-a)**2+(z-b)**2<(s+.16+pad)**2)return false
 return true
}
function openRay(p:Angler,theta:number){
 const dx=Math.sin(theta),dz=Math.cos(theta)
 if(p.river&&!openBank(p.x,p.z,dx,dz))return false
 for(let d=MIN_CAST;d<MAX_LINE+.06;d+=.13)
  if(!clearWater(p.x+dx*d,p.z+dz*d,.089,p.river))return false
 return true
}
type Sector={low:number,high:number,start:number}
const lanes=new WeakMap<Angler,{x:number,z:number,river:boolean,result:Sector|null}>()
function sector(p:Angler){
 const last=lanes.get(p)
 if(last&&last.x===p.x&&last.z===p.z&&last.river===p.river)return last.result
 const result=findSector(p)
 lanes.set(p,{x:p.x,z:p.z,river:p.river,result})
 return result
}
function findSector(p:Angler){
 const preferred=!p.river&&deck(p.x,p.z)?(p.z<2.8?-.88:p.index?.62:-.12):p.index?.51:-.14
 // Pick a continuous open sector. A reticle cannot jump over a rock while charging.
 let low=0,high=0,best=-Infinity,start:number|null=null
 for(let i=-61;i<=71;i++){
  const t=i*.02
  if(i<71&&openRay(p,t)){
   if(start===null)start=t
  }else if(start!==null){
   const end=t-.02
   const score=end-start-.27*Math.abs(preferred-clamp(preferred,start,end))
   if(score>best&&(!p.river||end-start>.059)){best=score;low=start;high=end}
   start=null
  }
 }
 if(best===-Infinity)return null
 const pad=Math.min(.14,(high-low)/3)
 return {low,high,start:clamp(preferred,low+pad,high-pad)}
}
export function newCast(p:Angler){
 const arc=sector(p)
 return arc?line(arc.low,arc.high,arc.start,p.casts*3+p.index):null
}
export function landingRange(p:Angler,bearing:number){
 const dx=Math.sin(bearing),dz=Math.cos(bearing)
 // Work inwards. A clear pocket behind the dock is not a valid landing path.
 for(let d=MIN_CAST-.04;d>=1.18;d-=.07)
  if(!clearWater(p.x+dx*d,p.z+dz*d,.059,p.river))return Math.min(MIN_CAST,d+.08)
 return 1.22
}
function aimRod(f:Fishing,c:Controls){
 if(c.digital){
  if(c.x)f.goal=f.bearing+c.x*H*1.59
  else if(c.z)f.goal=c.z>0?YAW:(f.low+f.high)/2
 }else if(Math.hypot(c.x,c.z)>.11){
  // Undo the orthographic foreshortening. Point down the screen towards the water.
  if(c.z>0||Math.abs(c.x)>.08){
   const side=c.x>0?f.high:f.low
   const theta=c.z>0?YAW+Math.atan2(c.x,c.z/SP):side
   f.goal=theta
  }
 }
 f.goal=clamp(f.goal,f.low,f.high)
 f.bearing+=clamp(f.goal-f.bearing,-H*4.6,H*4.6)
}
export function floatPose(p:Angler){
 const f=p.f!,d=aiming(f)?range(f):f.distance
 return {x:p.x+d*Math.sin(f.bearing),z:p.z+d*Math.cos(f.bearing)}
}
export function canNet(p:Angler,q:Angler){return !p.f&&q.f?.phase==='reel'&&Math.hypot(p.x-q.x,p.z-q.z)<2.65}
function tell(p:Angler,msg:string,sec=2){p.toast=msg;p.ttl=sec}
export class World {
 ps=[actor(0,...arrivals[0]),actor(1,...arrivals[1])]
 time=0; cooked=0; meal=0
 journey=new Journey()
 craft:Craft|null=null
 tackle:Tackle|null=null
 chat=new Chatter()
 toastTime=[0,0]
 toasts=0
 effectCount=0;effect:MaterialSound|null=null
 cue(name:MaterialSound){this.effect=name;this.effectCount++}
 camp:Camp|null=null
 shot:Interlude|null=null
 shotTick=0
 dusk=0
 fireAge=0

 startTrip(detailed=true){
  Object.assign(this,new World())
  this.camp=newCamp()
  if(detailed){this.craft=new Craft();this.tackle=new Tackle()}
  for(const p of this.ps)p.river=true
  this.shot='arrival'
  this.shotTick=0
 }

 get stock(){return this.ps[0].kept+this.ps[1].kept-this.cooked}
 get invited(){return !!this.camp?.restVotes.some(Boolean)}

 private changeCamp(event:CampEvent){
  if(!this.camp)return
  const result=applyCamp(this.camp,event,this.stock)
  if(this.camp===result.camp)return
  this.camp=result.camp
  this.cooked+=result.consumeFish
  if(result.consumeFish)this.meal=5
  if(this.camp.phase==='morning'){
   this.toastTime=[0,0]
   this.shot='sleep'
   this.shotTick=0
   this.meal=0
   for(const p of this.ps){p.work=null;p.ttl=0;p.vx=p.vz=0}
  }
 }

 // Hold all movement and rod clocks while a shot owns the camera.
 private advanceShot(inputs:Controls[]){
  const shot=this.shot!
  const pressed=inputs.some(c=>c.pressed)
  if(shot==='dawn'){
   this.shotTick=Math.min(this.shotTick+1,21)
   if(pressed)this.shot=null
   return
  }
  if(++this.shotTick<shotTicks[shot]&&!pressed&&!inputs.some(c=>c.cancel))return
  this.shotTick=0
  if(shot==='arrival'){this.shot=null;return}
  this.shot='dawn'
  this.dusk=0
  // Both skipping and watching the night end at the same unobstructed spawn.
  for(const [i,p] of this.ps.entries()){
   p.px=p.x=arrivals[i][0];p.pz=p.z=arrivals[i][1];p.angle=YAW+(i?-.23:.12)
   p.vx=p.vz=0;p.help=p.limited=false
  }
 }

 // The HUD and the fixed step ask the same question. Rod users can always finish a catch.
 interaction(p:Angler):Interaction {
  if(p.f)return {kind:'rod'}
  if(p.help)return {kind:'net'}
  const c=this.camp
  const ordinary=actionHere(p)
  const stones=crossing(p.x,p.z)
  if(!c)return {kind:ordinary}
  const bait=this.tackle&&!this.tackle.state.bait[p.index]?this.tackle.near(p,this.journey.stage==='pier'):null
  const fishing=bait&&(bait.kind!=='needBait'||ordinary==='water')?bait:null
  if(c.phase==='morning'){
   const action=this.journey.action(p)
   if(action)return {kind:action}
   if(this.journey.stage==='room')return {kind:'walk'}
   return fishing??{kind:p.river&&stones?'stones':ordinary==='fire'?'walk':ordinary}
  }
  if(this.invited)return {kind:c.restVotes[p.index]?'waiting':'answer'}
  if(stones)return {kind:'stones'}
  const dist=([x,z]:number[])=>Math.hypot(p.x-x,p.z-z)
  if(this.craft){
   const nearby=this.craft.nearby(p.x,p.z,c)
   if(nearby)return nearby
   if(ordinary==='fire'){
    const job=this.craft.atFire(c,this.stock)
    if(job)return job
   }
  }else for(const id of [0,1] as const){
   if(!c.wood[id]&&dist(woodPiles[id])<1.61)return {kind:'collect',id}
  }
  const id=dist(tents[0])<=dist(tents[1])?0:1
  // Compare distance from the edge of each prop where the hot spots meet.
  if(dist(tents[id])<2.42&&(ordinary!=='fire'||dist(tents[id])-.73<dist(FIRE))){
   if(!c.tents[id])return this.craft?{kind:'findStake'}:{kind:'pitch',id}
   if(canRest(c))return {kind:'rest'}
  }
  if(ordinary!=='fire')return fishing??{kind:ordinary}
  if(!c.fireLit)return {kind:c.wood.every(Boolean)?'ignite':'gather'}
  return {kind:c.supper?'supper':this.stock>0?'cook':'catch'}
 }

 // A fresh press starts each job. Repeating is limited to building a
 // single layer of the pit. Never carry a hold into the flint or supper.
 private build(p:Angler,c:Controls,a:Extract<CraftAction,{id:number}>){
  const craft=this.craft!
  if(a.kind==='pickup'){
   p.work=null
   if(!c.pressed||c.cancel)return false
   craft.state.piles|=1<<a.id
   this.cue('stone')
   tell(p,'Two stones · '+craft.gathered+' / 6',1)
   return true
  }
  const id=a.id,kind=a.kind,place=kind==='stone'||kind==='log'
  if(p.work&&(p.work.kind!==kind||p.work.id!==id))p.work=null
  if(c.cancel||!place&&!c.act){p.work=null;return false}
  if(c.pressed&&!p.work){
   p.work={kind,id,ticks:0,total:duration[kind]}
   p.ttl=0
   if(kind==='grill')this.cue('sizzle')
   if(kind==='unroll')this.cue('canvas')
  }
  if(!p.work)return false
  const [x,z]=goal({kind,id})
  p.vx=p.vz=0
  p.angle+=deltaAngle(p.angle,Math.atan2(x-p.x,z-p.z))*.35
  const w=p.work
  w.ticks++
  if(kind==='stake'&&(w.ticks===14||w.ticks===29))this.cue('tap')
  if(w.ticks<w.total)return true
  p.work=null
  const s=craft.state
  if(kind==='unroll'){
   s.canvas|=1<<id;this.cue('canvas');tell(p,'Hammer in both stakes',.85)
  }else if(kind==='stake'){
   s.pins|=1<<id;this.cue('tap')
   const tent=id<2?0:1
   if(pinned(s.pins,tent)){
    this.changeCamp({kind:'pitch',id:tent});tell(p,'Tent secured!',1)
   }else tell(p,'One more stake',.85)
  }else if(kind==='grill'){
   this.changeCamp({kind:'cook'});this.cue('serve')
  }else{
   const piece=kind==='stone'?s.ring++:6+s.logs++
   craft.arrivals[piece]={x:p.x,z:p.z,at:this.time,seat:p.index}
   craft.lastChange=this.time;this.cue(kind)
   if(c.act&&craft.atFire(this.camp!,this.stock)?.kind===kind)p.work={kind,id,ticks:0,total:w.total}
  }
  return true
 }

 // Only the initial press starts work. A held button can't spend another resource.
 private interact(p:Angler,c:Controls,alreadyInvited:boolean){
  const a=this.interaction(p)
  if(a.kind==='pickup'||a.kind==='unroll'||a.kind==='stake'||a.kind==='grill'||a.kind==='stone'||a.kind==='log'){
   return this.build(p,c,a)
  }
  if(a.kind==='pitch'||a.kind==='ignite'){
   const id=a.kind==='pitch'?a.id:0
   if(p.work&&(p.work.kind!==a.kind||p.work.id!==id))p.work=null
   if(c.pressed&&c.act&&!p.work){
    p.work={kind:a.kind,id,ticks:0,total:a.kind==='pitch'?pitchTicks:strikeTicks}
    p.ttl=0
   }
   if(!c.act||c.cancel)p.work=null
   if(p.work){
    const [x,z]=a.kind==='pitch'?tents[id]:FIRE
    p.vx=p.vz=0
    p.angle+=deltaAngle(p.angle,Math.atan2(x-p.x,z-p.z))*.31
    if(++p.work.ticks>=p.work.total){
     this.changeCamp(a.kind==='ignite'?{kind:'ignite'}:{kind:'pitch',id})
     if(a.kind==='ignite')this.cue('flint')
     p.work=null
     tell(p,a.kind==='pitch'?'Tent pitched':'Fire lit',1)
    }
    return true
   }
  }else p.work=null
  if(c.cancel||!c.pressed)return false
  switch(a.kind){
   case 'worm':case 'dig':
    this.tackle!.take(p,a)
    tell(p,a.kind==='worm'?'Hook baited · Ready to cast':'Found a worm under the box',.92)
    this.cue('canvas')
    return true
   case 'collect':
    this.changeCamp(a)
    this.cue('log')
    tell(p,this.craft?'Two logs · '+2*this.camp!.wood.filter(Boolean).length+' / 4':'Dry wood · '+this.camp!.wood.filter(Boolean).length+' / 2',1.1)
    break
   case 'roast':
    this.toastTime[p.index]=5.4
    this.toasts|=1<<p.index
    p.angle=Math.atan2(FIRE[0]-p.x,FIRE[1]-p.z)
    this.cue('canvas')
    return true
   case 'cook':this.changeCamp({kind:'cook'});break
   case 'rest':
   case 'answer':
    // A simultaneous press before the invitation was visible is not consent.
    if(a.kind==='rest'||alreadyInvited)this.changeCamp({kind:'rest',seat:p.index})
    return true
   case 'water':
    p.f=newCast(p)
    if(!p.f){tell(p,'Try a clearer patch of water');return true}
    aimRod(p.f,c)
    p.dir=p.f.bearing;p.angle=p.dir;p.vx=p.vz=0;p.ttl=0
    return true
   case 'fire':
    if(this.stock>0){this.cooked++;this.meal=4}
    else tell(p,'Keep a fish for supper')
    break
   case 'walk':if(!this.camp)tell(p,'Head to the water',1.65);break
  }
  return false
 }

 pause(){
  this.journey.cancel()
  for(const p of this.ps){p.work=null;if(p.f)setRodAside(p.f)}
  if(this.invited)this.changeCamp({kind:'cancelRest'})
 }
 step(inputs:Controls[]){
  const pack=this.tackle
  // Hold both players and every rod clock while the find is on screen.
  if(pack?.showing){
   pack.age++
   if(pack.age>=302&&inputs[0].pressed&&!inputs[0].cancel){pack.state.luck='found';this.cue('splash')}
   return
  }
  if(this.shot){this.advanceShot(inputs);return}
  this.time+=H;this.meal=Math.max(0,this.meal-H)
  const ps=this.ps, c0=this.camp
  for(const i of [0,1]){
   const c=inputs[i]
   this.toastTime[i]=c.cancel||c.pressed||c.x||c.z?0:Math.max(0,this.toastTime[i]-H)
  }
  if(c0?.phase==='evening'){
   const target=c0.supper?1:c0.fireLit?.55:.16
   this.dusk=Math.min(target,this.dusk+H*.21)
   if(c0.fireLit)this.fireAge+=H
  }
  this.chat.step(this)
  const j=this.journey
  if(c0?.phase==='morning'&&j.step(ps,inputs,canNet))return
  if(j.stage==='pier'&&j.darts.impact)this.cue('dart')
  const invited=this.invited
  // A shared pickup can reveal a different action at the very same spot.
  // Never repurpose seat two's simultaneous press based on seat one's success.
  const intended=c0&&inputs[1].pressed?this.interaction(ps[1]):null
  // Declining on either pad beats accepting on the other. Don't leak the other A to a rod.
  const declined=invited&&ps.some(p=>!p.f&&inputs[p.index].cancel)
  if(declined)this.changeCamp({kind:'cancelRest'})
  for(const p of ps){
   const c=inputs[p.index],q=ps[1-p.index]
   p.px=p.x;p.pz=p.z;p.limited=false;p.ttl=Math.max(0,p.ttl-H)
   if(j.waiting===p.index||(j.consumed&(1<<p.index))!==0){p.help=false;p.vx=p.vz=0;continue}
   p.help=!!canNet(p,q)&&c.net
   if(p.f){
    const f=p.f
    if(f.phase==='land'){
     p.angle+=deltaAngle(p.angle,YAW)*.137
     f.age++
     if(f.age<=24)continue
     if(c.cancel||c.pressed){
      if(c.pressed){p.kept++;tell(p,c0?.phase==='morning'?'Fish kept':'Kept for supper')}
      else tell(p,j.stage==='pier'?'Back in the lake':'Back in the river')
      pack?.settle(p)
      p.f=null
     }
    }else if(c.cancel){p.f=null;tell(p,'Line in',1)}
    else{
     const help=!q.f&&inputs[q.index].net&&Math.hypot(p.x-q.x,p.z-q.z)<2.65
     const rare=p.index===0&&pack?.special
     if(rare&&(f.phase==='bite'||f.phase==='reel')){
      f.age++
      if(f.phase==='bite'&&c.pressed){f.phase='reel';f.age=0}
      if(f.phase==='reel'){
       f.reeling=c.act
       if(c.act)f.distance=Math.max(.84,f.distance-H*3.26)
       f.tension=c.act?.36:.085
       f.stamina=(f.distance-.84)/(f.cast-.84)
       if(f.distance<=.84){
        p.f=null;pack.state.luck='show';pack.state.bait[0]=false
        pack.age=0;this.cue('splash')
        return
       }
      }
      continue
     }
     if(aiming(f)&&(f.phase!=='charge'||c.act))aimRod(f,c)
     const preparing=aiming(f),flying=f.phase==='flight'
     castStep(f,c,help,angle=>landingRange(p,angle),p.river?-1:1)
     if(flying&&(f.phase as string)==='drift'){
      this.cue('splash')
      if(rare)f.biteTicks=101
      else j.splash(p)
     }
     if(preparing&&f.phase==='flight'){p.which=f.kind;p.cm=f.cm;p.casts++}
     p.dir=f.bearing
     p.angle+=deltaAngle(p.angle,p.dir)*.28
     if((f.phase as string)==='land'){
      p.caught++
      if(f.assisted){q.helped++;tell(q,'Net assist!')}
     }
    }
    continue
   }
   if(declined)continue
   if(p.index===1&&intended&&(this.camp!==c0||this.craft)){
    const now=this.interaction(p)
    if(now.kind!==intended.kind||('id' in now&&'id' in intended&&now.id!==intended.id))continue
   }
   if(this.interact(p,c,invited)){
    if(this.shot)return
    continue
   }
   const mag=Math.max(1,Math.hypot(c.x,c.z)),speed=(c.run?5:3.22)/mag
   const vx=(c.x*CY+c.z*SY)*speed,vz=(-c.x*SY+c.z*CY)*speed
   const k=1-Math.exp(-H*(vx||vz?19:25))
   p.vx=mix(p.vx,vx,k);p.vz=mix(p.vz,vz,k)
   let dx=p.vx*H,dz=p.vz*H
   const r=Math.hypot(p.x-q.x,p.z-q.z)
   if(r>WORLD_LIMIT-1.25){
    const nx=(p.x-q.x)/r,nz=(p.z-q.z)/r,out=Math.max(0,dx*nx+dz*nz)
    const remove=out*clamp(1-(WORLD_LIMIT-r)/1.25,0,1)
    dx-=remove*nx;dz-=remove*nz
    p.limited=r>WORLD_LIMIT-.55&&out>.0005
   }
   let x=p.x+dx,z=p.z+dz
   // Guide a vertical stick along the diagonal crossing. Let go to stay on the rock.
   if(p.river&&z>first[1]&&Math.abs(p.x-bridge(p.z).x)<.91&&p.z>first[1]-.31){
    z=Math.min(last[1]+.12,z)
    const lane=bridge(z).x
    x=lane+clamp(x-lane,-.335,.335)
   }
   // Resolve contacts on the ground plane. Project a blocked step onto the nearest tangent.
   const legal=(u:number,v:number)=>j.stage==='pier'?pierValid(u,v,shore(u)):
      j.stage==='room'?roomValid(u,v):valid(u,v,p.river)
   if(!legal(x,z)){
    const solids=j.stage==='pier'?pierProps:j.stage==='room'?[]:p.river?obstacles:blockers
    for(const [tx,tz,radius] of solids){
     const len=Math.hypot(x-tx,z-tz)
     if(len<radius+.243&&len>0){
      x=tx+(x-tx)/len*(radius+.245)
      z=tz+(z-tz)/len*(radius+.245)
     }
    }
    if(!legal(x,z)){
     if(legal(p.x+dx,p.z)){x=p.x+dx;z=p.z}
     else if(legal(p.x,p.z+dz)){x=p.x;z=p.z+dz}
     else {x=p.x;z=p.z}
    }
   }
   if(Math.hypot(x-q.x,z-q.z)<=WORLD_LIMIT+.001){p.x=x;p.z=z}
   p.steps+=Math.hypot(p.x-p.px,p.z-p.pz)*4.7
   if(vx||vz)p.angle+=deltaAngle(p.angle,Math.atan2(vx,vz))*.26
   else if(p.help)p.angle=q.dir
  }
 }
}
export function frameFor(ps:Angler[],aspect:number,px=0){
 let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
 function include(x:number,z:number,h:number){
  const u=CY*x-SY*z,v=(x*SY+z*CY)*SP-h*CP
  minX=Math.min(minX,u);maxX=Math.max(maxX,u);minZ=Math.min(minZ,v);maxZ=Math.max(maxZ,v)
 }
 for(const p of ps){
  const rise=p.river?ground(p.x,p.z,true)-.36:0
  include(p.x,p.z,2.25+rise);include(p.x,p.z,.05+rise)
  if(p.f){
   const f=p.f
   if(f.phase==='land'){include(p.x,p.z,3.04+rise);continue}
   const d=aiming(f)?Math.min(MAX_CAST,range(f)+.95):Math.max(f.distance,3.1)
   include(p.x+Math.sin(p.dir)*d,p.z+Math.cos(p.dir)*d,-.48)
  }
 }
 const w=maxX-minX,h=maxZ-minZ
 const fit=Math.max((w+1.9)/(.84*aspect),(h+1.3)/.69)
 const sep=Math.hypot(ps[1].x-ps[0].x,ps[1].z-ps[0].z)
 const view=Math.max(8.65+Math.max(0,sep-3.4)*.46,fit)
 return {u:(minX+maxX)/2+px,v:(minZ+maxZ)/2+.70,view,minX,maxX,minZ,maxZ}
}
