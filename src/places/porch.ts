import * as T from 'three'
import {Batch,v,solid,flat} from '../art.ts'
import {dice,twoSided,greens} from './woods.ts'

const brass=0xe5a347,iron=0x293034,ceramic=0xffeabb,leaf=0x659441
const colors=[0xe94731,0xffba19,0xf6eacd,0xeb7045]

export function flowers(b:Batch,x:number,y:number,z:number,s:number,k:number){
 b.cyl(x,y+.15*s,z,.206*s,.156*s,.3*s,0xad5534,12)
 b.cyl(x,y+.27*s,z,.228*s,.228*s,.07*s,0xd17449,12)
 b.cyl(x,y+.306*s,z,.19*s,.19*s,.02*s,0x432727,12)
 for(let i=0;i<9;i++){
  const a=i*2.4+k,u=x+Math.sin(a)*.20*s,w=z+Math.cos(a)*.2*s,h=y+(.45+.13*Math.sin(a*7))*s
  b.bar(v(x,y+.28*s,z),v(u,h,w),.012*s,0x3f6331)
  b.oval(u,h-.035*s,w,.092*s,.044*s,.163*s,i%2?0x507b34:leaf,a,-.4)
  if(i%3!==1){
   b.oval(u,h+.055*s,w,.095*s,.066*s,.097*s,colors[(i+k)%4],a)
   b.oval(u,h+.105*s,w,.046*s,.025*s,.046*s,0xffcd48)
  }
 }
}

export function lantern(b:Batch,glow:Batch,x:number,y:number,z:number,s:number){
 const point=(h:number,dx=0)=>v(x+dx*s,y+h*s,z)
 b.cyl(x,y+.048*s,z,.117*s,.135*s,.096*s,0xa73b23,10)
 b.cyl(x,y+.102*s,z,.112*s,.139*s,.044*s,iron,10)
 glow.cyl(x,y+.24*s,z,.093*s,.114*s,.234*s,0xffda78,10)
 for(const i of [-1,1]){
  b.bar(point(.1,.111*i),point(.39,.11*i),.017*s,iron)
  b.bar(point(.39,.11*i),point(.55,.071*i),.01*s,iron)
 }
 b.bar(point(.55,-.071),point(.55,.071),.013*s,iron)
 b.cyl(x,y+.375*s,z,.063*s,.159*s,.092*s,iron,10)
 b.cyl(x,y+.431*s,z,.068*s,.072*s,.063*s,0xa73b23,9)
}

// The little flamingo sign from the pine. Drawn once into an offline texture.
function paradise(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=384
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#ffedbf';ctx.fillRect(0,0,384,384)
 ctx.fillStyle='#208797';ctx.fillRect(0,248,384,140)
 ctx.fillStyle='#58b8bb';ctx.fillRect(0,256,384,32)
 ctx.lineWidth=6;ctx.strokeStyle='#b97843'
 ctx.beginPath();ctx.arc(192,192,183,0,Math.PI*2);ctx.stroke()
 ctx.textAlign='center';ctx.font='bold 49px sans-serif'
 const hues=['#dc443c','#d18912','#377461','#2b8291','#cc474e','#ad6b18']
 for(let i=0;i<6;i++){
  const a=(i-2.5)*.22
  ctx.save();ctx.translate(192,226);ctx.rotate(a);ctx.fillStyle=hues[i]
  ctx.fillText('SUMMER'[i],0,-121);ctx.restore()
 }
 ctx.font='bold italic 52px Georgia, serif';ctx.fillStyle='#293f47';ctx.fillText('paradise',192,162)
 const oval=(x:number,y:number,rx:number,ry:number,c:string)=>{
  ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()
 }
 oval(194,293,102,39,'#d8465c');oval(190,278,102,39,'#f4677d');oval(182,275,61,19,'#286e80')
 ctx.strokeStyle='#f4677d';ctx.lineWidth=24;ctx.beginPath()
 ctx.moveTo(256,265);ctx.bezierCurveTo(313,220,217,226,257,192);ctx.stroke()
 oval(258,195,26,20,'#f4677d');oval(282,200,14,8,'#202735');oval(265,189,4,5,'#202735')
 oval(106,210,27,27,'#ffbe34')
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.CircleGeometry(.47,40),new T.MeshBasicMaterial({map}))
 sign.rotation.y=.22;sign.position.set(-3.735,1.725,3.74)
 return sign
}

function table(b:Batch,lit:Batch){
 const x=2.02,z=2.48
 // Blue tablecloth draped over the little folding table.
 for(const d of [-1,1])for(const k of [-1,1]){
  b.bar(v(x+.39*k,.18,z+.3*d),v(x-.36*k,.919,z+.3*d),.025,iron)
 }
 b.cyl(x,.92,z,.619,.703,.293,0x205672,18)
 b.cyl(x,1.069,z,.617,.62,.031,0x2e7288,18)
 b.cyl(x,.791,z,.704,.71,.022,0x7ab5b0,18)
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  b.bar(v(x+.62*Math.cos(a),1.061,z+.62*Math.sin(a)),v(x+.696*Math.cos(a),.78,z+.696*Math.sin(a)),.011,0x23586d,.035)
 }
 lantern(b,lit,x-.216,1.086,z-.079,.985)
 b.cyl(x+.19,1.316,z-.168,.083,.085,.45,0x9c3a2c,12)
 b.cyl(x+.19,1.557,z-.168,.086,.089,.079,0xe7d7b4,12)
 b.cyl(x+.156,1.108,z+.216,.219,.155,.048,ceramic,14)
 for(let i=0;i<4;i++)b.oval(x+.075+(i%2)*.139,1.158,z+.156+.13*(i>>1),.085,.065,.082,i%2?0xdd4d2e:0xb4b134)
 // Latches and the big flip-up handle on the blue icebox.
 b.box(1.88,.397,3.48,.819,.439,.47,0x1c6686)
 b.box(1.88,.634,3.48,.874,.103,.52,0xfaecca)
 for(const d of [-1,1]){
  b.box(1.88+.3*d,.564,3.742,.086,.14,.029,iron)
  b.bar(v(1.88+.433*d,.43,3.46),v(1.88+.433*d,.76,3.37),.019,ceramic)
 }
 b.box(1.88,.76,3.37,.897,.046,.047,ceramic)
 b.box(1.88,.422,3.72,.21,.083,.02,0x64a3a2)
}

function kettleGrill(b:Batch){
 const x=5.532,z=2.145
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3
  const pt=(r:number,h:number)=>v(x+Math.sin(a)*r,h,z+Math.cos(a)*r)
  b.bar(pt(.37,.04),pt(.184,.769),.03,0xaba089)
  b.oval(pt(.37,0).x,.083,pt(.37,0).z,.091,.093,.091,iron)
 }
 b.cyl(x,.64,z,.191,.167,.053,iron,16)
 b.cyl(x,.746,z,.391,.189,.189,0x8a2822,16)
 b.cyl(x,.896,z,.453,.391,.143,0xb53c2b,16)
 b.cyl(x,.988,z,.458,.459,.049,iron,16)
 for(let i=-5;i<=5;i++){
  const len=Math.sqrt(.1936-.0064*i*i)
  b.bar(v(x-len,1.019,z+i*.08),v(x+len,1.019,z+i*.08),.012,0x958978)
 }
 b.cyl(x,1.276,z-.466,.441,.427,.064,iron,16,0,1.26)
 b.cyl(x,1.313,z-.602,.439,.212,.181,0x8d2e21,16,0,1.26)
 b.cyl(x,1.265,z-.423,.394,.394,.041,0x4b4541,16,0,1.26)
 for(let i=0;i<5;i++){
  const a=i*Math.PI*.4
  b.oval(x+.093*Math.sin(a),1.197+.084*Math.cos(a),z-.368-.029*Math.cos(a),.025,.027,.024,iron)
 }
 b.box(x,1.708,z-.68,.309,.054,.065,iron)
 b.box(x-.515,.85,z,.247,.054,.398,0x6f4531)
}

export function porch(){
 const root=new T.Group(),b=new Batch(),lit=new Batch(),moss=new Batch(),rng=dice(2412)
 table(b,lit);kettleGrill(b)
 flowers(b,2.859,.189,3.7,1.18,0)
 flowers(b,-2.911,.184,3.62,.984,1)
 flowers(b,-2.946,.182,2.921,.786,2)
 // Boot mat at the step, rubber boots and a pair of walking shoes.
 b.box(.383,.194,3.993,1.26,.038,.7,0x48342b)
 for(let i=-5;i<=5;i++)b.box(.383+i*.1,.216,3.993,.05,.009,.581,0x8f6841)
 for(const i of [-1,1]){
  const x=1.221+.115*i
  b.oval(x,.262,2.09,.101,.103,.207,0xbb7a24,-.24)
  b.cyl(x,.383,1.987,.097,.089,.31,0xc88823,8)
  b.cyl(x,.551,1.987,.101,.101,.038,0x473327,8)
  b.oval(-2.197+.1*i,.279,3.319,.099,.084,.163,0xe9d9ac,.29)
  b.oval(-2.21+.1*i,.318,3.262,.071,.059,.086,0x40556a,.29)
 }
 // Tank ribs and bands, curled safety chain, a few turns of rope.
 for(let i=0;i<7;i++)b.box(4.14,.554+.093*i,-.062,.587,.024,.904,0xc3bd9f)
 for(let i=0;i<=22;i++){
  const h=i/22
  b.oval(4.526+.482*h,.388-.211*Math.sin(h*Math.PI),.266*(1-h),.033,.031,.017,0x4c4842,i%2?1.57:0)
 }
 for(let i=0;i<4;i++)b.cyl(3.397,.039+i*.047,2.18,.246,.243,.046,0xbf9255,14)
 b.cyl(3.397,.208,2.18,.158,.158,.01,0x704832,14)
 // Fly rods and red corks lean against the deck on the hammock side.
 for(let i=0;i<2;i++){
  const start=v(-3.49+i*.16,.018,2.446),end=v(-3.381+.262*i,2.43+i*.34,1.538)
  b.bar(start,end,.018,iron,.008)
  b.bar(start,start.clone().lerp(end,.181),.036,0xc18039)
  b.oval(start.x+.043,.365,2.335,.032,.083,.079,brass)
  b.bar(end,v(start.x,1.37,2.31),.004,ceramic)
  b.oval(start.x,1.34,2.31,.042,.067,.045,0xe84534)
 }
 // Woodpile behind the hammock, stacked between two worn stakes.
 for(const sign of [-1,1])b.box(-4.83+sign*.752,.53,.84,.106,1.083,.119,0x744628)
 for(let j=0;j<4;j++)for(let i=0;i<5-j%2;i++){
  const x=-5.37+i*.27+.134*(j%2),y=.14+.219*j,z=1.37+rng()*.13
  b.bar(v(x,y,.57),v(x,y,z),.132,0x563625,.128,8)
  b.bar(v(x,y,z),v(x,y,z+.01),.106,0xd1a064,.106,8)
  b.bar(v(x,y,z+.011),v(x,y,z+.014),.055,0xa7754a,.054,8)
 }
 // Old metal lunch pail under the window and a canvas tote.
 b.cyl(2.919,.408,1.904,.229,.192,.444,0x40645f,12)
 b.cyl(2.919,.633,1.904,.234,.244,.09,ceramic,12)
 b.box(2.919,.695,1.904,.193,.049,.034,iron)
 b.box(-1.287,.333,1.644,.593,.297,.469,0x915036)
 b.box(-1.287,.481,1.644,.612,.048,.488,0x673a31)
 for(const k of [-1,1])b.box(-1.287+.176*k,.421,1.902,.046,.084,.018,brass)
 // The string stops above the arm, leaving the camper steps clear.
 let last=v(-7.59,2.97,3.73)
 for(let i=1;i<=29;i++){
  const q=i/29
  const pos=v(-7.59+4.37*q,2.97-.4*q-.52*Math.sin(q*Math.PI),3.73+.113*q)
  b.bar(last,pos,.012,0x3a3d35)
  if(i%2===0){
   b.cyl(pos.x,pos.y-.051,pos.z,.023,.03,.087,iron)
   lit.oval(pos.x,pos.y-.135,pos.z,.051,.076,.05,[0xffda68,0xffad69,0xffe9a2,0xa2ede6][(i/2)%4])
  }
  last=pos
 }
 for(let i=0;i<23;i++){
  const a=i*.72
  lit.oval(-3.81+.265*Math.cos(a),.711+i*.137,3.4+.265*Math.sin(a),.024,.035,.027,i%2?0x9ceaff:0xffe39a)
 }
 if(typeof document!=='undefined')root.add(paradise())
 // Low blueberry shrubs and ferns at the treeline leave the footpaths open.
 for(let i=0;i<195;i++){
  const x=rng()*18-9,z=rng()*10.28-4.11
  if(z>-.46&&x>-4.13&&x<5.52||z>2.15&&x>-7.9&&x< -3.67)continue
  const h=.153+rng()*.41
  greens(moss,x,.021,z,h*.97)
  moss.oval(x,.012,z,.53,.013,.36,[0x8a963d,0x767838,0x718334][i%3],i)
  if(i%2===0){
   moss.oval(x,h*.39,z,h*1.15,h*.61,h*.9,[0x5f8c3d,0x648431,0x789738][i%3])
   for(let j=0;j<7;j++)moss.oval(x+h*(rng()-.5),h*(.76+rng()*.41),z+h*(rng()-.5),h*.312,h*.21,h*.34,[0x759f44,0x789c3a,0x92ae47][j%3],j)
  }
 }
 for(const [x,z] of [[-3.79,3.972],[-3.52,4.079],[-7.982,4.33],[5.47,1.7],[5.36,3.3],[3.42,3.9],[-3.578,1.693]]){
  for(let i=0;i<12;i++){
   const a=i*2.39,pt=(q:number)=>v(x+Math.cos(a)*q*.61,.038+.486*Math.sin(2.55*q),z+Math.sin(a)*q*.61)
   const h=.76+rng()*.34
   for(let j=0;j<5;j++){
    const p=pt(h*(.2+j*.147))
    moss.oval(p.x,p.y,p.z,.086-j*.007,.041,.161-j*.009,0x67a139+i%3*0x091001,Math.PI/2-a,(j-2)*.322)
   }
  }
 }
 // The soft edges ground small props even with shadows turned off on a TV.
 const spots=[
  [-1.97,2.69,.223,.68,.52],[-.48,2.69,.223,.68,.51],[-1.23,3.08,.233,.32,.25],
  [2.02,2.48,.186,.922,.74],[1.88,3.48,.186,.777,.46],[2.83,3.58,.186,.568,.458],
  [5.53,2.15,.02,.981,.734],[-3.76,3.68,.027,.917,.74],[-6,3.58,.023,2.3,.72],
  [.12,1,.018,5.94,2.6],[0,3.87,.018,4.38,.767],[3.94,1.37,.026,.78,.5]]
 const shade=new T.InstancedMesh(new T.PlaneGeometry(2,2),
  new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},
   vertexShader:'varying vec2 coord;void main(){coord=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 coord;void main(){gl_FragColor=vec4(.08,.045,.025,.47*pow(max(0.,1.-dot(coord,coord)),2.));}'}),spots.length)
 const dummy=new T.Object3D()
 dummy.rotation.x=-Math.PI/2
 spots.forEach(([x,z,y,rx,rz],i)=>{
  dummy.position.set(x,y,z);dummy.scale.set(rx,rz,1);dummy.updateMatrix()
  shade.setMatrixAt(i,dummy.matrix)
 })
 root.add(b.mesh(),lit.mesh(flat,false),moss.mesh(twoSided,false),shade)
 return root
}
