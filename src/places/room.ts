import * as T from 'three'
import {Batch,v} from '../art.ts'
import {dice} from './woods.ts'
import {flowers,lantern} from './porch.ts'

const maple=0xad633d,cream=0xffdfaa,teal=0x295857,metal=0xabb3a8,dark=0x342828

// A little hand-inked spread on the low table. Coordinates on each page are
// local to the book. The night sky continues across the gutter.
function spread(){
 const c=document.createElement('canvas');c.width=1024;c.height=616
 const g=c.getContext('2d')!,r=dice(1173)
 const gradient=g.createLinearGradient(0,0,0,616)
 gradient.addColorStop(0,'#0c2142');gradient.addColorStop(.5,'#355788')
 gradient.addColorStop(.81,'#ca6873');gradient.addColorStop(1,'#ffd58d')
 g.fillStyle=gradient;g.fillRect(0,0,c.width,c.height)
 const oval=(x:number,y:number,rx:number,ry:number,k:string,a=0)=>{
  g.fillStyle=k;g.beginPath();g.ellipse(x,y,rx,ry,a,0,2*Math.PI);g.fill()
 }
 const poly=(a:number[],k:string)=>{
  g.fillStyle=k;g.beginPath()
  for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1])
  g.closePath();g.fill()
 }
 const ink='#0d2334',star='#ffe9ae'
 for(let i=0;i<320;i++){
  const x=r()*1024,y=r()*456,size=r()**3*3+1
  oval(x,y,size,size,star)
  if(i%9===0){oval(x,y,size*.44,size*3,star);oval(x,y,size*3,size*.44,star)}
 }
 for(let i=0;i<3;i++){
  const x=266+i*317,y=73+128*(i%2)
  poly([x,y,x+128,y-48,x+5,y+5],star)
 }
 oval(182,186,81,81,star)
 oval(210,165,74,74,'#273e66')
 for(let j=0;j<2;j++)for(let i=0;i<64;i++){
  const x=i*17,y=393+86*j+Math.sin(x*.017)*52-r()*83
  for(let k=0;k<4;k++){
   const h=y+k*45,s=21+k*12
   poly([x,h,x-s,h+158,x+s,h+158],j?ink:'#21334f')
  }
 }
 // Two small adventurers on the granite point.
 oval(307,606,304,107,ink)
 for(let i=0;i<2;i++){
  const x=291+i*114,y=442-i*23
  oval(x,y+75,46,64,i?'#2fa7a1':'#ec943a')
  oval(x,y,44,48,'#341f2a')
  oval(x,y-15,51,19,i?'#1c7d86':'#ffa42a')
  oval(x,y-33,37,28,i?'#1c7d86':'#ffc557')
  if(!i)oval(x-28,y+31,27,51,'#341f2a',.16)
  else poly([x+30,y+50,x+42,y+77,x+88,y-33,x+73,y-33],'#2fa7a1')
 }
 // The flying guide, white bib, socks, and a trail of stardust.
 for(let i=0;i<48;i++)oval(592+r()*128,312+r()*101,2+r()*4,2,star)
 g.strokeStyle=ink;g.lineWidth=24;g.lineCap='round';g.beginPath()
 g.moveTo(735,298);g.bezierCurveTo(628,360,613,220,571,273);g.stroke()
 oval(766,274,92,47,ink,-.43)
 oval(705,336,53,16,ink,-.56);oval(657,365,19,13,'#fff5d8',-.55)
 oval(858,238,78,17,ink,-.33);oval(930,212,22,15,'#fff5d8',-.33)
 oval(816,224,39,46,'#fff5d8')
 oval(818,173,66,60,ink,-.34)
 poly([754,177,740,99,798,134,838,120,878,74,881,167],ink)
 oval(839,191,21,16,'#fff5d8')
 for(const x of [797,852])oval(x,x===797?172:155,9,13,'#8ee8c1',.22)
 oval(837,182,7,4,'#ed9d8e')
 g.fillStyle='#f9e0af';g.fillRect(499,0,27,616)
 g.fillStyle='#b57243';g.fillRect(510,0,5,616)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const page=new T.Mesh(new T.PlaneGeometry(1.25,.786),new T.MeshBasicMaterial({map}))
 page.rotation.order='YXZ';page.rotation.set(-Math.PI/2,-.09,0)
 page.position.set(-2.95,.972,1.88)
 return page
}

function kitchen(b:Batch,lit:Batch){
 // Two burners, a kettle and a little rail under the open shelves.
 b.box(2.914,1.232,-1.563,1.279,.084,.807,0x454544)
 for(const x of [2.624,3.181]){
  b.cyl(x,1.294,-1.61,.233,.231,.041,metal,18)
  b.cyl(x,1.318,-1.61,.19,.19,.029,dark,18)
  for(let k=0;k<3;k++)b.box(x,1.337,-1.61,.479,.018,.027,metal,k*Math.PI/3)
  b.oval(x,1.292,-1.183,.061,.048,.048,0x9b4030)
 }
 const p=(x:number,y:number)=>v(3.19+x,1.326+y,-1.614)
 b.oval(3.19,1.499,-1.613,.217,.208,.225,0xb33323)
 b.cyl(3.19,1.682,-1.613,.125,.155,.064,0xd35c38,13)
 b.oval(3.19,1.735,-1.613,.052,.048,.054,dark)
 b.bar(p(-.107,.16),p(-.311,.35),.081,0xd65939,.033)
 for(let i=0;i<7;i++){
  const pt=(k:number)=>p(.198*Math.cos(k*Math.PI/7),.28+.204*Math.sin(k*Math.PI/7))
  b.bar(pt(i),pt(i+1),.02,dark)
 }
 // Inset sink and jointed brass gooseneck.
 b.box(-2.884,1.215,-1.593,1.142,.056,.754,metal)
 b.box(-2.884,1.252,-1.593,1.026,.044,.644,0x455155)
 b.box(-2.884,1.274,-1.593,.93,.015,.548,0x657576)
 b.cyl(-2.892,1.286,-1.619,.065,.066,.018,dark)
 b.bar(v(-2.592,1.212,-1.967),v(-2.592,1.628,-1.967),.036,0xbd955c)
 b.bar(v(-2.592,1.628,-1.967),v(-2.592,1.628,-1.621),.036,0xe3af69)
 b.cyl(-2.592,1.579,-1.621,.035,.046,.133,0xe6b679)
 for(const x of [-2.792,-2.392])b.cyl(x,1.291,-1.974,.056,.048,.119,0x75543e)
 flowers(b,1.377,1.184,-1.93,.871,0)
 lantern(b,lit,-1.309,1.18,-1.93,1.13)
}

function bench(b:Batch){
 // Wool blanket spilling over the little daybed.
 b.box(2.957,.55,1.802,1.723,.374,1.138,0x743d28)
 b.box(2.957,.787,1.802,1.736,.203,1.124,0x42857d)
 for(let i=0;i<12;i++){
  const col=[0xe3a055,0xe3a055,0xa84528,cream,0x763c27,cream][i%6]
  b.box(2.114+i*.097,.906,1.786,.099,.075,1.162,col)
  b.box(2.114+i*.097,.758,2.362,.099,.354,.058,col)
  b.bar(v(2.114+i*.097,.588,2.37),v(2.104+i*.097,.501,2.404),.012,cream)
 }
 b.oval(3.521,1.036,1.671,.287,.262,.54,cream,0,.09,.15)
 b.oval(3.287,1.058,1.912,.263,.261,.301,0x16605a)
}

export function roomDetails(scene:T.Scene,b:Batch,lit:Batch){
 kitchen(b,lit);bench(b)
 const r=dice(881)
 for(const sign of [-1,1]){
  // Teal wainscot returns along the short sides of the cutaway.
  for(let i=0;i<12;i++)b.box(3.852*sign,.521+i*.212,-1.093,.074,.202,2.956,i<4?teal:i%2?maple:0xc48753)
  for(let i=0;i<3;i++){
   const x=3.803*sign,y=2.184+i*.074,z=-1.74+i*.799
   b.box(x,y,z,.07,.813,.646,0x69412e)
   b.box(x-.04*sign,y,z,.023,.727,.553,cream)
   b.box(x-.062*sign,y,z,.019,.574,.466,[0x446780,0x346d70,0xc67751][i])
   b.oval(x-.078*sign,y+.108,z+.063,.016,.113,.112,0xffdd93)
   for(let k=0;k<6;k++)b.cyl(x-.091*sign,y-.171,z-.177+k*.074,.002,.065,.157+r()*.196,teal,6)
  }
  for(let i=0;i<7;i++){
   const x=sign*2.88-.59+i*.2
   for(const y of [2.081,2.155,2.485])b.box(x,y,-2.146,.128,.016,.024,0xf8c275)
  }
  // Knotted fringe on the woven rug.
  for(let i=0;i<48;i++)b.box(-1.777+i*.075,.375,.35+sign*1.773,.047,.012,.154,cream)
  for(const z of [-1.53,-.6,.33]){
   const x=2.88*sign
   b.box(x,.769,z+.398,1.24,.58,.028,0x224e4a)
   b.box(x,.778,z+.423,1.125,.489,.027,0x36716c)
   b.box(x,.897,z+.45,.238,.041,.061,0xf2b465)
  }
 }
 b.box(-2.95,.924,1.88,1.427,.071,.902,0x672b24,-.09)
 b.box(-2.95,.952,1.88,1.337,.036,.862,cream,-.09)
 b.box(-2.801,.916,2.338,.098,.017,.183,0xb33429,-.09)
 if(typeof document!=='undefined')scene.add(spread())
 const steam=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xfff8d3,transparent:true,opacity:.23,depthWrite:false}),14)
 steam.frustumCulled=false;scene.add(steam)
 const dot=new T.Object3D()
 return (t:number)=>{
  for(let i=0;i<14;i++){
   const a=(i*.186+t*.541)%1,sign=i%2?1:-1
   dot.position.set(2.83+sign*.295+.039*Math.sin(a*7+t),1.58+a*.482,-.42+sign*.19)
   dot.scale.set(.025,.082,.025).multiplyScalar(1.2-.94*a)
   dot.updateMatrix();steam.setMatrixAt(i,dot.matrix)
  }
  steam.instanceMatrix.needsUpdate=true
 }
}
