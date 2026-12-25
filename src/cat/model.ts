// An original tuxedo cat in the campers' proportions. Everything is allocated once.
// Rest space faces +Z like the campers. +X is the cat's left. Metres.
import * as T from 'three'
import {Clay,flip,settle,type Blob,type Vec} from './clay.ts'

const coat=0x20263a, milk=0xfff3df, pink=0xf2948f, shell=0xf0aaa4, line=0x5a3040
// Chartreuse sits halfway between Mish's gold and Cris's mint.
const iris=0xdbe85c, moss=0x7fae3c, ink=0x17141d

export const tailJoints=9, tailStep=.045, spineStep=.0675
export const arm={upper:.118,lower:.112}, leg={upper:.108,lower:.108,foot:.06}
export const neckLength=.085

const spine=[0,1,2,3,4].map(i=>'spine'+i), tail=Array.from({length:tailJoints},(_,i)=>'tail'+i)
const pairs=['ear','eye','pupil','spark','lid','under','whisker','arm','fore','paw','thigh','shin','heel','toe']
export const names=[...spine,'neck','head','jaw',...tail,...pairs.flatMap(n=>[n+'L',n+'R'])]
const id=new Map(names.map((n,i)=>[n,i]))
export const bone=(name:string)=>{
  const i=id.get(name)
  if(i===undefined)throw Error('No bone called '+name)
  return i
}
const other=(i:number)=>{
  const n=names[i],swap=n.endsWith('L')?n.slice(0,-1)+'R':n
  return id.has(swap)?bone(swap):i
}

// Offsets from the joint that carries each part.
export const hang={
  neck:[0,.034,.042], skull:[0,.055,.048], tail:[0,.046,-.078],
  arm:[.058,-.012,0], leg:[.056,-.010,0],
  ear:[.081,.088,-.012], eye:[.0645,.003,.077], jaw:[0,-.05,.06], whisker:[.044,-.05,.135],
  spark:[-.0128,.0193,.0415]     // from the middle of either eye, towards the light
} satisfies Record<string,Vec>
const plus=(a:Vec,b:Vec,side=1):Vec=>[a[0]+b[0]*side,a[1]+b[1],a[2]+b[2]]

function resting(){
  const at=new Map<string,Vec>()
  spine.forEach((n,i)=>at.set(n,[0,.255,(i-2)*spineStep]))
  const chest=at.get('spine4')!,hip=at.get('spine0')!
  const neck=plus(chest,hang.neck),head=plus(neck,[0,neckLength*Math.SQRT1_2,neckLength*Math.SQRT1_2])
  const skull=plus(head,hang.skull)
  at.set('neck',neck).set('head',head).set('jaw',plus(skull,hang.jaw))
  tail.forEach((n,i)=>at.set(n,plus(plus(hip,hang.tail),[0,0,-i*tailStep])))
  for(const [k,s] of [['L',1],['R',-1]] as const){
    at.set('ear'+k,plus(skull,hang.ear,s)).set('whisker'+k,plus(skull,hang.whisker,s))
    for(const n of ['eye','pupil','lid','under'])at.set(n+k,plus(skull,hang.eye,s))
    at.set('spark'+k,plus(plus(skull,hang.eye,s),hang.spark))
    const shoulder=plus(chest,hang.arm,s),socket=plus(hip,hang.leg,s)
    at.set('arm'+k,shoulder).set('fore'+k,plus(shoulder,[0,-arm.upper,0])).set('paw'+k,plus(shoulder,[0,-arm.upper-arm.lower,0]))
    at.set('thigh'+k,socket).set('shin'+k,plus(socket,[0,-leg.upper,0]))
    at.set('heel'+k,plus(socket,[0,-leg.upper-leg.lower,0])).set('toe'+k,plus(socket,[0,-leg.upper-leg.lower-leg.foot,0]))
  }
  return {at:(n:string)=>at.get(n)!,skull}
}
export const rest=resting()

// A leaf shaped cup. `inset` makes the pink lining sit inside the furry rim.
function ear(side:number,layer:'front'|'back'|'lining'){
  const rows=7,cols=6,pos:number[]=[],faces:number[]=[],[ox,oy,oz]=rest.at(side>0?'earL':'earR')
  const inset=layer==='lining'?.68:1
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const v=j/rows*(layer==='lining'?.84:1),u=(i/cols*2-1)*inset
    const w=.056*Math.pow(1-v*.985,.74)*(1+.22*Math.sin(Math.PI*v))
    let z=.026*(1-v*.72)*u*u-.021*v*v
    if(layer==='back')z-=.016*(1-u*u)*(1-v*.8)+.002
    if(layer==='lining')z+=.0035
    pos.push(ox+side*(u*w+.013*v),oy+.122*v-.012*(1-v)*u*u,oz+z)
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=i+j*(cols+1),b=a+1,c=a+cols+1,d=c+1
    const flipFace=(side>0)===(layer==='back')
    faces.push(...(flipFace?[a,c,b,b,c,d]:[a,b,c,b,d,c]))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(faces);g.computeVertexNormals()
  return g
}
function rod(a:Vec,b:Vec,r:number,end=r,sides=5){
  const from=new T.Vector3(...a),way=new T.Vector3(...b).sub(from)
  const g=new T.CylinderGeometry(end,r,way.length(),sides,1)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),way.clone().normalize()))
  return g.translate(...from.addScaledVector(way,.5).toArray())
}

function sculptFur(){
  const c=new Clay(),B=bone,at=(n:string,x=0,y=0,z=0)=>plus(rest.at(n),[x,y,z])
  const face=(x:number,y:number,z:number)=>plus(rest.skull,[x,y,z])
  const both=(make:(s:number)=>Blob[])=>[...make(1),...make(-1)]
  // A loose lock of fur. It tapers and melts into whatever it grows from.
  const lock=(n:string,at:Vec,by:Vec,size:number|Vec,taper=.24):Blob=>({bone:B(n),at,to:plus(at,by),size,taper})

  // Long low back, a tucked waist and a deep chest that runs into the neck.
  c.melt([
    {bone:B('spine0'),at:at('spine0',0,-.002,-.010),size:[.076,.079,.080]},
    {bone:B('spine1'),at:at('spine1',0,-.006),size:[.071,.071,.07]},
    {bone:B('spine2'),at:at('spine2',0,-.009),size:[.074,.075,.07]},
    {bone:B('spine3'),at:at('spine3',0,-.006),size:[.077,.081,.07]},
    {bone:B('spine4'),at:at('spine4',0,-.004,.002),size:[.072,.083,.070]},
    {bone:B('neck'),at:at('neck',0,-.004,-.004),to:at('head',0,-.004,.004),size:[.062,.058,.058]},
    lock('spine4',at('spine4',.006,.058,.004),[.006,.018,-.066],[.032,.020,.026])
  ],.0225,.0145,coat)
  // The bib is its own fluffy layer, so the edge between black and white stays crisp.
  c.melt([
    {bone:B('spine4'),at:at('spine4',0,-.022,.042),size:[.052,.058,.045]},
    {bone:B('spine4'),at:at('spine4',0,-.066,.018),size:[.040,.034,.046]},
    {bone:B('neck'),at:at('neck',0,-.018,.026),to:at('head',0,-.022,.022),size:[.048,.046,.047]},
    lock('spine4',at('spine4',.002,-.070,.040),[.005,-.046,-.020],[.026,.024,.024]),
    lock('spine4',at('spine4',.030,-.050,.046),[.018,-.042,-.012],[.022,.022,.021]),
    lock('spine4',at('spine4',-.031,-.046,.046),[-.020,-.038,-.012],[.022,.022,.021])
  ],.0185,.0115,milk)

  // One front mitten is longer than the other.
  for(const s of [1,-1]){
    const side=(blobs:Blob[])=>s>0?blobs:flip(blobs,other),cuff=s>0?-.056:-.080
    c.melt(side([
      {bone:B('armL'),at:at('armL',-.004,.006,-.004),to:at('foreL'),size:[.036,.044,.047],taper:.72},
      // The sleeve stops short of the wrist, so a loose paw can bend without showing it.
      {bone:B('foreL'),at:at('foreL'),to:at('foreL',0,Math.max(cuff-.012,-.066),0),size:[.0295,.03,.031],taper:.9},
      lock('foreL',at('foreL',.002,.010,-.016),[.002,-.026,-.028],.016)
    ]),.0165,.010,coat)
    c.melt(side([
      {bone:B('foreL'),at:at('foreL',0,cuff),to:at('pawL',0,.008,0),size:.0325},
      {bone:B('pawL'),at:at('pawL',0,.003,.013),size:[.0375,.028,.042]},
      ...[-1,0,1].map((t):Blob=>({bone:B('pawL'),at:at('pawL',t*.0205,-.0075,.047-Math.abs(t)*.006),size:[.0152,.016,.017]}))
    ]),.012,.0052,milk)
    c.melt(side([
      {bone:B('thighL'),at:at('thighL',-.001,-.026,.002),to:at('thighL',.003,-.076,.012),size:[.047,.056,.070],taper:.76},
      {bone:B('shinL'),at:at('shinL',0,-.004,.002),to:at('heelL'),size:[.034,.036,.04],taper:.62},
      {bone:B('heelL'),at:at('heelL'),to:at('heelL',0,-.022,0),size:.0235},
      lock('thighL',at('thighL',.012,-.058,-.034),[.004,-.036,-.036],[.022,.024,.022])
    ]),.0175,.011,coat)
    c.melt(side([
      {bone:B('heelL'),at:at('heelL',0,-.016),to:at('toeL',0,.008,0),size:.0285},
      {bone:B('toeL'),at:at('toeL',0,.003,.018),size:[.0355,.0265,.043]},
      ...[-1,0,1].map((t):Blob=>({bone:B('toeL'),at:at('toeL',t*.0195,-.0065,.052-Math.abs(t)*.006),size:[.0146,.0152,.016]}))
    ]),.012,.0052,milk)
  }

  // The tail ends in a white brush, which keeps its mood readable from the sofa.
  const girth=[.0235,.0245,.0255,.0265,.0275,.0285,.029,.0275,.022]
  c.melt(tail.slice(0,8).map((n,i):Blob=>({bone:B(n),at:at(n),to:at(n,0,0,-tailStep*(i<7?1:.05)),size:girth[i]})),.0155,.008,coat)
  c.melt([
    {bone:B('tail7'),at:at('tail7',0,0,.006),to:at('tail8'),size:.0305},
    {bone:B('tail8'),at:at('tail8'),to:at('tail8',0,0,-.028),size:.0295,taper:.74},
    lock('tail8',at('tail8',0,.003,-.026),[.004,.008,-.044],.0165),
    lock('tail8',at('tail8',.011,.007,-.012),[.018,.012,-.036],.0145),
    lock('tail8',at('tail8',-.012,-.004,-.014),[-.018,-.006,-.038],.0145)
  ],.0135,.0065,milk)

  // Wide cheeks, a flat brow and the corners the ears grow from.
  c.melt([
    {bone:B('head'),at:face(0,.008,-.016),size:[.134,.106,.116]},
    {bone:B('head'),at:face(0,.046,.040),size:[.086,.054,.064]},
    {bone:B('head'),at:face(0,-.006,.088),size:[.032,.032,.034]},
    {bone:B('head'),at:face(0,-.050,-.030),size:[.100,.062,.080]},
    ...both(s=>[
      {bone:B('head'),at:face(s*.080,-.036,.022),size:[.072,.058,.068]},
      {bone:B('head'),at:face(s*.080,.066,-.014),size:[.044,.042,.032]},
      lock('head',face(s*.116,-.040,.006),[s*.058,-.026,-.012],[.032,.028,.028]),
      lock('head',face(s*.098,-.070,.012),[s*.046,-.046,-.006],[.030,.028,.028])
    ]),
    lock('head',face(-.004,.090,.012),[.034,.052,.012],[.030,.024,.026])
  ],.0172,.0105,coat)

  const muzzle:Blob[]=[
    ...both(s=>[
      {bone:B('head'),at:face(s*.0265,-.046,.117),size:[.0365,.0285,.035]},
      {bone:B('head'),at:face(s*.050,-.056,.086),size:[.043,.0275,.042]}]),
    {bone:B('head'),at:face(0,-.024,.117),size:[.021,.027,.033]}
  ],melting=.0072
  c.melt(muzzle,.0128,melting,milk)
  c.melt([
    {bone:B('jaw'),at:face(0,-.071,.098),size:[.036,.0225,.034]},
    {bone:B('jaw'),at:face(0,-.070,.066),size:[.050,.022,.040]}
  ],.0145,.007,milk)
  c.melt([
    {bone:B('head'),at:face(.007,-.0185,.1495),to:face(-.007,-.0185,.1495),size:[.0088,.0072,.0085]},
    {bone:B('head'),at:face(0,-.0255,.150),size:[.0064,.0072,.0078]}
  ],.0052,.0022,pink)
  // A soft smile, painted onto the muzzle.
  const draw=(points:Vec[],r:number)=>{
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...settle(muzzle,melting,face(...p),.0004))))
    c.rigid(new T.TubeGeometry(path,points.length*2,r,5),B('head'),line)
  }
  draw([[0,-.030,.155],[0,-.037,.155],[0,-.0435,.154]],.0021)
  for(const s of [1,-1])draw([[0,-.0435,.154],[s*.0085,-.0535,.150],[s*.021,-.0560,.146],[s*.034,-.0495,.140],[s*.041,-.0405,.134]],.0022)

  for(const [k,s] of [['L',1],['R',-1]] as const){
    c.rigid(ear(s,'back'),B('ear'+k),coat)
    c.rigid(ear(s,'front'),B('ear'+k),coat)
    c.rigid(ear(s,'lining'),B('ear'+k),shell)
    c.melt([
      lock('ear'+k,at('ear'+k,-s*.036,-.006,.014),[s*.016,.056,.004],[.012,.014,.008],.1),
      lock('ear'+k,at('ear'+k,-s*.020,-.010,.016),[s*.014,.044,.008],[.012,.013,.008],.1)
    ],.0095,.003,0xf6dcd2)
    const [x,y,z]=rest.at('lid'+k)
    // Lids are shells around the eye. A paler rim leaves a readable curve when they close.
    const cap=(from:number)=>new T.SphereGeometry(.0505,14,5,0,Math.PI*2,from,Math.PI/2).translate(x,y,z)
    c.rigid(cap(0),B('lid'+k),coat)
    c.rigid(cap(Math.PI/2),B('under'+k),coat)
    c.rigid(new T.TorusGeometry(.0504,.0021,4,16,Math.PI).rotateX(Math.PI/2).translate(x,y,z),B('lid'+k),0x6a6f92)
  }
  return c.geometry()
}

function sculptGlint(){
  const c=new Clay()
  for(const [k,s] of [['L',1],['R',-1]] as const){
    const [x,y,z]=rest.at('eye'+k)
    const cap=(r:number,angle:number,rings:number,sides=22)=>
      new T.SphereGeometry(r,sides,rings,0,Math.PI*2,0,angle).rotateX(Math.PI/2)
    const from=new T.Color(iris),to=new T.Color(moss),dark=new T.Color(ink),mix=new T.Color()
    c.rigid(cap(.0455,1.5,9).translate(x,y,z),bone('eye'+k),(px,py,pz)=>{
      const a=Math.acos(Math.min(1,(pz-z)/.0455))
      mix.copy(from).lerp(to,Math.max(0,Math.min(1,(a-.35)/.4+(py-y)*7)))
      return mix.lerp(dark,a>.9?1:0).getHex()
    })
    c.rigid(cap(.0462,.62,5).translate(x,y,z),bone('pupil'+k),ink)
    // Reflections stay with the light while the eye turns below them.
    const spot=(ax:number,ay:number,r:number)=>new T.CircleGeometry(r,10).translate(0,0,.0472).rotateX(-ay).rotateY(ax).translate(x,y,z)
    c.rigid(spot(-.3,.42,.0098),bone('spark'+k),0xffffff)
    c.rigid(spot(.26,-.28,.0045),bone('head'),0xf7ffd8)
    const [wx,wy,wz]=rest.at('whisker'+k)
    for(const [i,[dy,dz,l]] of [[.022,.018,.118],[-.004,.012,.128],[-.03,.012,.108]].entries()){
      const a:Vec=[wx+s*.004,wy+.007-i*.0085,wz-.004*i],m:Vec=[a[0]+s*l*.56,a[1]+dy*.8,a[2]+dz],e:Vec=[a[0]+s*l,a[1]+dy-.012,a[2]+dz*.4]
      c.rigid(rod(a,m,.0021,.0016,4),bone('whisker'+k),0xf3eef2)
      c.rigid(rod(m,e,.0016,.0005,4),bone('whisker'+k),0xf3eef2)
    }
  }
  return c.geometry()
}

export function buildCat(){
  const group=new T.Group(),bones=names.map(n=>{
    const b=new T.Bone()
    b.name=n;b.position.set(...rest.at(n))
    return b
  })
  group.name='tuxedo cat'
  group.add(...bones);group.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(bones)
  const skin=(g:T.BufferGeometry,m:T.Material,name:string)=>{
    const mesh=new T.SkinnedMesh(g,m)
    mesh.name=name
    // The camp only redraws its shadow map when gear changes. The cat brings its own soft one.
    mesh.castShadow=mesh.receiveShadow=mesh.frustumCulled=false
    mesh.bind(skeleton,new T.Matrix4());group.add(mesh)
    return mesh
  }
  const coatLight=new T.MeshLambertMaterial({vertexColors:true})
  // Black fur needs help to read at dusk. It catches the sky from above and keeps a thin bright edge.
  coatLight.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float up=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),edge=1.-abs(normal.z);
      diffuseColor.rgb=diffuseColor.rgb*(1.+.22*min(0.,up))+vec3(.022,.032,.070)*pow(max(0.,up),1.6)+vec3(.035,.045,.075)*edge*edge*edge;`)
  }
  const fur=skin(sculptFur(),coatLight,'fur')
  const glint=skin(sculptGlint(),new T.MeshBasicMaterial({vertexColors:true}),'eyes and whiskers')
  const shade=new T.Mesh(new T.CircleGeometry(1,28).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x152323,transparent:true,opacity:.27,depthWrite:false}))
  shade.name='shadow'
  group.add(shade)
  return {group,bones,fur,glint,shade}
}
