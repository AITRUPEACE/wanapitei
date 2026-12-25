import type * as T from 'three'
import {Batch,flat,v} from '../art.ts'
export {token,closing} from './compass.ts'

export function worn(){
 const b=new Batch()
 for(let i=0;i<5;i++)b.oval(0,0,0,.022,.013,.065,0xffcf5f,i*Math.PI/5)
 return b.mesh(flat,false)
}

export const findWords=['Something sparkles on the line…','A little wishing star','Mish, make a wish.']
export function riverToken(group:T.Group){
 const b=new Batch(),star=new Batch()
 const point=(j:number,r:number,z:number)=>v(r*Math.sin(j*Math.PI/5),r*Math.cos(j*Math.PI/5),z)
 const glints:number[][]=[]
 for(let i=0;i<10;i++){
  const p=point(i,i%2?.39:.824,0),q=point(i+1,i%2?.824:.39,0)
  star.tri(p.toArray(),q.toArray(),[0,0,.21],i%2?0xffbb53:0xffea8a)
  b.bar(p,q,.024,0xc78934)
  if(i%2===0)glints.push(p.toArray())
 }
 b.oval(0,0,.222,.173,.166,.113,0x4eb8ab)
 group.add(b.mesh(),star.mesh(flat,false))
 return {glints,top:.824}
}
