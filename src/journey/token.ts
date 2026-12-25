import * as T from 'three'
import {Batch,flat} from '../art.ts'

export const closing=['From the river to the stars','Mish & Cris','Here’s to the next adventure.']
export function token(group:T.Group){
 const b=new Batch(),face=new Batch()
 // An enamel pocket compass, with the same star as the lid.
 b.cyl(0,.152,0,.717,.689,.156,0x9a562d,48)
 b.cyl(0,.24,0,.72,.72,.059,0xf7bd5f,48)
 b.cyl(0,.272,0,.642,.642,.027,0x173f46,48)
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16
  face.box(.54*Math.sin(a),.29,.54*Math.cos(a),.019,.016,i%4?.04:.112,0xffebbd,a)
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+.234
  const tip=[.48*Math.sin(a),.298,.48*Math.cos(a)]
  const at=(t:number)=>[.099*Math.sin(t),.298,.099*Math.cos(t)]
  face.tri([0,.298,0],tip,at(a+.796),i===4?0xff6634:0xffe7a4)
  face.tri([0,.298,0],tip,at(a-.796),i===4?0xcf3025:0xe59f5a)
 }
 b.oval(0,.304,0,.059,.047,.059,0xffc762)
 group.add(b.mesh(),face.mesh(flat,false))
 return {glints:[[.55,.31,-.38],[-.69,.31,.16],[0,.341,0]]}
}
