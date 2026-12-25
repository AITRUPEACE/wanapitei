import * as T from 'three'
import {Batch,flat,place,solid,v} from '../art.ts'
import {head,jacket,limb,leg} from '../campers.ts'
import {dice,setting,tree,twoSided,greens} from '../places/woods.ts'
import {porch} from '../places/porch.ts'
import {trailer} from '../places/camper.ts'
import {slab} from '../river/stone.ts'
import {channel} from './water.ts'
import {banks,center,dock,island,rocks,smooth,type Voyage} from './route.ts'

function riverBanks(scene:T.Scene){
 const random=dice(714),crown=[0x55752f,0x658439,0x437341,0x5d8434]
 for(let k=-1;k<10;k++){
  const bed=new Batch(),pines=new Batch()
  for(let i=0;i<36;i++){
   const s=k*18+i*.5
   for(const sign of [-1,1]){
    const u=(d:number)=>sign<0?banks(d).left:banks(d).right
    const x=u(s),z=-s
    const edge=(d:number,r:number,y:number)=>[u(d)+r*sign,y,-d]
    const ground=[[-.22,-.22],[.23,.33],[1.89,.61],[6.2,1.28],[36,4.9]]
    for(let j=1;j<ground.length;j++){
     const [a,y]=ground[j-1],[b,h]=ground[j]
     const col=j===1?0x675751:j===2?0xa78d6b:crown[Math.floor(random()*4)]
     bed.tri(edge(s,a,y),edge(s,b,h),edge(s+.5,b,h),col)
     bed.tri(edge(s+.5,b,h),edge(s+.5,a,y),edge(s,a,y),col)
    }
    if(i%2===0)slab(bed,x+sign*.39,z,.41+random()*.79,.86+random()*.86,.28+random()*.78,610+i+k*101)
    if(i%3===0&&!(sign===1&&s> -5&&s<8)){
     const h=2.3+random()*4.9
     tree(pines,x+sign*(1.93+random()*3.14),.44,z,h,1360+i+k*73+sign)
     tree(pines,x+sign*(6+random()*4),.47,z,4.6+random()*6,i+80*k+sign+209)
     pines.oval(x+sign*1.85,.85,z,.71+random(),.7+random()*.7,1.56,crown[i%4],s)
    }
    greens(pines,x+sign*.62,.36,z,.24+random()*.5)
   }
   if(island(s)>.001){
    const a=island(s),x=center(s)
    bed.oval(x,.02,-s,a+.15,.67,1.36,0x766750)
    if(a>1.37){
     bed.oval(x,.51,-s,a*.92,.66,1.1,0x648042)
     if(i%3===1)tree(pines,x+(random()-.5)*a,1,-s,2+random()*3.4,170+i+k*15)
     for(const sign of [-1,1]){
      if(i%3===0)slab(bed,x+sign*a*.94,-s,1,1.51,.56+random()*.56,400+k*28+i)
      pines.oval(x+sign*a*.65,.96,-s,.68,.61,1,crown[i%4])
     }
    }
   }
  }
  scene.add(bed.mesh(twoSided,false),pines.mesh(twoSided,false))
 }
 const shoal=new Batch()
 for(const [i,r] of rocks.entries()){
  slab(shoal,r.x,-r.s,r.r,r.r*1.14,r.r*.71,391+i)
  slab(shoal,r.x-r.r*.37,-r.s,r.r*.48,r.r*.72,r.r*.9,310+i)
 }
 scene.add(shoal.mesh(solid,false))
 // A second tent on the left shore just beyond the rapids.
 const camp=new Batch(),x=banks(108).left
 // Looking downstream puts the campsite on the right. The twin bare
 // shelves, crossing and second camp mark the route to the lake.
 const bank=banks(4).right
 for(const [s,size]of [[2.3,1.16],[5.36,1.44]]){
  const x=banks(s).right
  slab(camp,x-.44,-s,size,1.31,.51,100+s*3)
  slab(camp,x+.29,-s,1.5,1,.77,210+s*4)
 }
 place(camp,'tent-ochre',bank+2.24,.72,-2.74,1.12,1.91)
 place(camp,'tent-spruce',bank+2.89,.78,-6.08,1.12,1.24)
 place(camp,'fire-ring',bank+1.46,.62,-4.12)
 for(let i=0;i<12;i++){
  const s=8.21+i*.32,x=banks(s).right-1.34*i
  slab(camp,x,-s,.57,.48,.135+.07*Math.sin(i),200+i)
 }
 place(camp,'tent-ochre',x-1.66,.59,-108,1.18,1.2)
 place(camp,'fire-ring',x-.62,.52,-106,.93)
 scene.add(camp.mesh(solid,false))
 const end=new Batch(),trees=new Batch(),light=new Batch()
 end.box(0,-.6,-166,100,1.92,31,0xa98154)
 for(let i=0;i<85;i++){
  const x=random()*85-42,z=-151-random()*12
  if(Math.abs(x-dock.x)<9&&z> -159)continue
  tree(trees,x,.35,z,4+random()*8,70+i)
  trees.oval(x,.68,z,2.18,1.73,2.29,crown[i%4])
 }
 // Tall pines behind the trailer keep the clearing enclosed.
 for(let i=0;i<28;i++){
  const u=dock.x-19+i*1.27
  tree(trees,u,.36,-162.7-random()*1.4,9+random()*6,i+32)
  if(Math.abs(u-dock.x+2.4)>5.8){
   tree(trees,u,.36,-155.2-random()*1.9,5+random()*4,i+212)
   trees.oval(u,.54,-153.1-random()*1.25,1.47,1.13,1.52,crown[i%4])
  }
 }
 for(let i=0;i<68;i++)slab(end,-38+i*1.22,-150.94,1.3,1,.5+random()*.29,420+i)
 place(end,'dock',dock.x,.01,-148.62)
 const home=trailer()
 home.add(porch())
 home.position.set(dock.x-2.06,.35,-157.9)
 for(const side of [-1,1]){
  const x=dock.x+side*.9
  end.cyl(x,.81,-146.48,.066,.067,1.13,0x764d36)
  light.cyl(x,1.47,-146.48,.126,.126,.3,0xffdc78)
  end.cyl(x,1.68,-146.48,.025,.195,.149,0x2e4443)
 }
 scene.add(home,end.mesh(solid,false),trees.mesh(twoSided,false),light.mesh(flat,false))
}

function raft(){
 const hull=new T.Group(),gear=new Batch()
 place(gear,'dinghy',0,0,0,1.27)
 gear.box(0,.36,.04,1.89,.114,.42,0xb9824f)
 hull.add(gear.mesh(solid,false))
 const rowers=[0,1].map(i=>{
  const sign=i?1:-1,person=new T.Group()
  person.rotation.y=Math.PI
  person.position.set(.48*sign,-.033,0)
  const face=head(i),arms=[limb(i,-1),limb(i,1)]
  for(const side of [-1,1]){
   const foot=leg(i,side)
   foot.rotation.x=-1.15
   person.add(foot)
  }
  person.add(face,jacket(i),...arms)
  const paddle=new Batch()
  paddle.bar(v(-.41,0,0),v(1.27,0,0),.035,0x87502b)
  paddle.oval(1.34,0,0,.46,.067,.175,0xefbe63)
  paddle.oval(1.56,0,0,.21,.071,.139,0xf7d894)
  paddle.box(-.39,0,0,.05,.072,.224,0xe0a55b)
  const oar=paddle.mesh(solid,false)
  oar.position.set(.63*sign,.77,-.36)
  hull.add(person,oar)
  return (t:number,lean:number)=>{
   const a=t*4.23+i*.33
   person.rotation.z=lean*1.8+.044*Math.cos(a)
   face.rotation.y=.072*Math.cos(t*1.77)+.19*lean
   for(const [j,arm]of arms.entries()){
    arm.rotation.x=-1.27+.41*Math.sin(a+j*.32)
    arm.rotation.z=.35*sign
   }
   oar.rotation.order='YXZ'
   oar.rotation.y=(i?0:Math.PI)+sign*.67*Math.cos(a)
   oar.rotation.z=-.54+.37*Math.sin(a)
   oar.rotation.x=-.52
  }
 })
 return {hull,rowers}
}

export function rideSet(){
 const scene=setting(),camera=new T.PerspectiveCamera(50,1,.1,136)
 const river=channel(),boat=raft()
 riverBanks(scene)
 scene.add(river.mesh,boat.hull)
 scene.fog=new T.FogExp2(0xf1e8c2,.018)
 const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xeeffff}),55)
 spray.frustumCulled=false;scene.add(spray)
 const tmp=new T.Object3D()
 return {scene,camera,heads:[v(0,0,0),v(0,0,0)],update(b:Voyage,t:number,aspect:number){
  const water=smooth(91,109,b.s),rapids=smooth(6,14,b.s)*(1-water)
  const u=river.uniforms
  u.time.value=t;u.aft.value.set(b.x,-b.s);u.turn.value=b.vx*.104
  const yaw=-Math.atan2(b.vx,Math.max(2,b.speed))*.67
  boat.hull.position.set(b.x,.1+.057*Math.sin(t*3)+rapids*.105*Math.sin(b.s*2.4)+b.splash*.37,-b.s)
  boat.hull.rotation.set(.041*Math.cos(t*4.2)+rapids*.079*Math.cos(b.s*2),yaw,b.roll+.026*Math.sin(t*4),'YXZ')
  boat.rowers.forEach(row=>row(t,b.roll))
  for(let i=0;i<spray.count;i++){
   const f=(t*(1.54+i%5*.17)+i*.381)%1,side=i%2?1:-1
   tmp.position.set(b.x+side*(.84+f*(.63+b.splash)),.16+Math.sin(f*3.14)*(.17+rapids*.39+b.splash*1.83),-b.s-.85+f*3.46)
   tmp.scale.setScalar((1-f)*(.044+(i%5)*.015+b.splash*.116))
   tmp.updateMatrix();spray.setMatrixAt(i,tmp.matrix)
  }
  spray.instanceMatrix.needsUpdate=true
  const widen=smooth(45,62,b.s)*(1-smooth(118,141,b.s)),end=smooth(115,142,b.s)
  const x=b.x+Math.max(-3,Math.min(3,((b.water?dock.x:center(b.s+5))-b.x)*.18))
  const castOff=1-smooth(0,8,b.s)
  camera.position.set(b.x+4.7*castOff,8.23+5.2*widen-1.5*end+3.91*castOff,10.1-b.s+3.4*widen)
  camera.lookAt(x+4*castOff,.52,-b.s-2.67-1.69*widen)
  camera.fov=48*Math.max(1,Math.min(1.45,1.45/aspect));camera.aspect=aspect;camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  this.heads.forEach((p,i)=>boat.hull.localToWorld(p.set(i?.48:-.48,1.86,0)).project(camera))
 }}
}
