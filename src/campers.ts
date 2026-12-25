// Original stylised trail outfits. One welded, smoothly lit batch per animated part.
// Pivot heights match the equipment rig in people.ts, in metres.
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {Batch,v} from './art.ts'

const ink=0x291f27, peach=0xffb782, gold=0xffc35c, boot=0x583233
const palettes=[
 {coat:0xd33b27,cuff:0x8b2931,hair:0x3e2028,cap:0xf6a02d,fold:0xffbb43,scarf:0xffc145},
 {coat:0x107c8c,cuff:0x105060,hair:0x4b2725,cap:0x236478,fold:0x194554,scarf:0xe65a2f}
]
const sphere=new T.SphereGeometry(1,14,10), detail=new T.SphereGeometry(1,8,6)
const rim=new T.TorusGeometry(.111,.0125,5,20)
const cloth=new T.MeshLambertMaterial({vertexColors:true})
class Sculpt extends Batch {
 round(x:number,y:number,z:number,w:number,h:number,d:number,c:number,tilt=0,side=0){
  return this.put(Math.max(w,h,d)>.14?sphere:detail,x,y,z,w,h,d,c,side,0,tilt)
 }
 profile(points:number[][],color:number,depth=.9,z=0){
  const geo=new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),16)
  this.put(geo,0,0,z,1,1,depth,color);geo.dispose()
  return this
 }
 part(x=0,y=0,z=0){
  const m=this.mesh(cloth,false,false),raw=m.geometry
  raw.deleteAttribute('normal')
  m.geometry=mergeVertices(raw,.0001);raw.dispose()
  m.geometry.computeVertexNormals();m.position.set(x,y,z)
  return m
 }
}
export function limb(id:number,side:number){
 const p=palettes[id],s=new Sculpt()
 s.profile([[.079,-.31],[.102,-.255],[.115,-.10],[.102,0],[.067,.057],[0,.073]],p.coat,1.1)
 s.profile([[.071,-.353],[.099,-.329],[.102,-.27],[.093,-.25]],p.cuff)
 s.round(0,-.391,.014,.086,.093,.089,peach)
 s.round(-side*.066,-.378,.056,.039,.054,.042,peach)
 return s.part(side*.311,.964,0)
}
export function leg(id:number,side:number){
 const s=new Sculpt()
 s.round(0,-.121,0,.124,.219,.142,id?0x394558:0x405479)
 s.profile([[.11,-.415],[.125,-.308],[.114,-.281]],boot,1.07)
 s.profile([[.125,-.329],[.139,-.303],[.129,-.267]],0x905337,1.06)
 s.round(0,-.408,.052,.134,.099,.194,boot)
 s.round(0,-.46,.043,.139,.045,.204,ink)
 s.round(0,-.331,.14,.083,.018,.018,0xe7984e)
 return s.part(side*.136,.515,0)
}
export function head(id:number){
 const s=new Sculpt(),p=palettes[id],hair=p.hair
 // A wide cheek line, a smaller chin and a slight upward gaze at the shared camera.
 s.profile([[0,-.261],[.123,-.254],[.24,-.194],[.306,-.11],[.336,-.013],[.34,.10],[.293,.219],[.15,.29],[0,.308]],peach,.91,.014)
 s.round(0,.11,-.081,.365,.293,.312,hair)
 s.round(0,-.045,.322,.046,.038,.051,0xf79560)
 for(const k of [-1,1]){
  s.round(k*.328,-.029,0,.067,.092,.055,peach)
  s.round(k*.139,.015,.298,.046,.071,.027,ink,0,k*.42)
  s.round(k*.132,.039,.326,.014,.017,.013,0xfff2cf)
  s.round(k*.141,.116,.289,.071,.014,.018,hair,k*.13,k*.42)
  s.round(k*.215,-.076,.235,.057,.029,.017,0xf87a5a,0,k*.72)
  s.bar(v(0,-.144,.278),v(k*.056,-.123,.28),.012,0x8a3830,.009)
  if(id){
   s.put(rim,k*.142,.016,.332,1.036,.964,.98,ink,k*.208)
   s.bar(v(k*.255,.04,.297),v(k*.368,.05,-.005),.012,ink)
   s.round(k*.306,.069,-.017,.062,.168,.155,hair)
   s.round(k*.254,-.136,.159,.06,.106,.039,0x773d2f,-k*.31,k*.7)
   s.round(k*.183,-.21,.196,.104,.046,.046,0x67322a,k*.42,k*.34)
  }else{
   s.round(k*.306,-.107,-.126,.149,.438,.208,hair,k*.087)
   s.round(k*.361,-.262,-.055,.095,.265,.124,0x562831,k*.14)
   s.round(k*.316,.073,.147,.079,.159,.115,hair,k*.23)
   s.round(k*.192,.188,.215,.148,.071,.087,0x50232a,-k*.38)
   s.round(k*.344,-.118,.077,.037,.049,.037,gold)
  }
 }
 if(id){
  s.bar(v(-.037,.032,.361),v(.037,.032,.361),.011,ink)
  s.round(0,-.232,.17,.182,.057,.099,hair)
  s.round(-.117,.203,.269,.157,.068,.051,hair,.22)
 }else{
  s.round(0,-.098,-.243,.371,.49,.21,hair)
  s.round(-.072,.218,.258,.154,.063,.086,hair,.23)
 }
 const z=-.042
 s.profile([[.349,.262],[.349,.34],[.327,.404],[.273,.465],[.17,.511],[0,.526]],p.cap,1,z)
 s.profile([[.33,.205],[.371,.216],[.385,.262],[.381,.313],[.36,.34],[.344,.342]],p.fold,1,z)
 if(id)s.round(.166,.276,.307,.059,.044,.021,gold,0,.41)
 else s.round(-.023,.55,-.085,.127,.119,.127,0xffce64)
 return s.part(0,1.247,0)
}
export function jacket(id:number){
 const s=new Sculpt(),p=palettes[id]
 s.profile([[0,.481],[.242,.495],[.294,.559],[.282,.84],[.249,.942],[.181,1.007],[0,1.022]],p.coat,.72)
 s.profile([[.239,.488],[.292,.516],[.294,.593],[.281,.601]],p.cuff,.742)
 s.bar(v(0,.566,.218),v(0,.964,.172),.012,0xffcd74)
 for(const k of [-1,1]){
  s.round(k*.184,.827,.146,.034,.193,.035,0x633a2b,k*.065)
  s.round(k*.181,.792,.182,.041,.026,.016,0xe2a251)
  s.round(k*.124,.673,.182,.082,.045,.028,p.cuff)
 }
 s.round(0,.989,.022,.293,.094,.233,p.scarf)
 s.round(.107,.895,.213,.071,.132,.034,p.scarf,.27)
 s.round(0,.737,-.266,.244,.275,.153,id?0xb16834:0x608448)
 s.round(0,.819,-.361,.238,.119,.078,id?0xe0914b:0x88a254)
 s.round(0,.748,-.431,.041,.034,.016,gold)
 return s.part()
}
