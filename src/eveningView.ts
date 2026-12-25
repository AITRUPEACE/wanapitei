import * as T from 'three'
import {clamp,mix,shotTicks,type World} from './sim.ts'
import {river} from './places/river.ts'
import {dice} from './places/woods.ts'

// Real-time interludes. A cut to the playable set happens under the arrival fade.
import {riverCut,arrivalCamera} from './arrival.ts'
const ease=(t:number)=>.5-.5*Math.cos(Math.PI*clamp(t,0,1))

function skyDome(){
 const sky=new T.Group()
 const sphere=new T.Mesh(new T.SphereGeometry(72,28,22),
  new T.ShaderMaterial({
   side:T.BackSide,
   vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 dir;
    void main(){
     float y=normalize(dir).y;
     vec3 color=mix(vec3(.51,.31,.46),vec3(.12,.19,.37),smoothstep(-.04,.46,y));
     color=mix(color,vec3(.025,.062,.176),smoothstep(.29,.92,y));
     gl_FragColor=vec4(color,1.);
    }`
  }))
 const stars=new T.BufferGeometry()
 const random=dice(4210),xyz=[]
 for(let i=0;i<1230;i++){
  const v=new T.Vector3(random()*2-1,random(),-random()).normalize().multiplyScalar(58)
  xyz.push(v.x,v.y,v.z)
 }
 stars.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 const constellation=new T.Points(stars,new T.PointsMaterial({color:0xffecbc,size:.245,fog:false}))
 const moon=new T.Mesh(new T.SphereGeometry(2.18,26,18),new T.MeshBasicMaterial({color:0xffedbf,fog:false}))
 moon.position.set(10,23,-32)
 const halo=new T.Mesh(new T.SphereGeometry(2.76,24,14),
   new T.MeshBasicMaterial({color:0xffdd99,fog:false,transparent:true,opacity:.12,depthWrite:false}))
 halo.position.copy(moon.position)
 sky.add(sphere,constellation,moon,halo)
 // A single trail high above the tents.
 const trail=new T.Group()
 for(let i=0;i<27;i++){
  const radius=.139*(1-i/27)
  const bit=new T.Mesh(new T.OctahedronGeometry(radius),
    new T.MeshBasicMaterial({color:i===0?0xfff8ce:0xe9bd85,fog:false}))
  bit.position.set(-i*.145,i*.086,0)
  trail.add(bit)
 }
 sky.add(trail)
 return {sky,trail}
}

export function eveningView(scene:T.Scene,world:World,sun:T.DirectionalLight,hemi:T.HemisphereLight){
 const camera=new T.PerspectiveCamera(49,1,.06,110)
 const daySun=sun.color.clone(),daySky=hemi.color.clone(),dayGround=hemi.groundColor.clone()
 const gold=new T.Color(0xffac66),twilight=new T.Color(0x9992ce),soil=new T.Color(0xa56575)
 const {sky,trail}=skyDome()
 sky.visible=false
 scene.add(sky)
 let bank:ReturnType<typeof river>|undefined
 const riverSet=()=>bank??=river()
 const valleyMist=new T.FogExp2(0xf8eed1,.011)
 const nightFog=new T.FogExp2(0x1f294a,.024)

 function frame(aspect:number){
  const night=world.shot==='sleep',dawn=world.camp?.phase==='morning'
  const k=world.dusk
  sky.visible=night
  scene.fog=night?nightFog:dawn?valleyMist:null
  sun.color.copy(daySun).lerp(gold,k)
  hemi.color.copy(daySky).lerp(twilight,k)
  hemi.groundColor.copy(dayGround).lerp(soil,k)
  sun.intensity=mix(2.13,.80,k)
  hemi.intensity=mix(1.65,1.04,k)
  if(dawn){
   sun.color.setHex(0xffdc9f)
   hemi.color.setHex(0xd3f0ff)
   hemi.intensity=1.87
  }
  const intro=world.shot==='arrival'&&world.shotTick<riverCut
  if(!night&&!intro)return null
  camera.aspect=aspect
  camera.fov=2*Math.atan(Math.tan(Math.PI*49/360)*clamp(1.57/aspect,1,1.85))*180/Math.PI
  camera.updateProjectionMatrix()
  if(intro){
   camera.fov=69*Math.min(1.4,Math.max(1,1.46/aspect))
   camera.updateProjectionMatrix()
   arrivalCamera(camera,world.shotTick)
   return {scene,camera}
  }
  sun.color.setHex(0x8aa4ff);sun.intensity=.19
  hemi.color.setHex(0x7d93db);hemi.groundColor.setHex(0x745b99);hemi.intensity=.49
  const f=world.shotTick/shotTicks.sleep,lift=ease((f-.25)/.64)
  const arc=clamp((f-.65)/.27,0,1)
  trail.position.set(-19+arc*18,29-arc*10.68,-32)
  trail.scale.setScalar(Math.sin(arc*Math.PI))
  camera.position.set(-1.42-.26*f,2.28+.98*lift,4.58+f*.47)
  camera.lookAt(-1.76,1.72+lift*6.67,-4.26)
  return {scene,camera}
 }
 return {frame,riverSet}
}
