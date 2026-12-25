import * as T from 'three'
import {Batch,v,solid} from '../art.ts'

// Each vignette owns its random stream. Viewing it cannot change a later cast.
export function dice(seed:number){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
}
export const twoSided=solid.clone()
twoSided.side=T.DoubleSide
export function setting(sunset=false){
 const scene=new T.Scene()
 const tint=sunset?0xfcd7aa:0xb9e7ee
 scene.background=new T.Color(tint)
 scene.fog=new T.FogExp2(sunset?0xf4c58c:0xadced6,sunset?.033:.018)
 const sun=new T.DirectionalLight(sunset?0xffd094:0xffefd1,sunset?2.32:2.05)
 sun.position.set(sunset?-6:7,11,sunset?6:4);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-14,right:14,bottom:-15,top:15,near:.01,far:65})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.027;sun.shadow.bias=-.00016
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(new T.HemisphereLight(0xfff7ea,sunset?0xc6b7ad:0xb2d4db,sunset?1.47:1.56),sun)
 return scene
}
export function trunk(b:Batch,x:number,y:number,z:number,r:number,h=10){
 b.cyl(x,y+h/2,z,r*.71,r,h,0x593c2d,9)
 for(let i=0;i<7;i++){
  const a=i*2.69,X=Math.sin(a),Z=Math.cos(a)
  b.bar(v(x+r*.63*X,y+.72,z+r*.63*Z),v(x+r*2.2*X,y,z+r*2.2*Z),.125,0x63442d,.051)
  if(i%2===0)b.bar(v(x+r*.94*X,y,z+r*.94*Z),v(x+r*.73*X,y+4+r*2,z+r*.73*Z),r*.069,0x392e29,r*.084,4)
 }
}
export function tree(b:Batch,x:number,y:number,z:number,h:number,seed:number){
 const random=dice(seed)
 b.cyl(x,y+h*.39,z,h*.009,h*.022,h*.8,random()<.15?0xf7e5c0:0x593f2c,6)
 if(random()<.59){
  const c=seed%3
  for(let j=0;j<5;j++){
   const radius=h*(.212-j*.027)
   const color=[0x174537,0x1b5a40,0x236949,0x297754,0x448252,0x5c995d,0x75aa52][j+c]
   b.cyl(x,y+h*(.305+j*.139),z,.009,radius*(.89+.21*random()),h*.338,color,7,j*2.73)
  }
 }else{
  const colors=[0x3c7435,0x5b8c39,0x769c38,0x78ab40,0x96b546,0xbac958]
  for(let j=0;j<6;j++){
   const a=j*2.4,xx=x+Math.sin(a)*h*.128,zz=z+Math.cos(a)*h*.128,yy=y+h*(.54+j*.065)
   b.bar(v(x,yy-h*.164,z),v(xx,yy,zz),h*.012,0x594938,h*.007,4)
   b.oval(xx,yy,zz,h*.183,h*.164,h*.172,colors[(seed%3)+Math.floor(j/2)],a)
  }
 }
}
export function greens(b:Batch,x:number,y:number,z:number,h:number){
 for(let i=0;i<7;i++){
  const a=i*2.4+x,l=h*(.68+.26*Math.cos(i*3))
  b.tri([x-.065*h,y,z],[x+.065*h,y,z+.064*h],[x+Math.cos(a)*l,y+h*(.8+.24*Math.sin(i)),z+Math.sin(a)*l],[0x577c33,0x97b646,0x70963c,0xbdc941][i%4])
 }
}
export function specks(scene:T.Scene){
 const points=new T.BufferGeometry(),values=new Float32Array(330)
 const rand=dice(123)
 const seeds=Array.from({length:110},()=>[rand()*18-10,rand()*5,rand()*9-4])
 points.setAttribute('position',new T.BufferAttribute(values,3))
 const cloud=new T.Points(points,new T.PointsMaterial({size:.038,color:0xffef99,transparent:true,opacity:.91,depthWrite:false}))
 cloud.frustumCulled=false;scene.add(cloud)
 return (t:number)=>{
  for(const [i,[x,y,z]] of seeds.entries()){
   values[3*i]=x+.18*Math.cos(t+i);values[3*i+1]=y+.24*Math.sin(t*.732+i*3)
   values[3*i+2]=z+.14*Math.sin(i+t*.42)
  }
  points.attributes.position.needsUpdate=true
 }
}
