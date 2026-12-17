import * as T from 'three'
import {shared} from './shaders.js'
import {updraft} from './gliders.js'

// Coordinates are metres. Four independently hinged membranes and an
// articulated thorax share a single draw. The proboscis, legs and clubbed
// antennae are modelled even for the short moment an insect is by the pane.
const V=(...x)=>new T.Vector3(...x)
const TAU=Math.PI*2
const sat=x=>Math.min(1,Math.max(0,x))
function morpho(){
  const p=[],n=[],st=[],part=[],idx=[]
  function append(g,kind,side=0){
    const base=p.length/3,attr=g.attributes
    for(let i=0;i<attr.position.count;i++){
      p.push(attr.position.getX(i),attr.position.getY(i),attr.position.getZ(i))
      n.push(attr.normal.getX(i),attr.normal.getY(i),attr.normal.getZ(i))
      st.push(attr.uv.getX(i),attr.uv.getY(i))
      part.push(kind,side)
    }
    for(const i of g.index.array)idx.push(i+base)
  }
  function tube(points,r){
    const path=new T.CatmullRomCurve3(points.map(x=>V(...x)))
    append(new T.TubeGeometry(path,6,r,4),0)
  }
  function ellipsoid(x,y,z,a,b,c,kind=0){
    append(new T.SphereGeometry(1,9,6).scale(a,b,c).translate(x,y,z),kind)
  }
  ellipsoid(0,0,-.002,.0046,.0051,.0093)
  ellipsoid(0,-.0008,.012,.0033,.0036,.013)
  ellipsoid(0,.0007,-.011,.0039,.0038,.0039)
  const outlines=[
    [[8,-6],[27,-19],[56,-32],[79,-37],[87,-30],[83,-11],[75,2],[60,12],[39,16],[15,15],[7,10]],
    [[12,-7],[39,-6],[60,-1],[69,10],[66,28],[53,44],[31,51],[15,43],[7,29],[4,14]]
  ]
  for(const s of [-1,1]){
    ellipsoid(s*.0028,.001,-.0125,.00195,.00236,.00213,3)
    tube([[s*.002,.001,-.013],[s*.006,.004,-.02],[s*.014,.005,-.029],[s*.017,.007,-.033]],.00031)
    ellipsoid(s*.017,.007,-.033,.00061,.00066,.0014)
    for(let j=0;j<3;j++){
      const dz=(j-1)*.008
      tube([[s*.002,-.001,dz*.46],[s*.006,-.005,dz],[s*.004,-.009,dz*1.35],[s*.006,-.0098,dz*1.68]],.00032)
    }
    for(let i=0;i<2;i++){
      const perimeter=new T.CatmullRomCurve3(outlines[i].map(([x,z])=>V(x*.001,0,z*.001)))
      const steps=48,row=8
      const start=p.length/3
      for(let j=0;j<=steps;j++){
        const u=j/steps,q=perimeter.getPointAt(u)
        const scallop=.987+.013*Math.cos((i?8:7)*u*TAU)
        for(let l=0;l<=row;l++){
          const r=l/row
          p.push(s*(.0028+q.x*r*scallop),.0025*Math.sin(Math.PI*r)+(i?-.002:0),(i?.002:-.006)+q.z*r*scallop)
          n.push(-s*.104*Math.cos(Math.PI*r),1,.13*(u-.5))
          st.push(u,r)
          part.push(1+i,s)
          if(l&&j){
            const k=start+j*(row+1)+l
            idx.push(k-row-2,k-row-1,k,k,k-1,k-row-2)
          }
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(part,2))
  geo.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  geo.setIndex(idx)
  geo.computeBoundingSphere()
  geo.boundingSphere.radius=.124
  return geo
}
const insectVertex=/* glsl */`
attribute vec2 part;
uniform float stroke,speed;
varying vec3 world,norm;
varying vec2 coord;
varying float kind;
void main(){
  vec3 p=position,n=normal;
  kind=part.x;coord=uv;
  if(part.y!=0.){
    float hinge=(stroke-speed*(kind>1.5?.163:.037)-speed*uv.y*uv.y*.121)*part.y;
    mat2 rot=mat2(cos(hinge),sin(hinge),-sin(hinge),cos(hinge));
    float pivot=.0024*part.y;
    p.x-=pivot;
    p.xy=rot*p.xy;p.x+=pivot;
    n.xy=rot*n.xy;
  }
  world=(modelMatrix*vec4(p,1.)).xyz;
  norm=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const insectFragment=shared+/* glsl */`
varying vec3 world,norm;
varying vec2 coord;
varying float kind;
uniform float copper;
void main(){
  vec3 v=normalize(cameraPosition-world);
  vec3 n=normalize(norm);
  float q=dot(n,v);
  float direct=canopy(world,1.51);
  float nl=abs(dot(n,uSun));
  float u=coord.x,t=coord.y;
  vec3 ink=vec3(.012,.009,.009);
  vec3 base=ink;
  if(kind>.5&&kind<2.5){
    float angle=u*(kind>1.5?8.:7.)+sin(t*3.1)*.082;
    float s=fract(angle);
    float vein=1.-smoothstep(.0,.046,min(s,1.-s));
    float aa=min(.19,fwidth(t)*.67);
    float edge=.861-.411*pow(abs(u*2.-1.),3.)+.026*sin(angle*6.283);
    float pigment=smoothstep(.22,.534,t)*(1.-smoothstep(edge-.025-aa,edge+.025+aa,t));
    float scales=hash(floor(coord*vec2(299.,356.)));
    float obs=abs(q);
    float shift=pow(sat(.12+obs*.41+nl*.52),3.);
    vec3 blue=mix(vec3(.021,.072,.288),vec3(.041,.59,.79),shift);
    vec3 orange=mix(vec3(.341,.052,.016),vec3(.924,.29,.018),shift);
    vec3 scaleColor=mix(blue,orange,copper);
    if(q<0.){
      // Brown ventral scales with concentric ocelli.
      float spot=length(vec2((s-.5)*.49,t-.713));
      scaleColor=mix(vec3(.117,.067,.028),vec3(.53,.288,.101),1.-smoothstep(.08,.095,spot));
      scaleColor=mix(scaleColor,ink,1.-smoothstep(.047,.06,spot));
      scaleColor+=.47*(1.-smoothstep(.011,.025,spot));
    }
    base=mix(ink,scaleColor,pigment*(.74+.32*scales)*(1.-.633*vein));
    float dash=length(vec2((s-.5)*.331,t-.911));
    if(u>.224&&u<.79)base+=vec3(.85,.716,.53)*(1.-smoothstep(.014,.036+aa*.175,dash));
  }
  vec3 radiance=base*(vec3(.858,.899,.996)*uSky+direct*nl*uPower*.44);
  gl_FragColor=vec4(radiance,0.);
}
`
const paths=[
  // First insect visits the red blooms by the observatory, then slips
  // behind the fig. The lab and the stream follow independent routes.
  [[-3.094,1.639,-9.911],[-2.81,1.369,-9.681],[-2.71,1.223,-9.08],[-2.831,1.43,-8.517],
   [-2.676,1.798,-7.725],[-3.192,2.117,-7.335],[-4.663,2.68,-7.713],[-5.124,2.61,-8.98],
   [-4.54,2.05,-10.52],[-3.9,1.717,-10.184],[-3.508,1.47,-9.972]],
  [[-2.95,1.413,-2.631],[-2.701,1.672,-2.789],[-2.56,1.392,-3.427],[-2.617,1.248,-3.914],
   [-2.583,1.672,-4.592],[-3.004,2.293,-5.398],[-4.191,2.062,-5.218],[-4.416,2.374,-3.611],
   [-3.968,1.732,-2.011],[-3.241,1.374,-1.814],[-2.739,1.204,-2.32]],
  [[1.141,1.632,-12.031],[.82,1.371,-11.835],[.54,1.316,-12.206],[-.377,1.34,-12.613],
   [-1.052,1.894,-12.117],[-1.606,2.222,-12.966],[-.822,2.732,-14.442],[.769,2.22,-14.186],[1.434,1.91,-12.782]],
  [[-.62,1.757,6.609],[.27,1.38,6.747],[1.099,1.697,6.816],[1.429,2.187,7.357],
   [.445,2.363,8.335],[-.802,1.946,8.82],[-1.311,2.119,8.711],[-1.148,1.96,7.417]]
]
export class Fauna {
  constructor(parent,u){
    this.u=u
    this.flock=updraft(parent,u)
    const model=morpho()
    this.visitors=paths.map((points,i)=>{
      const uniforms={...u,stroke:{value:0},speed:{value:0},copper:{value:i===2?1:0}}
      const material=new T.ShaderMaterial({uniforms,vertexShader:insectVertex,fragmentShader:insectFragment,side:T.DoubleSide})
      const insect=new T.Mesh(model,material)
      const route=new T.CatmullRomCurve3(points.map(p=>V(...p)),true)
      insect.name='Motyl '+(i+1)
      insect.renderOrder=15
      insect.scale.setScalar([1.052,.936,.801,.889][i])
      parent.add(insect)
      return {insect,route,uniforms}
    })
    this.point=V()
    this.tangent=V()
  }
  update(){
    this.flock()
    const t=this.u.uTime.value
    const activity=T.MathUtils.smoothstep(this.u.uDay.value,.38,.76)*(1-T.MathUtils.smoothstep(this.u.uRain.value,.59,.91))
    this.visitors.forEach(({insect,route,uniforms},i)=>{
      if(!(insect.visible=activity>.001))return
      const q=t/[16.71,13.153,21.37,12.77][i]+[.057,.187,.412,.092][i]
      const progress=(q-.064*Math.sin(q*TAU)+.017*Math.sin(q*TAU*3))%1
      route.getPointAt(progress,this.point)
      route.getTangentAt(progress,this.tangent)
      const p=this.point,d=this.tangent
      const drift=t+i*13
      const phase=t*(37.91+i*3.13)+2.4*Math.sin(1.71*drift)+.42*Math.sin(drift*4.137)
      const glide=sat(.419+1.79*Math.sin(drift*2.466)*Math.cos(drift*1.131))
      p.x+=.053*Math.sin(drift*4.233)
      p.z+=.061*Math.sin(drift*3.81)
      p.y+=.087*Math.sin(drift*5.056)+.012*Math.cos(phase)-3.177*(1-activity)
      insect.position.copy(p)
      const yaw=Math.atan2(-d.x,-d.z)+.158*Math.sin(3.5*drift)
      const pitch=.196+.47*d.y+.118*Math.sin(drift*4.236)
      const roll=.45*Math.sin(1.761*drift)+.17*Math.sin(drift*6.72)
      insect.rotation.set(pitch,yaw,roll,'YXZ')
      uniforms.stroke.value=.347+.084*Math.sin(phase*.616)+(.909-.79*glide)*Math.sin(phase)
      uniforms.speed.value=Math.cos(phase)*(1.-glide)
    })
  }
}
