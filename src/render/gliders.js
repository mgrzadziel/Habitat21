import * as T from 'three'
import {shared} from './shaders.js'

// A small group of long-winged animals rises on the warm air above the
// waterfall. A long first spar, a flexible outer wing and a short hind leg
// support each membrane. At this distance the silhouette carries the detail.
function model(){
  const verts=[],normals=[],faces=[],joint=[]
  const V=(...x)=>new T.Vector3(...x)
  function append(mesh){
    const base=verts.length/3
    for(const k of mesh.index.array)faces.push(k+base)
    for(const x of mesh.attributes.position.array)verts.push(x)
    for(const x of mesh.attributes.normal.array)normals.push(x)
    for(let i=0;i<mesh.attributes.position.count;i++)joint.push(0,0)
  }
  function body(x,y,z,a,b,c,angle=0) {
    append(new T.SphereGeometry(1,11,7).scale(a,b,c).rotateX(angle).translate(x,y,z))
  }
  function segment(p,q,r1,r2){
    const d=q.clone().sub(p)
    const b=new T.CylinderGeometry(r2,r1,d.length(),8,1)
    b.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
    b.translate(...p.clone().lerp(q,.5).toArray());append(b)
  }
  body(0,.01,0,.098,.101,.268,-.142)
  body(0,.079,-.234,.053,.058,.195,.474)
  body(0,.165,-.422,.057,.058,.117,-.101)
  segment(V(0,.169,-.462),V(0,.132,-.791),.046,.003)
  segment(V(0,.175,-.36),V(0,.26,-.176),.041,.001)
  for(const s of [-1,1]){
    segment(V(.043*s,0,.083),V(.143*s,-.038,.327),.034,.015)
    segment(V(.143*s,-.038,.327),V(.101*s,-.057,.409),.017,.009)
    // Span, dihedral, leading edge, trailing edge.
    const sections=[[.025,.063,-.154,.18],[.15,.095,-.17,.304],[.32,.112,-.218,.209],
      [.498,.117,-.287,.118],[.697,.102,-.26,.072],[.942,.07,-.184,.021],
      [1.126,.04,-.103,-.022],[1.302,.023,-.017,.012],[1.38,.004,.041,.045]]
    let last=0
    for(let i=0;i<sections.length;i++){
      const [x,y,a,b]=sections[i]
      for(let j=0;j<=6;j++){
        const t=j/6
        verts.push(x*s,y+(b-a)*t*(1-t)*.362-.024*t,a+(b-a)*t)
        normals.push(0,1,(t-.5)*.49)
        joint.push(x*s,t)
        const k=verts.length/3-1
        if(i>0&&j>0)faces.push(last-1,last,k,k,k-1,last-1)
        last=k-6
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('joint',new T.Float32BufferAttribute(joint,2))
  geo.setIndex(faces)
  geo.computeBoundingSphere()
  return geo
}
const vertexShader=/* glsl */`
attribute vec2 joint;
uniform float angle,flex;
varying vec3 world,norm;
varying float membrane;
void main(){
  vec3 p=position,n=normal;
  float span=abs(joint.x);
  float outer=max(.0,span-.503);
  membrane=step(.02,span);
  if(membrane>.0){
    float hinge=angle-joint.y*flex*.213;
    float wrist=hinge-flex*.51;
    float upper=max(.0,min(span,.503)-.066);
    p.x=sign(joint.x)*(min(span,.066)+upper*cos(hinge)+outer*cos(wrist));
    p.y+=upper*sin(hinge)+outer*sin(wrist);
    float a=mix(hinge,wrist,smoothstep(.33,.56,span));
    n.xy=vec2(-sign(joint.x)*sin(a),cos(a));
  }
  world=(modelMatrix*vec4(p,1.)).xyz;
  norm=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const fragmentShader=shared+/* glsl */`
varying vec3 world,norm;
varying float membrane;
uniform float contrast;
void main(){
  vec3 n=normalize(norm),v=normalize(cameraPosition-world);
  if(dot(n,v)<.0)n=-n;
  float nl=dot(n,uSun);
  vec3 skin=vec3(.034,.024,.016);
  vec3 light=skin*(.47*uSky+max(.0,nl)*uPower*.31);
  light+=membrane*max(.0,-nl)*uPower*vec3(.012,.006,.003);
  vec3 mist=vec3(.298,.397,.332)*uSky;
  gl_FragColor=vec4(mix(mist,light,contrast),0.);
}`

export function updraft(parent,u){
  const geo=model()
  const flock=[[-.62,.31,.0,.856],[2.29,-.739,1.94,.671],[6.017,.886,-.73,.601],[-3.538,.592,2.411,.523]]
    .map(([dx,dy,dz,size],i)=>{
      const uniforms={...u,angle:{value:0},flex:{value:0},contrast:{value:.67}}
      const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide}))
      mesh.name='Lot nad doliną'
      mesh.renderOrder=16
      mesh.scale.setScalar(size)
      parent.add(mesh)
      return {dx,dy,dz,mesh,i,uniforms}
    })
  return ()=>{
    const t=u.uTime.value
    const age=t%53.7-10.86
    const view=T.MathUtils.smoothstep(u.uDay.value,.29,.78)*(1-T.MathUtils.smoothstep(u.uRain.value,.521,.907))
    for(const {mesh,i,uniforms,dx,dy,dz} of flock){
      if(!(mesh.visible=view>.001&&Math.abs(age)<12.91))continue
      const time=age-.297*i
      const q=time*.218
      const bank=.128+.364*Math.cos(q+i*1.314)
      const beat=time*(10.6+.474*i)+i*1.67
      const active=T.MathUtils.smoothstep(Math.sin(.973*time+i*1.23),.322,.906)
      const drift=Math.tanh(q)
      const x=3.155*time+dx+.68*Math.sin(q*2.39+i*.31)
      const y=4.835+.463*Math.sin(q*3.16+.313*i)+dy+.073*active*Math.cos(beat)+(1-view)*13.71
      const z=-36.39+7.976*drift+dz
      mesh.position.set(x,y,z)
      mesh.rotation.set(.053*Math.cos(q*3.16+i*.313),Math.atan2(-3.155,-1.739*(1-drift*drift)),bank,'YXZ')
      uniforms.angle.value=.046+.571*Math.sin(beat)*active
      uniforms.flex.value=.069+.546*Math.cos(beat)*active
      uniforms.contrast.value=(.568+.241*mesh.scale.x)*view
    }
  }
}
