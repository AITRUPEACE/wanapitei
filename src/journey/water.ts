import * as T from 'three'
import {banks,center,island,rocks} from './route.ts'

// A strip carries distances to the two banks and the island. The shorter
// camper strip uses the same water with an evening sky and no current.
export function channel(edge?:(x:number)=>number){
 const pos:number[]=[],bed:number[]=[],faces:number[]=[]
 const n=edge?360:390,m=edge?2:40
 for(let i=0;i<=n;i++){
  const s=i*.5-19,mid=center(s),{left,right}=banks(s)
  for(let j=0;j<=m;j++){
   const x=edge?i*.2-36:left+(right-left)*j/m,z=edge?edge(x)-.025+j*17:-s
   pos.push(x,.013,z)
   let depth=edge?j*17:Math.min(x-left,right-x)
   if(!edge&&island(s)>0)depth=Math.min(depth,Math.abs(x-mid)-island(s))
   const froth=edge?0:rocks.reduce((f,r)=>Math.max(f,1-Math.abs(Math.hypot(x-r.x,s-r.s)-r.r)*.6),0)
   bed.push(depth,froth)
   if(i<n&&j<m){
    const a=i*(m+1)+j
    faces.push(a,a+1,a+m+1,a+m+1,a+1,a+m+2)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('bed',new T.Float32BufferAttribute(bed,2))
 geo.setIndex(faces)
 const uniforms={time:{value:0},aft:{value:new T.Vector2(-100,0)},lake:{value:edge?1:0},turn:{value:0}}
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
  attribute vec2 bed;
  varying vec2 p;
  varying vec2 bank;
  void main(){
   bank=bed;p=position.xz;
   gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  uniform float time,lake,turn;
  uniform vec2 aft;
  varying vec2 p;
  varying vec2 bank;
  float hash(vec2 v){vec3 q=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
   float t=time,s=-p.y;
   float openWater=max(lake,smoothstep(90.,112.,s));
   float rapid=(1.-openWater)*smoothstep(3.,14.,s);
   vec2 flow=p+vec2(.22*sin(p.y*2.5+t*2.1),t*(.24+2.58*rapid));
   float r=n(flow*vec2(1.42,.82)+t*.53);
   float light=n(flow*vec2(2.6,11.2)+r*3.2);
   float swash=n(flow*vec2(3.9,1.63)+r*.91);
   float sun=exp(-abs(p.x+(1.-lake)*11.-2.1*sin(p.y*.33)+3.*light-1.5)*.45);
   vec3 col=mix(vec3(.078,.365,.427),vec3(.07,.268,.374),smoothstep(1.6,11.,bank.x));
   col=mix(col,vec3(.22,.51,.409),1.-smoothstep(0.,2.6,bank.x+r));
   col=mix(col,vec3(.19,.36,.478)+vec3(.29,.17,.13)*light,.58*openWater);
   col+=.09*(light+r-1.)+vec3(.068,.113,.096)*(swash-.26);
   col+=vec3(1.,.62,.22)*openWater*sun*(.32+smoothstep(.61,.92,light)*1.9);
   float line=sin(s*1.29+.54*sin(p.x*1.67)+.95*r+.43*sin(s*.38));
   float crest=rapid*smoothstep(.57,1.,line)*(.59+.19*sin(s*.34));
   float shore=1.-smoothstep(.06,.33,abs(bank.x-.21*r));
   float froth=max(crest,bank.y*.86+rapid*.2)+shore*.73+rapid*.18*swash;
   vec2 tail=p-aft;
   float wing=abs(abs(tail.x+tail.y*turn)-(1.13+tail.y*.259));
   float wake=(1.-smoothstep(.04,.48+max(0.,tail.y)*.079,wing))*smoothstep(-.5,1.,tail.y)*(1.-smoothstep(1.,7.8,tail.y));
   wake+=.56*(1.-smoothstep(.38,1.4,abs(tail.x)))*smoothstep(1.2,2.,tail.y)*(1.-smoothstep(2.,6.,tail.y));
   froth=max(froth,wake);
   float fizz=n(flow*15.+r*3.1);
   col=mix(col,vec3(.53,.861,.88),smoothstep(.3,.88,froth*(.68+.71*swash+.31*fizz)));
   col=mix(col,vec3(.99,.997,.95),smoothstep(.73,1.18,froth*(.39+.55*light+.6*fizz)));
   col+=smoothstep(.81,.985,light)*vec3(.51,.63,.6);
   gl_FragColor=vec4(col,1.);
  }`})
 return {mesh:new T.Mesh(geo,mat),uniforms}
}
