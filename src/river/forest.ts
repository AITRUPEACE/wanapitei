import {Batch,v} from '../art.ts'
import {dice} from '../places/woods.ts'
import {trees,bankHeight,riverEdge} from './layout.ts'

export type Random=()=>number
const needles=[0x174e41,0x205844,0x296545,0x37744c,0x568547,0x709b4c,0x8caa53]
const leaf=[0x33663d,0x407b40,0x548b3e,0x75a23d,0x93b843,0xb4c954]

// An irregular whorl of lateral boughs keeps the pine silhouette open between tiers.
function bough(b:Batch,x:number,y:number,z:number,len:number,a:number,up:number,c:number){
 const u=Math.sin(a),w=Math.cos(a)
 const p=(d:number,h:number,s=0)=>[x+len*(u*d-s*w),y+len*h,z+len*(w*d+s*u)]
 const tip=p(1,up),crown=p(.4,up+.21),root=p(-.03,0),l=p(.57,up-.06,.28),r=p(.57,up-.09,-.3)
 b.tri(l,crown,root,c);b.tri(r,root,crown,c)
 b.tri(tip,crown,l,c);b.tri(r,crown,tip,c)
}

export function crown(b:Batch,x:number,y:number,z:number,h:number,seed:number,young=false){
 const rand=dice(seed*96319+10053),pine=rand()<.72
 const variant=Math.floor(rand()*3)
 b.cyl(x,y+.41*h,z,h*.006,h*.022,.82*h,pine?0x524035:variant===1?0xd9d0b4:0x685241,6)
 if(pine){
  const density=young?4:6
  for(let j=0;j<density;j++){
   const d=j/density,a=rand()*6.28,span=(.191-.126*d)*h
   const yy=y+h*(.24+.71*d)
   const col=needles[variant+Math.floor(d*4)]
   b.cyl(x,yy+h*.066,z,.003,span*.7,h*(.28-.079*d),col,7,a)
   for(let k=0;k<(young?3:6);k++)bough(b,x,yy,z,span*(.82+rand()*.35),a+k*1.047,rand()*.29-.17,col)
  }
 }else{
  for(let j=0;j<7;j++){
   const a=j*2.4+seed,r=h*(.11+rand()*.07),u=Math.cos(a)*r,d=Math.sin(a)*r
   const yy=y+h*(.48+.067*j)
   b.bar(v(x,yy-r,z),v(x+u,yy,z+d),h*.011,0x6b5041,h*.005,4)
   b.oval(x+u,yy,z+d,r,r*.89,r,leaf[variant+Math.floor(j/2)],a)
  }
 }
}

// Distinct vertical bark ridges, root flares, deep branch scars and birch banding.
export function oldPine(b:Batch,foliage:Batch,x:number,y:number,z:number,r:number,h:number,kind:number,seed:number){
 const rand=dice(7667+seed*17),birch=kind===1
 const colors=birch?[0xb9b4a3,0xe5dbc5,0xfcf1d5,0x8f8a7c]:[0x403128,0x674937,0x82634b,0x4c3b31]
 b.cyl(x,y+.5*h,z,r*.52,r,h,colors[1],10)
 for(let j=0;j<10;j++){
  const a=j*.6283,u=Math.cos(a),d=Math.sin(a)
  const base=v(x+r*u*.79,y+.01,z+r*d*.79)
  b.bar(base,v(x+r*.51*u,y+h*.76,z+r*.51*d),r*.191,colors[j%4],r*.083,5)
  const len=r*(1.85+rand()*1.9),px=x+len*u,pz=z+len*d
  b.bar(v(x+r*.62*u,y+.24+rand()*.51,z+r*.62*d),v(px,bankHeight(px,pz)-.023,pz),r*.42,colors[j%2],.025,5)
  for(let m=0;m<4;m++){
   const t=rand()*.63,rr=r*(1.004-.48*t)
   const p=v(x+u*rr,y+h*t,z+d*rr)
   if(birch)b.box(p.x,p.y,p.z,.037,.022+rand()*.038,r*rand()*1.17,0x473a38,-a)
   else b.bar(p,v(p.x-.013*u,p.y+.13+rand()*.47,p.z-.013*d),.02,colors[(j+m)%4],.008,4)
  }
 }
 for(let j=0;j<14;j++){
  const a=j*2.399+seed,yy=y+h*(.4+.041*j)
  const r0=(1.17+rand()*.94)*(1-.035*j)
  const u=Math.cos(a),d=Math.sin(a)
  const tip=v(x+u*r0,yy+r0*.36,z+d*r0)
  foliage.bar(v(x,yy,z),tip,r*.26,colors[0],.026)
  for(let k=0;k<6;k++){
   const ang=k*2.4,span=.48+rand()*.54
   bough(foliage,tip.x,tip.y+.28*rand(),tip.z,span,ang,.18*rand(),needles[(j+k)%4+1])
  }
 }
 foliage.cyl(x,y+.95*h,z,.016,.93,h*.26,needles[3])
}

// Pinnate fronds with a curved stem and alternating leaflets.
export function fern(b:Batch,x:number,y:number,z:number,size:number,rand:Random){
 for(let i=0;i<7;i++){
  const a=i*2.4+x,dx=Math.cos(a),dz=Math.sin(a),s=size*(.72+.46*rand())
  const p=(f:number,w=0,rise=0)=>[x+s*(dx*f-dz*w),y+s*(1.38*f-.94*f*f+rise),z+s*(dz*f+dx*w)]
  b.tri(p(0,-.021),p(.54,.017),p(.54,-.019),0x659533)
  b.tri(p(.39,-.022),p(.54,.025),p(1),0x92b342)
  for(let j=1;j<=5;j++){
   const t=j*.147,spread=.146*Math.sin(Math.PI*t)
   for(const k of [-1,1])b.tri(p(t),p(t+.12,.02*k),p(t+.17,k*spread,.044),leaf[2+(i+j)%4])
  }
 }
}

export function shrub(b:Batch,x:number,y:number,z:number,size:number,rand:Random){
 for(let j=0;j<5;j++){
  const a=j*2.4+x,u=Math.sin(a)*size*.52,d=Math.cos(a)*size*.52
  b.oval(x+u,y+size*(.33+rand()*.37),z+d,size*.49,size*(.43+rand()*.22),size*.6,leaf[1+Math.floor(rand()*4)],a)
 }
}

export function nearWoods(b:Batch,leafy:Batch,canopy:Batch){
 const rand=dice(372)
 trees.forEach(([x,z,r,h,k],i)=>oldPine(b,canopy,x,bankHeight(x,z)-.03,z,r,h,k,i))
 for(let i=0;i<63;i++){
  const row=i%4,x=-20+i*.65+rand()*.44,z=-8.75-row*2.12-rand()*.7
  if(Math.abs(x+1.12+Math.sin(z*.55))<1.21&&z>-15)continue
  crown(leafy,x,.12,z,5.2+rand()*5.6,899+i,true)
 }
 for(let k of [-1,1])for(let i=0;i<27;i++){
  const x=k*(12.07+rand()*(k>0?4.6:11)),z=k>0?riverEdge(x)-rand()*11-.58:-4.96-rand()*7
  crown(leafy,x,.07,z,4.2+rand()*4.9,i+130+k*62)
 }
 // One leaning maple shelters the quiet pool upstream of the forked slab.
 const root=v(6.33,.24,.01),elbow=v(6.25,2.27,1.64),tip=v(5.62,3.31,3.64)
 b.bar(root,elbow,.21,0x594332,.14,8)
 b.bar(elbow,tip,.14,0x634634,.076,8)
 for(let i=0;i<7;i++){
  const a=i*2.4,u=tip.x+Math.cos(a)*1.24,w=tip.z+.91*Math.sin(a),y=tip.y+.23*Math.cos(i)
  b.bar(elbow,v(u,y,w),.059,0x5d442c,.022)
  for(let j=0;j<18;j++){
   const angle=j*2.39
   b.oval(u+Math.cos(angle)*rand()*.77,y+.44*rand(),w+Math.sin(angle)*rand()*.89,.42,.185,.37,leaf[1+(i+j)%5],angle,.38)
  }
 }
 for(let i=0;i<6;i++){
  const x=3.21-i*.51,y=3.17+.26*Math.sin(i*1.2),z=.87
  canopy.bar(v(x,y,z),v(x-.51,3.17+.26*Math.sin((i+1)*1.2),.87),.049,0x4f3b2e,.029)
  for(let j=0;j<17;j++){
   const a=j*2.39
   canopy.oval(x+Math.cos(a)*rand()*.64,y+rand()*.33+.21*Math.cos(a),z+Math.sin(a)*.69,.33,.074,.23,leaf[(j+i)%6],a,.42)
  }
 }
 for(let i=0;i<66;i++){
  const x=rand()*29-14.5,z=-8.8-rand()*2
  if(Math.abs(x+1.2)<1.6)continue
  shrub(leafy,x,.32,z,.69+rand()*.94,rand)
 }
}
