// One short buffer of filtered noise makes the little material sounds.
// These cues share the river's mute button and never use the simulation RNG.
export type MaterialSound='stone'|'log'|'tap'|'flint'|'canvas'|'serve'|'splash'|'sizzle'|'dart'
type Hit=[delay:number,frequency:number,quality:number,length:number,level:number]
const sounds:Record<MaterialSound,Hit[]>={
 stone:[[0,810,6,.081,.45],[.024,2180,9,.057,.25],[.084,501,3,.064,.21]],
 log:[[0,196,3.6,.15,.6],[0,523,2,.071,.26],[.05,183,3,.105,.46]],
 tap:[[0,378,3.3,.1,.49],[0,1960,6,.052,.32]],
 flint:[[0,4400,2,.037,.14],[.07,2810,3,.054,.21],[.105,480,1,.65,.14]],
 canvas:[[0,810,.61,.3,.066],[.11,2498,.87,.22,.042]],
 serve:[[0,1805,13,.142,.21],[.081,3024,9,.105,.146]],
 splash:[[0,465,.95,.284,.18],[.084,1790,1.2,.26,.061],[.114,600,7,.19,.185]],
 sizzle:[[0,2544,.61,1.2,.048],[.29,4111,1.06,1.29,.036],[.57,1546,.83,1.36,.03]],
 dart:[[0,388,2,.128,.38],[.012,1531,4,.06,.15]]
}
export function effects(){
 let ctx:AudioContext|undefined,buffer:AudioBuffer|undefined,bus:GainNode|undefined
 let failed=false
 function wake(){
  if(failed)return
  try{
   if(!ctx){
    ctx=new AudioContext()
    buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.5),ctx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    bus=ctx.createGain();bus.gain.value=.54;bus.connect(ctx.destination)
   }
   if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
   bus!.gain.value=.54
  }catch{failed=true}
 }
 function play(name:MaterialSound){
  if(!ctx||!bus||!buffer||ctx.state!=='running')return
  for(const [delay,freq,q,duration,volume] of sounds[name]){
   const at=ctx.currentTime+delay
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
   filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q
   source.buffer=buffer
   gain.gain.setValueAtTime(.0001,at)
   gain.gain.linearRampToValueAtTime(volume,at+(name==='sizzle'?.11:.004))
   gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
   source.connect(filter).connect(gain).connect(bus)
   source.start(at);source.stop(at+duration)
  }
 }
 return {play,wake,mute(){if(bus)bus.gain.value=0}}
}
