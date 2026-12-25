import * as T from 'three'
import {Batch,flat,solid,v} from './art.ts'
import {bankHeight} from './river/layout.ts'
import {bankBoxes,pierBoxes} from './tackle.ts'
import type {World} from './sim.ts'

// Both little foam boxes travel downstream with the campers.
function box(){
 const tray=new Batch(),lid=new Batch(),body=new T.Group(),foam=0xfaf8ef
 tray.box(0,.119,0,.574,.237,.41,foam)
 tray.box(0,.226,0,.609,.065,.453,0xfafffa)
 tray.box(0,.263,0,.525,.026,.374,0x4c2f23)
 // A vermilion paper band, indented lip and the little air holes.
 tray.box(0,.13,0,.583,.068,.423,0xd8573b)
 tray.box(0,.134,.214,.177,.094,.011,foam)
 lid.box(0,.033,.221,.623,.067,.459,foam)
 lid.box(0,.059,.226,.588,.039,.422,0xfdfdf3)
 lid.box(0,.081,.216,.353,.009,.13,0xc14d3d)
 for(let i=-3;i<=3;i++)for(const z of [.079,.36])lid.cyl(i*.069,.083,z,.013,.013,.013,0x665048,6)
 for(let i=0;i<9;i++){
  const h=i*.21,z=.219+.031*Math.sin(h*4.5)
  lid.oval(-.12+i*.03,.09,z,.023,.012,.018,0xffedc4)
 }
 const worms=new Batch()
 for(let i=0;i<12;i++){
  const x=i%4*.121-.18,z=(Math.floor(i/4)-1)*.109
  const at=(j:number)=>v(x-.036+.016*j,.286+.007*Math.sin(j*2+i),z+.027*Math.sin(j+i))
  for(let j=0;j<5;j++)worms.bar(at(j),at(j+1),.014,j%2?0xe08660:0xc66850,.014,5)
 }
 const contents=worms.mesh(solid,false),cover=lid.mesh(solid,false)
 cover.position.set(0,.263,-.225)
 const hint=new Batch()
 for(const s of [-1,1])hint.bar(v(0,0,0),v(s*.115,.116,0),.032,0xfffae5)
 const arrow=hint.mesh(flat,false)
 body.add(tray.mesh(solid,false),cover,contents,arrow)
 return {body,cover,contents,arrow,n:contents.geometry.getAttribute('position').count}
}

export function baitArt(w:World){
 const pair=[box(),box()]
 return (current:T.Scene,pier:boolean,t:number,photo:boolean)=>{
  const s=w.tackle?.state,shown=!!s&&(pier||w.journey.stage==='bank')
  const need=s?.bait.some(x=>!x)
  pair.forEach(({body,cover,contents,n,arrow},i)=>{
   if(body.parent!==current)current.add(body)
   body.visible=shown
   if(!s||!shown)return
   const [x,z]=(pier?pierBoxes:bankBoxes)[i]
   body.position.set(x,pier?.412:bankHeight(x,z)+.019,z)
   body.rotation.y=pier?0:i?-.43:.18
   const near=Math.min(...w.ps.map(p=>Math.hypot(p.x-x,p.z-z)))
   cover.rotation.x=-.035-1.82*Math.min(1,Math.max(0,(1.96-near)*1.86))
   contents.geometry.setDrawRange(0,n*s.boxes[i]/12)
   arrow.visible=!!need&&!photo&&!w.shot&&(s.boxes[i]>0||!s.boxes.some(Boolean))
   arrow.position.set(0,.88+.073*Math.sin(t*3.3+i),0)
  })
 }
}
