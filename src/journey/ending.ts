import * as T from 'three'
import {Batch,flat,v} from '../art.ts'
import {dice} from '../places/woods.ts'
import {smooth} from './route.ts'
import {token} from './token.ts'

export function closeUp(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.05,50)
 const desk=new Batch(),lid=new Batch(),rand=dice(290)
 for(let i=-6;i<=6;i++){
  desk.box(0,-.33,i*.77,18,.32,.762,[0x7d3e27,0x88472e,0x8e4b31][(i+6)%3])
  for(let j=0;j<6;j++)desk.box(rand()*10-5,-.169,i*.77+rand()*.71-.355,rand()*2+.75,.002,.01,0x743420)
 }
 // The hinge is in local space at the back. Both halves meet with a narrow brass lip.
 const deep=0x103d40,brass=0xd89b4c
 desk.box(0,-.02,0,2.65,.291,1.95,deep)
 desk.box(0,.109,0,2.66,.051,1.96,brass)
 desk.box(0,.14,0,2.54,.053,1.86,0x174e53)
 desk.box(0,.181,0,2.37,.037,1.73,0x0b2634)
 desk.box(0,.137,.999,.231,.132,.066,brass)
 lid.box(0,.129,.975,2.66,.242,1.95,deep)
 lid.box(0,.041,.975,2.679,.045,1.96,brass)
 lid.box(0,0,.975,2.502,.055,1.796,0x1f5357)
 for(const y of [-.033,.262]){
  for(const d of [-1,1]){
   lid.box(0,y,.975+.714*d,2.217,.01,.017,brass)
   lid.box(1.103*d,y,.975,.017,.01,1.439,brass)
  }
  for(let i=0;i<8;i++)lid.box(0,y,.975,i%2?.012:.024,.011,i%2?.38:.57,brass,i*.3927)
  lid.oval(0,y,.975,.082,.023,.082,0xffd67e)
 }
 const top=lid.mesh()
 top.position.set(0,.215,-.975)
 const tokenGroup=new T.Group()
 const {glints}=token(tokenGroup)
 // Spruce twigs, two berries and a little pool of candlelight.
 for(const sign of [-1,1]){
  const a=v(3.92*sign,-.09,sign*1.7),b=v(1.48*sign,-.057,sign*1.06)
  desk.bar(a,b,.034,0x4e2823)
  for(let j=0;j<115;j++){
   const c=a.clone().lerp(b,rand()),d=c.clone()
   d.x-=sign*(.16+rand()*.22)
   d.y+=rand()*.15;d.z+=(j%2?1:-1)*(.12+rand()*.38)
   desk.bar(c,d,.035,[0x194532,0x266042,0x173d32,0x46633a][j%4],.007,4)
  }
  for(let j=0;j<5;j++)desk.oval(sign*(2.15+rand()*.39),.103,sign*(1.1+rand()*.33),.093,.095,.098,j%2?0xbc3834:0x9e2124)
 }
 desk.cyl(-2.18,.174,-.03,.316,.318,.675,0xf5cc90,16)
 desk.cyl(-2.18,.515,-.03,.062,.132,.014,0xdc934a,16)
 const flame=new Batch().oval(0,.136,0,.068,.152,.073,0xfff3a0).mesh(flat,false)
 flame.position.set(-2.18,.52,-.03)
 const glow=new T.PointLight(0xffaa54,4.5,5)
 glow.position.set(-2.17,.84,.12)
 const key=new T.DirectionalLight(0xffe8ce,2.13),rim=new T.DirectionalLight(0x9ad7ff,1.52)
 key.position.set(3,6,1);rim.position.set(0,2,-3)
 scene.add(desk.mesh(),top,flame,glow,key,rim,new T.HemisphereLight(0xfff1df,0x444866,1.17),tokenGroup)
 const spark=glints.map(([x,y,z])=>{
  const star=new Batch()
  for(let i=0;i<4;i++)star.oval(0,0,0,.012,.007,i%2?.078:.152,0xfffce5,i*.785)
  const m=star.mesh(flat,false)
  m.position.set(x,y+.05,z);scene.add(m)
  return m
 })
 return {scene,camera,update(t:number,aspect:number){
  const open=smooth(.32,2.33,t),push=smooth(0,3.14,t)
  top.rotation.x=-1.83*open
  tokenGroup.visible=t>.64
  glow.intensity=4.5+.22*Math.sin(14*t);flame.scale.y=1+.09*Math.cos(t*11)
  for(const [i,m]of spark.entries()){
   const flash=Math.max(0,Math.sin(t*2.54+i*4.83))**13
   m.scale.setScalar(t>1.68?flash:0)
   m.rotation.y=t*.71+i
  }
  camera.position.set(1.37-1.24*push,5.83-1.28*push,3.23-1.18*push)
  camera.aspect=aspect;camera.fov=36*Math.max(1,Math.min(2,1.19/aspect))
  camera.lookAt(0,.22,.26);camera.updateProjectionMatrix()
 }}
}
