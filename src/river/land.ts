import * as T from 'three'
import {Batch,occluders,solid,v} from '../art.ts'
import {dice} from '../places/woods.ts'
import {farEdge,onPoint,onRidge,bankHeight,riverEdge,trees,FIRE,woodPiles,outcrops,shoals,steps,DX,N,X0,mooring} from './layout.ts'
import {fern,nearWoods,shrub,crown} from './forest.ts'
import {slab,hearth} from './stone.ts'

const frac=(x:number)=>x-Math.floor(x)
const hash=(x:number,z:number)=>frac(Math.sin(x*231+z*13.685)*7911.879)
const soft=(t:number)=>Math.max(0,Math.min(1,t))
function noise(x:number,z:number){
 const a=Math.floor(x),b=Math.floor(z),u=x-a,w=z-b
 return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-w)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*w
}
const dirt=[0x966947,0xb3845f,0xc09164,0xcf9e72]
const grass=[0x56723a,0x6b873f,0x89a042,0xa1b349,0xbcc854]
const rock=[0x6b6664,0x857b71,0x96897a,0xab9e88,0xc0b39a]
const needle=[0x865331,0x67412a,0xe6b762,0xdc9954,0xad6b3e]
const undergrowth=(x:number,z:number)=>{
 if(onPoint(x,z)||onRidge(x,z))return 0
 const dist=Math.hypot((x+1.6)*.73,(z+2.7)*1.1)
 const path=Math.abs(x+1.12+Math.sin(z*.55))
 const shade=noise(x*1.36,z*1.36)*.39+noise(x*.55,z*.55)*.82
 return soft((Math.min(dist-2.85,path*2.2-1.78)+shade*2.1-1.24)*.91)
}
function point(x:number,z:number){
 return [x,bankHeight(x,z),z]
}
function floor(b:Batch){
 const rand=dice(334)
 // A slope down to the still pool with a cut stone lip on the points.
 function row(i:number){
  const x=X0+i*DX,e=riverEdge(x)
  const result=[[x,-.21,e+.14],[x,.035,e+.045],point(x,e)]
  for(let j=1;j<=60;j++){
   const depth=j<10?j*.164:1.64+(j-10)*.27
   // Fan the mesh into an even grid behind the two sharp tips.
   const k=soft(depth/10)
   const z=(1-k)*(e-depth)+k*(-depth)+rand()*.071
   result.push(point(x,z))
  }
  result.push([x,.18,-44])
  return result
 }
 let left=row(0)
 for(let i=1;i<=N;i++){
  const right=row(i)
  for(let j=0;j<left.length-1;j++){
   const [x,,z]=left[j]
   if((x< -24||x>16)&&j>1){
    b.tri(left[j],right[j],right.at(-1)!,0x535d31)
    b.tri(left[j],right.at(-1)!,left.at(-1)!,0x535d31)
    break
   }
   const flecks=noise(x*1.42,z*1.42)*.48+noise(x*.44,z*.44)*.55+rand()*.125
   const stoneWidth=.47+noise(x*.73,2)*.59+(x< -6.8||x>8?1.31:0)
   const ledge=riverEdge(x)-z<stoneWidth||onPoint(x,z)||onRidge(x,z)
   const soil=undergrowth(x,z)
   const pal=ledge?rock:soil+rand()*.18>.56?grass:dirt
   const c=j===0?0x3d3e40:j===1?0x5d5954:pal[Math.floor(soft((flecks-.19)*1.38)*(pal.length-.01))]
   b.tri(left[j],right[j],right[j+1],c)
   b.tri(left[j],right[j+1],left[j+1],c)
  }
  left=right
 }
 // Dappled shadows and sun breaks around the trunks and clearing, baked once.
 for(let k=0;k<b.pos.length;k+=3){
  const x=b.pos[k],z=b.pos[k+2]
  let shade=.75+.35*noise(x*1.3,z*1.3)+.17*noise(x*3,z*3)
  for(const [tx,tz] of trees){
   if(Math.abs(x-tx)<2.4&&Math.abs(z-tz)<2.4)
    shade*=.58+.42*soft(Math.hypot(x-tx,z-tz)*.64)
  }
  shade*=.54+.46*soft(Math.hypot(x-FIRE[0],z-FIRE[1])*.82)
  for(let j=0;j<3;j++)b.cols[k+j]*=shade
 }
}

function bankDetail(b:Batch,l:Batch,overhang:Batch){
 const rand=dice(1410)
 const color=(set:number[])=>set[Math.floor(rand()*set.length)]
 for(let i=0;i<820;i++){
  const x=rand()*28-14,z=riverEdge(x)-rand()**1.81*(x< -6.9?1.44:.54)+.093
  const d=riverEdge(x)-z,y=bankHeight(x,z)
  const r=.023+rand()**3*.29
  if(d<.13&&r>.19)slab(b,x,z,r,r*.76,y+.11+rand()*.038,i,-.108)
  else b.oval(x,y-.03,z,r,.033+r*.09,r*(.42+.36*rand()),color(rock),.17+rand()*.39)
 }
 // Hairline fissures, pale weathering and ochre lichen patches.
 for(let i=0;i<163;i++){
  const x=rand()*28-14,z=riverEdge(x)-rand()*.71-.18
  const p=(u:number,d:number)=>[x+u,bankHeight(x+u,z+d)+.014,z+d]
  const u=rand()*.45
  b.tri(p(0,0),p(u,.078),p(.091,.049),i%4===0?0x5a534d:0xbdb098)
  if(i%3===0)b.oval(x,bankHeight(x,z)+.013,z,.088,.009,.061,0x97984c,x)
 }
 for(let i=0;i<3600;i++){
  const x=rand()*34-21,z=riverEdge(x)-.49-rand()*11.8
  if(onPoint(x,z)||onRidge(x,z))continue
  const y=bankHeight(x,z),density=undergrowth(x,z)
  if(rand()<density*.96&&riverEdge(x)-z>.81){
   const h=.07+rand()**2*.37,col=color(grass)
   for(let j=0;j<4;j++){
    const a=j*1.5+x,t=rand()*.11
    const px=x+t*Math.cos(a),pz=z+t*Math.sin(a)
    l.tri([px-.035,y-.02,pz],[px+.035,y-.02,pz+.038],[px+.56*h*Math.cos(a),y+h*(.7+rand()*.41),pz+h*.43*Math.sin(a)],col)
   }
  }else if(i%2===0){
   const a=rand()*6.28,s=.035+rand()*.14
   b.tri([x,y+.015,z],[x+.029,y+.015,z-.013],[x+s*Math.sin(a),y+.017,z+s*Math.cos(a)],color(needle))
   if(i%8===0)b.oval(x,y+.014,z,s*.51,.024,s*.38,color(rock),a)
  }
 }
 for(let i=0;i<175;i++){
  const x=rand()*26-13,z=riverEdge(x)-rand()*9.7-.41
  if(undergrowth(x,z)<.78||woodPiles.some(([u,w])=>Math.hypot(x-u,z-w)<1.6))continue
  if(i%3===0&&z< -5.5)shrub(l,x,bankHeight(x,z),z,.44+rand()*.43,rand)
  else fern(l,x,bankHeight(x,z),z,.31+rand()*.58,rand)
 }
 for(const [x,z,r] of trees){
  for(let k=0;k<5;k++){
   const a=k*2.4,px=x+Math.sin(a)*(r+.24),pz=z+Math.cos(a)*(r+.24)
   if(pz>riverEdge(px)-.17)continue
   fern(l,px,bankHeight(px,pz),pz,.34+rand()*.38,rand)
  }
  // Slender stems of young maples along the water.
  if(z< -2)continue
  for(let k=0;k<4;k++){
   const u=x+Math.cos(k*3)*(r+.23),w=z-.22,lean=Math.cos(k*3)*.44,h=.46+rand()*.46
   const y=bankHeight(u,w)
   b.bar(v(u,y,w),v(u+lean,y+h,w),.018,0x67452c,.009)
   for(let m=0;m<8;m++){
    const t=.45+m*.073,a=m*2.4
    l.oval(u+t*lean+Math.sin(a)*.13,y+t*h,w+.14*Math.cos(a),.174,.042,.11,color([0x61923a,0x7db337,0xaacb42,0xbad751]),a,.33)
   }
  }
 }
 for(const [x,z,r] of outcrops)slab(b,x,z,r,r*.94,r*1.1,Math.floor(x*11),bankHeight(x,z)-.09)
 const [u,w]=[mooring.x-1.1,riverEdge(mooring.x-1.1)-.16]
 const peg=v(u,bankHeight(u,w)+.29,w)
 b.cyl(u,peg.y-.18,w,.057,.069,.4,0x7a5535)
 b.bar(peg,v(mooring.x-.52,.22,mooring.z-.87),.023,0xe5bc77)
 // Pale veins and long dark joints on the two exposed rock outcrops.
 for(let i=0;i<185;i++){
  const x=i%3===0?.39+rand()*2.73:-19.71+rand()*11.83,z=riverEdge(x)-.27-rand()*(x>0?3.61:6.1)
  const length=rand()*.96+.24,angle=x>0?.88+rand()*.54:rand()*.41-.2
  const dx=Math.cos(angle)*length,dz=Math.sin(angle)*length
  for(let j=0;j<5;j++){
   const u=x+j*dx*.2,w=z+j*dz*.2
   if(w+.26>riverEdge(u)||w+dz*.2+.09>riverEdge(u+dx*.2))break
   const c=i%3?0xbeb29f:0x554e48
   const y=bankHeight(u,w)+.012
   const v=u+dx*.2,k=w+dz*.2
   b.tri([u,y,w],[u-.01,y+.004,w+.047],[v,bankHeight(v,k)+.012,k],c)
  }
 }
 // A screen of close undergrowth at either edge of the sightline.
 for(const [x,z,sign] of [[-5.78,.21,1],[3.29,.51,-1]]){
  for(let j=0;j<10;j++){
   const u=x+sign*(rand()*.91-.12),w=z-rand()*1.07
   fern(l,u,bankHeight(u,w),w,rand()*.5+.53,rand)
  }
  for(let k=0;k<5;k++){
   const u=x+sign*(.23+rand()*.22),w=z-.24*rand(),h=1.27+k*.28
   const y=bankHeight(u,w),extent=(.32+rand()*.66)*sign
   overhang.bar(v(u,y,w),v(u+extent,y+h,w+.04),.018,0x735933,.007)
   for(let m=0;m<18;m++){
    const a=m*2.4+k*.61,t=.32+m*.038+rand()*.061
    overhang.oval(u+extent*t+Math.cos(a)*.29,y+h*t,w+.24*Math.sin(a),.14+rand()*.11,.024,.143,color([0x427d2e,0x689a32,0x96b839,0xb6cf37]),a,.61*Math.cos(a*1.81))
   }
  }
 }
 for(let i=0;i<6;i++){
  const x=-14.26+.25*i,z=-4.44
  shrub(l,x,bankHeight(x,z),z,.57+rand()*.46,rand)
  fern(l,x+.24,bankHeight(x,z),z,.91,rand)
 }
 // Birch deadfall across the upper side of the little access trail.
 for(const [x,z,a] of [[-7.6,-8.65,.14],[4.5,-8.82,-.21],[-12.22,-3.57,1.3]]){
  const at=(d:number)=>v(x+Math.cos(a)*d,bankHeight(x+Math.cos(a)*d,z+Math.sin(a)*d)+.16,z+Math.sin(a)*d)
  b.bar(at(-1.79),at(1.76),.19,0xbeb397,.16,9)
  for(let j=0;j<15;j++){const t=rand()*3.4-1.7;b.bar(at(t),at(t+.054),.185,0x716858,.184,8)}
 }
}

function acrossTheRiver(b:Batch,canopy:Batch){
 const rand=dice(791)
 // Low parallel ribs of the Shield trail off into the main chute.

 const cliff=farEdge
 for(let i=0;i<78;i++){
  const x=i*1.04-42
  if(x< -15.8&&x> -36.7)continue
  const z=cliff(x),y=1.28+rand()*.67+.29*Math.cos(x*.67)
  slab(b,x,z,1.67+rand(),2.5,y+.22,i,-.17)
  slab(b,x,z-1.33,1.35+rand(),1.49,.49+rand()*.45,i+128,-.14)
  b.oval(x,.68,z+2.35,3.45,y*.89,4.94,0x556f3c,x)
  for(let j=0;j<3;j++)shrub(canopy,x+rand(),y*.76,z+rand()*1.31,rand()*.87+.49,rand)
  const cove=x> -3&&x<9
  crown(canopy,x,y*.72,z+(cove?3.85:1.59)+rand()*1.51,(2.83+rand()*6.1)*(cove?.46:1),670+i)
  for(let j=0;j<2;j++){
   const u=x+rand()*1.3,w=z+rand()*1.32-1.85
   if(rand()<.24&&!cove)crown(canopy,u,y*.72,w,1.56+rand()*2.6,672+i+j*11,true)
   else shrub(canopy,u,y*.74,w,.43+rand()*.91,rand)
  }
 }
 for(let i=0;i<156;i++){
  const x=rand()*103-56
  const z=30+rand()*13+(x< -15&&x> -37?5:0)
  const y=1.8+(z-30)*.32+.87*Math.sin(.38*x)
  b.oval(x,.25,z,6.7,y+.52,5.97,0x426d4a,x)
  // Leave the last couple of stepping stones visible from the shared camera.
  const sight=x> -1&&x<10&&z<38
  crown(canopy,x,y-.42,z,(4+rand()*7.1)*(sight?.39:1),289+i,true)
 }
 // Downriver the walls fall away, leaving a small island and two wooded channel mouths.
 for(let i=0;i<34;i++){
  const a=i*4.25/34-2.19,x=-31-17*Math.cos(a),z=1+30*Math.sin(a)
  b.oval(x,.45,z,4.62,2.7,3.8,0x466137)
  shrub(canopy,x-Math.cos(a)*-2.7,1.46,z-Math.sin(a)*2.23,1.94,rand)
  crown(canopy,x,1.8,z,6+rand()*6,993+i)
  crown(canopy,x+rand()*2,1,z+rand()*2,5+rand()*4,135+i)
 }
 // Close the uphill and far edges of the overhead view with distant crowns.
 const scatter=dice(930)
 for(let i=0;i<180;i++){
  const x=-29+(i%28)*1.72+scatter(),z=-13.47-Math.floor(i/28)*2.5-scatter()
  const r=1.61+scatter()*1.26
  canopy.oval(x,2+scatter()*1.98,z,r,r*.94,r*1.3,[0x405934,0x3b6036,0x597936,0x567533][i%4],x)
  if(i%3===1)crown(canopy,x,.23,z,6.7+scatter()*2.8,1140+i,true)
 }
 for(let i=0;i<104;i++){
  const x=-36+scatter()*61,z=29.8+scatter()*12.7
  const r=.84+scatter()*1.44
  canopy.oval(x,2+scatter()*2.48,z,r,1.18*r,r,[0x476639,0x5e7a3e,0x375938][i%3],x)
 }
 for(let i=0;i<24;i++){
  const x=-15.7-scatter()*3.7,z=26+scatter()*4.5
  slab(b,x,z,.73+scatter(),.81+scatter(),.47+scatter()*.73,514+i)
  shrub(canopy,x,.72,z,.49+scatter()*1.35,scatter)
  if(i%2===0)crown(canopy,x,.94,z,1.73+scatter()*3.56,642+i,true)
 }
 // Forest behind the upstream bend and the dim gap beyond the tents.
 for(let i=0;i<55;i++){
  const x=i<41?19.62+rand()*9:30+rand()*5
  const z=i<41?riverEdge(x)-rand()*8.91:riverEdge(x)+rand()*23
  const y=.37+rand()*1.61
  b.oval(x,.05,z,3.41,y,2.78,0x496034,x)
  slab(b,x,z+1.23,1.92,1.44,.45+rand()*.48,79+i)
  crown(canopy,x,y-.48,z,4+rand()*5.91,i+551,true)
 }
 for(let i=0;i<12;i++)crown(canopy,-4+i*.75,.09,-18+rand()*1.4,4+rand()*7,980+i,true)
 // A soft, receding wooded edge on the southwest side of the basin.
 for(let i=0;i<54;i++){
  const x=-22.9-rand()*20,z=riverEdge(x)-rand()*6.6
  const y=bankHeight(x,z)
  b.oval(x,.05,z,1.38,.4,1.41,0x5d6f3b,x)
  shrub(canopy,x,y,z,.75+rand(),rand)
  if(i%2===0)crown(canopy,x,y,z-.57,2.64+rand()*6.2,i+322,true)
 }
 // Broad wooded island. A channel runs down either side into open water.
 for(let i=0;i<26;i++){
  const a=i*2.4,dist=Math.sqrt((i+.4)/26)
  const x=-25.2+Math.cos(a)*dist*7.15,z=16.68+Math.sin(a)*dist*3.32
  slab(b,x,z,1.96+rand()*.86,2.1,.77+rand()*.34,806+i)
  for(let j=0;j<4;j++){
   const ang=j*2.4
   shrub(canopy,x+Math.sin(ang)*1.27,.54,z+Math.cos(ang)*1.2,.62+rand()*.67,rand)
   slab(b,x+Math.sin(ang)*1.88,z+Math.cos(ang)*1.73,.73,.68,.35+rand()*.42,111+i*j)
  }
  crown(canopy,x,.63,z,2.2+rand()*3.61,430+i,true)
 }
}

// The whole river fits in memory, but the co-op camera usually only sees
// the clearing. Bucket complete faces once, then let Three cull each tile
// against the active camera, including on a zoomed-out cast or a crossing.
function tiles(batches:Batch[],material:T.Material,cast:boolean,size:number){
 const group=new T.Group(),parts=new Map<number,Batch>()
 for(const batch of batches){
  const {pos,cols}=batch
  for(let i=0;i<pos.length;i+=9){
   const x=Math.floor((pos[i]+pos[i+3]+pos[i+6])/(3*size))
   const z=Math.floor((pos[i+2]+pos[i+5]+pos[i+8])/(3*size))
   const id=x*256+z
   let part=parts.get(id)
   if(!part){part=new Batch();parts.set(id,part)}
   for(let k=i;k<i+9;k++){
    part.pos.push(pos[k])
    part.cols.push(cols[k])
   }
  }
  batch.pos=[];batch.cols=[]
 }
 for(const part of parts.values())group.add(part.mesh(material,cast))
 return group
}

export function riverLand(){
 const group=new T.Group(),terrain=new Batch(),rockwork=new Batch(),leafy=new Batch(),branches=new Batch(),tufts=new Batch()
 const coarse=occluders.clone()
 coarse.onBeforeCompile=occluders.onBeforeCompile;coarse.side=T.DoubleSide
 floor(terrain)
 const pit=new Batch()
 hearth(pit)
 const hearthMesh=pit.mesh(coarse,true)
 group.add(hearthMesh)
 shoals.forEach(([x,z,w,d,h],i)=>slab(rockwork,x,z,w,d,h+.14,701+i,-.14))
 // Chipped edges stay inside the obstruction mask of each crossing stone.
 steps.forEach(([x,z,w,d,h],i)=>{
  const sign=i%3===1?1:-1
  if(i%4)slab(rockwork,x+sign*w*.81,z+d*.11,.29,.37,h*.63+.14,319+i,-.14)
  if(i%2)slab(rockwork,x-sign*w*.4,z-d*.73,.41,.32,h*.72+.13,221+i,-.14)
 })
 bankDetail(rockwork,tufts,branches)
 nearWoods(rockwork,leafy,branches)
 const overhead=branches.mesh(coarse)
 group.add(tiles([terrain],solid,false,10),tiles([rockwork,leafy],coarse,true,8),overhead)
 const far=new Batch(),woods=new Batch()
 acrossTheRiver(far,woods)
 group.add(tiles([tufts,far,woods],coarse,false,11))
 return {group,overhead,hearthMesh}
}
