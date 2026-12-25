import type {Controls} from '../sim.ts'
import {H} from '../feel.ts'

// The moving camera faces downriver (-Z). Downstream distance is s.
// These cross sections drive the visible shore and steering limits together.
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
export const smooth=(a:number,b:number,s:number)=>{
 const t=clamp((s-a)/(b-a),0,1)
 return t*t*(3-2*t)
}
export const dock={x:-10,s:146}
export const fork=59, lake=101
export const center=(s:number)=>3.8*Math.sin(s*.092)-2.7*Math.sin(s*.17)
export const island=(s:number)=>6.2*smooth(64,74,s)*(1-smooth(85,96,s))
export const span=(s:number)=>8.1+1.1*Math.sin(s*.21)+8.8*smooth(51,69,s)+
 12.8*smooth(91,117,s)+8.6*(1-smooth(1,9,Math.abs(s-120)))+7*(1-smooth(1,8,Math.abs(s-134)))
export const banks=(s:number)=>{
 const c=center(s),w=span(s)
 return {left:c-w,right:c+w}
}
// s, distance from the channel centre, radius. Negative offsets are on the left.
export const rocks=[
 [13,-3.7,1.32],[15,-1.89,.71],[17,-4.82,1.25],
 [26,2.41,1.22],[27.6,4.82,1.77],[30,2.9,.68],
 [40,-2.48,1.34],[40.9,-4,.92],[42,5.56,.83],[44,5.11,1.16],
 [52,2.61,.95],[53,4.88,1.47],[55,-4.4,1.06],
 [70,-12.05,1.09],[73,8.81,.79],[80,-8.62,.85],[82,12.9,1.26],
 [94,-10.65,.94],[96,9.8,1.3]
].map(([s,offset,r])=>({
 s,x:center(s)+offset,r,
 // Pass the rocks along the island on their outside edge.
 push:Math.sign(offset)*(s===73||s===80?1:-1),side:s>=66&&s<93?Math.sign(offset):0
}))
export function bounds(s:number,side:number){
 const {left,right}=banks(s),mid=center(s)
 const divide=s>=fork&&s<96,margin=1.65,tip=margin*smooth(59,63,s)*smooth(96,93,s)
 return {
  min:divide&&side>0?mid+island(s)+tip:left+margin,
  max:divide&&side<0?mid-island(s)-tip:right-margin
 }
}

export class Voyage{
 s=0;x=center(0);vx=0;speed=0;side=0;roll=0
 splash=0;bumps=0;steer=0;assist=false
 get water(){return this.s>=lake}
 get distance(){return Math.hypot(this.x-dock.x,this.s-dock.s)}
 get name(){return this.water?'The lake':this.s>58?'The island':this.s>10?'The rapids':'The river'}
 advance(inputs:Controls[]){
  if(inputs.some(c=>c.cancel))this.assist=false
  const active=inputs.filter(c=>Math.hypot(c.x,c.z)>.08)
  const axis=(k:'x'|'z')=>active.reduce((a,c)=>a+c[k],0)/Math.max(1,active.length)
  const paddle=inputs.some(c=>c.act)
  const forward=-axis('z'),horizontal=axis('x')
  const steer=this.assist?0:horizontal
  this.steer=steer
  this.splash=Math.max(0,this.splash-H)
  if(!this.water){
   // Keep drifting through the chutes even with opposing or idle paddlers.
   const speed=(this.s<9?2.15:2.56)+.31*Math.sin(this.s*.68)+(paddle?1.57:0)
   this.speed+=(speed-this.speed)*.075
   this.s+=H*this.speed
   if(!this.side&&this.s>=fork)this.side=this.x<center(this.s)?-1:1
   const divide=smooth(53,69,this.s)*(1-smooth(88,103,this.s))
   const follow=center(this.s+2.6)+(this.side||Math.sign(this.x-center(this.s)))*10.95*divide
   const target=steer*4.8+clamp((follow-this.x)*(.78-.42*Math.abs(steer)),-4.9,4.9)
   this.vx+=(target-this.vx)*.11
  }else{
   const dx=dock.x-this.x,ds=dock.s-this.s
   const auto=this.assist||Math.hypot(horizontal,forward)<.09
   const rate=paddle?5.9:4.1
   const r=Math.max(4,this.distance)
   this.speed+=((auto?ds/r:forward+.31*Math.abs(horizontal)*clamp(ds/7,0,1))*rate-this.speed)*.073
   this.vx+=((auto?dx/r:horizontal)*rate-this.vx)*.073
   this.s=clamp(this.s+this.speed*H,lake,147)
  }
  this.x+=this.vx*H
  const bank=bounds(this.s,this.side)
  let {min,max}=bank
  // Each shoal narrows the current gradually before its exposed crown.
  // Squeeze between paired rocks without flipping sides at point of impact.
  for(const rock of rocks){
   if(rock.side&&rock.side!==this.side)continue
   const d=Math.abs(this.s-rock.s)
   if(d>rock.r+5)continue
   const a=smooth(rock.r+5,rock.r+1.2,d)
   const edge=rock.x+rock.push*(rock.r+1.33)
   if(rock.push>0)min=Math.max(min,bank.min+a*(edge-bank.min))
   else max=Math.min(max,bank.max+a*(edge-bank.max))
  }
  if(this.x<min||this.x>max){
   const sign=this.x<min?1:-1
   const edge=sign===1?min:max
   if(Math.abs(this.vx)>1.2||Math.abs(this.x-edge)>.04)this.bump()
   this.x=edge
   this.vx=sign*.78
  }
  this.roll+=(-this.vx*.032-this.roll)*.12
  return this.water&&this.distance<1.64
 }
 private bump(){if(this.splash<=0){this.splash=.62;this.bumps++}}
}
