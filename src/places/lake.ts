import * as T from 'three'
import {Batch,v,solid,flat} from '../art.ts'
import {dice} from './woods.ts'

// Stylised topological sketch. Coordinates belong to this miniature, with no GPS data.
const outline=[
 [1.7,-14],[2.6,-11],[3.1,-9],[2.17,-6],[2.07,-4.1],[1.78,-3],
 [1.35,-2.59],[.52,-2.19],[-2.14,-2],[-3.64,-1.11],[-4.32,.46],[-4.18,2.3],
 [-2.65,3.49],[-.12,3.84],[1.54,4.08],[3.47,5.4],[6.15,7.42],[12,7.1],
 [12,5.91],[6.4,6.4],[3.8,4.47],[2.66,3.1],[1.69,2.56],[2.36,.8],[2.54,-1.39],
 [4.38,-1.02],[7.1,-.35],[10,-1.85],[12,-1.75],[12,-2.47],[9.87,-2.63],
 [7.21,-1.23],[4.1,-1.95],[2.66,-2.22],[2.66,-3.53],[3.04,-5.35],[4.04,-9.21],[3.1,-14]
]
function label(text:string){
 const c=document.createElement('canvas');c.width=512;c.height=144
 const draw=c.getContext('2d')!
 draw.fillStyle='#153936';draw.beginPath();draw.roundRect(8,12,496,120,58);draw.fill()
 draw.strokeStyle='#efda9a';draw.lineWidth=5;draw.stroke()
 draw.textBaseline='middle';draw.textAlign='center';draw.fillStyle='#ffecb6';draw.font='800 68px Game, sans-serif'
 draw.fillText(text,256,76)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}))
 sprite.scale.set(2.68,.754,1);sprite.renderOrder=10
 return sprite
}
export function miniature(){
 const scene=new T.Scene(),land=new Batch(),water=new Batch(),route=new Batch(),rand=dice(118)
 scene.add(new T.HemisphereLight(0xfffbe0,0xa6cdec,1.8))
 const light=new T.DirectionalLight(0xffdb9d,1.95);light.position.set(-6,8,2);scene.add(light)
 land.box(0,-.23,0,56,.42,56,0x507738)
 const path=new T.CatmullRomCurve3(outline.map(([x,z])=>v(x,0,z)),true)
 const points=path.getPoints(185).slice(0,-1)
 const curve=points.map(q=>new T.Vector2(q.x,q.z))
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(curve,[]))
  water.tri(points[a].toArray(),points[b].toArray(),points[c].toArray(),0x19778a)
 const inLake=(x:number,z:number)=>{
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const a=points[i],b=points[j]
   if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside
  }
  return inside
 }
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length]
  land.bar(a,b,.074,0xdec784,.074,5)
 }
 for(let i=0;i<3700;i++){
  const x=rand()*32-16,z=rand()*21-11
  if(inLake(x,z)){
   if(rand()<.38)water.oval(x,.022,z,.039+rand()*.126,.003,.014,rand()>.5?0x5bbab3:0x338fa0)
  }else{
   const h=.23+rand()*.46
   land.cyl(x,h*.315,z,.003,.21,h,[0x28664c,0x406f39,0x4d863d,0x26583e,0x84a547][i%5],5)
  }
 }
 land.oval(1.25,.052,.08,.15,.09,.43,0x91a749,.31)
 for(let i=0;i<3;i++)land.cyl(1.25,.17,-.2+i*.16,.01,.102,.37,0x517445,6)
 for(let i=0;i<42;i++)water.oval(1.86+rand()*.58,.066,-3.54+rand()*1.08,.11,.01,.025,0xb5eae3,.47)
 land.box(2.58,.384,-5.17,1.9,.115,.329,0xb79157,.12)
 for(const [s,x,z] of [['Our camp',-.28,-4.36],['Rapids',4.18,-2.94],['The lake',-1.66,1.26]] as const){
  const pin=label(s);pin.position.set(x,.87,z);scene.add(pin)
 }
 const run=new T.CatmullRomCurve3([[1.66,-3.95],[2.14,-3.59],[2,-2.95],[1.52,-2.15],[.27,-1.18],[-.33,.21],[.27,1.27]].map(([x,z])=>v(x,.18,z)))
 const marks=run.getSpacedPoints(25)
 for(const q of marks)route.oval(q.x,.121,q.z,.042,.024,.042,0xffe4a3)
 route.oval(1.66,.184,-3.95,.151,.074,.151,0xff7058)
 const boat=new Batch().oval(0,0,0,.136,.071,.27,0xff8831).oval(0,.049,0,.081,.047,.182,0x482d23).mesh(flat,false)
 const halo=new T.Mesh(new T.RingGeometry(.95,1,40),new T.MeshBasicMaterial({color:0xffcd79,transparent:true}))
 halo.rotation.x=-Math.PI*.5;halo.position.set(1.66,.45,-3.95)
 scene.add(boat,land.mesh(solid,false),water.mesh(flat,false),route.mesh(flat,false),halo)
 return {scene,update(t:number){
  const a=Math.min(1,t/6)
  boat.position.copy(run.getPointAt(a));const d=run.getTangentAt(a)
  boat.rotation.y=Math.atan2(d.x,d.z)
  halo.scale.setScalar(.18+.37*(t%1));halo.material.opacity=1-t%1
 }}
}
