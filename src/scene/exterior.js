import {Vector3,CatmullRomCurve3,BufferGeometry,Float32BufferAttribute} from 'three'

// Y is up. The habitat is suspended just above the understory on the edge
// of a ravine. Clearings lie along the three principal window sight lines.
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const {PI,sin,cos,pow}=Math,TAU=PI*2
const up=v(0,1,0)
const radial=a=>v(cos(a),0,sin(a))
const clip=(x,l,h)=>Math.max(l,Math.min(x,h))
const ground=(x,z)=>-2.41+.38*sin(.85*x-.48*z)+.27*cos(x*.62+z*.74)+.186*sin(2.42*x+z*2.35)
  -.23*Math.max(0,-z-12.1)**2

class Growth {
  constructor(seed){
    this.state=seed
    this.groups=[]
    this.leaves=0
  }
  random(a=0,b=1){
    this.state=(Math.imul(this.state,1664525)+1013904223)>>>0
    return a+(b-a)*this.state/4294967296
  }
  batch(name,fn){
    this.p=[];this.n=[];this.s=[];this.w=[];this.idx=[]
    fn()
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new Float32BufferAttribute(this.n,3))
    g.setAttribute('uv',new Float32BufferAttribute(this.s,2))
    g.setAttribute('growth',new Float32BufferAttribute(this.w,4))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    g.boundingSphere.radius+=.35
    g.name=name
    this.groups.push(g)
  }
  point(p,n,u,t,type,seed,ambient,wind){
    this.p.push(p.x,p.y,p.z)
    this.n.push(n.x,n.y,n.z)
    this.s.push(u,t)
    this.w.push(type,seed,ambient,wind)
  }
  stitch(cols){
    const i=this.p.length/3-1
    this.idx.push(i-cols-2,i-cols-1,i-1,i-1,i-cols-1,i)
  }
  // Sweep a subtly fluted section along a parallel transported frame. Bark
  // coordinates are metric along the trunk so a root can be inspected close up.
  limb(points,ra,rb=ra,steps=12,sides=7,type=-1,ambient=.85,sway=0){
    const line=new CatmullRomCurve3(points)
    if(points.length>=4&&type===-2&&ra>.015)steps=Math.ceil(steps*1.94)
    const path=line.getSpacedPoints(steps)
    const frames=line.computeFrenetFrames(steps,false)
    const seed=this.random(),length=line.getLength()
    const repeat=Math.max(.35,Math.round((ra+rb)*PI*.736))
    for(let i=0;i<=steps;i++){
      const t=i/steps,r=ra+(rb-ra)*t
      for(let j=0;j<=sides;j++){
        const a=TAU*j/sides
        const norm=frames.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(frames.binormals[i],sin(a))
        const relief=type===-1?1+.087*sin(a*5+t*5+seed*3)+.065*sin(a*8-t*8)+.049*sin(t*19+a*2):1
        const p=path[i].clone().addScaledVector(norm,r*relief)
        this.point(p,norm,j/sides*repeat+seed,t*length*.466+seed,type,seed,ambient,sway*t*t)
        if(i&&j)this.stitch(sides)
      }
    }
    return line
  }
  leaf(o,a,len,width,angle,curve,kind,ambient=1,lod=1,roll=0,wind=.75){
    this.leaves++
    const dir=radial(a),side=radial(a+PI/2)
    const seed=this.random(),curl=this.random(-.422,.422)
    const cols=lod>=2?6:lod?4:2,rows=lod>=2?12:lod?7:4
    const fold=this.random(.076,.29),wilt=this.random(-.135,.135)
    for(let j=0;j<=rows;j++){
      const t=j/rows,theta=angle-t*curve
      const dx=len*(sin(angle)-sin(theta))/curve,dy=len*(cos(theta)-cos(angle))/curve
      const center=o.clone().addScaledVector(dir,dx).addScaledVector(up,dy).addScaledVector(side,wilt*len*t*t)
      const normal=up.clone().multiplyScalar(cos(theta)).addScaledVector(dir,-sin(theta))
      const twist=roll+curl*t
      const span=side.clone().multiplyScalar(cos(twist)).addScaledVector(normal,sin(twist))
      const localN=normal.multiplyScalar(cos(twist)).addScaledVector(side,-sin(twist))
      for(let i=0;i<=cols;i++){
        const u=i/cols,r=2*u-1
        let rib=width
        if(kind>=4)rib*=Math.pow(Math.max(.00002,sin(PI*(.03+.969*t))),kind===4?.53:.82)*(kind===4?1.16-.41*t:1)
        const undulation=.024*sin(15*t+seed*18+r*6)*r*r
        const p=center.clone().addScaledVector(span,rib*r*.5).addScaledVector(localN,rib*(fold*Math.abs(r)*.5+undulation))
        const n=localN.clone().addScaledVector(span,-r*(fold+.12*cos(15*t+seed*18+r*6))).normalize()
        this.point(p,n,u,t,kind,seed,ambient*(.585+.415*Math.min(1,t*1.85)),wind*len*t*t)
        if(i&&j)this.stitch(cols)
      }
    }
  }
  // Rosettes of feathered tree ferns, cycads, ginger, broad aroids and
  // bromeliads. Lower leaf whorls spread and droop, upper ones point up.
  rosette(p,r,n,kind,lod=1,ambient=1){
    if(lod>=1&&p.y<1.46&&p.y>ground(p.x,p.z)+.37){
      const state=this.state
      const root=v(p.x+.14,ground(p.x,p.z)-.13,p.z+.05)
      const x=r*(kind===4?.057:.083)
      this.limb([root,root.clone().lerp(p,.54).add(v(-.28,0,.076)),p],x,x*.79,10,7,kind===4?-2:-1,.62)
      this.state=state
    }
    let a=this.random(0,TAU)
    for(let i=0;i<n;i++){
      const q=(i+.5)/n
      const length=r*this.random(.78,1.22)*(1-.29*q**4)
      a+=2.39996323+this.random(-.246,.246)
      const base=this.random(.34,.62)+1.074*q,curve=this.random(.75,1.39)
      const light=this.random(.73,1.16)*ambient*(.59+.47*q)
      const roll=this.random(-.446,.446)
      const width=length*this.random(.82,1.14)*[.465,.326,.71,.437,.121,.19][kind]
      const origin=p.clone().addScaledVector(up,q*r*.066)
      if(kind===2||kind===3){
        const d=radial(a)
        const stem=length*this.random(.28,.65)
        const top=origin.clone().addScaledVector(d,stem*cos(base)).addScaledVector(up,stem*sin(base))
        this.limb([origin,origin.clone().lerp(top,.5).addScaledVector(up,.047*length),top],.013*length,.007*length,4,4,-2,light)
        this.leaf(top,a,length,width,base-.134,curve,kind,light,lod,roll,.692)
      }else{
        this.leaf(origin,a,length,width,base,curve*(kind===4?1.42:1),kind,light,lod,roll,.88)
      }
    }
  }
  // An open, waxy heliconia bract. Its two lips curl back in around
  // the cluster of much smaller tubular flowers at the base.
  bract(o,azimuth,size,rise,type,lod){
    const seed=this.random(),main=type===5
    const dir=radial(azimuth),side=radial(azimuth+PI*.5)
    const rows=lod?(main?14:7):6,cols=lod?(main?10:5):5
    const curve=main?.83+seed*.25:.52
    const bank=this.random(-.28,.28)
    for(let j=0;j<=rows;j++){
      const t=j/rows,theta=rise+curve*(t**1.74)
      const w=size*(main?.133:.113)*pow(Math.max(.00002,sin(PI*(.088+.9119*t))),main?.59:.42)
      const center=o.clone().addScaledVector(dir,size*(t*cos(rise)-t**3*(.096+.26*sin(rise))))
          .addScaledVector(up,size*(sin(rise)*t+.317*t**3*cos(rise)))
          .addScaledVector(side,(seed-.53)*size*.253*t*t)
      const yAxis=up.clone().multiplyScalar(cos(theta)).addScaledVector(dir,-sin(theta))
      const bow=(main?2.45+.254*seed:PI)-bank*t
      for(let i=0;i<=cols;i++){
        const u=i/cols,r=(u*2-1)*bow+bank
        const p=center.clone().addScaledVector(side,.631*w*sin(r)).addScaledVector(yAxis,-w*cos(r))
        const n=side.clone().multiplyScalar(sin(r)).addScaledVector(yAxis,-.63*cos(r)).normalize()
        this.point(p,n,u,t,type,seed,(main?.79:.96)*(.671+.541*Math.sqrt(t)),.137*size*t)
        if(i&&j)this.stitch(cols)
      }
    }
  }
  bloom(p,len,a){
    // Keep this small plant's branching randomness local so a change to
    // the flower detail never moves the next stand of trees.
    const seed=this.state
    for(let i=0;i<65;i++)this.random()
    const next=this.state
    this.state=seed
    const lod=len>.958
    const top=p.clone().addScaledVector(up,len).addScaledVector(radial(a),len*this.random(.045,.157))
    const axis=this.limb([p,p.clone().lerp(top,.48).addScaledVector(radial(a),-.054),top],len*.014,len*.0035,lod?18:8,6,-2)
    const count=Math.floor(this.random(6,10))
    for(let k=0;k<count;k++){
      const r=k/count
      const stem=axis.getPointAt(.617+r*.374)
      const theta=a+PI*(k%2)+r*.538+this.random(-.141,.141)
      const size=len*(.174-.078*r)*this.random(.923,1.178)
      const incl=.045+r*r*.918+this.random(-.068,.068)
      this.bract(stem,theta,size,incl,5,lod)
      const group=stem.clone().addScaledVector(radial(theta),.143*size).addScaledVector(up,.04*size)
      for(let l=0;l<(lod&&k<4?3:1);l++){
        const offset=(l-1)*.243
        const tilt=this.random(.542,1.048)+incl*.347
        this.bract(group,theta+offset,size*this.random(.278,.475),tilt,6,lod)
      }
    }
    this.bract(axis.getPointAt(.948),a+.191,len*.105,1.27,5,lod)
    if(lod)for(let k=0;k<3;k++){
      const theta=a+1.084+2.416*k
      const at=axis.getPointAt(.13+.128*k)
      const ray=radial(theta).multiplyScalar(.164*len).addScaledVector(up,.175*len)
      const tip=at.clone().add(ray)
      this.limb([at,tip],.006*len,.004*len,2,4,-2,.79)
      this.leaf(tip,theta,len*.566,len*.155,.925,1.48,3,.8,2,.271,.544)
    }
    this.state=next
  }
  palm(x,y,z,h,r,kind=0,lod=1,ambient=.93){
    const p=v(x,y,z),k=this.random(0,TAU)
    this.limb([p.clone().addScaledVector(up,-h),v(x+r*.27*cos(k),y-h*.47,z+r*.27*sin(k)),p],r*.071,r*.047,11,8)
    this.rosette(p,r,Math.floor(this.random(10,16)),kind,lod,ambient)
    for(let i=0;i<5;i++){
      this.leaf(p,k+i*2.39,r*this.random(.421,.819),.17*r,-.32-this.random(.4),1.2,1,.428,0,0,.35)
    }
  }
  // Tapered hanging roots. A subset carry a climbing string of small leaves.
  curtain(p,length,spread,count,seedAngle=0,lod=0){
    for(let i=0;i<count;i++){
      const root=p.clone().addScaledVector(radial(seedAngle),spread*(i/count-.5))
      const len=length*this.random(.34,1.34)
      const phase=this.random(0,TAU)
      const path=[]
      for(let j=0;j<=6;j++){
        const t=j/6
        path.push(root.clone().add(v(t*.139*sin(t*6+phase),-len*t,t*.153*cos(t*5+phase))))
      }
      const r=this.random(.0035,.0147)
      const line=this.limb(path,r,r*.18,12,4,-2,.651,.414)
      if(i%3===0)for(let k=1;k<11;k++){
        const t=k*.082+this.random(-.02,.022)
        const o=line.getPointAt(t)
        this.leaf(o,k*2.4+phase,this.random(.097,.245),this.random(.044,.109),this.random(-.859,.186),.854,2,this.random(.55,1.09),lod,.65,.25)
      }
    }
  }
  tree(x,z,r,lean=0,lush=1){
    const b=ground(x,z)-.697,h=this.random(12.8,20.2),phase=this.random(0,TAU)
    const p=(y,a=0,w=0)=>v(x+lean*(y-1)+.181*sin(y*.83+phase),y,z+.151*cos(y*.68+phase)).addScaledVector(radial(a),w*r)
    const path=Array.from({length:11},(_,i)=>p(b+(h-b)*i/10))
    this.limb(path,1.08*r,.411*r,33,19)
    for(let i=0;i<8;i++){
      const a=i*TAU/8,ey=this.random(1.9,8.2)
      const points=[p(b,a,this.random(2,3.8)),p(b+.91,a,1.54),p(b+2.55,a,1.008),p(ey,a+.41,.8),p(ey+2.2,a+1.18,.68)]
      this.limb(points,.413*r,.034*r,16,7)
    }
    for(let i=0;i<6;i++) {
      const a=phase+i*2.403,y=this.random(3.887,10.73)
      const t=this.random(2.15,4.118)
      // Branches spreading above the habitat carry hanging roots and ferns.
      const tip=p(y+2,a,t*1.88/r)
      const line=this.limb([p(y,a,.46),p(y+.65,a+.173,t*.57/r),p(y+.91,a,t/r),tip],r*.48,r*.069,13,8)
      if(i<3*lush)this.curtain(line.getPointAt(.51),this.random(1.68,4.7),.52,3,a)
      this.rosette(tip,this.random(1.267,2.38),7,i%2,0,.795)
    }
    for(let i=0;i<Math.floor(10*lush);i++){
      const y=this.random(-1.41,7.23),a=this.random(0,TAU)
      const o=p(y,a,.929-.018*y)
      this.rosette(o,this.random(.45,1.28),8,i%3?4:0,0,.827)
      if(i%4===0)this.bloom(o,this.random(.53,.95),a)
    }
    for(let i=0;i<4;i++){
      const a=this.random(0,TAU),path=[]
      for(let j=0;j<20;j++){
        const y=b+j*.528
        path.push(p(y,a+j*.256+.152*sin(j*1.38),1.074-y*.023))
      }
      this.limb(path,.052*r,.021*r,35,6,-2)
    }
  }
  bank(x,z,w,d){
    const cols=Math.ceil(w*1.9),rows=Math.ceil(d*1.9)
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const X=x+(i/cols-.5)*w,Z=z+(j/rows-.5)*d
      const p=v(X,ground(X,Z),Z)
      const n=v(ground(X-.1,Z)-ground(X+.1,Z),.2,ground(X,Z-.1)-ground(X,Z+.1)).normalize()
      this.point(p,n,X*.38,Z*.38,-3,.41,.64,0)
      if(i&&j)this.stitch(cols)
    }
    for(let i=0;i<w*d*.77;i++){
      const X=x+this.random(-.5,.5)*w,Z=z+this.random(-.5,.5)*d
      const p=v(X,ground(X,Z)-.067,Z)
      const kind=[0,1,2,3,4][i%5]
      this.rosette(p,this.random(.82,2.22),7,kind,0,.681)
    }
  }
}

export function forestGeometry(){
  const g=new Growth(411307)
  g.batch('Ravine · fern balcony',()=>{
    for(const [x,z,r,lean] of [[-3.98,-13.546,.766,-.08],[3.673,-13.751,.71,.12],[-7.73,-17.5,1.3,-.08],[7.383,-19.2,1.44,.15]]){
      g.tree(x,z,r,lean,.82)
    }
    const limb=g.limb([v(-4.164,1.98,-13.51),v(-3.113,3.719,-13.48),v(-2.307,4.413,-13.884),v(.12,5.25,-14.396),v(1.632,5.171,-14.576)],.419,.121,24,10)
    g.curtain(limb.getPointAt(.337),3.921,1.051,7,.18,1)
    g.curtain(limb.getPointAt(.571),1.669,.85,6,-.21,0)
    g.curtain(v(2.03,4.58,-13.381),3.779,.52,5,.358)
    g.limb([v(3.19,7.61,-14.037),v(2.152,4.338,-13.87),v(1.628,3.082,-13.79),
      v(.95,2.833,-13.548),v(.193,3.135,-13.764),v(-1.111,5.211,-14.339)],.034,.022,30,7,-2)
    g.palm(-1.953,.463,-13.272,3.01,2.049,0,2)
    g.palm(2.536,.142,-14.817,3.7,2.45,0,1)
    g.palm(3.613,1.61,-16.99,5.7,2.94,1)
    g.palm(-4.112,.31,-18.31,9.21,3.6)
    g.rosette(v(1.434,.32,-12.018),1.117,9,2,2)
    g.rosette(v(-1.607,.121,-11.988),1.083,10,1,2)
    g.rosette(v(.414,-.313,-12.033),1.319,12,4,1)
    g.bloom(v(1.316,.206,-12.049),1.334,2.11)
    g.bloom(v(1.274,.189,-12.008),.961,3.216)
    g.bank(0,-13.216,11,4.35)
  })
  g.batch('Giant figs · observatory',()=>{
    for(const [x,z,r,lean] of [[-4.684,-6.59,.671,-.04],[-7.272,-11.922,.831,-.197],[-9.825,-7.12,.449,-.073],[-12.51,-13.4,.953,.074]])g.tree(x,z,r,lean,.71)
    const b=g.limb([v(-7.984,4.89,-12.088),v(-6.191,3.567,-11.273),v(-5.413,3.182,-10.397),v(-4.86,3.439,-9.561),v(-4.02,5.272,-8.833)],.163,.044,23,9,-2)
    g.curtain(b.getPointAt(.488),2.047,.768,6,1.48)
    g.curtain(v(-5.214,4.427,-7.69),3.154,1.102,8,1.6)
    g.palm(-5.351,.633,-10.799,3.991,2.268,0,2)
    g.palm(-6.739,.151,-8.98,3.586,2.291,1)
    g.palm(-8.48,1.393,-6.736,4.621,2.46)
    g.rosette(v(-3.318,.46,-7.234),1.379,12,3,2)
    g.rosette(v(-3.387,-.249,-8.793),1.811,11,0,2)
    g.rosette(v(-3.451,.331,-10.497),1.438,12,1,2)
    g.rosette(v(-3.379,.319,-9.972),1.35,9,4,2)
    g.bloom(v(-3.219,.17,-9.865),1.384,1.438)
    g.bloom(v(-3.664,.117,-9.397),1.023,.552)
    g.bank(-7.8,-9.971,11,7.211)
  })
  g.batch('Tree ferns · laboratory',()=>{
    for(const [x,z,r,lean] of [[-5.844,-.6,.933,-.122],[-9.912,-4.915,.605,-.076],[-12.214,-1.03,.921,.11],[-4.698,1.809,.487,.093]])g.tree(x,z,r,lean,.88)
    const b=g.limb([v(-5.876,1.221,-.543),v(-5.16,2.397,-1.064),v(-5.726,3.578,-2.116),v(-5.388,3.792,-3.853),v(-5.691,4.17,-4.419),v(-6.398,5.271,-5.138)],.267,.067,21,9)
    g.curtain(b.getPointAt(.446),3.122,.841,7,1.406)
    g.rosette(b.getPointAt(.611),1.69,16,4,1)
    g.limb([v(-5.324,3.717,-3.411),v(-4.807,3.064,-3.077),v(-4.76,2.4,-2.419),v(-4.241,2.57,-1.886),v(-4.137,3.142,-1.417),v(-4.672,4.808,-.136)],.026,.018,23,6,-2)
    g.palm(-5.482,.428,-4.903,3.653,2.36,0,2)
    g.palm(-8.713,1.219,-2.546,4.57,2.03,0,1)
    g.palm(-6.81,.062,-3.494,3.004,1.747,1)
    g.palm(-4.294,.763,-1.137,3.31,1.743,1,2)
    g.palm(-4.631,.082,-2.729,2.978,1.28,0,2)
    g.rosette(v(-3.261,.213,-2.036),1.443,9,2,2)
    g.rosette(v(-3.45,.245,-4.38),1.582,9,3,2)
    g.rosette(v(-3.38,-.16,-3.339),1.174,14,4,2)
    g.bloom(v(-3.019,.13,-2.618),1.247,1.41)
    g.bloom(v(-3.093,.082,-2.118),1.447,1.99)
    g.curtain(v(-3.81,3.654,-4.38),2.393,.448,5,1.774,1)
    g.bank(-7.761,-2.814,11,7.196)
  })
  g.batch('Flooded forest · sleeping quarters',()=>{
    for(const [x,z,r,lean] of [[-4.538,6,.698,.04],[-7.814,4.969,.521,-.098],[-3.642,9.74,.65,-.08],[4.225,8.85,1.086,.072],[7.671,13.89,.891,-.091]])g.tree(x,z,r,lean,.663)
    g.palm(-5.49,.746,4.714,3.511,1.954,0,2)
    g.palm(-5.921,1.181,2.229,3.004,1.571,1)
    g.palm(-2.143,.74,8.882,3.41,2.025,0,2)
    g.palm(1.92,.574,8.211,3.283,2.064,1,2)
    g.rosette(v(-3.204,.311,3.963),1.394,13,3,2)
    g.rosette(v(-1.324,.08,6.807),1.414,8,2,1)
    g.rosette(v(.903,.462,7.879),1.123,10,4,1)
    g.bloom(v(.934,.23,7.775),1.518,2.967)
    const b=g.limb([v(4.127,3.79,9.191),v(3.126,3.291,8.74),v(1.817,3.042,8.38),v(.931,3.443,8.196),v(-.764,3.314,8.467),v(-2.449,5.73,9.029)],.247,.111,21,9)
    for(const t of [.34,.43,.824])g.curtain(b.getPointAt(t),g.random(1.53,3.13),.71,6,.224)
    g.rosette(b.getPointAt(.556),1.749,10,0)
    g.bank(-6.946,4.452,9.572,7.4)
    g.bank(.08,8.343,10,4.379)
  })
  return {groups:g.groups,leaves:g.leaves}
}
