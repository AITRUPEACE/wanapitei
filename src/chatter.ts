import type {World} from './sim.ts'
import {lines} from './journey/lines.ts'
import type {Seat} from './trip.ts'

type Cue=keyof typeof lines
type Speech=readonly [Seat,string]
const order: Cue[]=['water','woods','bass','another','flint','dusk','morning','sail','lake','porch','room']
export const heardMask=(1<<order.length)-1
const bit=(key:Cue)=>1<<order.indexOf(key)

export class Chatter{
 heard=0
 private current:Cue|null=null
 private pos=0
 private tick=0
 private wait=132
 private place=''
 private pending=new Set<Cue>()
 private line:Speech|null=null

 // The joke on the pier keeps its original timing and is spoken over the
 // appropriate camper instead of competing with the objective banner.
 dock(w:World):Speech|null{
  const j=w.journey
  if(j.stage!=='pier'||!j.lineTime)return null
  if(j.line.startsWith('Mish  ·  '))return [0,j.line.slice(9)]
  if(j.line.startsWith('Cris  ·  '))return [1,j.line.slice(9)]
  return null
 }
 private quiet(w:World){
  return !!w.shot||w.journey.darts.aim.some(Boolean)||w.invited||!!w.journey.request||w.journey.stage==='gift'||
   w.tackle?.showing||w.toastTime.some(s=>s>0)||w.meal>0||
   w.ps.some(p=>p.f&&['bite','reel','land'].includes(p.f.phase))
 }
 speaking(w:World){
  if(!w.camp||this.quiet(w))return null
  if(w.journey.lineTime>0)return this.dock(w)
  return this.line
 }
 private offer(key:Cue){if(!(this.heard&bit(key))&&this.current!==key)this.pending.add(key)}

 step(w:World){
  const c=w.camp,j=w.journey
  if(!c||!w.tackle)return
  const place=j.stage==='bank'?c.phase:j.stage
  if(place!==this.place){
   this.current=null;this.line=null;this.pending.clear()
   this.place=place;this.wait=place==='ride'?65:132
  }
  if(place==='evening'){
   this.offer('water')
   if(w.ps.some(p=>p.x< -3.67||p.z< -3.75))this.offer('woods')
   if(w.ps.some(p=>p.x< -6.4||p.z>1.41)||w.time>25)this.offer('bass')
   if(c.fireLit&&!c.supper)this.offer('flint')
   if(c.supper)this.offer('dusk')
  }
  if(place==='morning')this.offer('morning')
  if(place==='ride')this.offer(j.boat.s<80?'sail':'lake')
  if(place==='pier'&&w.ps.some(p=>p.z< -1.44))this.offer('porch')
  if(place==='room')this.offer('room')
  const another=w.tackle.special&&['evening','morning','pier'].includes(place)
  if(another&&!w.ps[0].f)this.offer('another')
  else{
   this.pending.delete('another')
   if(this.current==='another'){this.current=null;this.line=null;this.wait=147}
  }
  if(this.quiet(w)||j.lineTime>0)return
  if(this.wait>0){this.wait--;return}
  if(!this.current){
   const cue=this.pending.has('another')?'another':this.pending.values().next().value
   if(!cue)return
   this.current=cue;this.pending.delete(cue);this.pos=0;this.tick=0
  }
  const exchange=lines[this.current]
  const sentence=exchange[this.pos]
  this.line=sentence
  if(++this.tick<Math.max(164,65+sentence[1].length*3.22))return
  this.tick=0;this.line=null
  if(++this.pos===exchange.length){
   this.heard|=bit(this.current)
   this.current=null;this.wait=place==='ride'?155:244
  }else this.wait=23
 }
}
