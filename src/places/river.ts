import * as T from 'three'
import {Batch,v,solid} from '../art.ts'
import {dice,greens,setting,specks,tree,trunk,twoSided} from './woods.ts'

// Near bank looks across the little slack pool. The main whitewater runs left to right.
export function river(){
 const scene=setting(),b=new Batch(),leaves=new Batch(),stones=new Batch(),rand=dice(266)
 const sky=new T.Mesh(new T.SphereGeometry(103,24,12),new T.ShaderMaterial({
  side:T.BackSide,vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 dir; void main(){float h=smoothstep(-.03,.55,normalize(dir).y);gl_FragColor=vec4(mix(vec3(.89,.96,.96),vec3(.36,.72,.98),h),1.);}'
 }))
 scene.add(sky)
 for(let i=0;i<138;i++){
  const x=-58+rand()*116,z=-27-rand()*43
  b.oval(x,.1,z,10,2.6+rand()*4,10,0x426f41)
  tree(b,x,1,z,7+rand()*10,i+70)
 }
 for(let i=0;i<80;i++){
  const x=-38+rand()*75,z=-17+Math.sin(x*.32)*1.6-rand()*5
  b.oval(x,.17,z,4,1.85,4,0x628541)
  tree(b,x,1.1,z,4+rand()*8,i+170)
 }
 function ledge(x:number,z:number,r:number,h:number){
  const col=[0x857569,0x746962,0x72625b,0x695c59,0x92816f][Math.floor(rand()*5)]
  const yaw=rand()*.57-.24
  stones.cyl(x,h*.12-.052,z,r*.88,r,h*.95,col,7,yaw,0,.028)
  stones.cyl(x,.62*h-.056,z,r*.67,r*.89,.19*h,0x9e897a,7,yaw,0,.026)
  for(let j=0;j<2;j++)stones.oval(x-r*.8+j*r*.6,h*.15,z+r*.59,r*.41,h*.34,r*.3,0x6c625e,yaw)
 }
 for(let i=0;i<35;i++){
  const x=i*1.5-25,z=-15+1.6*Math.sin(.32*x)
  ledge(x,z,1.53+rand()*1.44,1.1+rand()*1.37)
  b.oval(x,1.29,z-1.78,1.8,.62,1.66,0x6b8c31)
 }
 for(const [x,z,r,h] of [[-8,-5.81,1.54,.74],[-6,-5.89,1.21,.45],[-4.54,-5.88,1.34,.49],[-2.56,-5.96,1.04,.38],[-.73,-6.27,.82,.51],[1.6,-6.56,.73,.58],[3.68,-7,.74,.29],[5.72,-8,.87,.29],[-4.1,-1.28,.83,.36],[8.1,-3.9,.85,.33]])ledge(x,z,r,h)
 for(let i=0;i<19;i++){
  const x=-22+i*2.15
  ledge(x,1.82+1.31*Math.cos(.45*x),2.16,.73)
  b.oval(x,.18,4.92,3.56,.74,3.71,0x836a3e)
  tree(b,x,1,7+rand()*3,8+rand()*5,i+200)
 }
 b.box(0,.38,5.8,32,1,5.3,0x986f43)
 for(const [x,z,r]of [[-3.23,2.27,.45],[-2.5,2,.22],[2.52,2.12,.34],[4.73,2.42,.21],[5.38,2.91,.32]])trunk(b,x,.42,z,r)
 for(let i=0;i<156;i++){
  const x=rand()*13-6.5,z=1.4+rand()*2.8
  if(Math.abs(x)<1.64)continue
  greens(leaves,x,.72,z,rand()*.51+.19)
  if(i%4===0)leaves.oval(x,.77,z,.54,.32,.46,[0x738f34,0x8da734,0xabbb39][i%3],x)
 }
 for(const k of [-1,1])for(let i=0;i<6;i++){
  const x=k*(2+rand()*2.1),z=2.4+rand()*.6
  b.bar(v(x,.48,z),v(x+k*.32,1.95,z),.018,0x725130)
  for(let j=0;j<12;j++){
   const a=j*2.4
   leaves.oval(x+.18*Math.sin(a),1.05+j*.079,z+.12*Math.cos(a),.23,.043,.14,[0x92be47,0x82a325,0xbcce53][j%3],a,.38)
  }
 }
 // The low stone hearth from the photo, with two half-burnt logs.
 b.cyl(0,.947,3.86,.86,.96,.16,0x3b3333,11)
 for(let i=0;i<11;i++){
  const a=2*Math.PI*i/11
  b.oval(.96*Math.sin(a),1.035,3.86+.92*Math.cos(a),.38,.19+rand()*.16,.26,i%2?0x796658:0x574e4a,a)
 }
 for(const [x,z,yaw] of [[-.16,3.85,-.28],[.16,3.76,.42]]){
  b.cyl(x,1.134,z,.116,.131,1.64,0x382c2a,9,yaw,Math.PI*.5)
  b.cyl(x,1.151,z,.079,.104,1.67,0x986645,9,yaw,Math.PI*.5)
 }
 const time={value:0}
 const mat=new T.ShaderMaterial({uniforms:{t:time},
 vertexShader:`varying vec2 p;void main(){ vec4 w=modelMatrix*vec4(position,1.);p=w.xz;w.y+=.045*sin(p.x*3.6-p.y+1.7)*sin(p.y*4.);gl_Position=projectionMatrix*viewMatrix*w; }`,
 fragmentShader:`varying vec2 p;uniform float t;
 float hash(vec2 p){return fract(sin(dot(p,vec2(39.2,104.8)))*43758.5);}
 float n(vec2 p){
  vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
  return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),a.x),a.y);}
 void main(){
  float a=n(p*vec2(.51,1.82)-vec2(.91*t,0.));
  float b=n(p*vec2(2.42,12.)+a*3.-vec2(2.9*t,.18*t));
  float d=abs(p.y+3.2+.34*sin(p.x*.74)+.32*p.x+.36*a);
  float foam=(1.-smoothstep(.04,1.43,d))+(1.-smoothstep(.08,1.98,abs(p.y+6.3+.16*p.x)))*.69;
  float r=n(p*vec2(1.4,3.2)+a*1.24-vec2(t*2.,0.));
  vec3 c=mix(vec3(.082,.295,.328),vec3(.277,.608,.67),a+.1*b);
  c=mix(c,vec3(.13,.39,.405),.68*smoothstep(-3.,1.,p.y));
  c+=vec3(.20,.21,.18)*step(.74,b);
  c=mix(c,vec3(.76,.947,.969),smoothstep(.33,.81,foam*(.35+r*.82)+.22*b));
  c+=.185*step(.71,r)*min(1.,foam);gl_FragColor=vec4(c,1.);}`})
 const lake=new T.Mesh(new T.PlaneGeometry(138,78,70,82),mat)
 lake.rotation.x=-Math.PI/2
 scene.add(b.mesh(solid),stones.mesh(solid),leaves.mesh(twoSided),lake)
 const float=specks(scene)
 return {scene,update(t:number){time.value=t;float(t)}}
}
