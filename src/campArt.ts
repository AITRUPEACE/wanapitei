import * as T from 'three'
import {Batch,flat,occluders,place,solid,v} from './art.ts'
import {craftArt} from './craftArt.ts'
import {canRest} from './trip.ts'
import {FIRE,tents,traySpot,woodPiles,type World} from './sim.ts'

const ground = .39
const canvas = [0xe88429,0x258781]
const shade = [0x914421,0x174c53]

// Everything here is allocated once. Moving gear has a local origin for unfolding in place.
function bedroll(id:number){
 const b=new Batch(),side=Math.PI/2
 b.cyl(0,.247,0,.231,.231,1.29,canvas[id],12,0,0,side)
 for(const k of [-1,1]){
  b.cyl(k*.663,.247,0,.167,.167,.056,shade[id],12,0,0,side)
  b.cyl(k*.393,.247,0,.247,.247,.088,0x603c30,12,0,0,side)
  b.box(k*.393,.435,.13,.121,.097,.09,0xffcb67)
 }
 b.bar(v(-.18,.42,0),v(-.13,.577,0),.03,0x58382b)
 b.bar(v(.18,.42,0),v(.13,.577,0),.03,0x58382b)
 b.bar(v(-.132,.577,0),v(.132,.577,0),.03,0x58382b)
 for(const k of [-1,1])for(let i=-3;i<=3;i++){
  b.box(i*.34,.025,k*1.19,.23,.026,.046,0xffedb1)
  b.box(k*1.22,.025,i*.34,.046,.026,.23,0xffedb1)
 }
 for(const x of [-1.23,1.23])for(const z of [-1.2,1.2])
  b.cyl(x,.097,z,.046,.035,.19,0x74462b)
 return b.mesh()
}

function tableside(){
 const b=new Batch()
 // Little folding tray holding two plates beside the chairs.
 for(const side of [-1,1]){
  b.bar(v(side*.45,0,-.22),v(side*.45,.38,.22),.029,0x59342c)
  b.bar(v(side*.45,0,.22),v(side*.45,.38,-.22),.029,0x59342c)
 }
 for(let j=-1;j<=1;j++)b.box(0,.391,j*.216,1.29,.072,.208,0xbc7342)
 for(const k of [-1,1]){
  const x=k*.32
  b.cyl(x,.464,0,.253,.203,.062,k===1?0x248993:0xe49035,14)
  b.cyl(x,.496,0,.214,.214,.022,0xffefcc,14)
  b.oval(x,.531,0,.147,.035,.068,0xe57f40,k*.35)
  b.oval(x+.084,.53,.1,.061,.032,.051,0x7c9d3a)
 }
 const tray=b.mesh(solid,false)
 tray.position.set(traySpot[0],ground,traySpot[1]);tray.rotation.y=.36
 return tray
}

function skillet(){
 const b=new Batch()
 for(const side of [-1,1]){
  b.bar(v(side*.29,.1,-.26),v(side*.29,.7,.24),.035,0x302731)
  b.bar(v(side*.29,.1,.26),v(side*.29,.7,-.24),.035,0x302731)
 }
 b.cyl(0,.748,0,.454,.374,.137,0x393338,16)
 b.cyl(0,.821,0,.407,.407,.018,0x1d2729,16)
 b.bar(v(.37,.763,0),v(.95,.93,0),.058,0x392d28)
 b.bar(v(.73,.867,0),v(.95,.93,0),.067,0xbc6733)
 b.oval(.028,.874,0,.268,.048,.126,0xfa964b)
 b.tri([-.17,.88,0],[-.345,.88,-.096],[-.345,.88,.096],0xf47832)
 for(const x of [-.087,.02,.128])b.box(x,.922,0,.028,.013,.149,0x9e4829,.31)
 for(let i=0;i<4;i++)b.oval(.21-i*.114,.859,.224,.041,.031,.044,0xe8bf48)
 const pan=b.mesh(solid,false);pan.position.set(FIRE[0],ground,FIRE[1])
 return pan
}

function glint(){
 const b=new Batch()
 b.oval(0,0,0,.073,.194,.06,0xffffbf,0,0,.12)
 b.oval(0,0,0,.164,.048,.068,0xffce6a,0,0,.12)
 b.oval(.14,.179,0,.032,.066,.028,0xfffbea)
 return b.mesh(flat,false)
}

export function campGear(scene:T.Scene,world:World){
 const setup=craftArt(scene,world,glint)
 const tray=tableside(),pan=skillet()
 const steam=new T.InstancedMesh(new T.OctahedronGeometry(1),
  new T.MeshBasicMaterial({color:0xffedce,transparent:true,opacity:.54,depthWrite:false}),14)
 steam.frustumCulled=false
 const temp=new T.Object3D()
 const reserve=new Batch()
 place(reserve,'wood',traySpot[0],ground,traySpot[1],.92,.3)
 const stack=reserve.mesh(solid,false)
 scene.add(tray,pan,steam,stack)
 const plots=tents.map(([x,z,a],i)=>{
  const b=new Batch()
  place(b,i?'tent-spruce':'tent-ochre',0,0,0)
  const tent=b.mesh(occluders),roll=bedroll(i),hint=glint()
  const gate=new Batch()
  // Warm light spills through the tent flap once both campers are inside.
  gate.tri([-.58,.026,1.09],[.58,.026,1.09],[0,1.25,1.09],0xffbe62)
  gate.tri([-.4,.028,1.10],[.38,.028,1.10],[0,1.02,1.10],0xffdf87)
  gate.bar(v(0,.034,1.13),v(0,1.22,1.13),.013,0xb16630)
  const window=gate.mesh(flat,false)
  const lamp=new T.PointLight(0xff9d37,0,3.9,1.6)
  lamp.position.set(0,.84,1.49)
  const group=new T.Group()
  group.add(tent,roll,hint,window,lamp);group.position.set(x,ground,z);group.rotation.y=a
  const [wx,wz,wa]=woodPiles[i],fuel=new Batch()
  place(fuel,'wood',0,0,0,1.17)
  const wood=fuel.mesh(solid,false),star=glint()
  wood.position.set(wx,ground,wz);wood.rotation.y=wa
  scene.add(group,wood,star)
  return {tent,roll,hint,window,lamp,wood,star}
 })
 const line=new Batch()
 for(let i=0;i<=16;i++){
  const y=3.28-.52*Math.sin(i*Math.PI/16)
  line.oval(-5.4+i*.457,y-.076,-6.026,.046,.079,.048,i%3?0xffd974:0xfff0bf)
 }
 const bulbs=line.mesh(flat,false)
 scene.add(bulbs)
 const fireHint=glint()
 scene.add(fireHint)

 return (t:number)=>{
  const c=world.camp,evening=c?.phase==='evening',sleep=world.shot==='sleep'
  setup(t)
  const kit=evening?world.craft:null
  let shadows=false
  plots.forEach(({tent,roll,hint,window,lamp,wood,star},i)=>{
   const built=!c||c.tents[i]
   const work=world.ps.find(p=>(p.work?.kind==='pitch'||p.work?.kind==='unroll')&&p.work.id===i)?.work
   const progress=work?work.ticks/work.total:0
   const open=kit?.opened(i)
   const raised=built||!!open||progress>.08
   const pegs=kit?Number(kit.pinned(i*2))+Number(kit.pinned(i*2+1)):0
   if(tent.visible!==raised||tent.castShadow!==built||wood.visible!==(!!c&&!c.wood[i]))shadows=true
   tent.visible=raised;tent.castShadow=built
   tent.scale.y=built?1:kit?.06+.21*(open?1:progress)+pegs*.34:.06+progress*.94
   roll.visible=!raised
   hint.visible=!!c&&evening&&(!built&&!open&&!work||canRest(c))
   hint.position.set(0,(built?1.92:.96)+.096*Math.sin(t*2.65+i),.08)
   window.visible=!!sleep
   lamp.intensity=sleep?2.94+Math.sin(i+t*3.1)*.12:world.dusk*.82
   wood.visible=star.visible=!!c&&!c.wood[i]
   star.position.set(wood.position.x,.39+.99+.106*Math.sin(t*3+i),wood.position.z)
  })
  fireHint.visible=!!c&&evening&&(kit?!!(kit.stock||kit.state.ring===6&&c.wood.some(Boolean)):c.wood.every(Boolean))&&(!c.fireLit||!c.supper&&world.stock>0)
  fireHint.position.set(FIRE[0],(c?.fireLit?2.15:1.31)+Math.sin(t*3.3)*.092,FIRE[1])
  bulbs.visible=world.dusk>.26||sleep
  stack.visible=!c||!!(!kit&&evening&&!c.supper&&c.wood.some(Boolean))
  tray.visible=!!(evening&&c.supper)
  const grill=world.ps.find(p=>p.work?.kind==='grill')?.work
  pan.visible=!!grill||tray.visible&&(!kit||world.meal>0)
  pan.rotation.z=grill?.075*Math.sin(grill.ticks*.21):0
  steam.visible=!!grill||pan.visible&&world.meal>0
  if(steam.visible){
   for(let i=0;i<steam.count;i++){
    const a=(t*.71+i*.231)%1
    temp.position.set(FIRE[0]+Math.sin(t*3+i)*.24+a*.248,1.33+a*.96,FIRE[1]+Math.cos(i*8)*.18)
    temp.scale.set(.065,.13,.05).multiplyScalar(1-a*.9)
    temp.rotation.z=.5*Math.sin(t*5+i);temp.updateMatrix()
    steam.setMatrixAt(i,temp.matrix)
   }
   steam.instanceMatrix.needsUpdate=true
  }
  return shadows
 }
}
