import * as T from 'three'
import {shared} from './shaders.js'

// Drops are short world-space segments integrated over a virtual shutter.
// The three rain volumes stop outside the pressure hull, even when seen
// through the opposite window or reflected on the deck.
function downpour(u,rand){
  const count=21800
  const g=new T.InstancedBufferGeometry()
  const corners=[-1,0,0, 1,0,0, 1,1,0, -1,1,0]
  g.setAttribute('position',new T.Float32BufferAttribute(corners,3))
  g.setIndex([0,1,3,3,1,2])
  const p=[]
  for(let i=0;i<count;i++){
    const zone=rand()
    if(zone<.51)p.push(-2.906-8.67*rand(),-12.781+20.4*rand())
    else if(zone<.82)p.push(-8+16*rand(),-11.79-9.98*rand())
    else p.push(-7+15.2*rand(),6.14+7*rand())
    p.push(rand(),rand())
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(p),4))
  g.instanceCount=count
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:shared+`
      attribute vec4 seed;
      varying vec2 uv0;
      varying vec3 energy;
      void main(){
        float rate=uRain*uRain;
        float coverage=smoothstep(.0,.033,uRain*.456+rate*.577-seed.w);
        if(coverage<=0.){gl_Position=vec4(3.,3.,3.,1.);return;}
        float speed=4.83+seed.z*3.13;
        float fall=fract(seed.z*171.65+uTime*speed*.105263);
        float wind=.046*seed.z+.081*uRain+.068*sin(uTime*1.173+seed.y*.4)*uRain;
        vec3 p=vec3(seed.x,6.17-9.5*fall,seed.y);
        vec3 path=vec3(wind*.54,-1.,wind);
        p.xz+=path.xz*(fall-.5)*8.;
        float width=(.00058+.00096*seed.z)*(1.+.374*rate);
        float length0=(.039+seed.z*.059)*(.724+.92*uRain);
        vec3 side=normalize(cross(path,p-cameraPosition));
        vec3 shift=side*width*position.x+path*position.y*length0;
        gl_Position=projectionMatrix*viewMatrix*vec4(p+shift,1.);
        uv0=position.xy;
        vec3 pc=(uTreeMatrix*vec4(p,1.)).xyz*.5+.5;
        float visible=step(pc.z,textureLod(uCanopy,pc.xy,0.).x);
        float d=distance(cameraPosition,p);
        float pulse=.23+.77*seed.z;
        vec3 c=vec3(.195,.227,.232)*(uSky+.098+uFlash*1.38)+visible*uPower*.13;
        energy=c*coverage*pulse*exp(-d*.104)*(.794+.513*uRain+rate*.639);
      }`,
    fragmentShader:`
      varying vec2 uv0;
      varying vec3 energy;
      void main(){
        float k=smoothstep(.0,.37,uv0.y)*(1.-smoothstep(.59,1.,uv0.y));
        gl_FragColor=vec4(energy*k*(1.-abs(uv0.x)),0.);
      }`
  })
  material.forceSinglePass=true
  const rain=new T.Mesh(g,material)
  rain.name='Krople'
  rain.renderOrder=-2
  rain.frustumCulled=false
  return rain
}

function fireflies(u,rand){
  const g=new T.BufferGeometry(),pts=[],phase=[]
  for(let i=0;i<462;i++){
    const t=rand()
    if(t<.49)pts.push(-3.493-6.64*rand(),-1.178+5.52*rand(),-11.18+17.51*rand())
    else pts.push(-6.221+12.417*rand(),-2.116+6.845*rand(),t>.78?6.882+6.12*rand():-12.146-7.149*rand())
    phase.push(rand(),rand())
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('tempo',new T.Float32BufferAttribute(phase,2))
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:shared+`
      attribute vec2 tempo;
      varying float glow;
      varying vec3 tint;
      void main(){
        float t=tempo.x*74.1+uTime*(.49+.616*tempo.y);
        vec3 p=position+vec3(sin(1.043*t),.77*sin(.694*t),cos(.826*t))*.57;
        float blink=.017+pow(max(.0,.5+.5*sin(t*(2.542+1.23*tempo.x))),8.);
        glow=blink*(1.-smoothstep(.11,.713,uDay))*(1.-.84*uRain);
        tint=mix(vec3(.423,1.35,.646),vec3(2.,1.55,.353),tempo.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(173.*projectionMatrix[1][1]*.642/gl_Position.w,4.,58.);
      }`,
    fragmentShader:`
      varying float glow;
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        gl_FragColor=vec4(tint*glow*(exp(-d*156.)*4.6+.11*exp(-d*5.2)),0.);
      }`
  })
  const specks=new T.Points(g,m)
  specks.name='Świetliki'
  specks.renderOrder=-1
  specks.frustumCulled=false
  return specks
}

export function weather(scene,uniforms){
  let state=22902
  const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const clouds=new T.Group()
  clouds.name='Pogoda'
  clouds.add(downpour(uniforms,rand),fireflies(uniforms,rand))
  scene.add(clouds)
  return clouds
}

// World-locked optical field on the actual three planes of glass. Each scale
// has different coverage, refraction and coalescence; gravity acts along Y.
export const rainGlass=/* glsl */`
vec3 beadLayer(vec2 plane,float density,float size,float presence){
  vec2 cells=plane*density;
  vec2 id=floor(cells),p=fract(cells)-.5;
  float life=hash(id*1.784+13.81);
  float mask=smoothstep(1.-presence,1.056-presence,life);
  float randSize=hash(id*5.3+19.2);
  vec2 jitter=vec2(hash(id+.838),hash(id-.473));
  p-=(jitter-.5)*.564;
  float gather=.78+.22*sin(uTime*(.22+.12*life)+randSize*61.23);
  float r=size*(.35+.735*randSize)*gather;
  p.y*=.87+.081*jitter.x;
  vec2 q=p/r;
  float v=dot(q,q);
  float edge=1.-smoothstep(.762,1.24,v);
  return vec3(q*edge*mask,edge*mask);
}
vec3 runoff(vec2 plane,out float trail){
  vec2 g=plane*vec2(13.13,1.283);
  float col=hash(vec2(floor(g.x),12.78));
  float dropClock=uTime*(.057+.201*col)+col*8.15;
  float t=dropClock+.16*sin(dropClock*5.17+col*13.);
  g.y+=t;
  vec2 id=floor(g),p=fract(g)-.5;
  float r=hash(id+.6);
  float wiggle=sin(plane.y*38.+53.*col)+.45*sin(plane.y*74.+r*24.);
  p.x-=(col-.5)*.58+wiggle*.025;
  p.y*=10.234;
  p.y+=.012;
  float size=(.047+.051*r)*(.913+.36*uRain);
  float mask=smoothstep(.14,.72,r)*smoothstep(.033,.681,uRain);
  trail=(1.-smoothstep(.0,size*.94,abs(p.x)))*smoothstep(.0,.12,p.y)*(1.-smoothstep(.17,4.63,p.y))*mask;
  float strand=sin(plane.y*236.+19.3*col);
  vec2 q=p/vec2(size,size*1.537);
  q.x*=1.+.42*max(0.,q.y);
  float h=(1.-smoothstep(.733,1.16,dot(q,q)))*mask;
  return vec3(q*h,h)+vec3(p.x/size*.634,strand*.058,.46+.081*strand)*trail;
}
// First rim of the rubber seal. Water collects in the cooler strip of
// glass near the frame, leaving the central view clear.
float seal(vec3 hit,bool side){
  if(side&&hit.z>0.)return .366-length(hit.zy-vec2(3.305,1.71));
  if(!side&&hit.z<0.)return 1.068-length(hit.xy-vec2(0.,1.474));
  vec2 shift=hit.xy-vec2(0.,1.568);
  vec2 size=vec2(1.218,.674);
  float r=.216;
  if(side){
    if(hit.z< -6.5){
      shift=hit.zy-vec2(-8.7,1.492);
      size=vec2(1.263,.69);r=.237;
    }else{
      shift=vec2(mod(hit.z+4.17,1.84)-.92,hit.y-1.606);
      size=vec2(.659,.707);r=.141;
    }
  }
  vec2 p=abs(shift)-size+r;
  return r-length(max(p,0.))-min(.0,max(p.x,p.y));
}
vec3 wetWindow(vec3 c,vec2 screen,vec3 direction){
  float tx=(-2.167-uEye.x)/min(direction.x,-.00001);
  float tz=((direction.z<0.?-11.063:5.587)-uEye.z)/(direction.z+.0000001);
  float d=min(tx,tz);
  vec3 hit=uEye+d*direction;
  vec2 plane=vec2(tx<tz?-hit.z:(direction.z<0.?hit.x:-hit.x),hit.y);
  float stream,secondary;
  float edge=1.-smoothstep(-.018,.113,seal(hit,tx<tz));
  float storm=smoothstep(.452,1.,uRain);
  vec3 moving=runoff(plane,stream);
  moving+=storm*runoff(plane*vec2(.733,.917)+vec2(3.75,2.48),secondary);
  stream=max(stream,secondary*storm);
  float wet=uWet*(1.+.43*edge+.25*storm);
  vec3 drops=beadLayer(plane,22.17,.145+.041*storm,wet*.478);
  drops+=.79*beadLayer(plane+vec2(.55,.41),48.837,.131+.023*storm,wet*.571);
  drops+=.55*beadLayer(plane-vec2(.347,.18),111.06,.15,wet*.554);
  drops=(1.-stream*.92)*drops+moving;
  float range=1.-smoothstep(2.42,8.514,d);
  float presence=range*sat(drops.z);
  vec2 s=vec2(float(textureSize(uScene,0).y)/float(textureSize(uScene,0).x),1.);
  vec2 offset=-drops.xy*s*(.021+.021*moving.z)*clamp(2.93/d,.61,1.49);
  vec4 bent=textureLod(uScene,screen+offset,0.);
  vec3 through=mix(bent.rgb,c,smoothstep(.51,.91,bent.a));
  float glint=pow(sat(1.-distance(drops.xy,vec2(-.31,-.584))),7.);
  float rim=pow(sat(length(drops.xy)),3.);
  vec3 shine=(vec3(.246,.293,.277)*(uSky+.041)+uPower*.065+uFlash*.4);
  through=through*max(.12,.757-.53*rim)+shine*(3.94*glint+.052+.241*rim);
  float fog=edge*range*wet*(.043+.099*storm)*(.56+.77*textureLod(uSteel,plane*.843,1.8).r);
  return mix(c,through,presence*.93)+stream*range*.063*shine+fog*(shine*.433+vec3(.074,.109,.137)*uSky);
}
`
