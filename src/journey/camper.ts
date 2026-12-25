import * as T from 'three'
import {Batch,flat,occluders,place,solid,v} from '../art.ts'
import {shore,DOCK} from '../sim.ts'
import {dice,greens,setting,specks,tree,trunk,twoSided} from '../places/woods.ts'
import {roomDetails} from '../places/room.ts'
import {porch} from '../places/porch.ts'
import {hammock,trailer} from '../places/camper.ts'
import {channel} from './water.ts'
import {smooth} from './route.ts'
import {board,type Darts} from './darts.ts'
import {fob} from './story.ts'

export function beacon(){
 const b=new Batch()
 for(const dir of [-1,1])b.bar(v(0,-.08,0),v(dir*.21,.14,0),.044,0xffde71)
 const m=b.mesh(flat,false)
 m.rotation.y=.335
 return m
}

export function landing(){
 const scene=setting(true),b=new Batch(),wood=new Batch(),plants=new Batch(),light=new Batch()
 const r=dice(531),lake=channel(shore)
 scene.fog=new T.FogExp2(0xffdaae,.011)
 for(let i=0;i<360;i++){
  const x=i*.2-36,z=shore(x),n=x+.2,w=shore(n)
  const a=[x,.36,z],d=[n,.36,w]
  b.tri(a,d,[x,.36,-36],0xb68650)
  b.tri(d,[n,.36,-36],[x,.36,-36],0xb68650)
  b.tri(a,[x,-.3,z],d,0x785037)
  b.tri(d,[x,-.3,z],[n,-.3,w],0x785037)
  if(Math.abs(x-DOCK)>1.34){
   b.oval(x,.05,z,.31,.22+r()*.21,.22+r()*.17,0x826a52)
   if(r()<.65)greens(plants,x,.36,z-.06,.12+r()*.37)
  }
 }
 for(let i=0;i<131;i++){
  const x=r()*40-20,z=r()*16-16
  if(z> -9.3&&x> -9.4&&x<8.7)continue
  tree(wood,x,.36,z,4+r()*8,i+478)
  wood.oval(x,.52,z,1.47,1.36,1.62,[0x527c31,0x405c2a,0x2c5b34][i%3])
 }
 for(let i=0;i<1000;i++){
  const x=r()*22-11,z=r()*9-8.2
  if(z>shore(x)-.2)continue
  const green=Math.abs(x)>6.62||z< -5.5||Math.abs(x+.4)>2.9&&z< -1.2
  const s=.045+r()**2*(green?.62:.35)
  b.oval(x,.36+r()*.006,z,s,.009,.67*s,(green?[0x75803d,0x848b39,0x6c8737]:[0xe1ac65,0xa37244,0xc39557])[i%3],i)
  if(green&&r()<.49){
   greens(plants,x,.376,z,s*.9+.08)
   if(i%3===0)plants.oval(x,.39+s*.69,z,.06,.056,.061,i%2?0xffcb56:0xffeed3)
  }
 }
 for(const [x,z,rad] of [[-7.99,-3.42,.28],[-4.21,-3.75,.22],[6.19,-3.64,.31]])trunk(wood,x,.36,z,rad,6.99)
 const fabric=new Batch(),target=new Batch()
 hammock(fabric,target)
 const sling=fabric.mesh(twoSided,false),home=trailer()
 home.add(porch())
 home.position.set(-.4,.36,-7.15)
 home.add(target.mesh(twoSided,false))
 const pivot=v(-5.7,1.695,3.565)
 sling.geometry.translate(-pivot.x,-pivot.y,-pivot.z)
 sling.position.copy(home.position).add(pivot)
 const arrows=[0xffbd3c,0x77e9df].map(color=>{
  const dart=new Batch().bar(v(0,0,0),v(0,0,.32),.016,0xd7d4c3,.024)
  dart.oval(0,0,.29,.076,.023,.09,color).oval(0,0,.29,.024,.074,.09,color)
  dart.oval(0,0,.05,.039,.039,.043,color)
  const m=dart.mesh(solid,false)
  scene.add(m);return m
 })
 // Use the same visibility cut-outs as the river trees under the fabric awning.
 ;(home.children[0] as T.Mesh).material=occluders
 const awning=home.getObjectByName('Canopy')!
 const note=new Batch().box(.07,2.21,-5.77,.32,.38,.016,0xffedba)
 note.oval(.07,2.23,-5.75,.075,.107,.011,0xce4030)
 note.box(.07,2.235,-5.73,.143,.036,.02,0xfff7da)
 const pier=new Batch(),float=new Batch()
 place(pier,'dock',DOCK,0,2.31)
 place(float,'dinghy',0,0,0)
 place(float,'paddle',.08,.51,.09,1,-.4)
 place(float,'paddle',-.2,.43,0,1,.32)
 const raft=float.mesh()
 raft.rotation.y=-.18
 for(const x of [DOCK-.9,DOCK+.9]){
  pier.cyl(x,.81,4.49,.067,.075,1.13,0x734331)
  light.cyl(x,1.47,4.49,.127,.127,.29,0xffe894)
  pier.cyl(x,1.68,4.49,.028,.196,.149,0x254343)
 }
 const glint=new Batch(),cork=new Batch()
 cork.cyl(0,.1,0,.17,.175,.24,0xff3928).cyl(0,.246,0,.143,.17,.101,0xfff9c3)
 cork.oval(0,.293,0,.14,.072,.14,0xf6371a)
 for(let i=0;i<20;i++){
  const a=i*.31416
  cork.oval(.3*Math.cos(a),.076,.3*Math.sin(a),.09,.074,.09,i%5===0?0xfffde6:0xf83416)
  glint.box(.606*Math.cos(a),.04,.606*Math.sin(a),.039,.021,.144,0xffee88,-a)
 }
 glint.box(0,.56,0,.054,.4,.054,0xfff69e).box(0,.56,0,.31,.054,.054,0xfff69e)
 const ring=glint.mesh(flat,false),buoy=cork.mesh(solid,false),marker=beacon()
 const motes=specks(scene)
 const porchLight=new T.PointLight(0xffbb6f,1.47,4.18,1.65)
 porchLight.position.set(1.47,2.13,-4.78)
 scene.add(porchLight,home,sling,wood.mesh(occluders),plants.mesh(twoSided,false),b.mesh(twoSided,false),note.mesh(),lake.mesh,
  pier.mesh(),raft,light.mesh(flat,false),ring,buoy,marker)
 return {scene,update(t:number,key:boolean,nearest:number,photo:boolean,darts:Darts){
  const elapsed=(313-darts.swing)/60
  sling.rotation.x=.035*Math.sin(t*1.3)+.435*Math.sin(elapsed*5)*(darts.swing/313)**2
  arrows.forEach((obj,i)=>{
   const hit=darts.arrows[i]
   obj.visible=!!hit
   if(!hit)return
   const a=Math.min(1,hit.age/12),x=board[0]+hit.x,y=board[1]+hit.y
   obj.position.set(hit.x0+(x-hit.x0)*a,1.72+(y-1.72)*a+.91*a*(1-a),hit.z0+(board[2]-hit.z0)*a)
   obj.rotation.set(-.14,.125*(i?1:-1),.785)
  })
  porchLight.intensity=1.56+.061*Math.sin(t*8.4)
  // Uncover the door as either camper approaches the steps.
  const roll=photo?1:smooth(1.9,4.8,nearest)
  awning.scale.z=.06+.94*roll
  awning.position.z=1.21*(1-awning.scale.z)
  awning.position.y=.22*(1-roll)
  lake.uniforms.time.value=t
  motes(t)
  raft.position.set(4.19,.072+.04*Math.sin(t*2),2.16)
  raft.rotation.z=.035*Math.sin(t*2.6)
  buoy.visible=!key;ring.visible=!key&&!photo
  buoy.position.set(fob.x,.02*Math.sin(t*5),fob.z)
  ring.position.set(fob.x,.024,fob.z)
  ring.rotation.y=t*.75;ring.scale.setScalar(1+.16*Math.cos(t*4))
  marker.position.set(.09,1.21+Math.sin(t*4)*.1,-3.14)
  marker.visible=!photo&&nearest>1.62
 }}
}

// The room is a cutaway. Three small still lifes match the interaction anchors.
export function interior(){
 const scene=new T.Scene(),b=new Batch(),glow=new Batch(),rand=dice(79)
 scene.background=new T.Color(0x112c32)
 const walnut=0x683e2d,honey=0xc3854e,cream=0xfedfa6,teal=0x1b555a
 b.box(0,.04,0,8.12,.55,5.34,walnut)
 for(let i=0;i<22;i++)b.box(0,.31,i*.237-2.49,7.98,.099,.23,[0xae7349,0xa36540,0xb57845][i%3])
 b.box(0,1.76,-2.61,8.2,3.19,.21,walnut)
 for(let i=0;i<13;i++)b.box(0,.48+.227*i,-2.5,8,.218,.07,i<4?teal:0xf3ce92)
 for(const x of [-3.98,3.98]){
  b.box(x,1.54,-1.12,.22,2.92,3.2,walnut).box(x,.64,1.45,.2,1,2.17,honey)
  b.box(x/2,.4,2.55,2.02,.27,.19,walnut)
 }
 b.box(0,.367,.35,3.72,.024,3.43,0xa84332)
 b.box(0,.384,.35,3.47,.013,3.18,cream)
 b.box(0,.392,.35,3.37,.009,3.07,0xb34332)
 for(const sign of [-1,1]){
  for(let i=-3;i<=3;i++)b.box(1.41*sign,.4,.35+i*.427,.255,.011,.255,cream,.785)
  const x=2.88*sign
  b.box(x,.74,-.65,1.45,.74,2.77,teal)
  b.box(x,1.13,-.65,1.57,.136,2.87,honey)
  for(const z of [-1.53,-.6,.33]){
   b.box(x,.755,z,1.33,.72,.84,0x327779)
   b.box(x,.89,z,.29,.075,.111,cream)
  }
  b.box(x,2.31,-2.43,1.59,1.1,.12,walnut)
  for(let i=0;i<7;i++)b.box(x-.59+i*.2,2.3,-2.32,.171,rand()*.29+.65,.33,[teal,0xa53625,honey,0xe5ce8a][i%4])
  b.box(x,1.91,-2.23,1.65,.125,.54,honey)
 }
 // A dark lake through the curtains, with pinpricks of light on the far bank.
 b.box(0,2.28,-2.37,3.38,1.68,.15,walnut)
 b.box(0,2.28,-2.27,3.21,1.48,.12,0x13334d)
 b.box(0,1.87,-2.19,3.21,.59,.13,0x2b656c)
 for(let i=0;i<53;i++){
  const x=rand()*3.07-1.53,y=1.62+rand()*1.35
  glow.oval(x,y,-2.115,y<2.18?.062:.015,.012,.01,y<2.18?0xe3ac6f:0xffedd3)
 }
 glow.oval(.59,2.61,-2.12,.202,.2,.019,0xffe3a3)
 // Keep the treeline behind the mullions. The view is painted on the glass.
 b.box(0,2.135,-2.108,2.65,.139,.015,0x123536)
 for(let i=0;i<19;i++){
  const x=-1.239+i*.136,h=.111+.32*rand()
  for(let k=0;k<3;k++){
   const y=2.147+k*h*.23,r=(.131-k*.033)
   glow.tri([x-r,y,-2.09],[x+r,y,-2.09],[x,y+.56*h,-2.09],0x113137)
  }
 }
 for(let i=0;i<9;i++)glow.box(.55+rand()*.12,1.99-i*.039,-2.083,.12+rand()*.21,.016,.013,0xfec484)
 for(const sign of [-1,1]){
  b.box(.68*sign,2.3,-2.03,.052,1.48,.055,honey)
  for(let i=0;i<4;i++)b.box(sign*(1.41+i*.11),2.29,-1.98,.145,1.65,.083,i%2?0xba392f:0xd0513a,0,0,.12*sign)
 }
 b.box(0,1.092,-1.91,3.54,.149,1.09,honey)
 for(const x of [-1.54,1.54])b.box(x,.72,-1.91,.17,.67,.87,walnut)
 // Brass clasp and lid.
 b.box(0,1.34,-1.81,1.09,.34,.7,0x10363c)
 b.box(0,1.49,-1.81,1.12,.05,.72,0xe2ae57)
 b.box(0,1.57,-1.81,1.13,.117,.73,0x24605b)
 b.box(0,1.46,-1.432,.142,.14,.038,0xffc95e)
 glow.oval(0,1.642,-1.81,.099,.02,.079,0xffdf7f)
 for(let i=0;i<3;i++){
  const x=-2.81+.267*i
  b.box(x,1.23,-.33,.29,.04,.96,cream,0,0,i%2?-.19:.19)
  b.box(x,1.281,-.33,.084,.015,.96,0x317b90,.17)
  b.oval(x+.07,1.286,-.327+i*.12,.045,.012,.042,0xcc3e28)
 }
 for(const sign of [-1,1]){
  const x=2.83+sign*.295,z=-.42+sign*.19
  b.cyl(x,1.371,z,.182,.14,.353,sign>0?teal:0xf79734,12)
  b.cyl(x,1.55,z,.166,.164,.018,cream).cyl(x,1.562,z,.14,.14,.01,0x522d22)
  b.oval(x+sign*.16,1.407,z,.101,.111,.053,cream)
 }
 b.box(-2.96,.61,1.91,1.58,.53,1.05,walnut)
 for(let i=0;i<23;i++){
  const x=(i-11)*.341,y=3.02+.22*Math.sin(x*1.57)**2
  b.box(x,y,-1.99,.359,.026,.021,0x5c4730)
  glow.oval(x,y-.063,-1.99,.05,.074,.05,i%3?0xffcc5d:0xffffc9)
 }
 const steam=roomDetails(scene,b,glow)
 const warm=new T.PointLight(0xffb665,6,6)
 warm.position.set(-1.3,2.3,.15)
 const sun=new T.DirectionalLight(0xffe2ad,1.81)
 sun.position.set(-2,5,3)
 const marker=beacon()
 scene.add(new T.HemisphereLight(0xfff3e1,0xedbd92,1.28),warm,sun,b.mesh(),glow.mesh(flat,false),marker)
 return {scene,update(t:number,photo=false){
  steam(t)
  marker.visible=!photo
  marker.position.set(0,1.963+Math.sin(t*3)*.068,-1.8)
  warm.intensity=5.7+.34*Math.sin(t*8)
 }}
}
