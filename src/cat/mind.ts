// What the cat wants. Every habit is a small script that yields once per 1/60 s tick.
// It only sees CatFrame values, and nothing it does reaches the game.
import type {CatFrame} from '../companion.ts'
import {bankHeight} from '../river/layout.ts'
import {newCast,YAW,type Angler} from '../sim.ts'
import {apart,barred,fire,haunts,hideout,nooks,offLane,path,room,screened,seatBeside,stepAside,type Spot} from './places.ts'
import {poses,type Pose,type PoseName} from './poses.ts'
import {clamp,mix,wrap,type Rig} from './rig.ts'

const H = 1/60, TAU = Math.PI*2
type Script = Generator<void,void,void>
type Seat = 0|1
type Gaze = readonly [x:number, height:number, z:number]
export type Habit = 'peek'|'roam'|'watch'|'hunt'|'thank'|'sulk'|'beg'|'supper'|'sleep'|'wake'|'dodge'
const upright = new Set<PoseName>(['stand','walk','creep','hunt','bow','nibble','meerkat'])
const splashing = (rod:string|null)=>rod==='bite'||rod==='reel'||rod==='land'

export class Mind {
  habit:Habit = 'peek'
  // Milestones of the evening. Shy at first, at home by the fire later.
  met = false; fed = false; starred = false; woken = false; asleep = false
  private rig:Rig
  private frame!:CatFrame
  private script:Script|null = null
  private who:Seat = 0
  private clock = 0
  private stride = [{x:0,z:0},{x:0,z:0}] // how each person is moving
  private before:{x:number,z:number,rod:string|null,kept:number}[] = []
  private mood:{kind:'thank'|'sulk',until:number}|null = null
  private gaze:(()=>Gaze)|null = null
  private is:PoseName = 'creep'
  private paw = 0; private rub = 0; private shake = 0
  private driven = false // did the script move the cat this tick
  private seed = 0x51f15e
  private phase:CatFrame['phase'] = 'evening'; private fedPeople = false
  private blinkFrom = 1; private blinkFor = .15; private flick = [2.1,3.3]
  private visited:Spot[] = []

  constructor(rig:Rig){this.rig = rig}

  // Settle behind the pine for a new evening. A trip picked up after supper, or in the morning, finds it by the fire.
  begin(frame:CatFrame){
    this.frame = frame;this.phase = frame.phase;this.fedPeople = frame.supper
    this.before = [];this.mood = null
    this.met = this.fed = this.starred = this.asleep = this.woken = false
    if(frame.phase==='morning')this.turnIn('wake')
    else if(frame.supper){
      this.met = this.fed = this.starred = true
      this.turnIn('sleep')
    }else{
      this.rig.snap(hideout.behind.x,hideout.behind.z,hideout.heading,this.be('creep'))
      this.start('peek')
    }
  }

  step(frame:CatFrame){
    // A new morning, or a new trip. Copies, because a caller may reuse its frame.
    if(this.phase!==frame.phase||this.fedPeople&&!frame.supper)this.begin(frame)
    this.frame = frame;this.fedPeople = frame.supper;this.clock += H
    this.notice()
    const next = this.choose()
    if(next!==this.habit||!this.script)this.start(next)
    this.driven = false
    if(this.script!.next().done)this.script = null
    // A new idea in full stride still needs a few steps to stop.
    if(!this.driven&&(this.rig.speed>0||Math.abs(this.rig.spin)>.02))this.drive(0,0)
    this.live()
  }

  private get people(){return this.frame.campers}
  private rnd(){
    this.seed = Math.imul(this.seed^this.seed>>>15,0x2c1b3c6d)+0x6d2b79f5|0
    return ((this.seed^this.seed>>>14)>>>0)/4294967296
  }

  private notice(){
    for(const i of [0,1] as const){
      const p = this.people[i],b = this.before[i]
      if(b){
        // Smoothed steps. Nobody covers 30 cm in a tick, so that is a cut and not a sprint.
        const v = this.stride[i],real = apart(p,b)<.3?1/H:0
        v.x += ((p.x-b.x)*real-v.x)*.25;v.z += ((p.z-b.z)*real-v.z)*.25
        if(p.kept>b.kept){this.mood = {kind:'thank',until:this.clock+9};this.who = i}
        else if(b.rod==='land'&&!p.rod){this.mood = {kind:'sulk',until:this.clock+6};this.who = i}
      }
      this.before[i] = {x:p.x,z:p.z,rod:p.rod,kept:p.kept}
    }
    if(this.mood&&this.clock>this.mood.until)this.mood = null
  }

  private choose():Habit{
    const {frame,habit} = this,{campers} = frame,running = !!this.script
    // Found behind the pine, it might as well come out.
    if(habit==='dodge'&&running)return 'dodge'
    for(const i of [0,1] as const)if(this.underfoot(i)){this.who = i;this.met = true;return 'dodge'}
    if(frame.phase==='morning'&&!this.woken)return 'wake'
    if(frame.supper&&frame.phase==='evening')return this.starred?'sleep':'supper'
    // A fish beats everything. Stick with the same angler while it lasts.
    const lively = ([this.who,1-this.who] as Seat[]).find(i=>splashing(campers[i].rod))
    if(lively!==undefined){
      if(lively!==this.who)this.script = null
      this.who = lively
      return 'hunt'
    }
    if(!this.met)return 'peek'
    if(this.mood)return this.mood.kind
    const fish = campers[0].kept+campers[1].kept>0,out = campers.filter(c=>c.rod).length
    if(frame.fireLit&&fish&&(!out||campers.some(c=>!c.rod&&apart(c,fire)<3.4)))return 'beg'
    if(out){
      if(!campers[this.who].rod){this.who = 1-this.who as Seat;this.script = null}
      return 'watch'
    }
    return 'roam'
  }

  // Too close already, or on course to step on the cat within the next second.
  private underfoot(i:Seat){
    const p = this.people[i],v = this.stride[i],x = this.rig.x-p.x,z = this.rig.z-p.z
    // Boots that stay where they are can be a little closer.
    const pace = Math.hypot(v.x,v.z),soon = pace>.8?(x*v.x+z*v.z)/(pace*pace):0,wide = this.asleep||pace<.3?.44:.6
    return Math.hypot(x,z)<wide||soon>0&&soon<(this.asleep?.5:.8)&&Math.hypot(x-v.x*soon,z-v.z*soon)<wide-.05
  }

  private start(habit:Habit){
    this.habit = habit;this.script = this[habit]()
    this.paw = this.rub = this.shake = 0;this.asleep = false
    this.rig.ease = 7;this.rig.quick = 10;this.rig.sparkle = 1
  }

  // ---- Habits ----

  // One ear, then two eyes, then gone again.
  private *peek():Script{
    const {behind,peek,out} = hideout,shy = ()=>this.people.some(p=>apart(p,this.rig)<2.7)
    this.be('creep');this.gaze = this.nearest()
    yield* this.wait(1.2)
    yield* this.sneak(peek,.3)
    this.be('creep',{neck:.8,ear:1,pupil:1.2})
    yield* this.wait(2.4)
    this.blinkNow()
    yield* this.wait(.8)
    yield* this.sneak(behind,.55)
    yield* this.wait(1.1)
    for(let n=0;n<600&&shy();n++)yield
    yield* this.sneak(peek,.34)
    // A tilted head for the sofa, and a slow blink that means no harm.
    this.be('creep',{hip:.235,neck:1,ear:.9,pupil:1,tilt:-.3});this.gaze = this.viewer()
    yield* this.wait(1.7)
    this.blinkNow(1.2)
    yield* this.wait(1.7)
    this.gaze = this.nearest()
    yield* this.go(out,.34)
    yield* this.face(this.open(this.bearing(fire)))
    this.sit()
    yield* this.wait(3.2)
    this.met = true
  }

  // Wander somewhere, look about, and do something a cat would do there.
  private *roam():Script{
    const spot = this.pickHaunt()
    this.gaze = null
    if(!(yield* this.go(spot,mix(.42,.56,this.rnd())))){this.sit();yield* this.lookAbout(4);return}
    yield* this.face(this.bearing(spot.to),.3)
    const whim = this.rnd(),dusk = this.frame.fireLit
    if(whim<.26){this.sit();yield* this.lookAbout(3+this.rnd()*3);yield* this.groom()}
    else if(whim<.44){yield* this.stretch();this.sit();yield* this.lookAbout(4)}
    else if(whim<.62){this.be('loaf');yield* this.lookAbout(7+this.rnd()*5)}
    else if(whim<.76)yield* this.pounce()
    else{this.sit();yield* this.lookAbout(5+this.rnd()*4)}
    if(dusk&&this.rnd()<.4)yield* this.stars(4)
  }

  // Keep an angler company, a stride and a half away.
  private *watch():Script{
    const at = {...this.people[this.who]},seat = this.seat(),there = apart(this.rig,seat)<.45||(yield* this.go(seat,.66))
    yield* this.face(this.shoreward(),.22)
    this.sit({ear:.7})
    for(let n=1;;n++){
      if(apart(at,this.people[this.who])>.9)return
      this.gaze = this.rnd()<.7?this.water():this.person(this.who)
      yield* this.wait(1.3+this.rnd()*2.4)
      // Try again once the way might be clear.
      if(!there&&n%3===0)return
      if(n%5===0&&this.rnd()<.6)yield* this.groom()
    }
  }

  // Ears first, then the whole cat.
  private *hunt():Script{
    const rod = ()=>this.people[this.who].rod,landed = ()=>rod()==='land'
    // Too exciting to stay hidden.
    this.met = true
    this.gaze = this.water();this.rig.quick = 14
    if(!upright.has(this.is))this.sit({ear:1,pupil:1.2,neck:1.2,wag:.3,beat:5})
    yield* this.wait(.35)
    const seat = this.seat()
    if(apart(this.rig,seat)>.6)yield* this.go(seat,1.2)
    this.gaze = this.water()
    if(!landed())yield* this.face(this.shoreward(),.3)
    for(;;){
      if(landed()){
        // Up on two feet for a proper look, then sit and hope.
        this.gaze = this.person(this.who,1.59)
        this.be('meerkat')
        yield* this.wait(2.5,()=>!landed())
        this.sit({brow:-.3,pupil:1.25,ear:.8})
        while(landed())yield
        return
      }
      this.be('hunt')
      yield* this.wait(.5+this.rnd()*.5,landed)
      this.shake = 1
      yield* this.wait(.55+this.rnd()*.4,landed)
      this.shake = 0
      if(rod()==='reel'&&this.rnd()<.7){this.rig.hop(.72);yield* this.wait(.3)}
    }
  }

  // Tail up. That fish was clearly for the cat.
  private *thank():Script{
    const i = this.who
    this.gaze = this.person(i,.94)
    yield* this.wait(.3)
    yield* this.go(this.seat(true),1)
    yield* this.face(this.bearing(this.people[i]),.3)
    this.be('stand',{t0:1.35,t1:1.6,hook:1.2,beat:5,smile:.3,brow:-.2})
    yield* this.meow()
    this.blinkNow(1.3)
    yield* this.wait(1.6)
    this.sit({brow:-.2,smile:.3})
    yield* this.wait(1.8)
    this.mood = null
  }
  private *sulk():Script{
    this.gaze = this.water()
    this.sit({ear:-.35,brow:-.3})
    yield* this.wait(1.7)
    this.gaze = this.person(this.who)
    yield* this.wait(1.3)
    yield* this.groom(2.6)
    this.mood = null
  }

  // The pan, then the cook, then the pan.
  private *beg():Script{
    yield* this.go(this.nook(),.72)
    yield* this.face(this.open(this.bearing(fire)))
    for(;;){
      this.sit({brow:-.34,pupil:1.2,ear:.6})
      // The near edge of the pan, so the wanting shows.
      this.gaze = this.point({x:fire.x,z:fire.z+(this.rig.x<fire.x?.75:0)},.14)
      yield* this.wait(1.4+this.rnd())
      this.gaze = this.nearest(.99)
      yield* this.wait(1.1+this.rnd())
      const plea = this.rnd()
      if(plea<.4)yield* this.meow()
      else if(plea<.75)yield* this.tap()
    }
  }

  // A share of supper, a wash, and one long look at the stars.
  private *supper():Script{
    if(!this.fed){
      if(nooks.every(n=>apart(n,this.rig)>.4)){
        yield* this.go(this.nook(),.8)
        yield* this.face(this.open(this.bearing(fire)))
      }
      this.sit({brow:-.38,pupil:1.25,ear:.8})
      this.gaze = this.nearest(.94)
      yield* this.wait(1.6)
      yield* this.tap()
      yield* this.wait(1.2)
      this.gaze = null;this.be('nibble')
      yield* this.wait(.5)
      for(let n=0;n<7;n++){
        this.be('nibble',{nod:n%2?-.62:-.5,yawn:n%2?0:.35})
        yield* this.wait(.34)
      }
      this.fed = true
    }
    this.sit()
    yield* this.wait(.5)
    yield* this.groom(3)
    yield* this.stars(7.5)
    this.starred = true
  }

  // Round once, down, and out like a light. A splash still lifts the head.
  private *sleep():Script{
    if(this.is==='curl'){
      // Already in bed when the two of them come back to the fire.
      this.be('rouse');this.gaze = this.nearest()
      yield* this.wait(2.6)
      this.blinkNow(1.3)
      yield* this.wait(1.6)
    }else{
      let bed = this.nook()
      this.gaze = null
      while(!(yield* this.go(bed,.45))){this.sit();yield* this.lookAbout(3);this.gaze = null;bed = this.nook()}
      this.rig.side = bed.x<fire.x?-1:1
      yield* this.circle(bed,this.bedward())
    }
    this.gaze = null
    this.rig.ease = 4.2
    this.be('loaf',{lid:.5});yield* this.wait(.7)
    this.be('curl',{lid:.55,ear:.2});yield* this.wait(1.5)
    this.be('curl',{lid:.8});yield* this.wait(1.4)
    this.asleep = true
    for(let n=1;;n++){
      this.be('curl');this.gaze = null
      const until = this.clock+15+this.rnd()*12
      while(this.clock<until&&!this.people.some(p=>splashing(p.rod)))yield
      const busy = this.people.findIndex(p=>splashing(p.rod))
      if(busy>=0){
        this.who = busy as Seat
        yield* this.wait(.25)
        this.be('rouse',{ear:1,pupil:1});this.gaze = this.person(this.who,.74)
        yield* this.wait(1)
        while(splashing(this.people[this.who].rod))yield
        this.blinkNow(1)
        yield* this.wait(1.1)
      }else if(n%3===0){
        this.be('rouse',{lid:.3,ear:.1,pupil:1.15});this.gaze = this.sky()
        this.rig.quick = 4;yield* this.wait(4.5);this.rig.quick = 10
      }else{
        // One eye on whoever is closest.
        this.be('curl',{lid:.45,ear:.4})
        yield* this.wait(1.5)
      }
    }
  }

  private *wake():Script{
    this.asleep = true
    this.be('curl');this.gaze = null
    yield* this.wait(1.3)
    this.be('rouse',{lid:.5});this.gaze = this.nearest()
    yield* this.wait(1.2)
    this.blinkNow(.9);yield* this.wait(1)
    this.gaze = null
    this.be('rouse',{lid:.9,yawn:1,nod:.4,ear:-.3});yield* this.wait(1.1)
    this.asleep = false
    this.be('stand');yield* this.wait(.6)
    yield* this.face(YAW+.4)
    yield* this.stretch()
    this.sit({smile:.25});this.gaze = this.nearest()
    yield* this.wait(1.4)
    this.blinkNow(1.3);yield* this.wait(1.8)
    this.woken = this.met = true
  }

  // Out from under someone's boots, then a look back.
  private *dodge():Script{
    const {rig} = this,p = this.people[this.who],v = this.stride[this.who]
    const to = stepAside(rig,this.people,p,v)
    this.gaze = null
    if(apart(p,rig)<3){
      // Sideways first, all four paws at once.
      const d = apart(to,rig)||1,x = (to.x-rig.x)/d,z = (to.z-rig.z)/d
      rig.ease = 13;rig.speed = 0
      this.be('walk',{hip:.215,ear:-.3,pupil:1.2,t0:1.1,t1:1.3});rig.hop(.78)
      for(let n=0;n<15;n++){this.shift(x*2.4*H,z*2.4*H);yield}
    }
    yield* this.go(to,1.7,true)
    rig.ease = 7
    this.gaze = this.person(this.who)
    yield* this.face(this.bearing(this.people[this.who]),.7)
    this.be('stand',{ear:.1})
    yield* this.wait(.9)
  }

  // ---- Small movements ----

  private *wait(seconds:number, until?:()=>boolean):Script{for(let n=Math.round(seconds*60);n>0&&!until?.();n--)yield}
  private be(name:PoseName, change?:Partial<Pose>){
    this.is = name
    return this.rig.pose = change?{...poses[name],...change}:poses[name]
  }
  // Wrap the tail around the side that the camera can see.
  private sit(change?:Partial<Pose>){
    const {rig} = this
    if(upright.has(this.is))rig.side = Math.sin(YAW-rig.heading)<-.12?-1:1
    this.be('sit',change)
  }

  private drive(goal:number, spin:number, push=2.4){
    const {rig} = this
    this.driven = true
    rig.speed += clamp(goal-rig.speed,-4*H,push*H)
    rig.spin += (spin-rig.spin)*.22
    rig.heading = wrap(rig.heading+rig.spin*H)
    this.shift(Math.sin(rig.heading)*rig.speed*H,Math.cos(rig.heading)*rig.speed*H)
  }
  // Every step the cat takes ends up here. Slide along whatever is in the way, never into it.
  private shift(dx:number, dz:number){
    const {rig} = this,was = room(rig.x,rig.z)
    let x = rig.x+dx,z = rig.z+dz
    if(room(x,z)<Math.min(.13,was)){
      const e = .03,gx = room(x+e,z)-room(x-e,z),gz = room(x,z+e)-room(x,z-e),l = Math.hypot(gx,gz)||1
      const into = Math.min(0,(dx*gx+dz*gz)/l)-.004
      x -= into*gx/l;z -= into*gz/l
      if(room(x,z)<Math.min(.1,was))return
    }
    rig.x = x;rig.z = z
  }
  // Says whether it got there. Someone standing in the only gap is a reason to stop and wait.
  private *go(to:Spot, pace:number, hurry=false):Generator<void,boolean,void>{
    const {rig} = this
    if(apart(rig,to)<.09)return true
    const {rise} = this,shut = ()=>!hurry&&barred(rig,legs,this.posts().filter(p=>apart(p,rig)<1.5))
    let legs = path(rig,to,this.crowd())
    if(shut())return false
    if(!upright.has(this.is)&&!hurry){this.be('stand');yield* this.wait(rise)}
    this.be('walk',hurry?{t0:.5,t1:.6,ear:-.1}:undefined)
    for(let n=1,x=rig.x,z=rig.z;legs.length;n++){
      // People move, so look again now and then. Give up on a spot that can't be reached.
      if(n%40===0){
        if(Math.hypot(rig.x-x,rig.z-z)<.04&&n>80)break
        x = rig.x;z = rig.z;legs = path(rig,to,this.crowd())
        if(shut())break
      }
      const aim = legs[0],left = apart(rig,aim),last = legs.length===1
      if(left<(last?.07:.18)){legs.shift();continue}
      const off = wrap(Math.atan2(aim.x-rig.x,aim.z-rig.z)-rig.heading)
      const swift = pace*clamp(1.3-Math.abs(off)*(hurry?.55:1.15),0,1),spin = hurry?7:3.6
      this.drive(last?Math.min(swift,.1+left*2.4):swift,clamp(off*5.5,-spin,spin),hurry?7:2.4)
      yield
    }
    while(rig.speed>.05){this.drive(0,0);yield}
    rig.speed = 0
    return !legs.length
  }
  // Standing up from a nap takes longer than getting up from a sit.
  private get rise(){return this.is==='curl'||this.is==='rouse'?.8:.3}
  // Only people who are in the way, and of those the ones who stand still.
  private crowd(){return this.people.filter(p=>apart(p,this.rig)>.5)}
  private posts(){return this.crowd().filter(p=>{const v = this.stride[p===this.people[0]?0:1];return Math.hypot(v.x,v.z)<.3})}

  private *face(angle:number, slack=.12):Script{
    const {rig} = this
    if(Math.abs(wrap(angle-rig.heading))>.6&&!upright.has(this.is)){this.be('stand');yield* this.wait(this.rise)}
    for(let off=0;Math.abs(off = wrap(angle-rig.heading))>slack||rig.speed>.05;){this.drive(0,clamp(off*4.5,-3,3));yield}
    while(Math.abs(rig.spin)>.2){this.drive(0,0);yield}
    rig.speed = rig.spin = 0
  }
  // Slide without turning. For edging out from cover and shrinking back.
  private *sneak(to:Spot, pace:number):Script{
    const {rig} = this
    let left = apart(rig,to)
    if(left<.02)return
    const ux = (to.x-rig.x)/left,uz = (to.z-rig.z)/left
    for(let v=0;left>.01;left=apart(rig,to)){
      v = Math.min(pace,v+1.4*H,.05+left*3)
      this.shift(ux*Math.min(left,v*H),uz*Math.min(left,v*H))
      yield
    }
  }
  private *circle(bed:Spot, heading:number):Script{
    const {rig} = this,way = rig.side
    this.be('walk',{hip:.225,neck:.45,nod:-.15,t0:.3,t1:.5})
    for(let left=TAU+wrap((heading-rig.heading)*way);left>.12;left-=rig.spin*way*H){
      // A tight ring with the bed in the middle.
      const wide = .1*Math.min(1,left),dx = bed.x-Math.cos(rig.heading)*way*wide-rig.x,dz = bed.z+Math.sin(rig.heading)*way*wide-rig.z
      this.drive(.2,Math.min(2.5,.7+left*2)*way)
      this.shift(clamp(dx*.09,-.006,.006),clamp(dz*.09,-.006,.006))
      yield
    }
    yield* this.face(heading)
  }

  private *stretch():Script{
    this.gaze = null
    this.be('bow');yield* this.wait(1.5)
    this.be('bow',{yawn:.9,lid:1});yield* this.wait(.8)
    this.be('stand');yield* this.wait(.5)
  }
  // Lick, lick, over the ear.
  private *groom(seconds=3.4):Script{
    const gaze = this.gaze
    this.gaze = null
    this.sit({nod:-.34,turn:.12,tilt:.18,lid:.62,ear:.1,smile:.2})
    this.paw = 1
    yield* this.wait(.5)
    for(let t=0;t<seconds;t+=1.1){
      for(let n=0;n<4;n++){
        this.sit({nod:n%2?-.22:-.4,turn:.12,tilt:.18,lid:.7,ear:.1,smile:.2})
        yield* this.wait(.14)
      }
      this.rub = 1;yield* this.wait(.27)
      this.rub = 0;yield* this.wait(.27)
    }
    this.paw = 0;this.gaze = gaze
    this.sit();yield* this.wait(.4)
  }
  private *tap():Script{
    for(let n=0;n<2;n++){
      this.paw = .5;yield* this.wait(.3)
      this.paw = 0;yield* this.wait(.34)
    }
  }
  private *meow():Script{
    const pose = this.rig.pose
    this.rig.pose = {...pose,yawn:.55,nod:.3,lid:.2}
    yield* this.wait(.34)
    this.rig.pose = pose
    yield* this.wait(.3)
  }
  // Something small in the grass, on the side the sofa can see and never on a path. It gets away.
  private *pounce():Script{
    const {rig} = this
    let best = rig.heading,far = 0
    for(let n=0;n<8;n++){
      const a = YAW+(this.rnd()-.5)*3,x = rig.x+Math.sin(a)*.8,z = rig.z+Math.cos(a)*.8,d = room(x,z)
      if(d>far&&offLane(x,z)>.5){far = d;best = a}
    }
    const prey = {x:rig.x+Math.sin(best)*.85,z:rig.z+Math.cos(best)*.85}
    if(far<.25){this.sit();yield* this.lookAbout(4);return}
    this.gaze = this.point(prey,-.33)
    yield* this.face(best)
    this.be('hunt');yield* this.wait(1.1)
    this.shake = 1;yield* this.wait(.9);this.shake = 0
    rig.hop(1.32);this.be('walk',{hip:.23,e0:.12,e1:-.18,t0:.6,t1:.8})
    for(let n=0;n<26;n++){this.driven = true;rig.speed = 1.3;this.shift(Math.sin(rig.heading)*1.3*H,Math.cos(rig.heading)*1.3*H);yield}
    rig.speed = 0
    this.be('hunt');yield* this.wait(.7)
    yield* this.tap()
    this.sit({tilt:.25});yield* this.wait(1.6)
  }
  private *lookAbout(seconds:number):Script{
    for(const end=this.clock+seconds;this.clock<end;){
      const close = this.people.find(p=>apart(p,this.rig)<1.9)
      const pick = this.rnd()
      this.gaze = close||pick<.55?this.nearest():pick<.75?this.viewer():pick<.9?this.water():null
      yield* this.wait(.9)
      if(close&&this.rnd()<.5)this.blinkNow(1.1)
      yield* this.wait(.5+this.rnd()*1.5)
    }
  }
  private *stars(seconds:number):Script{
    const {rig} = this
    if(Math.abs(wrap(YAW+.45-rig.heading))>1){yield* this.face(YAW+.45,.4)}
    rig.quick = 3.6
    this.sit({pupil:1.25,ear:.15,brow:-.16,lid:-.12,smile:.12})
    this.gaze = this.sky();rig.sparkle = 1.55
    yield* this.wait(seconds*.55)
    this.blinkNow(1.5)
    yield* this.wait(seconds*.45)
    rig.quick = 10;rig.sparkle = 1;this.gaze = null
  }

  // ---- Where to go and what to look at ----

  // The best bed that it can walk to.
  private nook(walk=true){
    const cost = (n:Spot)=>apart(n,this.rig)+[0,.6,1.4,1.9][nooks.indexOf(n)]+screened(n,this.people)*3
      +this.people.reduce((s,p)=>s+Math.max(0,1-apart(p,n))*8,0)
    const beds = nooks.map(n=>[n,cost(n)] as const).sort((a,b)=>a[1]-b[1]).map(([n])=>n)
    return walk&&beds.find(n=>!barred(this.rig,path(this.rig,n,this.crowd()),this.posts()))||beds[0]
  }
  // The heading that points a curled up face at the camera.
  private bedward(){return YAW+.12-(poses.curl.a1+poses.curl.turn)*this.rig.side}
  private turnIn(habit:Habit){
    // The night passes behind a shot. Wake up where it fell asleep, or in the next nook if someone is in the picture.
    const bed = this.nook(false)
    this.rig.side = bed.x<fire.x?-1:1
    this.rig.snap(bed.x,bed.z,this.bedward(),this.be('curl'))
    this.start(habit)
  }
  private seat(facing=false){return seatBeside(this.people[this.who],this.people[1-this.who],this.rig,facing)}
  private pickHaunt(){
    const middle = {x:(this.people[0].x+this.people[1].x)/2,z:(this.people[0].z+this.people[1].z)/2}
    const options = haunts.filter(h=>!this.visited.includes(h)&&this.people.every(p=>apart(p,h)>1.2)&&apart(h,this.rig)>.5)
    const list = options.length?options:haunts
    // Mostly somewhere the two of them can see.
    const [spot] = list.map(h=>[h,apart(h,middle)*.5+screened(h,this.people)*3+this.rnd()*3.4] as const).sort((a,b)=>a[1]-b[1])[0]
    this.visited = [spot,...this.visited].slice(0,4)
    return spot
  }
  private bearing(to:Spot){return Math.atan2(to.x-this.rig.x,to.z-this.rig.z)}
  // Stay turned towards the sofa. The head covers the rest.
  private open(angle:number){return YAW+clamp(wrap(angle-YAW),-.95,.95)}
  private shoreward(){
    const [x,,z] = this.water()()
    return this.open(this.bearing({x,z}))
  }
  // Heights are above the ground at that spot, because the rock rises and falls.
  private point(p:Spot, height:number){return ():Gaze=>[p.x,bankHeight(p.x,p.z)+height,p.z]}
  private person(i:Seat, height=.89){return ():Gaze=>this.point(this.people[i],height)()}
  private nearest(height=.89){return ():Gaze=>{
    const [a,b] = this.people
    return this.point(apart(a,this.rig)<=apart(b,this.rig)?a:b,height)()
  }}
  // The cues have no float. The game knows where a first aim from here points, and how far a hooked fish can swerve.
  private water(){
    const i = this.who,{x,z} = this.people[i]
    const {bearing,low,high} = newCast({x,z,index:i,river:true,casts:0} as Angler)??{bearing:YAW/2,low:-1,high:1}
    return ():Gaze=>{
      const p = this.people[i],t = this.clock,wild = p.rod==='reel'?1:0
      const a = clamp(bearing+(Math.sin(t*2.1)*.34+Math.sin(t*3.7)*.14)*wild,low,high),d = wild?3.4+Math.sin(t*1.3)*.8:p.rod==='flight'?3:5
      return [p.x+Math.sin(a)*d,-.2,p.z+Math.cos(a)*d]
    }
  }
  private viewer(){return ():Gaze=>[this.rig.x+Math.sin(YAW)*8,this.rig.base+7,this.rig.z+Math.cos(YAW)*8]}
  private sky(){return ():Gaze=>[this.rig.x+Math.sin(YAW+.5)*10,this.rig.base+12.1,this.rig.z+Math.cos(YAW+.5)*10]}

  // ---- Always running ----

  private blinkNow(seconds=.15){this.blinkFrom = this.clock;this.blinkFor = seconds}
  private live(){
    const {rig,clock} = this,g = this.gaze?.()
    rig.stare = g?1:0
    if(g)[rig.look.x,rig.look.y,rig.look.z] = g
    const k = (clock-this.blinkFrom)/this.blinkFor
    if(k>1)rig.blink = 0
    else if(k>0)rig.blink = this.blinkFor<.5?Math.sin(Math.PI*k)**.6:clamp(Math.min(k,1-k)*3.4,0,1)
    if(k>1&&this.rnd()<H/3.6)this.blinkNow(this.rnd()<.12?.9:.15)
    for(const i of [0,1]){
      const e = (clock-this.flick[i])/.24
      rig.twitch[i] = e>0&&e<1?Math.sin(Math.PI*e):0
      if(e>1&&this.rnd()<H/(this.asleep?9:5))this.flick[i] = clock
    }
    rig.breath = this.asleep?Math.sin(clock*1.55):.45*Math.sin(clock*2.7)
    rig.lift += (this.paw-rig.lift)*.16;rig.wash += (this.rub-rig.wash)*.2;rig.wiggle += (this.shake-rig.wiggle)*.18
  }
}
