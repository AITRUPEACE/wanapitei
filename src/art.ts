import {mooring} from './river/layout.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {FIRE,DOCK,type World,chairs,forest,boulders,rapids,shore,mix} from './sim.ts'
declare const ASSET_DATA:Record<string,string>
const p3=new T.Vector3(),m3=new T.Matrix4(),rot=new T.Quaternion(),sc=new T.Vector3(),e=new T.Euler()
const tint=new T.Color(),clr=new T.Color()
export const solid=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
export const flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const cube=new T.BoxGeometry(),rounds=new T.DodecahedronGeometry(1,0)
const cylinders=new Map<string,T.CylinderGeometry>()
export const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
let seed=1234
export const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
export const pick=(a:number[])=>a[Math.floor(rand()*a.length)]
export class Batch{
  pos:number[]=[];cols:number[]=[]
  put(g:T.BufferGeometry,x:number,y:number,z:number,sx:number,sy:number,sz:number,c:number,ay=0,ax=0,az=0,q?:T.Quaternion){
    const points=g.getAttribute('position'),colors=g.getAttribute('color'),ind=g.index
    m3.compose(p3.set(x,y,z),q||rot.setFromEuler(e.set(ax,ay,az,'YXZ')),sc.set(sx,sy,sz))
    tint.setHex(c)
    for(let i=0;i<(ind?ind.count:points.count);i++){
      const j=ind?ind.getX(i):i
      p3.fromBufferAttribute(points,j).applyMatrix4(m3)
      this.pos.push(p3.x,p3.y,p3.z)
      if(colors){clr.fromBufferAttribute(colors,j);this.cols.push(tint.r*clr.r,tint.g*clr.g,tint.b*clr.b)}
      else this.cols.push(tint.r,tint.g,tint.b)
    }
    return this
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,ay=0,ax=0,az=0){
    return this.put(cube,x,y,z,w,h,d,c,ay,ax,az)
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:number,ay=0,ax=0,az=0){
    return this.put(rounds,x,y,z,w,h,d,c,ay,ax,az)
  }
  cyl(x:number,y:number,z:number,top:number,bottom:number,h:number,c:number,n=8,ay=0,ax=0,az=0,q?:T.Quaternion){
    const r=top/bottom,k=n+'-'+r
    let g=cylinders.get(k)
    if(!g){g=new T.CylinderGeometry(r,1,1,n);cylinders.set(k,g)}
    return this.put(g,x,y,z,bottom,h,bottom,c,ay,ax,az,q)
  }
  bar(a:T.Vector3,b:T.Vector3,r:number,c:number,r2=r,n=6){
    const d=b.clone().sub(a),h=d.length(),p=a.clone().lerp(b,.5)
    return this.cyl(p.x,p.y,p.z,r2,r,h,c,n,0,0,0,new T.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize()))
  }
  tri(a:number[],b:number[],d:number[],c:number){
   this.pos.push(...a,...b,...d);tint.setHex(c)
   for(let i=0;i<3;i++)this.cols.push(tint.r,tint.g,tint.b)
  }
  mesh(mat:T.Material=solid,cast=true,receive=true){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(this.cols,3))
    g.computeVertexNormals()
    const m=new T.Mesh(g,mat)
    m.castShadow=cast;m.receiveShadow=receive
    return m
  }
}
const shapes:Record<string,T.BufferGeometry>={}
export async function loadProps(){
 const loader=new GLTFLoader()
 await Promise.all(Object.entries(ASSET_DATA).map(async ([id,data])=>{
  const bin=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  const glb=await loader.parseAsync(bin.buffer,'')
  glb.scene.updateMatrixWorld()
  glb.scene.traverse(o=>{if(o instanceof T.Mesh)shapes[id]=o.geometry.clone().applyMatrix4(o.matrixWorld)})
 }))
}
export function place(b:Batch,name:string,x:number,y:number,z:number,s=1,angle=0,c=0xffffff){
 b.put(shapes[name],x,y,z,s,s,s,c,angle)
}
const G=.36
function beach(b:Batch){
 const s=.16
 const coast=(x:number)=>shore(x)
 for(let n=-240;n<240;n++){
  const a=n*s,c=a+s
  const profile=(x:number)=>{
    const z=coast(x),d=Math.sin(x*1.84)*.055
    return [[x,-.32,z+.3],[x,.1,z+.19],[x,.24,z+.095],[x,.325,z+.024],[x,.355,z-.008],[x,.358,z-.16+d],[x,G,z-.30+d*2],[x,G,-26]]
  }
  const l=profile(a),r=profile(c)
  for(let j=0;j<l.length-1;j++){
    const color=[0x765847,0x946a48,0xbf8863,0xeab06a,0xf2d58e,0xc9b962,0x94b552][j]
    b.tri(l[j],r[j],r[j+1],color);b.tri(l[j],r[j+1],l[j+1],color)
  }
 }
 for(let i=0;i<406;i++){
  const x=rand()*37-18,z=rand()*-16+.54
  if(z>shore(x)-.43)continue
  const w=.11+rand()*(z< -6?1.52:.84),d=w*(.32+rand()*.48)
  b.cyl(x,G+.002+.007*rand(),z,w,w,.005,pick([0xaac25d,0x8eaf4d,0x819f4a,0x97b94e,0xb5bc57]),7,rand())
 }
 // A worn track through the grass and a fork towards the pier.
 for(let path=0;path<2;path++)for(let i=0;i<146;i++){
  const t=rand(),x=path?1.73-.4*Math.sin(t*6)+(.5-rand())*1.14:(t-.5)*21
  const z=path?-.43-t*8:-1.4-.4*Math.sin(x*.7)+(.5-rand())*1.16
  const r=.14+rand()*.32
  if(z>shore(x)-.35||Math.abs(x+2)<1.9&&z< -1.99)continue
  b.oval(x,G+.012+rand()*.009,z,r,.007,r*.66,pick([0xd4ae63,0xebc47a,0xe7ba70,0xd9ad62,0xcdb164]),rand())
 }
 for(let i=0;i<142;i++){
   const x=rand()*25-12,z=shore(x)+rand()*.28-.22
   const r=.021+rand()**2*.112
   b.oval(x,G-.025,z,r*1.6,r*.7,r,pick([0xca9557,0xb09f6c,0x94866f,0xd6c088,0xd4ae75]),x)
 }
}
function grass(){
 const b=new Batch(),petals=new Batch()
 for(let i=0;i<1700;i++){
  const x=rand()*30-15,z=.96-rand()*12
  if(Math.abs(x-DOCK)<1.33&&z>-.16||z>shore(x)-.26||Math.abs(z+1.44+.44*Math.sin(x*.7))<.61||Math.abs(x-1.66)<.75&&z<-.38||(x>-5&&x<2&&z>-3&&rand()<.76))continue
  const h=.083+rand()*.166
  const c=pick([0xb3cc4d,0xacc642,0x658433,0x769337,0xd2ce5c,0x679140,0xb1b934])
  for(let k=-1;k<=1;k++) {
    const a=x+k*h*.26
    b.tri([a-h*.16,G,z],[a+h*.16,G,z],[a+.07+k*.048,G+h*(.61+rand()*.59),z-.03],c)
  }
  if(i%9===2){
    const co=pick([0xfbf3d6,0xffbf43,0xffc849,0xf28a5a,0xffe9b9])
    for(let j=0;j<3;j++){
     const a=x+rand()*.26-.13,zz=z+rand()*.22
     const y=G+h*(.65+rand()*.56)
     petals.box(a,y,zz,.061,.065,.056,co,x)
     if(j===1)petals.box(a,y+.036,zz,.039,.027,.038,0xffda6d,x)
    }
  }
 }
 for(let i=0;i<175;i++){
  const x=rand()*26-13
  if(x>-5.26&&x<5.78)continue
  const z=shore(x)+.27+rand()*.28
  const h=.26+rand()*.69
  for(let j=0;j<3;j++)b.tri([x+j*.04,0,z],[x+.089+j*.04,0,z],[x+j*.18-.11,h*(.55+rand()*.46),z+.07],pick([0x8da341,0x547e3c,0xbed062]))
  if(i%4===1)petals.cyl(x,h,z,.028,.033,.21,0x7c482c,5)
 }
 const m=solid.clone();m.side=T.DoubleSide
 const group=new T.Group();group.add(b.mesh(m,false),petals.mesh(solid,false));return group
}
function makeWoods(){
 const b=new Batch(),d=new Batch()
 function pine(x:number,z:number,s:number){
  const c=pick([0xccf3d2,0xb4ddd9,0xfefffb,0xc1e1fd,0xc8eead,0xffec8c])
  place(b,'pine',x,.34,z,s,rand()*6,c)
  for(let j=0;j<3;j++){
   const r=rand()*2
   d.oval(x+r-1,.5,z+rand()-.5,.48,.31+rand()*.5,.52,pick([0x508332,0x7c9b36,0x62883d,0x95ac36]),x)
  }
 }
 function maple(x:number,z:number,s:number){
   const palette=pick([0xfa9a31,0xf1b32c,0xbacf39,0xe2662b,0xed9427])
   b.cyl(x,1.57,z,.112,.195,2.8,0x6c4434,7)
   for(let j=0;j<7;j++){
    const a=j*2.39
    b.oval(x+Math.sin(a)*(j%3)*.43*s,2.25+s*(j*.233),z+Math.cos(a)*.76*s,(1.16+.13*rand())*s,1.04*s,.97*s,palette,a,0,.34*a)
   }
 }
 for(let row=0;row<3;row++)for(let i=-10;i<=10;i++){
  const x=i*1.88+rand()*1.21,z=-8.48-row*2.17-rand()*.95
  const s=.72+rand()*.63
  if(rand()<.22)maple(x,z,s);else pine(x,z,s)
 }
 for(const [x,z,s] of forest)pine(x,z,s)
 for(let j=0;j<2;j++)for(let i=0;i<17;i++){
   const x=(j===0?-1:1)*(11.5+rand()*5.5),z=-rand()*8
   if(i%5===0)maple(x,z,.94);else pine(x,z,.57+rand()*.57)
 }
 for(let i=0;i<87;i++){
  const x=(rand()-.5)*26,z=-7.5-rand()*2.2
  d.oval(x,.65,z,.7,.4+rand()*1.3,.81,pick([0x24653e,0x7d9e36,0xb5a537,0x478343]),x)
 }
 return [b.mesh(),d.mesh()]
}
function water(){
 const uni={t:{value:0},dusk:{value:0},mist:{value:0}}
 const plane=new T.PlaneGeometry(86,60,538,1)
 const points=plane.getAttribute('position')
 plane.setAttribute('bank',new T.Float32BufferAttribute(Array.from({length:points.count},(_,i)=>shore(points.getX(i))),1))
 const material=new T.ShaderMaterial({
  uniforms:uni,
  vertexShader:`attribute float bank;varying float edge;varying vec2 p;
  void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;edge=bank;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying float edge;varying vec2 p;uniform float t,dusk,mist;
  float hash(vec2 q){return fract(sin(dot(q,vec2(87.13,48.38)))*3721.923);}
  float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
   float d=p.y-edge;
   float w=noise(p*vec2(1.35,4.)-vec2(t*.33,.0));
   float coast=d+.05*sin(t*2.6+p.x*4.)+.18*w;
   vec3 c=mix(vec3(.23,.725,.65),vec3(.048,.395,.45),smoothstep(.3,3.65,coast));
   c=mix(c,vec3(.025,.28,.376),smoothstep(4.,11.,d));
   float n=noise(vec2(p.x*.73-t*.16,2.4*p.y+t*.065)+w*.36);
   c+=.018*floor(n*5.)-.046;
   c+=vec3(.08,.16,.132)*step(.76,n);
   float streak=noise(p*vec2(2.55,17.)-vec2(t*1.82,.23*t)+n*3.);
   c+=vec3(.115,.145,.12)*step(.80,streak);
   c+=vec3(.26,.22,.16)*step(.90,streak);
   if(coast<.57)c=mix(c,vec3(.73,.88,.71),.55);
   if(abs(coast-.442-.045*sin(t*2.3))<.039)c=vec3(.88,.98,.85);
   float dock=1.-smoothstep(1.02,1.52,abs(p.x-2.27));c*=1.-.37*dock*(1.-smoothstep(4.7,5.1,p.y));
   float boat=length((p-vec2(4.23,2.14))*vec2(.83,.54));c*=1.-.38*(1.-smoothstep(.72,1.02,boat));
   vec3 sunset=c*vec3(.69,.46,.74)+vec3(.16,.028,.077);
   sunset+=vec3(.56,.24,.07)*smoothstep(.52,.94,w*.34+streak*.82)*exp(-.22*abs(p.x+.7));
   c=mix(c,sunset,dusk);
   float haze=noise(vec2(p.x*.23-t*.08,p.y*1.33)+n*.29);
   c=mix(c,vec3(.93,.96,.89),mist*smoothstep(.18,.97,haze)*.52);
   gl_FragColor=vec4(c,1.);}`
 })
 const ocean=new T.Mesh(plane,material)
 ocean.rotation.x=-Math.PI*.5;return {ocean,uni}
}
// Fade only the pixels of scenery between the camera and the two people.
// Screen-space cutouts leave silhouettes readable when someone passes a large tree.
export const occluders=solid.clone()
export const focus=[new T.Vector3(),new T.Vector3()]
export const extent=new T.Vector2()
occluders.onBeforeCompile=s=>{
 s.uniforms.seats={value:focus}
 s.uniforms.extent={value:extent}
 s.fragmentShader='uniform vec3 seats[2];uniform vec2 extent;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
 #include <clipping_planes_fragment>
 for(int i=0;i<2;i++){
   vec3 focus=seats[i];
   vec2 q=(gl_FragCoord.xy-focus.xy)*extent;
   float radius=dot(q,q);
   if(radius<1. && gl_FragCoord.z<focus.z-.003){
    float threshold=fract(dot(mod(floor(gl_FragCoord.xy),4.),vec2(.375,.25)));
    if(threshold>=smoothstep(.47,1.,radius))discard;
   }
 }`)
}
function freeBank(scene:T.Group){
 const soil=new Batch();beach(soil)
 const woods=makeWoods(); for(const part of woods)part.material=occluders;scene.add(soil.mesh(solid,false),grass(),...woods)
 const b=new Batch()
 place(b,'fire-ring',FIRE[0],G+.025,FIRE[1])
 place(b,'dock',DOCK,0,2.31)
 for(const [x,z,s]of boulders)place(b,'granite',x,G,z,s,x)
 const foam=new Batch()
 for(const [x,z,s] of rapids){
  place(b,'granite',x,-.23*s,z,s,z)
  for(let k=0;k<7;k++){
    foam.oval(x+.65*s+k*.08,.026,z+Math.sin(k*4)*s*.67,.39*s,.014,.1*s,0xc4f9ea,.26)
  }
 }
 b.bar(v(2.98,.6,2.28),v(3.58,.31,2.23),.027,0xe8ca85)
 const {ocean,uni}=water()
 scene.add(b.mesh(occluders),ocean,foam.mesh(flat,false))
 return uni
}
export function makeCamp(scene:T.Scene,world:World){
 const legacy=new T.Group(),b=new Batch()
 let uni:ReturnType<typeof freeBank>|undefined
 for(const [x,z,a]of chairs)place(b,'chair',x,G+.025,z,1,a)
 // A little wash line of campsite pennants between poles.
 const flags=new Batch()
 for(const x of [-5.4,1.91])b.cyl(x,1.81,-6.07,.044,.052,3.06,0x6e4227)
 const yLine=(n:number)=>3.28-.52*Math.sin(Math.PI*n/16)
 for(let i=0;i<16;i++){
   let a=-5.4+i*.457,h=yLine(i),l=yLine(i+1)
   b.bar(v(a,h,-6.07),v(a+.457,l,-6.07),.014,0x5e402c)
   flags.tri([a+.08,h,-6.07],[a+.395,l,-6.07],[a+.24,(h+l)*.5-.43,-6.07],[0xfbc741,0xe56136,0x83d9bc,0xfff1c5][i%4])
 }
 const gear=new Batch();place(gear,'dinghy',0,0,0,1)
 place(gear,'paddle',-.23,.48,0,1,.24);place(gear,'paddle',.12,.51,.11,1,-.47)
 const boat=gear.mesh();boat.rotation.y=-.2
 const seats=b.mesh(occluders)
 scene.add(legacy,seats,flags.mesh(flat,false),boat)
 const flame=new T.Group()
 flame.position.set(FIRE[0],.69,FIRE[1]);scene.add(flame)
 for(let i=0;i<6;i++) {
  const a=i*2.4
  const m=new Batch().cyl(0,.5,0,0,.13,1,i===5?0xffed76:i%2?0xffb331:0xff6426,6).mesh(flat,false)
  m.position.set(i===5?0:Math.cos(a)*.19,0,i===5?0:Math.sin(a)*.19);flame.add(m)
 }
 const firelight=new T.PointLight(0xff7a25,3.45,4,1.65)
 firelight.position.copy(flame.position);firelight.position.y+=.6;scene.add(firelight)
 const sparkles=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xfffbd0}),130)
 sparkles.frustumCulled=false;scene.add(sparkles)
 const sparks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffc850}),30)
 sparks.frustumCulled=false;scene.add(sparks)
 const small=new T.Object3D()
 const fishBatch=new Batch().oval(0,0,0,.22,.024,.076,0x12515c).cyl(-.21,0,0,.01,.074,.16,0x12515c,4,0,0,-1.57)
 const fishes=new T.InstancedMesh(fishBatch.mesh().geometry,flat,14);fishes.frustumCulled=false;scene.add(fishes)
 return (t:number,river:boolean,hearthView:boolean)=>{
   seats.visible=!hearthView
   const c=world.camp
   legacy.visible=!river
   if(!river){
    uni??=freeBank(legacy)
    uni.t.value=t
   }
   flame.visible=!c||c.fireLit
   const striking=world.ps.some(p=>p.work?.kind==='ignite'&&p.work.ticks>20)
   sparks.visible=flame.visible||striking
   const cooking=c?.phase==='evening'&&(c.supper&&(!world.craft||world.meal>0)||world.ps.some(p=>p.work?.kind==='grill'))
   flame.scale.y=cooking?.48:1
   boat.position.set(river?mooring.x:4.15,.013+.034*Math.sin(t*1.8),river?mooring.z:2.16)
   boat.rotation.y=river?mooring.yaw:-.2
   boat.rotation.z=.029*Math.sin(t*1.9);boat.rotation.x=.022*Math.sin(t*1.51)
   flame.children.forEach((o,i)=>{o.scale.y=.47+.23*Math.sin(t*8+i*7)+.14*Math.sin(t*13+i*2)+(i===5?.28:0);o.rotation.z=.17*Math.sin(i+t*6)})
   const flamePower=c?6.84+world.dusk*3+Math.max(0,1-world.fireAge)*4:2.84
   firelight.intensity=flame.visible?flamePower+.52*Math.sin(t*13.4):striking?.88:0
   for(let i=0;i<sparkles.count;i++){
    const x=((i*23.26+t*.18)%30)-15,z=1.57+((i*29.8)%10)+Math.sin(4*i)*.20
    const s=.013+.048*Math.max(0,Math.cos(i*4.26+t*1.91))**11
    small.position.set(x,river&&z<3.4?-.48:.044,z);small.scale.set(s*2,.009,s*.54);small.rotation.y=.13;small.updateMatrix()
    sparkles.setMatrixAt(i,small.matrix)
   }
   for(let i=0;i<sparks.count;i++){
    const k=(i*.33+t*.48)%1
    small.position.set(FIRE[0]+Math.sin(i*97)*.28+Math.sin(4*k)*.13,.71+k*1.92,FIRE[1]+.23*Math.cos(t+i))
    small.scale.setScalar((striking?.064:.036)*(1-k));small.updateMatrix();sparks.setMatrixAt(i,small.matrix)
   }
   for(let i=0;i<14;i++){
    const x=(Math.sin(i*36.6+t*.14)*3.25+Math.cos(i*21)*7.1),z=2.09+(i*3.23)%6+Math.sin(i+t*.48)*.28
    small.position.set(x,river&&z<3.25?-.48:.018,z);small.rotation.y=.11*Math.sin(t*5+i)+.23;small.scale.setScalar(.69+i%4*.1);small.updateMatrix()
    fishes.setMatrixAt(i,small.matrix)
   }
   sparks.instanceMatrix.needsUpdate=sparkles.instanceMatrix.needsUpdate=fishes.instanceMatrix.needsUpdate=true
 }
}
