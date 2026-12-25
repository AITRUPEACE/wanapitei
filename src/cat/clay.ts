// Soft low-poly modelling. Blobs of clay melt together and each one is pinned to a bone.
// The same blend that welds two blobs also shares a vertex between their bones.
import * as T from 'three'

export type Vec = readonly [number, number, number]
// A blob runs from `at` to `to`. `size` is its half extent and `taper` scales the far end.
export type Blob = {bone:number, at:Vec, to?:Vec, size:number|Vec, taper?:number}
// One hex colour, or a colour picked from the resting position of each vertex.
export type Tone = number | ((x:number, y:number, z:number)=>number)

const corners = [0,1,2,3,4,5,6,7].map(n=>[n&1, n>>1&1, n>>2] as const)
const edges = corners.flatMap((_,a)=>[1,2,4].filter(bit=>!(a&bit)).map(bit=>[a,a|bit] as const))
const mirror = (v:Vec):Vec=>[-v[0],v[1],v[2]]
export const flip = (blobs:Blob[], bones:(bone:number)=>number)=>blobs.map(b=>(
  {...b, bone:bones(b.bone), at:mirror(b.at), to:b.to&&mirror(b.to)}))

function field(blobs:Blob[], melt:number){
  const list = blobs.map(b=>{
    const s = typeof b.size==='number'?[b.size,b.size,b.size]:b.size
    const end = b.to??b.at, run = s.map((n,k)=>(end[k]-b.at[k])/n)
    return {at:b.at, s, run, length:run[0]**2+run[1]**2+run[2]**2, taper:(b.taper??1)-1}
  })
  const share = new Float64Array(list.length)
  // Signed distance to the melted surface. `share` keeps what every blob contributed, `out` points away.
  const at = (x:number, y:number, z:number, out?:number[])=>{
    let sum = 0
    if(out)out[0] = out[1] = out[2] = 0
    for(let i=0;i<list.length;i++){
      const {at,s,run,length,taper} = list[i]
      let a = (x-at[0])/s[0], b = (y-at[1])/s[1], c = (z-at[2])/s[2]
      const h = length?Math.max(0,Math.min(1,(a*run[0]+b*run[1]+c*run[2])/length)):0
      a -= run[0]*h; b -= run[1]*h; c -= run[2]*h
      const r = Math.sqrt(a*a+b*b+c*c)||1e-6, u = a/s[0], v = b/s[1], w = c/s[2]
      const steep = Math.sqrt(u*u+v*v+w*w)||1e-6
      const part = share[i] = Math.exp((1+taper*h-r)*r/steep/melt)
      sum += part
      if(!out)continue
      const lean = taper&&h>0&&h<1?-taper*r/length:0
      out[0] += (u+run[0]*lean/s[0])*part/steep
      out[1] += (v+run[1]*lean/s[1])*part/steep
      out[2] += (w+run[2]*lean/s[2])*part/steep
    }
    if(out){
      const l = Math.hypot(out[0],out[1],out[2])||1
      out[0] /= l; out[1] /= l; out[2] /= l
    }
    return -melt*Math.log(sum||1e-300)
  }
  // Slide a point onto the surface and leave its normal in `out`.
  const land = (p:number[], out:number[], turns=2, lift=0)=>{
    while(turns--){
      const d = at(p[0],p[1],p[2],out)-lift
      p[0] -= out[0]*d; p[1] -= out[1]*d; p[2] -= out[2]*d
    }
  }
  return {at,land,share}
}

// Painted lines sit on the surface they decorate.
export function settle(blobs:Blob[], melt:number, p:Vec, lift=0):Vec{
  const q = [...p]
  field(blobs,melt).land(q,[0,0,0],8,lift)
  return [q[0],q[1],q[2]]
}

const hue = new T.Color()
export class Clay {
  private pos:number[] = []; private nor:number[] = []; private col:number[] = []
  private bones:number[] = []; private weights:number[] = []; private faces:number[] = []

  private vertex(p:ArrayLike<number>, n:ArrayLike<number>, tone:number, skin:readonly (readonly [number,number])[]){
    hue.setHex(tone)
    this.pos.push(p[0],p[1],p[2]); this.nor.push(n[0],n[1],n[2]); this.col.push(hue.r,hue.g,hue.b)
    for(let i=0;i<4;i++){this.bones.push(skin[i]?.[0]??0); this.weights.push(skin[i]?.[1]??0)}
    return this.pos.length/3-1
  }

  // Naive surface nets. One vertex per crossed cell, settled onto the real surface.
  melt(blobs:Blob[], cell:number, soft:number, tone:Tone){
    const {at,land,share} = field(blobs,soft)
    const low = [1e9,1e9,1e9], high = [-1e9,-1e9,-1e9]
    for(const b of blobs)for(const p of [b.at,b.to??b.at])for(let k=0;k<3;k++){
      const r = (typeof b.size==='number'?b.size:b.size[k])*Math.max(1,b.taper??1)+soft*2+cell
      low[k] = Math.min(low[k],p[k]-r); high[k] = Math.max(high[k],p[k]+r)
    }
    const n = low.map((l,k)=>Math.ceil((high[k]-l)/cell)+1), stride = [1,n[0],n[0]*n[1]]
    const value = new Float32Array(n[0]*n[1]*n[2]), made = new Int32Array(value.length).fill(-1)
    for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let h=0;h<n[0];){
      // Away from the surface only the sign matters, so step over the empty stretch.
      const i = h+j*stride[1]+k*stride[2], d = at(low[0]+h*cell,low[1]+j*cell,low[2]+k*cell)
      const jump = Math.min(n[0]-h,Math.max(1,Math.floor(Math.abs(d)*.5/cell)))
      value.fill(d,i,i+jump); h += jump
    }

    const near = corners.map(c=>c[0]+c[1]*stride[1]+c[2]*stride[2]), v = new Float64Array(8)
    const owners = [...new Set(blobs.map(b=>b.bone))], p = [0,0,0], g = [0,0,0]
    for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let h=0;h<n[0]-1;h++){
      const i = h+j*stride[1]+k*stride[2]
      let inside = 0, count = 0
      for(let c=0;c<8;c++)if((v[c] = value[i+near[c]])<0)inside++
      if(!inside||inside===8)continue
      p[0] = p[1] = p[2] = 0
      for(const [a,b] of edges)if(v[a]<0!==v[b]<0){
        const t = v[a]/(v[a]-v[b])
        for(let q=0;q<3;q++)p[q] += corners[a][q]+(corners[b][q]-corners[a][q])*t
        count++
      }
      p[0] = low[0]+(h+p[0]/count)*cell; p[1] = low[1]+(j+p[1]/count)*cell; p[2] = low[2]+(k+p[2]/count)*cell
      land(p,g); at(p[0],p[1],p[2],g)
      const skin = owners.map(o=>[o,blobs.reduce((s,b,q)=>b.bone===o?s+share[q]:s,0)] as const).sort((a,b)=>b[1]-a[1]).slice(0,4)
      const total = skin.reduce((s,w)=>s+w[1],0)
      made[i] = this.vertex(p,g,typeof tone==='number'?tone:tone(p[0],p[1],p[2]),skin.map(w=>[w[0],w[1]/total] as const))
    }
    for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let h=1;h<n[0]-1;h++){
      const i = h+j*stride[1]+k*stride[2], inside = value[i]<0
      for(let a=0;a<3;a++){
        if(inside===value[i+stride[a]]<0)continue
        const u = stride[(a+1)%3], w = stride[(a+2)%3]
        const q = [made[i-u-w],made[i-w],made[i],made[i-u]]
        if(!inside)q.reverse()
        this.faces.push(q[0],q[1],q[2],q[0],q[2],q[3])
      }
    }
    return this
  }

  // A stock shape carried whole by one bone.
  rigid(shape:T.BufferGeometry, bone:number, tone:Tone){
    const p = shape.getAttribute('position'), n = shape.getAttribute('normal'), first = this.pos.length/3
    for(let i=0;i<p.count;i++){
      const at = [p.getX(i),p.getY(i),p.getZ(i)] as const
      this.vertex(at,[n.getX(i),n.getY(i),n.getZ(i)],typeof tone==='number'?tone:tone(...at),[[bone,1]])
    }
    for(let i=0;i<(shape.index?.count??p.count);i++)this.faces.push(first+(shape.index?.getX(i)??i))
    shape.dispose()
    return this
  }

  geometry(){
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.bones,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    g.setIndex(this.faces)
    return g
  }
}
