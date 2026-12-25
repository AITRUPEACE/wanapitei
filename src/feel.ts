// All time is in fixed 60 Hz steps. Distances are horizontal metres in the river.
export const H=1/60, MIN_CAST=2.8, MAX_CAST=7.4, MAX_LINE=9.2
export const POWER_TICKS=72, COMMIT_TICKS=9, WARN=.78
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n))
const smooth=(n:number)=>n*n*(3-2*n)
export type Phase='aim'|'charge'|'flight'|'drift'|'bite'|'reel'|'land'
export type RodInput={x:number,z:number,pressed:boolean,act:boolean,digital?:boolean}
export const setRodAside=(f:Fishing)=>{
 if(f.phase==='charge'){enter(f,'aim');f.power=0}
 f.primed=false;f.reeling=false
}
// The last two fields set the duration and speed of a run. Fish can turn before a run ends.
export const profiles=[
 {name:'Yellow perch',   cm:22, strength:.87, run:1.18, speed:1.44},
 {name:'Smallmouth bass',cm:36, strength:1.13,run:1.61, speed:1.94},
 {name:'Brook trout',    cm:29, strength:1.01,run:1.24, speed:2.28},
 {name:'Walleye',        cm:39, strength:1.18,run:1.78, speed:1.51}
]
export type Fishing={
 phase:Phase,age:number,seed:number,primed:boolean,power:number,
 low:number,high:number,goal:number,bearing:number,launchAngle:number,
 cast:number,distance:number,airTicks:number,biteTicks:number,kind:number,cm:number,
 tension:number,stamina:number,rod:number,lift:number,side:number,velocity:number,
 surge:number,runTicks:number,runTime:number,burst:number,pressure:number,
 recovery:number,slips:number,assisted:boolean,reeling:boolean,ease:boolean,releaseTicks:number,
}
export function line(low:number,high:number,angle:number,seed:number):Fishing {
 return {phase:'aim',age:0,seed,primed:true,power:0,low,high,goal:angle,bearing:angle,launchAngle:angle,
  cast:MIN_CAST,distance:MIN_CAST,airTicks:0,biteTicks:0,kind:0,cm:0,
  tension:0,stamina:1,rod:0,lift:0,side:0,velocity:0,surge:0,runTicks:0,runTime:0,burst:0,pressure:0,
  recovery:0,slips:0,assisted:false,reeling:false,ease:false,releaseTicks:0}
}
function enter(f:Fishing,phase:Phase){f.phase=phase;f.age=0}
export function aiming(f:Fishing){return f.phase==='aim'||f.phase==='charge'}
export function range(f:Fishing){return MIN_CAST+f.power*(MAX_CAST-MIN_CAST)}
function cast(f:Fishing){
 f.cast=f.distance=range(f)
 f.launchAngle=f.bearing
 f.airTicks=Math.round(17+f.cast*3.65)
 // Distance changes the species pool. The same throw stays deterministic for tests.
 const pool=f.cast<4.35?[0,2,0,1]:f.cast<6.1?[1,2,3,0]:[3,1,2,3]
 f.kind=pool[f.seed%4]
 f.cm=profiles[f.kind].cm+((f.seed*7+Math.round(f.cast*2))%12)
 f.biteTicks=123+((f.seed*29+Math.round(f.cast*14))%91)
 enter(f,'flight')
}
function run(f:Fishing){
 const spec=profiles[f.kind]
 const outward=f.high-f.bearing, inward=f.bearing-f.low
 const pick=f.burst===0?(f.seed%2?-1:1):-f.side
 f.side=outward<.13?-1:inward<.13?1:pick
 f.runTicks=Math.round(60*spec.run*(.9+.1*((f.seed+f.burst*7)%3)))
 f.runTime=0;f.burst++
}
export function cue(f:Fishing){
 // An arrow names the player's input, the opposite of the force at the end of the line.
 return f.phase==='reel'&&f.recovery===0&&f.runTime<f.runTicks*.925&&f.stamina>.03?-f.side:0
}
function fight(f:Fishing,c:RodInput,net:boolean,landingAt:(angle:number)=>number) {
 const fish=profiles[f.kind]
 f.rod+=(c.x-f.rod)*.165
 f.lift+=(-c.z-f.lift)*.14
 f.runTime++
 const beat=f.runTime/f.runTicks
 const gap=(fish.speed>2?57:83)+f.burst%3*9
 if(f.runTime>=f.runTicks+gap&&f.stamina>.03)run(f)
 const running=beat<1&&f.runTime>0
 const effort=running?(.10+.90*smooth(clamp(beat*2.65,0,1)))*smooth(clamp((1-beat)*4.2,0,1)):0
 const size=1+(f.cm-fish.cm-5)*.011
 f.surge=effort*fish.strength*size*(.29+.71*f.stamina)
 // Rod displacement transfers side pressure to the hook. The fish still has inertia.
 f.pressure=clamp(-f.side*f.rod,-1,1)
 const good=Math.max(0,f.pressure),bad=Math.max(0,-f.pressure)
 const force=f.side*f.surge*fish.speed
 const speed=force+f.rod*(.36+.84*f.surge)+(.11*Math.sin(f.age*H*3.6))
 f.velocity+=(speed-f.velocity)*.087
 const angle=f.bearing+f.velocity*H/Math.max(1.6,f.distance)
 f.bearing=clamp(angle,f.low,f.high)
 if(f.bearing!==angle){
  f.velocity*=-.23
  if(running&&Math.sign(force)===Math.sign(angle-f.bearing)){
   f.runTime=Math.max(f.runTime,Math.floor(f.runTicks*.81))
  }
 }
 // Slack, rod lift and the drag clutch all compete with the spool. A strong fish
 // gets line back on a run. Side pressure turns the run and tires the fish out.
 const landing=landingAt(f.bearing)
 f.assisted=net&&f.distance<=landing+1.62
 f.reeling=c.act&&f.recovery===0
 const pulling=f.reeling?1:0
 const load=.105+.378*pulling+f.surge*(.55+.29*pulling+.18*bad-.285*good)+.166*f.lift
 // Leave enough travel between the warning stripe and a slipping drag for a human response.
 const strain=(clamp(f.recovery>0?.19:load,.035,1.46)-f.tension)*(f.recovery>0?.135:.089)
 f.tension+=Math.min(strain,H*(f.tension>.68?.52:1.33))
 if(f.tension>=1&&f.recovery===0){
  f.recovery=48;f.slips++;f.tension=1;f.reeling=false
 }
 if(!f.ease&&f.tension>=WARN)f.releaseTicks=29
 if(f.releaseTicks>0)f.releaseTicks--
 f.ease=f.tension>=WARN||f.ease&&(f.releaseTicks>0||f.tension>.54)
 const clutch=f.recovery>0
 const tire=clutch?.004:(.019+.032*pulling+.037*f.surge+good*f.surge*.198+
  Math.max(0,f.lift)*.041+Number(f.assisted)*.055)*clamp(f.tension*2,.1,1.25)
 f.stamina=Math.max(0,f.stamina-tire*H)
 const pay=clutch?1.12+.34*f.surge:f.surge*(1.03-.89*good+.28*bad)+(!f.reeling?.062:0)
 const wind=f.reeling?(.89+.29*f.lift+.1*Number(f.assisted))*clamp(1.14-f.surge*(.88-.48*good),.05,1.15):0
 const reach=landing+(f.assisted?.86:0)
 // A fresh fish circles just beyond reach until it tires. A partner can net it sooner.
 const circling=Math.max(0,f.stamina-(f.assisted?.58:.32))
 f.distance=clamp(f.distance+(pay-wind)*H,landing+circling*.95,MAX_LINE)
 if(clutch)f.recovery--
 if(f.distance<=reach+.018&&circling===0&&!clutch&&(f.reeling||f.assisted)){
  f.reeling=false;enter(f,'land')
 }
}
export function castStep(f:Fishing,c:RodInput,net:boolean,landingAt:(angle:number)=>number,current=1){
 f.age++
 switch(f.phase){
 case 'aim':
 case 'charge':{
  // A tap takes out the rod. The same press can be held through the draw.
  if(f.phase==='aim'){
   if(!c.act)f.primed=false
   if(c.pressed||f.primed&&f.age>=COMMIT_TICKS){
    f.primed=false;enter(f,'charge')
   }
  }
  if(f.phase==='charge'){
   if(!c.act){cast(f);return}
   f.power=Math.min(1,(f.age+1)/POWER_TICKS)
  }
  break
 }
 case 'flight':
  if(f.age>=f.airTicks)enter(f,'drift')
  break
 case 'drift':
  // A slight downstream drift. Preserve the actual throw instead of auto-centring the float.
  f.bearing=clamp(f.launchAngle+current*.32*smooth(f.age/f.biteTicks)/f.cast,f.low,f.high)
  if(f.age>=f.biteTicks)enter(f,'bite')
  break
 case 'bite':
  if(c.pressed){enter(f,'reel');f.tension=.31;run(f)}
  break
 case 'reel':
  fight(f,c,net,landingAt)
  break
 }
}
// Minimal time accumulator. Call input sampling INSIDE the tick callback.
// Do not apply this client catch-up policy to an authoritative multiplayer clock.
export function fixedLoop(step:()=>void) {
  let previous:number|null=null,acc=0,discarded=0;
  return (seconds:number,paused=false) => {
    if(paused||previous===null){previous=paused?null:seconds;acc=0;return {alpha:0,steps:0,discarded}}
    const dt=Math.max(0,seconds-previous);previous=seconds;
    const cap=5*H;discarded+=Math.max(0,dt-cap);acc+=Math.min(cap,dt);
    let steps=0;
    while(acc+1e-10>=H && steps<5){step();acc=Math.max(0,acc-H);steps++}
    return {alpha:clamp(acc/H,0,1),steps,discarded};
  };
}
