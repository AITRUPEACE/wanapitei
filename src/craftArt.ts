import * as T from 'three'
import {Batch,solid,v} from './art.ts'
import {allPins,caches} from './craft.ts'
import {FIRE,tents,bankHeight} from './river/layout.ts'
import {slab} from './river/stone.ts'
import {mix,clamp,type World} from './sim.ts'

const [fx,fz]=FIRE
function splitLog(b:Batch,i:number){
 const p=(x:number,y=0,z=0)=>v(x,y,z)
 b.bar(p(-.49),p(.49),.107,i%2?0x6a3722:0x583124,.106,9)
 for(const d of [-1,1]){
  b.bar(p(d*.49),p(d*.497),.088,0xffc07b,.088,9)
  b.bar(p(d*.497),p(d*.50),.047,0xb96b36,.049,9)
 }
 for(let k=0;k<6;k++){
  const u=.10*Math.sin(k),w=.10*Math.cos(k),x=.17*Math.sin(i*2+k)
  b.bar(p(x-.28,u,w),p(x+.23,u,w),.011,k%2?0x331f24:0x975631)
 }
}

// Little items remain local to the two tent plots and don't narrow the path.
function campShelf(){
 const b=new Batch(),cream=0xffebbc,metal=0xbec6b7
 for(const [x,z,col] of [[-5.47,-4.36,0xb34d35],[1.94,-4.67,0x2a7476]]){
  b.box(x,.61,z,.77,.43,.5,col).box(x,.866,z,.84,.118,.54,cream)
  b.box(x,.67,z+.264,.38,.075,.039,0x423937)
  for(const i of [-1,1])b.box(x+i*.2,.746,z+.269,.052,.18,.045,metal)
  b.cyl(x-.16,1.12,z,.077,.082,.387,0x3e5146,10)
  b.cyl(x-.16,1.32,z,.082,.082,.081,metal,10)
  b.cyl(x+.124,1.002,z,.095,.079,.159,cream,10)
  b.cyl(x+.124,1.086,z,.081,.081,.009,0x562e24,10)
  b.oval(x+.219,1.01,z,.049,.045,.018,cream)
 }
 const x=-2.35,z=-5.55
 b.box(x,.76,z,.54,.74,.32,0x64382e).oval(x,1.09,z,.35,.179,.23,0xab5429)
 b.box(x,.64,z+.18,.47,.29,.129,0x97512c)
 for(const i of [-1,1])b.box(x+i*.136,.93,z+.186,.044,.351,.08,0xe6af64)
 b.cyl(x,1.276,z,.146,.146,.77,0x568075,10,0,0,1.57)
 for(const k of [-1,1])b.cyl(x+k*.235,1.276,z,.154,.154,.063,0x614031,10,0,0,1.57)
 return b.mesh()
}

export function craftArt(scene:T.Scene,world:World,glint:()=>T.Mesh){
 const root=new T.Group(),soil=new Batch()
 soil.cyl(fx,.39,fz,.79,.84,.026,0x694933,18)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  soil.box(fx+.69*Math.sin(a),.41,fz+.69*Math.cos(a),.12,.017,.039,0xffda92,a)
 }
 // A nest of shredded birch bark, ready for the flint.
 for(let i=0;i<14;i++){
  const a=2.4*i
  soil.box(fx+.091*Math.sin(a),.43+i*.008,fz+.11*Math.cos(a),.36,.025,.039,i%2?0xd39f63:0xf8ddad,a)
 }
 const supplies=campShelf()
 scene.add(root,supplies)
 root.add(soil.mesh(solid,false))
 const parts=Array.from({length:10},(_,i)=>{
  const b=new Batch(),ring=i<6,a=ring?i*Math.PI/3:i<8?.32:1.88
  const r=ring?.674:i%2?.168:-.168
  if(ring)slab(b,0,0,.46,.277,.296+.036*Math.sin(i*16),18+i,-.071)
  else splitLog(b,i)
  const obj=b.mesh(solid,false)
  root.add(obj)
  return {obj,x:fx+Math.sin(a)*r,z:fz+Math.cos(a)*r,y:ring?.402:i<8?.535:.742,a}
 })
 const pairs=caches.map(([x,z],i)=>{
  const b=new Batch()
  slab(b,-.16,.064,.272,.21,.241,i+1,-.042)
  slab(b,.139,-.086,.263,.217,.283,i+2,-.03)
  const stones=b.mesh(solid,false),star=glint()
  stones.position.set(x,bankHeight(x,z)+.02,z)
  root.add(stones,star)
  return {stones,star}
 })
 const pegs=allPins.map(([x,z],i)=>{
  const b=new Batch(),star=glint()
  b.cyl(0,.12,0,.036,.031,.24,0x594339).cyl(0,.236,0,.074,.068,.064,0xf6b137)
  b.box(0,.16,0,.135,.056,.097,0xde6730)
  const peg=b.mesh(solid,false)
  peg.rotation.z=i%2?-.14:.14
  const cord=new Batch().cyl(0,.5,0,.014,.013,1,0xffd477,5).mesh(solid,false)
  root.add(peg,star,cord)
  return {x,z,peg,star,cord}
 })
 const rods=world.ps.map(()=>{
  const b=new Batch()
  b.cyl(0,.5,0,.014,.024,1,0xa66032)
  const rod=b.mesh(solid,false)
  const candy=new Batch().cyl(0,0,0,.073,.074,.185,0xfffae6,10)
  candy.cyl(0,.092,0,.069,.069,.012,0xd38647)
  const puff=candy.mesh(solid,false)
  root.add(rod,puff)
  return {rod,puff}
 })
 // Both skewers over the flame call the fireflies into a heart for one breath.
 const lights=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffef9b}),35)
 lights.frustumCulled=false;root.add(lights)
 const up=v(0,1,0),vec=new T.Vector3(),start=new T.Vector3(),dot=new T.Object3D()
 function stretch(obj:T.Mesh,x:number,y:number,z:number,tx:number,ty:number,tz:number){
  obj.position.set(x,y,z)
  vec.set(tx-x,ty-y,tz-z)
  obj.scale.y=vec.length()
  obj.quaternion.setFromUnitVectors(up,vec.normalize())
 }
 return (t:number)=>{
  const kit=world.craft
  supplies.visible=!!world.camp
  root.visible=!!kit&&world.camp?.phase==='evening'
  if(!kit||!root.visible)return
  pairs.forEach(({star,stones},i)=>{
   stones.visible=star.visible=kit.gathered<6&&!kit.collected(i)
   star.position.copy(stones.position);star.position.y+=.63+.064*Math.sin(t*4+i)
  })
  parts.forEach(({obj,x,y,z,a},i)=>{
   obj.visible=i<(i<6?kit.state.ring:6+kit.state.logs)
   if(!obj.visible)return
   const from=kit.arrivals[i],q=from?clamp((world.time-from.at)*3.8,0,1):1
   obj.rotation.set(0,a+(1-q)*1.6,(1-q)*.48)
   obj.scale.setScalar(.6+.4*q)
   obj.position.set(mix(from?.x??x,x,q),mix(1.35,y,q)+q*(1-q)*1.2,mix(from?.z??z,z,q))
  })
  pegs.forEach(({x,z,peg,star,cord},i)=>{
   const tent=i>>1,done=kit.pinned(i),open=kit.opened(tent)
   const work=world.ps.find(p=>p.work?.kind==='stake'&&p.work.id===i)?.work
   peg.visible=open;star.visible=open&&!done&&!work;cord.visible=done
   peg.position.set(x,.38+(done?-.103:.077-.074*Math.floor((work?.ticks??0)/14)),z)
   star.position.set(x,.93+.085*Math.sin(t*4+i),z)
   const [tx,tz]=tents[tent]
   if(done)stretch(cord,x,.48,z,mix(x,tx,.52),world.camp!.tents[tent]?1.31:.79,mix(z,tz,.27))
  })
  rods.forEach(({rod,puff},i)=>{
   const p=world.ps[i],life=world.toastTime[i]
   rod.visible=puff.visible=life>0
   if(!rod.visible)return
   const a=p.angle
   start.set(p.x+.27*Math.cos(a)+.28*Math.sin(a),1.33,p.z-.27*Math.sin(a)+.28*Math.cos(a))
   const x=fx+(i?.18:-.18),z=fz+.174,y=1.47+.05*Math.sin(t*4+i)+.25*Math.max(0,1-life)
   stretch(rod,start.x,start.y,start.z,x,y,z)
   puff.position.set(x,y,z);puff.quaternion.copy(rod.quaternion)
  })
  const life=Math.min(...world.toastTime)
  lights.visible=life>0
  if(lights.visible){
   const q=clamp(Math.min(5.4-life,life)*.87,0,1)
   for(let i=0;i<lights.count;i++){
    const a=2*Math.PI*i/lights.count
    const x=1.07*Math.sin(a)**3,y=.069*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))
    dot.position.set(fx+x+Math.sin(t+i)*(1-q),1+q*(1.4+y*.82),fz-x*.35-y*.65+Math.cos(t+i)*(1-q))
    dot.scale.setScalar((.034+.018*Math.sin(i*11+6*t))*Math.min(1,life*2))
    dot.updateMatrix();lights.setMatrixAt(i,dot.matrix)
   }
   lights.instanceMatrix.needsUpdate=true
  }
 }
}
