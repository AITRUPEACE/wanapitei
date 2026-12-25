import * as T from 'three'
import {bankSamples,X0,DX,N,mooring,trees,shoals} from './layout.ts'

// Interpolate the collision shoreline over the same triangles as the water.
export function riverPlane(){
 const pos=[],bank=[],indices=[]
 for(let i=0;i<=N;i++){
  const x=X0+DX*i,j=i*2
  pos.push(x,0,-26,x,0,46)
  bank.push(bankSamples[i],bankSamples[i])
  if(i<N)indices.push(j,j+1,j+2,j+1,j+3,j+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('bank',new T.Float32BufferAttribute(bank,1))
 g.setIndex(indices)
 return g
}

// Bake a little current map once. Each rock has a collar of foam, a dark reflection
// and a V-shaped wake pointing downstream. The fragment shader animates the surface.
function currentMap(){
 const w=768,h=384,buf=new Uint8Array(w*h*4)
 function stamp(x:number,z:number,rx:number,rz:number,kind:number){
  for(let i=Math.max(0,Math.floor((x-rx*4+35)*14));i<w&&i/14-35<x+rx*2;i++)
   for(let j=Math.max(0,Math.floor((z-rz*3+1)*14));j<h&&j/14-1<z+rz*3;j++){
    const a=(i/14-35-x)/rx,d=(j/14-1-z)/rz
    const k=4*(j*w+i),r=Math.hypot(a,d)
    const wake=a<0?Math.max(0,1-Math.abs(Math.abs(d)-.67+a*.27)*1.87)*(1+a*.25):0
    const foam=kind===0?Math.max(1-Math.abs(r-1)*1.57,wake):0
    buf[k]=Math.max(buf[k],Math.min(255,foam*255))
    const shadow=kind===2?(1-Math.hypot(a,d)):.95-Math.hypot(a+.1,d+.31)*.69
    buf[k+1]=Math.max(buf[k+1],Math.min(255,shadow*305))
   }
 }
 for(const [x,z,w,d] of shoals)stamp(x,z,w,d,0)
 stamp(mooring.x,mooring.z,1.81,2.62,1)
 for(const [x,z,r] of trees)if(z> -1.4)stamp(x-.4,z+1.33,r*4.21,2.89,2)
 const m=new T.DataTexture(buf,w,h)
 m.minFilter=m.magFilter=T.LinearFilter
 m.needsUpdate=true
 return m
}

export function riverSurface(){
 const uni={clock:{value:0},dusk:{value:0},mist:{value:0},mapTex:{value:currentMap()}}
 const ocean=new T.Mesh(riverPlane(),new T.ShaderMaterial({
  uniforms:uni,
  vertexShader:`attribute float bank;
   varying vec2 p; varying float rim;
   void main(){
    p=position.xz;rim=bank;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 p; varying float rim;
  uniform float clock,dusk,mist;uniform sampler2D mapTex;
  float h(vec2 v){vec3 q=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
  }
  void main(){
   float depth=p.y-rim;
   vec2 mask=texture2D(mapTex,clamp((p+vec2(35.,1.))*14./vec2(768.,384.),.001,.998)).rg;
   float x=p.x,z=p.y,t=clock;
   float shoal=abs(z-9.96-.38*x+.36*sin(x*1.41));
   float a=n(vec2(x*.8+t*.59,z*1.7));
   float band=abs(z-4.38+.162*x-.51*cos(x*.61)+.45*a);
   float rapids=(1.-smoothstep(.01,1.61,band))*(.54+.46*smoothstep(-3.,1.,-x));
   rapids+=.91*(1.-smoothstep(.05,1.28,shoal));
   rapids+=.66*(1.-smoothstep(.04,.83,abs(z-13.68+.26*x-.58*a)));
   rapids*=smoothstep(-16.,-7.,x)*(1.-smoothstep(1.8,6.,x));
   // Foam rolls off both sides of the island and tapers out in the open basin.
   float channel=min(abs(z-7.61+sin(.5*x)*1.3+.86*a),abs(z-25.1+1.05*cos(x*.61)+a));
   float ledge=abs(x+21.6+z*.19+.59*sin(1.7*z));
   float crest=min(min(ledge,abs(x+18.6-.19*z+.81*a)),abs(x+29.-a*1.3));
   rapids+=smoothstep(-34.,-27.,x)*(1.-smoothstep(-16.,-11.,x))*
     (1.-smoothstep(1.15,4.13,channel))*(.62+.66*(1.-smoothstep(.09,1.28,crest)));
   rapids*=smoothstep(.38,1.56,depth);
   // Standing ripples break up the shallow walk across the diagonal reef.
   float shelf=abs(x+9.47-(z-3.92)*.58-.48*sin(z*1.53)-a);
   rapids+=.58*(1.-smoothstep(.12,2.52,shelf))*smoothstep(4.,7.,z)*(1.-smoothstep(19.,23.,z));
   float speed=1.1;
   vec2 flow=vec2(x+t*speed,z-.24*a-.081*sin(x*2.7+z*3.+t*2.2));
   float thin=n(flow*vec2(4.2,19.)+a*4.);
   float curl=n(flow*vec2(2.03,6.1)+a*3.13+t*.35);
   float turbulence=n(flow*vec2(.68,1.39)+vec2(curl*.43,.14*t));
   vec3 tone=mix(vec3(.32,.49,.37),vec3(.099,.359,.327),smoothstep(.16,2.4,depth));
   tone=mix(tone,vec3(.099,.345,.433),smoothstep(1.7,5.2,depth));
   vec3 ray=normalize(vec3(x,0.,z)-cameraPosition);
   float glancing=pow(max(0.,1.+ray.y),3.);
   float reflection=smoothstep(.24,.98,n(vec2(ray.x*19.+a*.31,ray.z*8.7))+thin*.44+.19*curl);
   vec3 sky=mix(vec3(.65,.84,.94),vec3(.115,.262,.205),reflection);
   tone=mix(tone,sky,.71*glancing);
   float pool=1.-smoothstep(.6,1.09,length((p-vec2(5.81,2.03))*vec2(.344,.292)));
   float shadow=max(mask.g,.52*smoothstep(19.,25.,z+2.*a));
   tone=mix(tone,vec3(.28,.48,.352)+a*.093,pool*.68);
   shadow=max(shadow,pool*(.31+.31*reflection));
   tone*=1.-.58*shadow;
   tone+=vec3(.11,.13,.14)*(a+.32*turbulence-.61);
   tone+=vec3(.09,.14,.14)*smoothstep(.76,.93,thin)*(.45+reflection);
   tone+=vec3(.42,.36,.24)*smoothstep(.912,.975,thin);
   float foam=max(rapids,.93*mask.r);
   tone+=vec3(.14,.18,.21)*foam;
   float froth=n(vec2(x*8.+t*9.,z*13.)+4.*curl+1.8*turbulence);
   float splash=foam*(.21+.46*curl+.21*thin+.59*froth)+.11*turbulence;
   tone=mix(tone,vec3(.68,.866,.87),smoothstep(.47,.91,splash));
   tone=mix(tone,vec3(1.,.998,.927),smoothstep(.78,1.2,splash+.18*thin));
   tone=mix(tone,vec3(.87,.96,.79),.59*(1.-smoothstep(.055,.14,abs(depth-.08-a*.115))));
   vec3 amber=tone*vec3(.78,.52,.74)+vec3(.115,.041,.099);
   amber+=vec3(.7,.31,.081)*smoothstep(.4,.95,thin*.84+a*.4)*exp(-.32*abs(x+2.19));
   tone=mix(tone,amber,dusk);
   float haze=n(vec2(x*.23-t*.067,z*1.23)+a*.24);
   tone=mix(tone,vec3(.93,.96,.89),mist*smoothstep(.36,.97,haze)*.48);
   gl_FragColor=vec4(tone,1.);
  }`
 }))
 return {ocean,uni}
}

export function sky(dusk:T.IUniform<number>){
 return new T.Mesh(new T.SphereGeometry(91,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{dusk},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform float dusk;
   void main(){
    vec3 p=normalize(dir);
    float light=smoothstep(.74,1.,dot(p,normalize(vec3(.78,.41,.57))));
    vec3 shade=mix(vec3(.87,.952,.995),vec3(.25,.64,.965),smoothstep(.01,.54,p.y));
    vec3 last=mix(vec3(.98,.58,.34), vec3(.145,.135,.32),smoothstep(.0,.43,p.y));
    gl_FragColor=vec4(mix(shade,last,dusk)+light*light*.13,1.);
   }`
 }))
}
