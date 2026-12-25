// Turns a pose, a pace and a gaze into bones. Paws stay planted on the world and step to follow.
// Bones are a flat list in cat space. Chains are solved here, so nothing depends on scene nesting.
import * as T from 'three'
import type {Vec} from './clay.ts'
import {arm,bone,buildCat,hang,leg,neckLength,spineStep,tailJoints,tailStep} from './model.ts'
import {channels,stand,type Pose} from './poses.ts'

const TAU=Math.PI*2, quarter=Math.PI/4
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
export const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const smooth=(k:number)=>k*k*(3-2*k)
// The model is sculpted at house cat scale and shown a little larger, for the sofa.
const size=1.16, wristUp=.028, toeUp=.024, gravity=6.2, shadeUp=.018
const upward=new T.Vector3(0,1,0)

// Hind left, front left, hind right, front right. The order they step in at a walk.
const limbs=[{side:1,front:false},{side:1,front:true},{side:-1,front:false},{side:-1,front:true}]
type Paw={x:number,z:number,a:number,swing:number,rate:number}

export class Rig {
  readonly model=buildCat()
  // Where the cat is. The mind moves these, the paws catch up.
  x=0; z=0; heading=0; speed=0; spin=0
  ground:(x:number,z:number)=>number=()=>0
  base=0                       // the height of the land under the middle of the cat
  pose:Pose=stand
  ease=7
  side=1                       // which way it curls, wraps its tail and which paw it washes
  look={x:0,y:.4,z:9}
  stare=1                      // 0 keeps the head in the pose, 1 follows the gaze
  quick=10                     // how fast the head turns
  breath=0; blink=0; twitch=[0,0]; sparkle=1
  wiggle=0; lift=0; wash=0     // hips before a pounce, one front paw to the mouth, then over the cheek
  readonly now={...stand}
  private speedOf=Object.fromEntries(channels.map(k=>[k,0])) as Record<keyof Pose,number>
  private paws:Paw[]=limbs.map(()=>({x:0,z:0,a:0,swing:1,rate:6}))
  private stride=0; private trot=0; private clock=0; private bend=0; private air=0; private fall=0
  private lean=1; private lead=1 // `side` as the body feels it, and the paw that is up
  private climb=0; private cant=0 // how the land rises ahead and to the left
  private stoop=0; private short=0 // how far the chest drops, for front paws that do not quite reach
  private yaw=0; private pitch=0; private yawSpeed=0; private pitchSpeed=0; private eyeX=0; private eyeY=0
  private tail=Array.from({length:tailJoints},()=>({el:.6,az:0}))
  private skull=new T.Vector3(0,.4,.25)
  private bends=limbs.map(()=>new T.Vector3()) // which way each knee and elbow points

  private home(i:number):[number,number]{
    const {side,front}=limbs[i],p=this.pose
    return front?[p.fx*side+p.fs*this.side,p.fz]:[p.hx*side+p.hs*this.side,p.hz]
  }
  private toWorld([x,z]:[number,number]){
    const s=Math.sin(this.heading),c=Math.cos(this.heading)
    return [this.x+(x*c+z*s)*size,this.z+(z*c-x*s)*size]
  }
  private plant(){
    this.paws.forEach((p,i)=>{
      const [x,z]=this.toWorld(this.home(i))
      Object.assign(p,{x,z,a:this.heading,swing:1})
    })
  }
  // The lie of the land. Four samples keep one step in the rock from rocking the whole cat.
  private settle(k:number){
    const at=(x:number,z:number)=>{const [a,b]=this.toWorld([x,z]);return this.ground(a,b)}
    const ahead=at(0,.17),behind=at(0,-.17),left=at(.09,0),right=at(-.09,0)
    this.base+=((ahead+behind+left+right)/4-this.base)*k
    this.climb+=((ahead-behind)/(.34*size)-this.climb)*k
    this.cant+=((left-right)/(.18*size)-this.cant)*k
  }
  private over(x:number,z:number){return this.climb*z+this.cant*x}
  // Lean an elevation along with the slope. Lying flat it follows the ground, upright it stays upright.
  private slant(el:number,az:number){
    const flat=Math.cos(el)
    return Math.atan2(Math.sin(el)+Math.abs(flat)*(this.climb*Math.cos(az)+this.cant*Math.sin(az)),flat)
  }
  // Arrive somewhere without walking there.
  snap(x:number,z:number,heading:number,pose:Pose){
    Object.assign(this,{x,z,heading,pose,speed:0,spin:0,bend:0,trot:0,air:0,fall:0,stoop:0,yaw:pose.turn*this.side,pitch:pose.nod,yawSpeed:0,pitchSpeed:0,lean:this.side})
    Object.assign(this.now,pose)
    for(const k of channels)this.speedOf[k]=0
    this.plant();this.settle(1)
    this.tail.forEach((t,i)=>Object.assign(t,this.tailGoal(i)))
    this.bends.forEach(b=>b.set(0,0,0))
    this.trunk();this.legs()
  }
  get airborne(){return this.air>0}
  hop(lift:number){if(!this.airborne)this.fall=lift}

  private tailGoal(i:number){
    const n=this.now,u=i/(tailJoints-1),wave=Math.sin(this.clock*n.beat-u*2.7)*n.wag*u**1.15
    return {el:mix(n.t0,n.t1,u)+n.hook*u**3,az:mix(n.w0,n.w1,u)*this.lean+wave-this.bend*.9*u}
  }

  step(dt:number){
    this.clock+=dt
    const n=this.now
    for(const k of channels){
      // Critically damped, so an interrupted move bends into the next one.
      const w=k==='lid'||k==='ear'||k==='pupil'||k==='brow'||k==='yawn'?Math.max(12,this.ease):this.ease
      this.speedOf[k]+=(w*w*(this.pose[k]-n[k])-2*w*this.speedOf[k])*dt
      n[k]+=this.speedOf[k]*dt
    }
    this.bend+=(clamp(this.spin*.17,-.42,.42)-this.bend)*(1-Math.exp(-dt*7))
    // Changing sides goes through the middle, like rolling over.
    this.lean+=(this.side-this.lean)*(1-Math.exp(-dt*6))
    if(this.lift<.02)this.lead=this.side
    if(this.air>0||this.fall>0){
      this.air+=this.fall*dt;this.fall-=gravity*dt
      if(this.air<=0)this.air=this.fall=0
    }
    this.walk(dt);this.settle(1-Math.exp(-dt*22))
    // Only for legs that hang. With the paws stretched out in front it would press the cat into the ground.
    this.stoop=clamp(this.stoop+(this.airborne||this.now.fz>.2?-.02:clamp(this.short*1.5,-.02,.02)),0,.7)

    const dx=this.look.x-this.x,dz=this.look.z-this.z,s=Math.sin(this.heading),c=Math.cos(this.heading)
    const lx=(dx*c-dz*s)/size-this.skull.x,lz=(dx*s+dz*c)/size-this.skull.z
    const yaw=clamp(wrap(Math.atan2(lx,lz)-n.a1*this.lean),-1.32,1.32)
    const pitch=clamp(Math.atan2((this.look.y-this.base)/size-this.skull.y,Math.hypot(lx,lz)),-.75,1.05)
    const goalYaw=mix(n.turn*this.lean,yaw,this.stare),goalPitch=mix(n.nod,pitch,this.stare),q=this.quick
    this.yawSpeed+=(q*q*(goalYaw-this.yaw)-1.9*q*this.yawSpeed)*dt;this.yaw+=this.yawSpeed*dt
    this.pitchSpeed+=(q*q*(goalPitch-this.pitch)-1.9*q*this.pitchSpeed)*dt;this.pitch+=this.pitchSpeed*dt
    // Eyes get there first, then the head brings them back to centre.
    const dart=1-Math.exp(-dt*24)
    this.eyeX+=(clamp((goalYaw-this.yaw)*.8,-.3,.3)-this.eyeX)*dart
    this.eyeY+=(clamp((goalPitch-this.pitch)*.8,-.22,.22)-this.eyeY)*dart

    this.tail.forEach((t,i)=>{
      const goal=this.tailGoal(i),k=1-Math.exp(-dt*mix(13,4.6,i/(tailJoints-1)))
      t.el+=(goal.el-t.el)*k;t.az+=(goal.az-t.az)*k
    })
    this.trunk();this.legs()
  }

  private walk(dt:number){
    if(this.airborne){
      // Off the ground, the paws trail along and gather under the body for the landing.
      const k=1-Math.exp(-dt*20)
      this.paws.forEach((p,i)=>{
        const [x,z]=this.toWorld(this.home(i))
        p.x+=(x-p.x)*k;p.z+=(z-p.z)*k;p.a+=wrap(this.heading-p.a)*k;p.swing=1
      })
      return
    }
    const pace=this.speed/size,moving=pace>.045
    // Walk to trot takes a moment, or a sudden stop would leave a paw waiting in the air.
    this.trot+=(smooth(clamp((pace-.56)/.45,0,1))-this.trot)*(1-Math.exp(-dt*3.5))
    const trot=this.trot
    const length=.2+.24*pace,duty=mix(.66,.52,trot)
    if(moving)this.stride=(this.stride+pace*dt/length)%1
    const order=[0,mix(.25,.5,trot),.5,mix(.75,1,trot)]
    let busy=this.paws.filter(p=>p.swing<1).length
    this.paws.forEach((p,i)=>{
      const [hx,hz]=this.home(i),phase=(this.stride+order[i])%1
      if(moving&&phase>=duty){
        const k=(phase-duty)/(1-duty)
        // A step that is still landing makes way for the next one.
        if(p.swing>=1||p.swing>k+.4)p.swing=0
        p.rate=pace/length/(1-duty)
        this.carry(p,Math.min(Math.max(p.swing,k),p.swing+dt*10),hx,hz+length*(duty/2+1-phase))
        return
      }
      // Where a paw that came down on time would be by now.
      const due=moving?hz+length*(duty/2-phase):hz
      if(p.swing<1){
        this.carry(p,Math.min(1,p.swing+dt*Math.max(p.rate,4)),hx,due)
        return
      }
      const [wx,wz]=this.toWorld([hx,due]),off=Math.hypot(wx-p.x,wz-p.z)/size,twist=Math.abs(wrap(p.a-this.heading))
      // A quick turn leaves a paw behind. Step again at once, unless its twin is in the air or its own turn is close.
      const lag=Math.max(off/.1,twist/.7)
      if(lag>2||moving&&lag>1&&phase<duty-.25&&this.paws[(i+2)%4].swing>=1){
        p.swing=0;p.rate=9;busy++
      }else if(!moving&&busy<2&&this.paws[i^1].swing>=1&&(off>.026||twist>.5)){
        // Standing or settling. Shuffle a paw at a time back under the body.
        p.swing=0;p.rate=clamp(1.05/(.1+off),3.4,6.4);busy++
      }
    })
  }
  // Move a lifted paw on. Its landing spot can change in the air, so close the gap that is left, no faster than a paw can.
  private carry(p:Paw,swing:number,hx:number,hz:number){
    const [wx,wz]=this.toWorld([hx,hz]),was=smooth(p.swing),k=swing<1?(smooth(swing)-was)/(1-was):1
    const x=(wx-p.x)*k,z=(wz-p.z)*k,part=Math.min(1,(.04+.035*this.speed)/Math.max(Math.hypot(x,z),1e-6))
    p.x+=x*part;p.z+=z*part;p.a+=wrap(this.heading-p.a)*k*.8;p.swing=swing
  }

  // ---- Bones ----
  private put(name:string,at:T.Vector3,q:T.Quaternion){
    const b=this.model.bones[bone(name)]
    b.position.copy(at);b.quaternion.copy(q)
    return b
  }
  private angles=new T.Euler()
  private turn(q:T.Quaternion,el:number,az:number,roll=0){
    return q.setFromEuler(this.angles.set(-el,az,roll,'YXZ'))
  }
  private along(q:T.Quaternion,at:Vec,side=1){
    return this.v[7].set(at[0]*side,at[1],at[2]).applyQuaternion(q)
  }
  private v=Array.from({length:12},()=>new T.Vector3())
  private q=Array.from({length:3},()=>new T.Quaternion())
  private hipTurn=new T.Quaternion(); private chestTurn=new T.Quaternion(); private headTurn=new T.Quaternion()
  private basis=new T.Matrix4()
  private get gait(){return clamp(this.speed/.5,0,1)}

  // Hips to head. This runs every step because the gaze needs to know where the head is.
  private trunk(){
    const {bones}=this.model,n=this.now,S=this.lean,[a,b,c]=this.v,[q]=this.q
    const gait=this.gait,beat=this.stride*TAU,wig=this.wiggle*Math.sin(this.clock*21)
    const sway=gait*.055*Math.sin(beat+.6),bob=gait*(.0045+.004*this.speed)*Math.cos(beat*2+.4)
    // Centred under the cat, and bent into the turn.
    const spine=bones.slice(0,5)
    const az=(u:number)=>mix(n.a0,n.a1,u)*S+(sway+wig*.13)*(1-2*u)+this.bend*(u-.4),el=(u:number)=>this.slant(mix(n.e0,n.e1,u)-this.stoop,az(u))
    a.set(0,0,0);b.set(0,0,0)
    for(let i=0;i<5;i++){
      spine[i].position.copy(a);b.add(a)
      const u=(i+.5)/4
      a.x+=spineStep*Math.sin(az(u))*Math.cos(el(u));a.y+=spineStep*Math.sin(el(u));a.z+=spineStep*Math.cos(az(u))*Math.cos(el(u))
    }
    b.multiplyScalar(.2)
    const seat=n.hip+bob+this.over(n.side*S-b.x,n.reach-b.z)
    for(let i=0;i<5;i++){
      const s=spine[i],u=i/4
      s.position.x+=n.side*S-b.x+wig*.012*(1-u);s.position.z+=n.reach-b.z;s.position.y+=seat+Math.abs(wig)*.006*(1-u)
      this.turn(s.quaternion,el(u),az(u),mix(n.roll0,n.roll1,u)*S+this.cant*.7+gait*.05*Math.sin(beat+u*2)+wig*.1*(1-u))
      const air=1+this.breath*[.012,.03,.034,.024,.008][i]
      s.scale.set(air,air,1)
    }
    this.hipTurn.copy(spine[0].quaternion);this.chestTurn.copy(spine[4].quaternion)

    // Neck and head share the turn, the head keeps the horizon.
    const chestAz=az(1),yaw=this.yaw,lean=this.pitch-n.nod*this.stare
    this.turn(q,n.neck-quarter+clamp(lean*.34,-.3,.4),chestAz+yaw*.44,n.roll1*S*.45-yaw*.05)
    a.copy(spine[4].position).add(this.along(this.chestTurn,hang.neck));this.put('neck',a,q)
    a.add(this.along(q,[0,neckLength*Math.SQRT1_2,neckLength*Math.SQRT1_2]))
    this.turn(this.headTurn,this.pitch-gait*.02*Math.sin(beat*2),chestAz+yaw,n.tilt*S-yaw*.1)
    this.put('head',a,this.headTurn)
    this.skull.copy(a).add(this.along(this.headTurn,hang.skull))
    this.turn(q,-n.yawn*.62,0);q.premultiply(this.headTurn)
    this.put('jaw',c.copy(this.skull).add(this.along(this.headTurn,hang.jaw)),q)
  }

  // Point a limb segment from its joint to the next. `x` is square to the plane the limb bends in.
  private segment(name:string,from:T.Vector3,to:T.Vector3,x:T.Vector3){
    const [,,,,,,,,,y,z]=this.v
    y.subVectors(from,to).normalize()
    this.put(name,from,this.q[2].setFromRotationMatrix(this.basis.makeBasis(x,y,z.crossVectors(x,y))))
  }
  // Two bones that share a plane. Elbows (1) fold back and knees (-1) fold forward, whichever way the leg points.
  // Out of reach pulls the paw up instead of stretching the leg.
  private fold(i:number,joint:T.Vector3,from:T.Vector3,to:T.Vector3,a:number,b:number,across:T.Vector3,out:number,way:1|-1){
    const [,,,,,,,,x,pole,,dir]=this.v,bend=this.bends[i]
    dir.subVectors(to,from)
    const far=Math.max(dir.length(),1e-5),d=clamp(far,Math.abs(a-b)+.004,a+b-.0015),along=(a*a-b*b+d*d)/(2*d)
    dir.multiplyScalar(1/far)
    if(far!==d)to.copy(from).addScaledVector(dir,d)
    pole.crossVectors(across,dir).multiplyScalar(way).addScaledVector(across,out);pole.y-=way*.2
    pole.addScaledVector(dir,-pole.dot(dir)).normalize()
    // A paw that passes close to its own hip would flip the knee. Swing it round instead.
    const off=bend.lengthSq()?bend.angleTo(pole):0
    if(off>.45){
      x.crossVectors(bend,pole)
      pole.copy(bend).applyAxisAngle(x.lengthSq()>1e-4?x.normalize():dir,.45)
      bend.copy(pole)
      pole.addScaledVector(dir,-pole.dot(dir)).normalize()
    }else bend.copy(pole)
    joint.copy(from).addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
    return x.crossVectors(dir,pole).multiplyScalar(way)
  }

  // Front legs hang from the shoulders, elbows back. Hind legs fold with the knees forward.
  private legs(){
    const {bones}=this.model,n=this.now,S=this.lean,[a,,c,d,e,f]=this.v,[q]=this.q
    const hips=bones[0].position,chest=bones[4].position,cs=Math.cos(this.heading),sn=Math.sin(this.heading)
    this.short=-1
    this.paws.forEach((p,i)=>{
      const {side,front}=limbs[i],k=side>0?'L':'R',dx=(p.x-this.x)/size,dz=(p.z-this.z)/size
      const up=p.swing<1?Math.sin(Math.PI*p.swing)*(.03+.03*Math.min(1,this.speed)):0
      const px=dx*cs-dz*sn,pz=dx*sn+dz*cs,toes=wrap(p.a-this.heading)
      const roll=p.swing<1?Math.sin(TAU*p.swing)*.55:0,tuck=Math.min(this.air*.5,.06)
      const land=(this.ground(p.x,p.z)-this.base)/size,tilt=Math.atan(this.climb)
      if(front){
        const lift=side===this.lead?this.lift:0
        a.copy(chest).add(this.along(this.chestTurn,hang.arm,side))
        d.set(px,land+wristUp+n.fy+up+tuck,pz+tuck)
        // A little slack keeps the elbow from locking.
        if(!lift&&p.swing>=1)this.short=Math.max(this.short,a.distanceTo(d)-arm.upper-arm.lower+.004)
        if(lift)d.lerp(c.copy(this.skull).add(this.along(this.headTurn,
          [mix(.014,.098,this.wash),mix(-.092,.046,this.wash),mix(.138,.120,this.wash)],side)),lift)
        const x=this.fold(i,e,a,d,arm.upper,arm.lower,f.set(1,0,0).applyQuaternion(this.chestTurn),side*.18,1)
        this.segment('arm'+k,a,e,x);this.segment('fore'+k,e,d,x)
        this.turn(q,tilt*(1-lift)-roll-n.flop*1.25+lift*1.15,toes+n.a1*S*(1-clamp(n.hip*5-.4,0,1)),this.cant*(1-lift))
        this.put('paw'+k,d,q)
      }else{
        a.copy(hips).add(this.along(this.hipTurn,hang.leg,side))
        d.set(px,land+toeUp+n.hy+up+tuck,pz-tuck)
        const heel=this.slant(n.heel-roll*.35,toes+Math.PI),back=leg.foot*Math.cos(heel),rise=leg.foot*Math.sin(heel)
        c.set(d.x-Math.sin(toes)*back,d.y+rise,d.z-Math.cos(toes)*back)
        const x=this.fold(i,e,a,c,leg.upper,leg.lower,f.set(1,0,0).applyQuaternion(this.hipTurn),side*n.knee,-1)
        this.segment('thigh'+k,a,e,x);this.segment('shin'+k,e,c,x)
        // The toes follow the heel if the leg could not reach.
        d.set(c.x+Math.sin(toes)*back,c.y-rise,c.z+Math.cos(toes)*back)
        this.segment('heel'+k,c,d,f.set(Math.cos(toes),0,-Math.sin(toes)))
        this.put('toe'+k,d,this.turn(q,tilt-roll,toes,this.cant))
      }
    })
  }

  show(){
    const {group,bones,shade}=this.model,n=this.now,S=this.lean,[a]=this.v,[q]=this.q
    const hips=bones[0].position,chest=bones[4].position
    group.position.set(this.x,this.base+this.air,this.z);group.rotation.y=this.heading;group.scale.setScalar(size)
    this.face()

    // The tail lies along the ground instead of passing through it.
    a.copy(hips).add(this.along(this.hipTurn,hang.tail))
    const root=n.a0*S
    this.tail.forEach((t,i)=>{
      const az=root+t.az,floor=.03+this.over(a.x-tailStep*Math.sin(az),a.z-tailStep*Math.cos(az))
      const lean=Math.asin(clamp(Math.max(floor-a.y,tailStep*Math.sin(t.el))/tailStep,-1,1))
      const el=Math.cos(t.el)<0?Math.PI-lean:lean
      this.put('tail'+i,a,this.turn(q,-el,az))
      a.x-=tailStep*Math.sin(az)*Math.cos(el);a.y+=tailStep*Math.sin(el);a.z-=tailStep*Math.cos(az)*Math.cos(el)
    })

    // One soft pool of shade under whatever shape the cat is in.
    const xs=[hips.x,chest.x,mix(chest.x,this.skull.x,.6)],zs=[hips.z,chest.z,mix(chest.z,this.skull.z,.6)]
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),far=.115-this.air*.15
    const x=(x0+x1)/2,z=(z0+z1)/2
    shade.position.set(x,(shadeUp-this.air)/size+this.over(x,z),z)
    shade.quaternion.setFromUnitVectors(upward,a.set(-this.cant,1,-this.climb).normalize())
    shade.scale.set((x1-x0)/2+far,1,(z1-z0)/2+far)
  }

  private face(){
    const n=this.now,c=this.v[2],q=this.q[0],{skull,headTurn}=this
    const on=(at:Vec,side=1)=>c.copy(skull).add(this.along(headTurn,at,side))
    const lid=clamp(Math.max(n.lid,this.blink),-.2,1)
    for(const [k,s,i] of [['L',1,0],['R',-1,1]] as const){
      const back=Math.max(0,-n.ear),flick=this.twitch[i],wide=n.pupil/1.25
      this.turn(q,.02-n.ear*.12+back*.3+flick*.3,s*(.3-.2*n.ear+back*.3+flick*.5),-s*(.13+back*.72+flick*.1))
      this.put('ear'+k,on(hang.ear,s),q.premultiply(headTurn))
      on(hang.eye,s)
      this.put('eye'+k,c,this.turn(q,this.eyeY+.05,this.eyeX+s*.2).premultiply(headTurn))
      this.put('pupil'+k,c,q).scale.set(mix(.36,.95,wide),mix(.86,1,wide),1)
      this.put('lid'+k,c,this.turn(q,mix(1.04,-.26,lid),s*.2,s*n.brow).premultiply(headTurn))
      this.put('under'+k,c,this.turn(q,mix(-.94,.1,clamp(n.smile*.5+lid*.9,0,1)),s*.2).premultiply(headTurn))
      c.add(this.along(headTurn,hang.spark));this.put('spark'+k,c,headTurn).scale.setScalar(this.sparkle*clamp(1.8-2.2*lid,.001,1))
      this.put('whisker'+k,on(hang.whisker,s),this.turn(q,0,-s*n.ear*.1,s*.05*n.ear).premultiply(headTurn))
    }
  }
}
