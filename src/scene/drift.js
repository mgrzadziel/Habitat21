import {STRIDE} from './forge.js'

// Skin each bell and all its filaments to a column of horizontal rings.
// Between rings a vertex blends two poses. The very same Float32 palette
// is used by the colour pass, the depth pass and the still-image ray BVH.
const RINGS=17,COUNT=4
export const POSE_SIZE=COUNT*RINGS
const OFFSET=16
export function bindColony(g,build){
  const anchors=g.anchors=[]
  function animal(x,y,z,angles,r,phase,primary=false){
    const batch=g.current,start=batch.n,root=anchors.length*RINGS
    const center=g.pos(x,y,z)
    anchors.push({center,r,phase})
    g.at(x,y,z,angles,()=>build(g,r,phase,primary))
    for(let i=start;i<batch.n;i++){
      const index=i*STRIDE
      // Negative V is unused for these untextured surfaces. Values below
      // -16 encode a ring plus the fractional weight of the following ring.
      const level=(batch.vertices[index+1]-y)/r
      const t=Math.max(0,Math.min(.99999,(level+4.18)/5.36))
      batch.vertices[index+15]=-OFFSET-root-t*(RINGS-1)
    }
  }
  animal(-.056,1.804,-.017,[.152,-.17,.236],.279,.17,true)
  animal(.232,1.311,.123,[-.14,.654,-.411],.134,.984)
  animal(-.228,.937,.104,[.273,-.713,.32],.109,1.575)
  animal(.141,2.071,-.214,[-.231,1.8,-.443],.084,.631)
}
export function updateColony(out,anchors,time){
  for(const [i,{center:p,r,phase}] of anchors.entries()){
    const t=time*(1.17+.163*i)+phase*9.6
    const cycle=.5+.5*Math.cos(t*1.41+.34*Math.sin(.63*t))
    const contraction=cycle**3
    for(let j=0;j<RINGS;j++){
      const height=j/(RINGS-1)*5.36-4.18
      const depth=Math.max(0,-height)
      const bell=Math.max(0,Math.min(1,1.08+height*.847))
      const trail=.053*depth*r
      const radius=1+(.012-.123*contraction)*bell*(1-.426*Math.max(0,height))
      const dx=.076*r*Math.sin(.64*t)+trail*Math.sin(1.42*t-depth*1.79)
      const dz=.076*r*Math.cos(.495*t)+trail*Math.cos(1.103*t-depth*1.52)
      const dy=r*(.104*Math.sin(.709*t)+.102*(contraction-.4)*bell*(height+.421))
      const k=(i*RINGS+j)*4
      out[k]=dx+p.x*(1-radius)
      out[k+1]=dy
      out[k+2]=dz+p.z*(1-radius)
      out[k+3]=radius
    }
  }
  return out
}
export const driftGLSL=/* glsl */`
uniform vec4 uPose[${POSE_SIZE}];
vec3 posed(vec3 p,float tag){
  if(tag<=-${OFFSET}.){
    float index=-tag-${OFFSET}.;
    int j=int(index);
    vec4 delta=mix(uPose[j],uPose[j+1],fract(index));
    return vec3(p.x*delta.w,p.y,p.z*delta.w)+delta.xyz;
  }
  return p;
}
`
export function posedVertices(input,palette){
  const output=input.slice()
  for(let i=0;i<output.length;i+=STRIDE){
    const index=-output[i+15]-OFFSET
    if(index<0)continue
    const k=4*Math.floor(index),t=index%1
    const radius=palette[k+3]*(1-t)+palette[k+7]*t
    output[i]=output[i]*radius+palette[k]*(1-t)+palette[k+4]*t
    output[i+1]+=palette[k+1]*(1-t)+palette[k+5]*t
    output[i+2]=output[i+2]*radius+palette[k+2]*(1-t)+palette[k+6]*t
  }
  return output
}
