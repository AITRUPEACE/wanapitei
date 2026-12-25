import {Batch, v} from '../art.ts'
import {dice} from '../places/woods.ts'
import {FIRE} from './layout.ts'

type Point = [number,number,number]
// Split bedrock. The vertical faces share a joint pattern and a thin wet band.
export function slab(b:Batch,x:number,z:number,rx:number,rz:number,h:number,seed:number,foot=-.12){
 const rand=dice(583267+seed*1859),warm=seed%3===1
 const face=warm?[0x71655e,0x806f63,0x948478,0xb29980]:[0x5d5b5e,0x716d6a,0x8a8681,0x9a9485]
 const n=8,top:Point[]=[],rim:Point[]=[],base:Point[]=[],seam:Point[]=[]
 for(let i=0;i<n;i++){
  const angle=(i+.5)*2*Math.PI/n+(rand()-.5)*.29
  const r=.85+.15*rand(),a=Math.sin(angle)*rx*r,d=Math.cos(angle)*rz*r
  const tilt=h*(.84+.12*rand()+a*.029)
  top.push([x+a*.79,foot+tilt,z+d*.78])
  rim.push([x+a*.97,foot+tilt*(.61+.18*rand()),z+d*.98])
  seam.push([x+a,foot+h*.29,z+d])
  base.push([x+a*.97,foot,z+d])
 }
 const center:Point=[x,foot+h,z]
 for(let i=0;i<n;i++){
  const j=(i+1)%n,c=Math.floor(rand()*2)
  b.tri(top[i],top[j],center,face[2+c])
  b.tri(rim[i],rim[j],top[i],face[c+1]);b.tri(top[i],rim[j],top[j],face[c+1])
  b.tri(seam[i],seam[j],rim[i],face[c]);b.tri(rim[i],seam[j],rim[j],face[c])
  b.tri(base[i],base[j],seam[i],0x47444a);b.tri(seam[i],base[j],seam[j],0x48464b)
  if(i%3===1){
   const [a,u,d]=top[i]
   b.tri([a,u+.003,d],[a+.04*rx,u+.005,d],[x+(a-x)*.31,foot+h+.004,z+(d-z)*.32],0x514c4a)
  }
 }
}

export function hearth(b:Batch){
 const [x,z]=FIRE,rand=dice(9402)
 b.cyl(x,.375,z,.77,.82,.045,0x403635,13)
 b.cyl(x,.405,z,.55,.61,.047,0x272328,10)
 for(let i=0;i<12;i++){
  const a=2*Math.PI*i/12
  slab(b,x+Math.sin(a)*.66,z+Math.cos(a)*.63,.26+rand()*.11,.28+rand()*.08,.23+rand()*.17,i+24,.315)
 }
 for(let i=0;i<65;i++){
  const a=rand()*6.28,r=rand()*.58
  b.oval(x+Math.sin(a)*r,.46,z+Math.cos(a)*r,.079,.034,.067,[0x827672,0x373239,0x524543][i%3],a)
 }
 for(const [dx,dz,angle,y] of [[-.1,-.16,-.5,.52],[.03,.14,.26,.55],[-.12,-.02,.87,.72]]){
  const u=Math.cos(angle),w=Math.sin(angle)
  const pos=(a:number,s=0,t=0)=>v(x+dx+a*u-w*s,y+t,z+dz+a*w+s*u)
  b.bar(pos(-.55),pos(.52),.121,0x281f21,.126,9)
  for(const sign of [-1,1]){
   const p=sign===1?.52:-.55
   b.bar(pos(p),pos(p+.008*sign),.094,0x895738,.105,9)
   b.bar(pos(p),pos(p+.012*sign),.059,0x56362a,.055,8)
  }
  for(let k=0;k<9;k++){
   const a=rand()-.54
   b.bar(pos(a,0,.117),pos(a+.08,.016,.12),.009,k%2?0x655654:0x171923,.014,4)
  }
 }
}
