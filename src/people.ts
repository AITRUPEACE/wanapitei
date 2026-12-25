import {worn} from './journey/token.ts'
import {aiming,range,WARN} from './feel.ts'
import * as T from 'three'
import {Batch,v,flat} from './art.ts'
import {type Angler,ground,floatPose,mix,clamp,CY,SY,SP,CP} from './sim.ts'
import {head,jacket,limb,leg} from './campers.ts'
function makeFish(species:number){
 const [back,side,belly,spots,fin]=[
  [0x5f7850,0xe7ac45,0xffdb82,0x41532d,0xf56824],
  [0x4d5840,0xa7a45e,0xeae0ac,0x666943,0x947338],
  [0x355d55,0x85ab82,0xffbb72,0xe04b28,0xe67745],
  [0x4a6551,0xc3b571,0xf9e6ba,0x84773c,0xc38b49]
 ][species]
 const b=new Batch().oval(0,0,0,.335,.141,.104,side)
 b.oval(0,.044,0,.315,.10,.108,back)
 b.oval(0,-.049,.007,.271,.065,.112,belly)
 for(let i=0;i<4;i++)b.box(i*.079-.143,.035,0,.028,species===2?.03:.108,.209,spots)
 b.tri([-.12,.09,0],[.081,.091,0],[-.087,.212,0],fin)
 b.bar(v(-.249,0,0),v(-.446,.089,0),.021,fin,.08,4)
 b.bar(v(-.249,0,0),v(-.446,-.089,0),.024,fin,.08,4)
 for(const k of [-1,1])b.box(.231,.031,k*.077,.043,.049,.026,0x1c2c27)
 return b.mesh(flat,false)
}

// A tapered blank. Each successive section rotates a little further under load.
function makeRod(accent:number){
 const count=24
 const stick=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),new T.MeshBasicMaterial(),count)
 const grip=new Batch().cyl(0,-.11,0,.05,.055,.41,0x6b3324)
  .cyl(0,-.065,0,.062,.062,.052,0xffc566).cyl(0,-.283,0,.06,.06,.043,0x342833)
  .cyl(.061,-.087,-.059,.115,.115,.09,0x202c30,10,0,0,1.57)
  .cyl(.11,-.087,-.059,.075,.075,.025,accent,10,0,0,1.57).mesh(flat,false)
 const base=new T.Group();base.add(stick,grip)
 const temp=new T.Object3D(),up=v(0,1,0),dir=v(0,1,0),tip=v(0,0,0)
 stick.frustumCulled=false
 for(let i=0;i<count;i++)stick.setColorAt(i,new T.Color(i>count-4||i%6===4?accent:i<4?0xa65b32:i%6===5?0xffe3a1:0x473439))
 return {base,update(hand:T.Vector3,heading:number,elevation:number,bend:number){
  const dx=Math.sin(heading),dz=Math.cos(heading),len=2.02/count
  tip.copy(hand)
  for(let i=0;i<count;i++){
   const k=i/(count-1),angle=elevation-bend*k**1.62,r=.036-k*.018
   dir.set(dx*Math.cos(angle),Math.sin(angle),dz*Math.cos(angle))
   temp.position.copy(tip).addScaledVector(dir,len*.5)
   temp.quaternion.setFromUnitVectors(up,dir)
   temp.scale.set(r,len*1.09,r);temp.updateMatrix()
   stick.setMatrixAt(i,temp.matrix)
   if(i===0){grip.position.copy(hand);grip.quaternion.copy(temp.quaternion)}
   tip.addScaledVector(dir,len)
  }
  stick.instanceMatrix.needsUpdate=true
  return tip
 }}
}
function filament(){
 const count=18,pos=new T.BufferAttribute(new Float32Array((count+1)*6),3)
 const faces:number[]=[]
 for(let i=0;i<count;i++)faces.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)
 const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setIndex(faces)
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false
 const d=v(0,0,0),perp=v(0,0,0)
 return {mesh,mat,update:(a:T.Vector3,b:T.Vector3,bend:number)=>{
  d.subVectors(b,a)
  perp.set(SY*CP,SP,CY*CP).cross(d).normalize().multiplyScalar(.012)
  for(let i=0;i<=count;i++){
   const k=i/count,x=a.x+k*d.x,y=a.y+k*d.y+bend*(4*k*(1-k)),z=a.z+k*d.z
   pos.setXYZ(i*2,x-perp.x,y-perp.y,z-perp.z);pos.setXYZ(i*2+1,x+perp.x,y+perp.y,z+perp.z)
  }
  pos.needsUpdate=true
 }}
}
function flecks(color:number){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color}),16)
 const tmp=new T.Object3D();mesh.frustumCulled=false
 function put(i:number,x:number,y:number,z:number,r:number,h=r){
  tmp.position.set(x,y,z);tmp.scale.set(r,h,r)
  tmp.rotation.set(.21,.33,i*1.81);tmp.updateMatrix()
  mesh.setMatrixAt(i,tmp.matrix)
 }
 function splash(x:number,z:number,time:number,power:number){
  mesh.count=12
  for(let i=0;i<12;i++){
   const angle=i*2.4,k=clamp((time-i%4*.029)/.55,0,1)
   const dist=(.12+.61*k)*power*(.76+.26*Math.sin(i*3.68))
   const y=.06+4*k*(1-k)*power*(.25+(i%3)*.16)
   const size=k===0?0:.083*(1-k)*power
   put(i,x+dist*Math.sin(angle),y,z+dist*Math.cos(angle),size,size*1.86)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
 return {mesh,put,splash}
}
export function playerView(scene:T.Object3D,id:number){
 const body=new T.Group(),lower=new T.Group()
 const arms=[limb(id,-1),limb(id,1)],legs=[leg(id,-1),leg(id,1)]
 const face=head(id)
 const tool=new Batch()
 tool.bar(v(0,-.39,-.12),v(0,-.42,.35),.032,0x89552b)
 tool.cyl(0,-.42,.34,.079,.079,.245,0x613e2b,9,0,0,.058)
 for(const sign of [-1,1])tool.cyl(0,-.42+.113*sign,.34,.085,.085,.035,0xc59a58,9)
 const mallet=tool.mesh()
 arms[1].add(mallet)
 const trinket=id===0?worn():null
 if(trinket){trinket.position.set(0,-.315,.007);arms[0].add(trinket)}
 body.add(jacket(id),face,...arms);lower.add(body,...legs)
 lower.traverse(obj=>{obj.castShadow=false;obj.receiveShadow=false});scene.add(lower)
 const shine=new Batch()
 for(let j=0;j<4;j++)shine.oval(0,0,0,.026,j%2?.094:.173,.021,0xfffcd1,0,0,j*Math.PI/4)
 const glint=shine.mesh(flat,false)
 scene.add(glint)
 const accent=id?0x87f6ee:0xffcd59
 const marker=new T.Mesh(new T.RingGeometry(.378,.413,36),new T.MeshBasicMaterial({color:accent,transparent:true,opacity:.91,side:T.DoubleSide}))
 marker.rotation.x=-Math.PI/2
 const shadow=new T.Mesh(new T.CircleGeometry(.407,24),new T.MeshBasicMaterial({color:0x152323,transparent:true,opacity:.27,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.scale.y=.71
 const pole=makeRod(accent),string=filament(),dots=flecks(accent),drops=flecks(0xecfff9)
 const bob=new Batch().cyl(0,.073,0,.066,.051,.147,0xfff5e6).cyl(0,.19,0,.047,.069,.104,id?0x25f5ff:0xff531f).cyl(0,.26,0,.018,.018,.14,0xfff6d3).mesh(flat,false)
 const ring=(co:number,inner=.88)=>{
  const m=new T.Mesh(new T.RingGeometry(inner,1,48),new T.MeshBasicMaterial({color:co,side:T.DoubleSide,transparent:true,opacity:.83,depthWrite:false}))
  m.rotation.x=-Math.PI/2;return m
 }
 const water=ring(0xfffbd5,.938),aim=ring(accent),bull=ring(accent,0)
 const shoal=new Batch().oval(0,0,0,.34,.012,.116,0x092337)
 shoal.tri([-.18,0,0],[-.47,0,.13],[-.47,0,-.13],0x092337)
 const wet=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.38,depthWrite:false,color:0x062433})
 const wake=shoal.mesh(wet,false)
 const fish=Array.from({length:4},(_,i)=>makeFish(i))
 const net=new T.Group()
 const rim=new T.Mesh(new T.TorusGeometry(.366,.035,5,27),new T.MeshLambertMaterial({color:0xb56c30}))
 rim.rotation.x=1.57
 const mesh=new T.Mesh(new T.ConeGeometry(.346,.341,10,3,true),new T.MeshBasicMaterial({color:0xe4dac7,wireframe:true,transparent:true,opacity:.65}))
 mesh.position.y=-.169;mesh.rotation.z=3.14
 net.add(rim,mesh,new Batch().bar(v(0,0,-.35),v(0,.45,-1.27),.042,0x744428).mesh())
 net.traverse(o=>{o.castShadow=false})
 scene.add(marker,shadow,pole.base,string.mesh,bob,water,aim,bull,wake,...fish,net,dots.mesh,drops.mesh)
 const anchor=v(0,0,0),floatAnchor=v(0,0,0),hand=v(0,0,0),end=v(0,0,0),path=v(0,0,0)
 return {anchor,floatAnchor,update:(p:Angler,t:number,a:number,roasting=false,special=false,found=false,throwing=0)=>{
  if(trinket)trinket.visible=found
  const x=mix(p.px,p.x,a),z=mix(p.pz,p.z,a),y=ground(x,z,p.river)
  const f=p.f,moving=clamp(Math.hypot(p.px-p.x,p.pz-p.z)*21,0,1)
  const reel=f?.phase==='reel',done=f?.phase==='land',air=f?.phase==='flight'
  const stride=Math.sin(p.steps)*moving
  const prep=f&&aiming(f),age=(f?.age||0)/60
  const wind=prep?f.power:air?f.power*clamp(1-age*7,0,1):0
  const pull=reel?f.rod:0,lift=reel?f.lift:0,load=reel?f.tension:0
  const strike=reel?Math.sin(Math.PI*clamp(age/.39,0,1)):0
  lower.position.set(x,y+.026,z);lower.rotation.y=p.angle
  marker.position.set(x,y+.048,z);shadow.position.set(x,y+.044,z)
  body.position.y=.011*Math.sin(t*2.35+id*2)+Math.abs(stride)*.062
  body.rotation.x=f&&!done?.105-load*.20-wind*.23-lift*.09-.12*strike:moving*.066
  body.rotation.z=-pull*.103
  face.rotation.y=.059*Math.sin(t*1.49+id*2)+pull*.23
  face.rotation.x=f&&!done?.071:-.13+Math.sin(t*1.87)*.032
  for(const i of [0,1]){
   const d=i*2-1
   arms[i].rotation.x=done?-2.44:f?-1.29-load*.45-lift*.34-wind*.74-strike*.31+(reel&&f.reeling&&i!==id?.25*Math.sin(t*17):0):p.help?-1.07:d*stride*.59
   arms[i].rotation.z=f?-d*(.31-.43*wind)+pull*.25:d*.082
   legs[i].rotation.x=-d*stride*.57
  }
  mallet.visible=p.work?.kind==='stake'
  if(throwing){
   arms[1].rotation.x=-2.24+.17*Math.sin(throwing*.053)
   arms[1].rotation.z=-.14
   face.rotation.x=-.21
  }
  if(roasting){arms[1].rotation.x=-1.35;arms[0].rotation.x=-.82;face.rotation.x=.13}
  if(p.work){
   const swing=Math.sin(p.work.ticks*(p.work.kind==='ignite'?.58:.32))
   face.rotation.x=.37
   body.rotation.x=.34+swing*.099
   body.position.y=-.116+swing*.046
   arms[0].rotation.x=-1.08+swing*.36
   arms[1].rotation.x=-1.08-swing*.36
   arms[0].rotation.z=.39;arms[1].rotation.z=-.39
   if(mallet.visible){
    const lift=Math.sin(Math.PI*(p.work.ticks+1)/15)**2
    arms[1].rotation.x=-.84-lift*1.44
    body.rotation.x=.53-lift*.26
    face.rotation.x=.52-lift*.18
   }
  }
  anchor.set(x,y+2.103+body.position.y,z)
  pole.base.visible=!!f&&!done
  for(const obj of [string.mesh,bob,water,aim,bull,wake,dots.mesh,drops.mesh])obj.visible=false
  glint.visible=false
  net.visible=p.help
  if(net.visible){net.position.set(x+Math.sin(p.angle)*1.23,y+.27,z+Math.cos(p.angle)*1.23);net.rotation.y=p.angle}
  for(let j=0;j<fish.length;j++)fish[j].visible=!!(done||reel)&&!special&&p.which===j
  if(!f)return
  const catchFish=fish[p.which]
  if(done){
   const at=clamp(age/.39,0,1),k=1-(1-at)**2,start=floatPose(p)
   catchFish.position.set(mix(start.x,x,k),mix(.08,y+2.18+.06*Math.sin(t*5),k)+.68*Math.sin(k*Math.PI),mix(start.z,z,k))
   catchFish.rotation.set(.14,.24,Math.sin(t*8)*.11);catchFish.scale.setScalar(p.cm/28)
   return
  }
  const {x:cx,z:cz}=floatPose(p),sx=Math.sin(p.dir),sz=Math.cos(p.dir)
  const dip=f.phase==='drift'&&[.45,.72].some(k=>Math.abs(f.age/f.biteTicks-k)<.034)
  const bite=f.phase==='bite',flight=air?clamp((f.age-5)/(f.airTicks-5),0,1):1
  arms[id].localToWorld(hand.set(0,-.393,.014))
  const pitch=.29+wind*1.12+(prep?.11:0)+load*.47+lift*.48+strike*.57-(air?.26*Math.sin(flight*Math.PI):0)
  const steer=p.dir+(reel?pull*.83+.085*f.velocity:(id?1:-1)*(.13+.45*wind))
  const tip=pole.update(hand,steer,pitch,.096+load*1.64+wind*.35+(air?.27*Math.sin(flight*Math.PI):0))
  const dist=prep?range(f):f.cast
  const arc=(k:number)=>path.set(mix(x+sx*1.53,cx,k),mix(y+1.55,.068,k)+4*k*(1-k)*(.49+dist*.113),mix(z+sz*1.53,cz,k))
  if(prep){
   aim.visible=bull.visible=dots.mesh.visible=true
   aim.position.set(cx,.053,cz);aim.scale.setScalar(.39+.025*Math.sin(t*4))
   bull.position.set(cx,.058,cz);bull.scale.setScalar(.084)
   const count=dots.mesh.count=Math.round(3+dist*1.54)
   for(let i=0;i<count;i++){
    const k=(i+.65)/(count+.66),pos=arc(k)
    dots.put(i,pos.x,pos.y,pos.z,.062+.019*Math.sin(i*.52-t*4))
   }
   dots.mesh.instanceMatrix.needsUpdate=true
   floatAnchor.set(cx,.054,cz)
   return
  }
  if(air){
   end.copy(arc(flight)).lerp(tip,clamp(1-flight*4.4,0,1))
  }else end.set(cx,.07+Math.sin(t*(bite?19:4))*(bite?.11:.026)-(dip?.09:0),cz)
  floatAnchor.copy(end);floatAnchor.y+=.45
  bob.visible=!reel;bob.position.copy(end);bob.rotation.z=Math.sin(t*4.1)*.12
  string.mesh.visible=true
  string.mat.color.setHex(f.tension>=WARN?0xff794c:id?0xc5fffb:0xffecb0)
  string.update(tip,end,(air?.09:-.24)*(1-load))
  const wash=bite?age%1.1:reel?age%.77:age%.98
  water.position.set(cx,.051,cz);water.visible=!air
  water.scale.setScalar(.2+wash*(bite?.91:reel?.84:.51))
  water.material.opacity=(bite?.96:reel?.76:.6)*clamp(1-wash,0,1)
  if(!air&&(bite||reel||age<.7)){
   drops.mesh.visible=true
   drops.splash(cx,cz,bite||reel?wash:age,bite?1.22:reel?.45+.82*f.surge:.82)
  }
  if(special){
   glint.visible=reel||bite||f.phase==='drift'&&f.age>48
   glint.position.copy(end);glint.position.y+=.23
   glint.rotation.set(-.68,.32,t*2.7)
   glint.scale.setScalar(1+.36*Math.sin(t*14))
   return
  }
  // A submerged silhouette swims up to the bait between the two tentative nibbles.
  if(f.phase==='drift'||bite||reel){
   const approach=bite||reel?1:clamp(1-(f.biteTicks-f.age)/100,0,1)
   const side=f.seed%2===0?1:-1
   const drift=(1-approach)*side*1.65+Math.sin(t*5)*.083
   wake.visible=true
   wake.position.set(cx+drift*sz,.028,cz-drift*sx+(reel?.074:0))
   wake.rotation.y=p.dir+(side>0?Math.PI:0)+.17*Math.sin(t*8)
   wet.opacity=approach*(reel?.25:.44)
   wake.scale.setScalar(.84+p.cm/119)
  }
  if(reel){
   const kick=clamp((f.runTime-7)/31,0,1)
   const leap=.235*Math.sin(kick*Math.PI)*f.surge
   catchFish.position.set(cx,.04+.045*Math.sin(t*8)+leap,cz)
   // Turn the fish through the water when its run ends.
   const turn=clamp((f.runTime-f.runTicks)/44,0,1)
   const facing=(f.side>0?0:Math.PI)+f.side*Math.PI*turn*turn*(3-2*turn)
   catchFish.rotation.set(.07,p.dir+facing+.26*Math.cos(t*10),.13+.18*Math.sin(t*11)+leap)
   catchFish.scale.setScalar(.69+p.cm/107)
  }
 }}
}
