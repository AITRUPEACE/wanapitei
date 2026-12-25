import * as T from 'three'
import {porch} from './porch.ts'
import {Batch,v,solid,flat} from '../art.ts'
import {setting,dice,greens,tree,trunk,specks,twoSided} from './woods.ts'

// Camper-local metres. The tongue points along +X. Photos establish the visible faces.
// The back wall and overall dimensions are provisional.
export function trailer(){
 const model=new T.Group(),shell=new Batch(),details=new Batch(),lights=new Batch()
 const cream=0xf5ecd5,trim=0xc8b99e,espresso=0x382c28,teal=0x10434a,metal=0xa7a799
 const side=1.21,nose=3.67
 shell.box(0,1.826,0,7.34,2.382,2.42,cream)
 shell.box(0,3.02,0,7.36,.11,2.47,trim).box(0,3.08,0,7.31,.073,2.43,0xfffae6)
 shell.box(-1.96,3.155,0,.74,.12,.63,0xc4b9a2).box(-1.96,3.22,0,.81,.041,.68,cream)
 shell.box(0,.561,0,7.22,.195,2.31,0x807669)
 function strip(y:number,h:number,c:number){
  shell.box(0,y,0,7.365,h,2.45,c)
 }
 for(let j=0;j<19;j++){
  const y=.7+j*.122
  if(y<1.12||y>1.65)strip(y,.014,0xd4cbb2)
 }
 for(const [y,h,c] of [[1.084,.023,teal],[1.115,.023,0x80a39a],[1.263,.255,0x955038],[1.21,.068,0x77412d],[1.36,.063,0xc48354],[1.407,.018,espresso],[1.483,.067,teal],[1.561,.024,teal]])strip(y,h,c)
 for(const x of [-1,1])for(const z of [-1,1]){
  shell.box(x*3.68,1.84,z*1.212,.043,2.4,.046,0xe7d9c5)
  shell.box(x*3.715,2.91,z*.986,.047,.087,.14,0xff8b2b)
  shell.box(x*3.34,.72,z*1.24,.128,.059,.044,0xe69043)
 }
 function windowAt(u:number,y:number,w:number,h:number,front=false){
  const rect=(a:number,b:number,d:number,W:number,H:number,color:number)=>{
   if(front)details.box(nose+d,y+b,-u-a,.038,H,W,color)
   else details.box(u+a,y+b,side+d,W,H,.038,color)
  }
  // Stepped corners, dark gaskets, a casement rail and two tied-back curtains.
  rect(0,0,.024,w+.067,h-.052,espresso);rect(0,0,.026,w-.018,h+.05,espresso)
  rect(0,0,.054,w-.05,h-.052,0x284448)
  rect(0,.14*h,.058,w-.079,h*.54,0x385858)
  // A sliver of warm sky reflected in the upper sash.
  rect(-.07*w,.354*h,.071,.537*w,.039*h,0x527574)
  rect(.15*w,.298*h,.072,.256*w,.02*h,0x788c7f)
  for(const k of [-1,1]){
   rect(k*w*.401,h*.12,.067,w*.126,h*.683,0xf2d8a6)
   rect(k*w*.334,h*.223,.072,w*.051,h*.488,0xc4a57c)
   rect(k*w*.411,-h*.245,.069,w*.103,h*.439,0xe1bd83)
   rect(k*w*.398,-h*.118,.074,w*.133,.048,0x976642)
  }
  if(front){
   for(const k of [-1,1])rect(k*w*.283,0,.092,.034,h-.03,0xa39680)
  }else rect(0,-h*.154,.096,w,.041,espresso)
  rect(0,h*.51,.1,w+.066,.034,trim)
 }
 windowAt(0,2.156,2.06,.792,true)
 windowAt(1.91,2.09,1.48,1)
 windowAt(-1.065,2.08,1.44,1)
 windowAt(-2.73,2.31,.747,.548)
 windowAt(-2.75,1.027,.803,.61)
 details.box(.401,1.63,1.25,.836,2.14,.061,0x816e55)
 details.box(.401,1.63,1.286,.77,2.065,.059,cream)
 details.box(.399,2.103,1.324,.432,.793,.031,0x795644).box(.4,2.1,1.35,.374,.719,.031,0x527472)
 details.box(.401,1.328,1.322,.76,.249,.032,0xb06a48).box(.404,1.506,1.32,.76,.059,.029,teal)
 details.box(.711,1.555,1.374,.085,.13,.062,metal)
 for(let i=0;i<2;i++)details.box(.4,.466-i*.148,1.46+i*.196,.97,.154,.34,0x77513c)
 lights.box(-.123,2.596,1.334,.174,.098,.06,0xffecac)
 for(const k of [-1,1]){
  for(const xx of [-1.42,-.58]){
   shell.cyl(xx,.38,k*1.059,.37,.37,.304,0x28292c,16,0,Math.PI/2)
   shell.cyl(xx,.38,k*1.234,.201,.201,.043,metal,10,0,Math.PI/2)
   shell.cyl(xx,.38,k*1.26,.097,.097,.025,espresso,10,0,Math.PI/2)
  }
  for(const x of [-3.08,3.24]){
   shell.box(x,.22,k*.93,.39,.432,.29,0x999383).box(x,.445,k*.93,.43,.046,.33,0xab7852)
  }
  details.bar(v(3.31,.399,k*1.02),v(5.079,.399,0),.081,metal,.081,4)
  details.bar(v(3.74,1.761,k*1.027),v(4.36,2.553,k*1.027),.018,metal)
 }
 // Hinged shade on the front, hitch, tank cover, jack, and the upright paddle.
 details.box(4.018,2.577,0,.751,.061,2.274,0xf4daa6,0,0,-.13)
 details.box(4.396,2.525,0,.04,.061,2.294,espresso)
 details.box(4.144,.804,-.061,.565,.641,.895,0xded5bd).box(4.144,1.122,-.061,.594,.09,.95,cream)
 details.cyl(4.971,.316,0,.046,.049,.63,metal,8)
 details.box(5.092,.386,0,.313,.096,.185,0x776b5f)
 details.bar(v(4.47,.519,.246),v(4.325,2.505,.18),.032,0x966137)
 details.oval(4.444,.883,.24,.052,.417,.163,0xba834c,0,0,.11)
 details.oval(4.33,2.413,.173,.04,.066,.094,0xd19754)
 // The paddle and a small burst of rays at the nose of the trailer.
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  details.box(3.699,2.805+.078*Math.sin(a),.036+.078*Math.cos(a),.016,.028,.083,teal,0,-a)
 }
 const canopy=new Batch()
 // Canvas canopy with folding arms, scalloped valance and small brass bell.
 for(let i=0;i<26;i++){
  const x=-3.122+i*.239
  canopy.box(x,2.748,2.535,.24,.049,2.78,i%6===0?0xd3b084:i%6===1?0xd9b98f:0xe5cc9e,0,.144)
  canopy.oval(x,2.438,3.891,.167,.116,.042,0x87583e)
 }
 canopy.box(-.139,2.554,3.879,6.354,.093,.105,0xab825d)
 for(const x of [-3.246,2.975]){
  canopy.bar(v(x,.704,1.32),v(x,2.554,3.89),.03,cream)
  canopy.bar(v(x,2.967,1.233),v(x,2.554,3.88),.032,metal)
 }
 canopy.bar(v(2.59,2.52,3.89),v(2.59,2.226,3.89),.009,espresso)
 canopy.cyl(2.59,2.189,3.89,.044,.083,.115,0xdba753)
 canopy.oval(2.59,2.116,3.89,.023,.025,.023,0xb77c33)
 for(let i=0;i<12;i++){
  const x=-2.94+.497*i
  canopy.cyl(x,2.381,3.911,.022,.026,.118,0x533328,6)
  canopy.oval(x,2.298,3.912,.044,.069,.044,0xffe392)
 }
 // The guitar case lives against the front right corner.
 for(const [dy,r,h] of [[.289,.238,.286],[.539,.17,.169],[.839,.092,.394],[1.21,.101,.167]]){
  details.oval(3.993-.182*dy,dy,1.22,r,h,.114,0x754330,.64,0,.13)
  details.oval(4.021-.182*dy,dy,1.254,r*.949,h*.941,.104,0xc69367,.64,0,.13)
 }
 details.box(4.003,.371,1.358,.029,.36,.031,espresso)
 // Deck and patterned outdoor rug.
 for(let i=0;i<21;i++)details.box(-.15,.092,1.25+.137*i,6.56,.168,.13,[0x9e724f,0xb3835b,0xaf7651][i%3])
 details.box(-.929,.19,2.734,3.65,.025,1.93,0xffe6bb)
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
  const x=-2.45+i*.603,z=2.12+j*.604
  details.box(x,.209,z,.413,.015,.413,0xc65743,.785)
  details.box(x,.219,z,.228,.009,.228,0xffedc9,.785)
  details.box(x,.228,z,.102,.012,.102,0x9f423c,.785)
 }
 for(const x of [-1.97,-.48]){
  for(const k of [-1,1]){
   const u=x+.307*k
   details.bar(v(u,.22,2.422),v(u,.755,2.97),.025,espresso)
   details.bar(v(u,.22,2.962),v(u,.756,2.419),.025,espresso)
   details.box(u,.816,2.656,.057,.053,.679,espresso)
  }
  details.box(x,.602,2.69,.657,.136,.59,0x45829c)
  for(let j=-3;j<=3;j++)details.box(x+j*.089,.968,2.329,.089,.794,.134,j%2?0x4d899e:0x7eb3c3,0,-.206)
 }
 for(const d of [-1,1]){
  const x=-1.23+.161*d
  details.cyl(x,1.016,3.08,.073,.073,.016,cream,10)
  details.cyl(x,1.025,3.08,.061,.061,.009,0x523429,10)
  details.oval(x+d*.075,.941,3.08,.047,.041,.016,cream)
 }
 details.cyl(-1.23,.533,3.08,.054,.113,.651,espresso)
 details.cyl(-1.23,.821,3.08,.354,.36,.078,0x347385,14)
 for(const k of [-1,1])details.cyl(-1.23+.161*k,.936,3.08,.072,.062,.152,k>0?0xe86c41:0xffdf9e)
 model.name='Striped travel trailer'
 for(const [name,obj]of [['Siding',shell.mesh()],['Canopy',canopy.mesh(solid,false)],['Fittings and deck',details.mesh()],['Warm bulbs',lights.mesh(flat,false)]] as const){
  obj.name=name;model.add(obj)
 }
 return model
}
export function hammock(b:Batch,board=b){
 const point=(u:number,w:number)=>[u*3.78-7.59, .79+3.63*(u-.5)**2+.13*Math.abs(w)*Math.sin(u*3.14),3.73+w*.62*Math.sin(u*3.14)-u*.33]
 const stripes=[0x983434,0xfaf0d4,0x532b2b,0xf4d1a3,0xb94239,0xb54131,0xe2a07e]
 for(let i=0;i<28;i++)for(let j=0;j<12;j++){
  const a=i/28,w=j/6-1,d=1/28
  const l=point(a,w),r=point(a+d,w),s=point(a,w+1/6),t=point(a+d,w+1/6)
  const c=j===1||j===10?(i%2?0x392525:0xffeed5):stripes[Math.min(j,11-j)]
  b.tri(l,r,t,c);b.tri(l,t,s,c)
 }
 board.box(-7.46,1.728,3.989,.993,1.096,.123,0x25212a)
 for(const [rad,z,color]of [[.465,4.06,0xd6b672],[.398,4.076,0x1f2923],[.146,4.094,0xc34424],[.069,4.11,0x527252]])
  board.cyl(-7.46,1.728,z,rad,rad,.018,color,20,0,Math.PI/2)
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5
  const edge=(d:number)=>[-7.46+.369*Math.sin(a+d),1.728+.369*Math.cos(a+d),4.092]
  board.tri([-7.46,1.728,4.092],edge(.135),edge(-.135),0xf0c582)
 }
}
export function clearing(){
 const scene=setting(true),ground=new Batch(),wood=new Batch(),grass=new Batch(),rand=dice(427)
 ground.box(0,-.33,0,80,.65,80,0xb4804d)
 for(let i=0;i<158;i++){
  const x=rand()*44-22,z=rand()*21-17
  if(z> -4.23&&x> -8.55&&x<7.66)continue
  tree(wood,x,0,z,5+rand()*11,144+i)
  wood.oval(x,.29,z,1.95,1.26,1.56,[0x587d35,0x3d6829,0x355d36][i%3])
 }
 for(let i=0;i<876;i++){
  const x=rand()*21-11,z=rand()*12-4,s=rand()**2
  ground.oval(x,.002+rand()*.007,z,s*.41+.021,.006,s*.32+.02,[0xd7aa65,0xc99555,0xa8733a,0x896036][i%4],i)
  if(x< -7.6||x>6.09||z< -1.75||z>5.76)greens(grass,x,.015,z,s*.51+.19)
 }
 for(const [x,z,r]of [[-7.59,3.73,.28],[-3.81,3.4,.223],[6.4,-.86,.38],[-5.7,-.6,.45],[-8.4,1.03,.35]])trunk(wood,x,0,z,r)
 hammock(grass)
 // Fallen birch at the edge of the clearing.
 wood.bar(v(-8.4,.18,5.61),v(-2.49,.19,5.35),.164,0xe6d3ac,.139,8)
 for(let i=0;i<11;i++)wood.bar(v(-8.34+i*.49,.18,5.61-i*.022),v(-8.31+i*.49,.18,5.61-i*.022),.166,0x613f2e,.167,7)
 const float=specks(scene)
 scene.add(ground.mesh(solid,false),wood.mesh(),grass.mesh(twoSided,false),trailer(),porch())
 return {scene,update:float}
}
