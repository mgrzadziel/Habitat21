import { Vector3, Matrix4, Euler, Quaternion, Box3, BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, TubeGeometry, CatmullRomCurve3, TorusGeometry, SphereGeometry, LatheGeometry, Vector2 } from 'three'
import {LIQUID} from './materials.js'
export const PI=Math.PI, H=PI/2, TAU=2*PI
export const V=(...p)=>new Vector3(...p)
export const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
export const STRIDE=20, WIDTH=2048
// Each large plane gets an independent bilinearly filtered irradiance patch.
// Tiny pieces and curved surfaces look up the same light field per vertex.
class IrradianceAtlas {
  constructor(offline) {
    this.offline=offline
    this.rows=new Map()
    this.h=0
    this.n=0
    this.samples=offline?new Float32Array(WIDTH*256*6):null
  }
  slot(w,h) {
    let row=this.rows.get(h)
    if(!row||row.x+w>WIDTH) {
      row={x:0,y:this.h}
      this.h+=h
      this.rows.set(h,row)
      if(this.offline&&this.h*WIDTH*6>this.samples.length) {
        const f=new Float32Array(Math.max(this.h*WIDTH*6,this.samples.length*2))
        f.set(this.samples)
        this.samples=f
      }
    }
    const start=row.x+row.y*WIDTH
    row.x+=w
    this.n+=w*h
    return start
  }
  point(p,n) {
    const addr=this.slot(1,1)
    if(this.offline) this.set(addr,p,n)
    return addr
  }
  set(addr,p,n) {
    p.toArray(this.samples,addr*6)
    n.toArray(this.samples,addr*6+3)
  }
  plane(origin,du,dv,n,step) {
    const w=1+Math.ceil(du.length()/step-1e-5),h=1+Math.ceil(dv.length()/step-1e-5)
    if(w*h<=5) return null
    if(h>w){
      const rev=this.plane(origin,dv,du,n,step)
      return [rev[0],rev[3],rev[2],rev[1]]
    }
    const a=this.slot(w,h)
    if(this.offline) {
      const o=V(), u=du.clone().normalize(), v=dv.clone().normalize()
      const epsX=Math.min(.0008,du.length()*.12),epsY=Math.min(.0008,dv.length()*.12)
      for(let j=0;j<h;j++) for(let i=0;i<w;i++){
        const s=i/(w-1),t=j/(h-1)
        o.copy(origin).addScaledVector(du,s).addScaledVector(dv,t)
         .addScaledVector(u,epsX*(1-2*s)).addScaledVector(v,epsY*(1-2*t))
        this.set(a+j*WIDTH+i,o,n)
      }
    }
    return [a,a+w-1,a+(h-1)*WIDTH+w-1,a+(h-1)*WIDTH]
  }
}

class Batch {
  constructor(name,flags) {
    this.name=name
    this.flags=flags
    this.vertices=new Float32Array(STRIDE*512)
    this.indices=new Uint32Array(1024)
    this.n=0
    this.count=0
  }
  vertex(p,n,m,seed,art,s,t,addr,flat,dx,dy) {
    if((this.n+1)*STRIDE>this.vertices.length) {
      const temp=new Float32Array(this.vertices.length*2)
      temp.set(this.vertices)
      this.vertices=temp
    }
    const buf=this.vertices,i=this.n*STRIDE
    p.toArray(buf,i)
    n.toArray(buf,i+3)
    buf[i+6]=m[0];buf[i+7]=m[1];buf[i+8]=m[2];buf[i+9]=m[3]
    buf[i+10]=m[4];buf[i+11]=m[5];buf[i+12]=m[6];buf[i+13]=seed
    buf[i+14]=art?art[0]+s*art[2]:-1
    buf[i+15]=art?art[1]+t*art[3]:-1
    buf[i+16]=((addr%WIDTH)+.5)*(flat?1:-1);buf[i+17]=.5+Math.floor(addr/WIDTH)
    buf[i+18]=dx;buf[i+19]=dy
    return this.n++
  }
  tri(a,b,c) {
    if(this.count+3>this.indices.length) {
      const temp=new Uint32Array(this.indices.length*2)
      temp.set(this.indices)
      this.indices=temp
    }
    this.indices[this.count++]=a
    this.indices[this.count++]=b
    this.indices[this.count++]=c
  }
  quad(a,b,c,d) {this.tri(a,b,c);this.tri(c,d,a)}
  finish() {
    this.vertices=this.vertices.slice(0,this.n*STRIDE)
    this.indices=this.indices.slice(0,this.count)
  }
  geometry() {
    const mesh=new BufferGeometry(),data=new InterleavedBuffer(this.vertices,STRIDE)
    for (const [key,size,offset] of [
      ['position',3,0],['normal',3,3],['pigment',4,6],['surface',4,10],
      ['uv',2,14],['lightUV',2,16],['extent',2,18]
    ]) mesh.setAttribute(key,new InterleavedBufferAttribute(data,size,offset))
    mesh.setIndex(new BufferAttribute(this.n<65535?new Uint16Array(this.indices):this.indices,1))
    mesh.computeBoundingSphere()
    return mesh
  }
}
const AX=[V(1,0,0),V(0,1,0),V(0,0,1)]
const corners=[[0,0],[1,0],[1,1],[0,1]]
const faces=[
  [0,1,2,-1,1,1],[0,-1,2,1,1,1],[1,1,0,1,2,-1],[1,-1,0,1,2,1],
  [2,1,0,1,1,1],[2,-1,0,-1,1,1]
]
const origin=V(),one=V(1,1,1),yAxis=V(0,1,0)
const local=(x,y,z,rot)=>new Matrix4().compose(V(x,y,z),rot instanceof Quaternion?rot:new Quaternion().setFromEuler(new Euler(...rot)),one)

export class Forge {
  constructor({offline=false}={}) {
    this.stack=new Matrix4()
    this.atlas=new IrradianceAtlas(offline)
    this.parts=[]
    this.current=null
    this.lights=[]
    this.bubbles=[]
    this.obstacles=[]
    this.signs=new Map()
    this.signRows=new Uint16Array(32)
    this.actions=[]
    this.rnd=412
    this.seed=0
    this.segments=new Map()
    this.count=0
  }
  random(a=0,b=1) {
    let r=this.rnd=(Math.imul(this.rnd,1664525)+1013904223)>>>0
    return a+(b-a)*r/4294967296
  }
  pick(items){return items[Math.floor(this.random(0,items.length))]}
  section(name,fn,flags={}) {
    const old=this.current
    const next=new Batch(name,flags)
    this.current=next
    fn()
    if(next.count>0){next.finish();this.parts.push(next)}
    this.current=old
  }
  // All refracting surfaces of a module share a draw call. They do not
  // occlude the light bake or generate duplicate BVH triangles.
  optical(fn) {
    const old=this.current
    this.current=this.optics??=new Batch('Szkło laboratoryjne',{glass:true,vessel:true})
    fn()
    this.current=old
  }
  finishOptics() {
    if(!this.optics)return
    this.optics.finish()
    this.parts.push(this.optics)
    this.optics=null
  }
  bubbleColumn(y0,y1,radius,count,color) {
    this.bubbles.push({bottom:this.pos(0,y0,0),top:this.pos(0,y1,0),radius,count,color:color.slice(0,3)})
  }
  at(x,y,z,rotation,fn) {
    const prev=this.stack
    if(!fn){fn=rotation;rotation=[0,0,0]}
    this.stack=prev.clone().multiply(local(x,y,z,rotation))
    fn()
    this.stack=prev
  }
  pos(x=0,y=0,z=0){return V(x,y,z).applyMatrix4(this.stack)}
  dir(x,y,z){return V(x,y,z).transformDirection(this.stack)}
  light(x,y,z,color,energy,radius=.05,group=0,beam=null) {
    // Optional cone angles in radians. A focused lamp shines along local +Z.
    const cone=beam?[...this.dir(0,0,1).toArray(),Math.cos(beam[0]),Math.cos(beam[1])]:[0,0,0,-1,-1]
    this.lights.push([...this.pos(x,y,z).toArray(), ...color.map(v=>v*energy),radius,group,...cone])
  }
  block(x,z,w,d) {
    const rect=new Box3()
    for(const i of [-1,1]) for(const j of [-1,1])rect.expandByPoint(this.pos(x+w*.5*i,0,z+d*.5*j))
    this.obstacles.push([rect.min.x,rect.min.z,rect.max.x,rect.max.z])
  }
  post(x,z,radius) {
    const p=this.pos(x,0,z)
    this.obstacles.push([p.x,p.z,p.x,p.z,radius])
  }
  sign(text,style='ink',aspect=4){
    aspect=Math.round(aspect*10)*.1
    const key=[text,style,aspect].join('|')
    if(!this.signs.has(key)){
      // First-fit 64 px strips. Reserve detail for long instrument labels
      // without charging every two-digit latch an entire column. Quantize
      // the widths identically in the offline exporter and browser.
      const ideal=Math.max(14*aspect,Math.min(56*aspect,21*text.length+54))
      const width=Math.max(112,Math.min(512,Math.ceil(ideal/16)*16))
      const row=this.signRows.findIndex(end=>end+width<=4096)
      if(row<0)throw Error('Label atlas full')
      const x=this.signRows[row],y=2048+row*64
      this.signRows[row]+=width
      this.signs.set(key,{text,style,aspect,x,y,width,region:[(x+2)/4096,(y+62)/4096,(width-4)/4096,-60/4096]})
    }
    return this.signs.get(key).region
  }
  // Coordinates use metres and local +Z is the front of a panel.
  box(m,x,y,z,w,h,d,r=0,front=null,options={}) {
    if(w<=0||h<=0||d<=0)throw Error('Invalid box '+[w,h,d])
    const center=this.pos(x,y,z),axes=AX.map(a=>a.clone().transformDirection(this.stack))
    const b=this.current,seed=(++this.count*.381966)%1
    const half=[w/2,h/2,d/2]
    r=Math.min(r,Math.min(...half)*.98)
    const inner=half.map(v=>v-r)
    const rim=r>0?Array.from({length:8},()=>[]):null
    // Address sign selects vertex sampling (negative) or fragment sampling.
    for(let i=0;i<6;i++) {
      if(options.only!==undefined && i!==options.only)continue
      const [axis,s,u,us,v,vs]=faces[i]
      const n=axes[axis].clone().multiplyScalar(s)
      const du=axes[u].clone().multiplyScalar(us*inner[u]*2)
      const dv=axes[v].clone().multiplyScalar(vs*inner[v]*2)
      const pt=center.clone().addScaledVector(n,half[axis]).addScaledVector(du,-.5).addScaledVector(dv,-.5)
      const art=i===4?front:options[i]
      const patch=this.atlas.plane(pt,du,dv,n,options.step||.033)
      const j=b.n,verts=[]
      for(let k=0;k<4;k++){
        const [U,Vv]=corners[k]
        const p=pt.clone().addScaledVector(du,U).addScaledVector(dv,Vv)
        const addr=patch?patch[k]:this.atlas.point(p,n)
        const id=b.vertex(p,n,m,seed,art,U,Vv,addr,!!patch,(2*U-1),(2*Vv-1))
        if(!art){
          b.vertices[id*STRIDE+14]=-inner[u]
          b.vertices[id*STRIDE+15]=-inner[v]
        }
        if(rim)verts.push({p,n,addr,id,U,Vv})
      }
      b.quad(j,j+1,j+2,j+3)
      if(rim){
        for(const {p,n,addr,id,U,Vv} of verts){
          const corner=(s>0?1<<axis:0)|(us*(2*U-1)>0?1<<u:0)|(vs*(2*Vv-1)>0?1<<v:0)
          rim[corner][axis]=patch||art?b.vertex(p,n,m,seed,null,0,0,addr,false,0,0):id
        }
      }
    }
    if(!rim)return
    for(let c=0;c<8;c++) {
      const [X,Y,Z]=rim[c]
      const neg=!!(c&1)^!!(c&2)^!!(c&4)
      if(neg)b.tri(X,Y,Z)
      else b.tri(X,Z,Y)
      for(let a=0;a<3;a++) if(!(c&(1<<a))) {
        const u=(a+1)%3,v=(a+2)%3,near=rim[c],far=rim[c|(1<<a)]
        if(neg)b.quad(near[u],far[u],far[v],near[v])
        else b.quad(near[v],far[v],far[u],near[u])
      }
    }
  }
  plate(m,x,y,z,w,h,art,step=.04) {
    this.box(m,x,y,z-.0005,w,h,.001,0,art,{only:4,step})
  }
  text(m,x,y,z,w,h,label,style='ink') {
    this.plate(m,x,y,z,w,h,this.sign(label,style,w/h))
  }
  // Retain only the indexed data. No Object3D per switch or screw.
  mesh(m,geo,x=0,y=0,z=0,art=null,scale=[1,1,1]) {
    const {position,normal,uv}=geo.attributes,idx=geo.index?.array
    const b=this.current,base=b.n,seed=(++this.count*.381966)%1
    const p=V(),n=V(),s=V(...scale)
    if(m[5]===LIQUID)geo.computeBoundingBox()
    const fill=m[5]===LIQUID?geo.boundingBox:null
    for(let i=0;i<position.count;i++) {
      p.fromBufferAttribute(position,i).multiply(s)
      p.x+=x;p.y+=y;p.z+=z;p.applyMatrix4(this.stack)
      n.fromBufferAttribute(normal,i).divide(s).transformDirection(this.stack)
      const height=fill?(position.getY(i)-fill.min.y)/Math.max(.0001,fill.max.y-fill.min.y):0
      b.vertex(p,n,m,seed,art,uv?.getX(i)??0,uv?.getY(i)??0,b.flags.vessel?0:this.atlas.point(p,n),false,fill?uv.getX(i):0,height)
    }
    if(idx) for(let j=0;j<idx.length;j+=3)b.tri(base+idx[j],base+idx[j+1],base+idx[j+2])
    else for(let j=0;j<position.count;j+=3)b.tri(base+j,base+j+1,base+j+2)
  }
  // Grid: get(i,j) -> [local position, local normal]. Used for bent sheets.
  grid(m,cols,rows,get,art=null,reverse=false) {
    const b=this.current,seed=(++this.count*.381966)%1
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [p,n]=get(i/cols,j/rows,i,j)
      p.applyMatrix4(this.stack)
      n.transformDirection(this.stack)
      const a=b.vertex(p,n,m,seed,art,i/cols,j/rows,b.flags.vessel?0:this.atlas.point(p,n),false,i/cols,j/rows)
      if(i*j!==0){
        if(reverse)b.quad(a,a-cols-1,a-cols-2,a-1)
        else b.quad(a,a-1,a-cols-2,a-cols-1)
      }
    }
  }
  cyl(m,x,y,z,r,h,axis='y',sides=16,rt=r,open=false) {
    const b=this.current,seed=(++this.count*.381966)%1
    const A=this.dir(...(axis==='y'?[0,1,0]:axis==='z'?[0,0,1]:[1,0,0]))
    const B=this.dir(...(axis==='y'?[0,0,1]:axis==='z'?[1,0,0]:[0,1,0]))
    const C=A.clone().cross(B)
    const radials=range(sides,i=>B.clone().multiplyScalar(Math.cos(i*TAU/sides)).addScaledVector(C,Math.sin(i*TAU/sides)))
    const origin=this.pos(x,y,z), len=Math.max(1,Math.ceil(h/.128-1e-6))
    const emit=(p,n)=>b.vertex(p,n,m,seed,null,0,0,b.flags.vessel?0:this.atlas.point(p,n),false,0,0)
    for(let i=0;i<=len;i++) {
      const base=b.n,t=i/len,center=origin.clone().addScaledVector(A,h*(t-.5))
      for(let j=0;j<sides;j++){
        const D=radials[j]
        emit(center.clone().addScaledVector(D,r+(rt-r)*t),rt===r?D:D.clone().addScaledVector(A,(r-rt)/h).normalize())
        const a=base+j,k=base+(j+1)%sides
        if(i>0)b.quad(a-sides,k-sides,k,a)
      }
    }
    if(open)return
    for(let k=0;k<2;k++){
      const N=A.clone().multiplyScalar(k?1:-1)
      const p=origin.clone().addScaledVector(N,.5*h)
      const a=emit(p,N)
      for(let i=0;i<sides;i++){
        const j=emit(p.clone().addScaledVector(radials[i],k?rt:r),N)
        const next=a+1+(i+1)%sides
        if(k)b.tri(a,j,next);else b.tri(a,next,j)
      }
    }
  }
  ball(m,x,y,z,rx,ry=rx,rz=rx,sides=12,rings=8) {
    const key='sphere'+sides+','+rings
    if(!this.segments.has(key))this.segments.set(key,new SphereGeometry(1,sides,rings))
    this.mesh(m,this.segments.get(key),x,y,z,null,[rx,ry,rz])
  }
  rod(m,A,B,r,sides=8,rt=r) {
    const delta=V(...B).sub(V(...A)),C=V(...A).addScaledVector(delta,.5)
    const L=delta.length(),rot=new Quaternion().setFromUnitVectors(yAxis,delta.normalize())
    this.at(C.x,C.y,C.z,rot,()=>this.cyl(m,0,0,0,r,L,'y',sides,rt))
  }
  torus(m,x,y,z,r,tube,axis='z',sides=48,n=8,arc=TAU) {
    const g=new TorusGeometry(r,tube,n,sides,arc)
    if(axis==='x')g.rotateY(H)
    if(axis==='y')g.rotateX(-H)
    this.mesh(m,g,x,y,z)
  }
  revolve(m,x,y,z,profile,sides=40,axis='y',arc=TAU) {
    const g=new LatheGeometry(profile.map(p=>new Vector2(...p)),sides,0,arc)
    if(axis==='x')g.rotateZ(-H)
    if(axis==='z')g.rotateX(H)
    this.mesh(m,g,x,y,z)
  }
  tube(m,points,r,n=points.length*3,sides=7,closed=false) {
    const curve=new CatmullRomCurve3(points.map(p=>V(...p)),closed)
    const geom=new TubeGeometry(curve,n,r,sides,closed)
    this.mesh(m,geom)
  }
}
