import {pathShader} from './paths.js'
import {driftGLSL} from '../scene/drift.js'
import {ROOMS,BIO,STORE,TANK,BOUNDS} from '../scene/plan.js'

const gl=x=>x.toFixed(5)
const rect=({x0,z0,x1,z1})=>'vec4('+[x0,z0,x1,z1].map(gl).join(',')+')'

export const shared=/* glsl */`
uniform float uTime,uFrame,uBlend,uLamp,uSky,uDay,uBlinds,uRain,uWet,uFlash;
uniform vec3 uGrow,uWater;
uniform float uBio,uWork;
const vec4 labLimits=${rect(BIO)};
const vec4 hullLimits=${rect(BOUNDS)};
const vec2 vesselCenter=vec2(${gl(TANK.x)},${gl(TANK.z)});
bool inside(vec2 p,vec4 b){return all(greaterThanEqual(p,b.xy))&&all(lessThanEqual(p,b.zw));}
float lampPower(vec3 p){return inside(p.xz,labLimits)?uWork:uLamp;}
uniform vec3 uSun,uPower;
uniform mat4 uLightMatrix,uTreeMatrix;
uniform sampler2D uShadow,uCanopy,uRavine,uWoods,uMarsh,uSteel,uPaint,uArt;
uniform highp sampler2DArray uMaps;
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float interleaved(vec2 uv) {return fract(52.982*.99996*fract(dot(uv,vec2(.06711056,.00583715))));}
float canopy(vec3 pos,float scale){
  vec3 p=(uTreeMatrix*vec4(pos,1.)).xyz*.5+.5;
  if(max(abs(p.x-.5),abs(p.y-.5))>.496)return .441;
  float z=p.z-.000198;
  float gap=step(z,textureLod(uCanopy,p.xy,0.).x);
  float a=interleaved(pos.xy*571.6+pos.z*273.2+uFrame*3.13)*6.2831853;
  vec2 step0=vec2(cos(a),sin(a))*scale/vec2(textureSize(uCanopy,0));
  float m=gap;
  for(int j=0;j<7;j++){
    float r=sqrt((float(j)+.47)*.143);
    m+=step(z,textureLod(uCanopy,p.xy+step0*r,0.).x);
    step0=mat2(-.737369,.67549,-.67549,-.737369)*step0;
  }
  return m*.125;
}
vec4 lighting(vec2 p,vec3 world){
  vec2 addr=abs(p)/vec2(textureSize(uMaps,0).xy);
  vec4 a=textureLod(uMaps,vec3(addr,0.),0.);
  vec4 b=textureLod(uMaps,vec3(addr,1.),0.);
  vec4 c=textureLod(uMaps,vec3(addr,2.),0.);
  vec4 d=textureLod(uMaps,vec3(addr,3.),0.);
  vec3 bio=textureLod(uMaps,vec3(addr,4.),0.).rgb;
  vec3 lab=textureLod(uMaps,vec3(addr,5.),0.).rgb;
  a*=a;b*=b;c*=c;d*=d;
  vec3 sky=vec3(a.a,d.a,b.a*1.25);
  vec3 bounced=mix(a.rgb,uBlend>0.?b.rgb:d.rgb,abs(uBlend))/1.65;
  float cover=(1.-smoothstep(-.4,.78,world.z))*smoothstep(-10.2,-7.7,world.z);
  vec3 result=(bounced*uPower+sky*(uSky+uFlash*1.52))*(1.-.72*cover*uBlinds)+4.*c.rgb*uLamp;
  vec3 wetLight=4.*bio*bio*uBio;
  if(inside(world.xz,labLimits)&&dot(wetLight,vec3(1.))>.004){
    // Redistribute only the baked colour arriving from the luminous
    // medium. Blocking panels and contact shadows stay dark.
    vec3 q=world-vec3(vesselCenter.x,1.39,vesselCenter.y);
    vec3 radial=normalize(q+vec3(.0001));
    vec2 uv=vec2(1.37*radial.x+.712*radial.z+radial.y,radial.y-radial.z*.826)*8.;
    uv+=.51*q.xz;
    float time=uTime*.353;
    vec2 wave=sin(uv.xy*1.231+time)+.531*sin(uv.yx*2.83-time*.89);
    float a=sin(uv.x*2.91+wave.y*1.67+time);
    float b=cos(uv.y*2.67+wave.x*1.69-time);
    float caustic=exp(-19.*sq(a+.85*b+.33*wave.x));
    float falloff=smoothstep(.486,.775,length(q.xz))*(1.-smoothstep(2.12,3.349,length(q)));
    wetLight*=1.+falloff*(caustic-.188)*(.406+.294*uBio);
  }
  result+=wetLight+4.*lab*lab*uWork;
  return vec4(result,c.a);
}
`
export const backdrop=/* glsl */`
// Wind advects suspended spray at two different distances, so the wisps
// have parallax relative to the cliff face and nearby geometry. The
// environment projections themselves remain stable when the wind blows.
float vapour(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloudBank(vec2 p,float t){
  mat2 turn=mat2(1.47,1.576,-1.576,1.47);
  p+=vec2(t,.194*t);
  float v=vapour(p);
  p=turn*p+vec2(9.427,-2.61);
  v+=.53*vapour(p-.298*t);
  p=turn*p;
  v+=.273*vapour(p+.27*t);
  v+=.147*vapour(turn*p);
  return smoothstep(.817,1.381,v);
}
float cascade(vec2 pos,vec4 ends,float seed){
  float y=(pos.y-ends.y)/(ends.w-ends.y);
  if(y<.0||y>1.)return .0;
  float x=pos.x-mix(ends.x,ends.z,sqrt(y));
  float width=.0019+.0017*y;
  if(abs(x)>width*2.7)return .0;
  // Falling water accelerates along the rock. Varying discharge breaks
  // the individual threads of water into smaller sunlit droplets.
  float t=seed+uTime*(.411+.157*fract(seed));
  float fall=1.6*sqrt(y+.068)-t;
  vec2 flow=vec2(x*617.,fall*14.);
  float stream=vapour(flow)+.44*vapour(flow*vec2(4.,2.15));
  float mask=exp(-sq(x/width))*smoothstep(.0,.13,y)*(1.-smoothstep(.762,1.,y));
  return (stream-.448)*mask;
}
vec3 ravineAir(vec3 lit,vec3 ray,vec2 uv,float storm){
  float depth=1./max(.31,-ray.z);
  vec3 o=cameraPosition-vec3(.0,1.32,-10.9);
  vec2 a=o.xy+ray.xy*(42.+o.z)*depth;
  vec2 b=o.xy+ray.xy*(76.+o.z)*depth;
  float mist=cloudBank(a*vec2(.115,.284),uTime*.118);
  float cloud=cloudBank(b*vec2(.079,.193)+13.33,-uTime*.081);
  float fog0=mist*exp(-sq((a.y+6.-1.4*storm)*.119))*(.084+.115*storm);
  float fog1=cloud*exp(-sq((b.y-1.)*.053))*(.071+.098*storm);
  float light=dot(uPower,vec3(.05,.037,.018));
  vec3 haze=mix(vec3(.406,.563,.49),vec3(.801,.921,.723),light);
  haze=mix(haze,vec3(.247,.411,.409),storm);
  lit=mix(lit,haze,fog0+fog1);
  float falls=cascade(uv,vec4(.6069,.369,.5987,.671),1.31)
             +cascade(uv,vec4(.664,.111,.667,.321),2.49)
             +cascade(uv,vec4(.454,.33,.449,.491),3.12)
             +cascade(uv,vec4(.403,.373,.395,.586),4.63);
  return lit+vec3(.703,.837,.827)*falls*(.27+.12*light);
}
float cylinderV(float y){
  // Ease into the canopy at extreme angles, never mirror the horizon.
  float t=abs(y-.5);
  return .5+sign(y-.5)*(min(t,.37)+.129*(1.-exp(-max(.0,t-.37)*7.752)));
}
vec3 exterior(vec3 d){
  // The skyline, canopy and floodplain lie at different effective distances.
  // Their bearings are aligned in world space, including in secondary rays.
  vec3 a=normalize(d+(cameraPosition-vec3(0.,1.32,-10.9))/96.);
  vec3 b=normalize(d+(cameraPosition-vec3(-2.,1.37,-3.22))/38.);
  vec3 c=normalize(d+(cameraPosition-vec3(0.,1.52,5.45))/35.);
  vec2 uv0=vec2(.506+.371*atan(a.x,-a.z),.445-asin(a.y)*.678);
  vec2 uv1=vec2(.485+.496*atan(-b.z,-b.x),.446-asin(b.y)*.91);
  vec2 uv2=vec2(.511+.466*atan(-c.x,c.z),.481-asin(c.y)*.883);
  uv0.y=cylinderV(uv0.y);uv1.y=cylinderV(uv1.y);uv2.y=cylinderV(uv2.y);
  vec3 valley=textureLod(uRavine,uv0,.0).rgb;
  vec3 forest=textureLod(uWoods,uv1,.0).rgb;
  vec3 marsh=textureLod(uMarsh,uv2,.0).rgb;
  float split=smoothstep(-.123,.133,abs(d.z)-abs(d.x));
  vec3 tex=mix(forest,d.z<0.?valley:marsh,split);
  vec3 sky=pow(max(vec3(.001),tex),vec3(2.15));
  sky=mix(sky,vec3(luma(sky)),.178);
  float shade=1.-.81*smoothstep(.38,1.,-d.y);
  vec3 lit=sky*(1.116+uSky*.378)*vec3(.947,1.041,.953)+vec3(.008,.028,.021);
  lit*=1.-.263*split*step(.0,-d.z);
  float storm=smoothstep(.436,.99,uRain);
  lit=mix(lit,(sky*.581+vec3(.025,.051,.056))*vec3(.662,.942,1.026),storm);
  #ifndef PATH_TRACING
  if(d.z<.0&&split>.0&&uDay>.01){
    lit=mix(lit,ravineAir(lit,d,uv0,storm),split);
  }
  #endif
  lit=mix(lit,vec3(.409,.623,.493),.21*smoothstep(.516,1.,d.y));
  float q=length(d-uSun);
  lit+=uPower*(.49*exp(-q*17.)+.007*exp(-q*5.)+3.1*exp(-q*128.));
  vec3 dark=vec3(.007,.027,.059)*(.16+luma(sky)*2.1)+sky*vec3(.009,.013,.028);
  return shade*max(vec3(.0),mix(dark,lit,uDay)+uFlash*vec3(.58,.88,1.191)*(.7+sky));
}
`
export const vertex=/* glsl */`
${shared}
${driftGLSL}
attribute vec4 pigment,surface;
attribute vec2 lightUV,extent;
varying vec3 vPos,vN;
varying vec4 vPigment,vSurface,vST,vLight;
varying vec2 vBake;
void main(){
  vPigment=pigment;
  vSurface=surface;
  vPos=posed(position,uv.y);vN=normal;
  vST=vec4(uv,extent);
  vBake=lightUV;
  vLight=lightUV.x<0.?lighting(lightUV,position):vec4(0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
}
`
const shadowCode=/* glsl */`
float shade(vec3 p,vec3 n,float cosine,float seed){
  vec3 pos=(uLightMatrix*vec4(p+n*(.0028+.0016*(1.-cosine)),1.)).xyz*.5+.5;
  float bias=.000085+.000045*(1.-cosine);
  float compare=pos.z-bias;
  vec2 size=vec2(textureSize(uShadow,0));
  vec2 texel=pos.xy*size;
  float t=seed*6.2831853;
  vec2 off=vec2(cos(t),sin(t));
  mat2 stepper=mat2(-.737369,.67549,-.67549,-.737369);
  float delta=0.;
  for(int j=0;j<5;j++){
    float z=texelFetch(uShadow,ivec2(texel+off*(float(j)*.91)),0).r;
    delta=max(delta,pos.z-z);
    off=stepper*off;
  }
  float radius=clamp(delta*40.,.84,6.8);
  float visibility=0.;
  float slope=(1.-cosine)*.000108;
  for(int i=0;i<12;i++){
    float s=sqrt((float(i)+.5)/12.)*radius;
    float test=texelFetch(uShadow,ivec2(texel+off*s),0).x;
    visibility+=step(compare-slope*s,test);
    off=stepper*off;
  }
  return visibility/12.;
}
float specBRDF(vec3 n,vec3 L,vec3 V,float rough){
  vec3 h=normalize(L+V);
  float NoL=max(.001,dot(n,L)),NoV=max(.001,dot(n,V)),NoH=sat(dot(n,h));
  float a2=sq(rough*rough);
  float D=a2/sq(1.+(a2-1.)*NoH);
  float G=.5/max(.001,NoL*sqrt(NoV*NoV*(1.-a2)+a2)+NoV*sqrt(NoL*NoL*(1.-a2)+a2));
  return min(50.,D*G);
}
`
export const reflections=/* glsl */`
uniform bool uCapture;
${ROOMS.map(r=>'uniform samplerCube uProbe'+r.id+';').join('\n')}
vec3 projected(vec3 pos,vec3 ray,vec4 b){
  vec3 wall=mix(vec3(b.x,0.,b.y),vec3(b.z,2.88,b.w),step(vec3(0.),ray));
  vec3 d=(wall-pos)/(ray+vec3(1.e-8));
  vec3 center=vec3((b.x+b.z)*.5,1.43,(b.y+b.w)*.5);
  return pos+ray*max(.001,min(min(d.x,d.y),d.z))-center;
}
vec3 environment(vec3 pos,vec3 ray,float roughness){
  float level=clamp(roughness*8.15+.81,.5,7.);
  ${ROOMS.map(r=>'if(inside(pos.xz,'+rect(r)+')) return textureLod(uProbe'+r.id+',projected(pos,ray,'+rect(r)+'),level).rgb;').join('\n')}
  return vec3(.014,.019,.018)*uSky;
}
`
const instruments=/* glsl */`
// A common station clock and moving traces live inside the CRT glass.
float digit(vec2 p,int n,float aa){
  const int bits[10]=int[10](63,6,91,79,102,109,125,7,127,111);
  const vec2 centers[7]=vec2[7](vec2(0,-6),vec2(3,-3),vec2(3,3),vec2(0,6),vec2(-3,3),vec2(-3,-3),vec2(0,0));
  float d=100.;
  for(int j=0;j<7;j++){
    if((bits[n]&(1<<j))!=0) {
      vec2 q=abs(p-centers[j]);
      if(j==0||j==3||j==6)q=q.yx;
      d=min(d,max(q.x,q.y-2.46));
    }
  }
  return 1.-smoothstep(.72-aa,.83+aa,d);
}
vec3 crtDisplay(vec3 art,vec2 uv,float seed){
  vec2 panel=vec2(uv.x*4096.-2048.,uv.y*4096.);
  vec2 p=mod(panel,vec2(512.,384.));
  int channel=int(floor(panel.x/512.)+4.*floor(panel.y/384.));
  int id=channel%6;
  float aa=clamp(fwidth(panel.x)*.46,.18,2.1);
  float scan=sin(p.y*3.141592)*.073*(1.-smoothstep(.5,2.,aa));
  float refresh=fract(p.y/384.-uTime*.173+seed*.61);
  art*=.918+scan+.095*exp(-refresh*10.)+.017*sin(uTime*24.+seed*71.);
  if(p.y>342.&&p.y<363.&&p.x>391.&&p.x<482.) {
    float clock=46111.+floor(uTime);
    vec2 c=vec2((p.x-392.)/11.,p.y-352.);
    int idx=clamp(int(c.x),0,7);
    vec2 xy=vec2((fract(c.x)-.5)*11.,c.y);
    float k;
    if(idx%3==2)k=1.-smoothstep(.69,1.93,length(vec2(xy.x,abs(xy.y)-3.5)));
    else {
      int t=int(clock)/(idx<2?3600:idx<5?60:1)%(idx<2?24:60);
      k=digit(xy,idx%3==0?t/10:t%10,aa);
    }
    art+=vec3(.458,.705,.465)*k;
  }
  if(id==0&&channel!=12){
    float cycle=fract(uTime*.565);
    float d=distance(p,vec2(172.,178.));
    float echo=(1.-smoothstep(1.,3.,abs(d-48.*cycle)))*(1.-cycle);
    art+=vec3(.851,1.,.774)*(1.-smoothstep(4.,6.,d)+echo);
    int rh=int(77.+22.*sqrt(uRain));
    art+=vec3(.588,.865,.66)*(digit(p-vec2(407.,134.),rh/10,aa)+digit(p-vec2(419.,134.),rh%10,aa));
  }
  if(channel==15){
    float sweep=fract((p.y-64.)/252.-uTime*.246);
    if(p.x<308.&&p.x>28.&&p.y>62.&&p.y<314.){
      art+=vec3(.118,.885,.693)*(.106*exp(-sweep*18.)+.31*exp(-sweep*196.));
    }
  }else if(id==3) {
    vec2 a=p-vec2(170.,186.);
    float radius=length(a);
    float trail=fract(.184*uTime-atan(a.y,a.x)*.15915494);
    art+=vec3(.58,.278,.029)*(1.-smoothstep(115.,120.,radius))*(.21*exp(-trail*16.)+.67*exp(-trail*281.));
  }
  if(id==1||id==4||id==5){
    float x=fract(p.x/512.-uTime*.229+seed);
    art*=1.+1.97*exp(-x*58.);
  }
  return art;
}
`
export const fragment=/* glsl */`
${shared}
${shadowCode}
${reflections}
${instruments}
#ifdef PATH_TRACING
${backdrop}
${pathShader}
#endif
varying vec3 vPos,vN;
varying vec4 vPigment,vSurface,vST,vLight;
varying vec2 vBake;
uniform sampler2D uReflection,uBenchMap;
uniform mat4 uMirror,uBenchProjection;
uniform bool uReflecting,uMirrorValid,uBenchValid;
// Individual suspended flecks rise through the two depth strata at
// different speeds. Integrate their area when they get smaller than a pixel.
float flecks(vec2 st,float seed){
  st.x+=.057*sin(uTime*1.72+3.1*st.y+seed*11.);
  vec2 cell=floor(st),p=fract(st)-.5;
  float glow=hash(cell+seed);
  vec2 offset=vec2(hash(cell.yx+18.),hash(cell*5.2))-.5;
  float r=.029+.077*sq(glow),w=max(.021,.51*length(fwidth(st)));
  return smoothstep(.5,.91,glow)*sq(r/(r+w))*(1.-smoothstep(0.,r+w,length(p-.69*offset)));
}
void main(){
  vec3 pos=vPos;
  vec3 v=normalize(cameraPosition-pos);
  vec3 face=normalize(vN);
  vec3 n=face;
  float rough=vPigment.a,metal=vSurface.x,seed=vSurface.w;
  int type=int(vSurface.y+.5);
  bool led=type==7,crt=type==8;
  vec3 base=pow(vPigment.rgb,vec3(2.2));
  vec4 gi=vBake.x>0.?lighting(vBake,pos):vLight;
  float occ=sat(gi.w);
  vec3 emit=vec3(0.);
  if(type==6)emit=base*vSurface.z*lampPower(pos);
  if(type==15||type==16||type==17){
    float angle=sat(dot(v,face)),rim=pow(1.-angle,2.);
    if(type==15){
      // The centre of the solution has the longest absorption path.
      // The surface, meniscus and round bottom carry a brighter band.
      float height=vST.w;
      float swirl=sin(pos.y*112.+sin(pos.z*65.+uTime*.57)+1.4*sin(pos.x*47.-uTime*.42));
      vec2 q=vec2(vST.z*28.,height*8.-uTime*.39);
      float fleck=flecks(q,seed)+.59*flecks(1.71*q+.048*v.xy+vec2(.714,-uTime*.49),seed+.718);
      float edge=pow(1.-angle,.78);
      float film=smoothstep(.86,.99,height)+.66*(1.-smoothstep(0.,.195,height));
      float surface=smoothstep(.52,.96,n.y);
      float mist=.67+.17*swirl+.139*sin(31.*height+3.119*swirl+uTime*.294);
      vec3 chroma=mix(pow(base,vec3(1.523)),base,sat(.352*edge+.28*film));
      emit=vSurface.z*(chroma*(.127+.208*edge+.319*film+.158*mist+.24*surface)+
           sqrt(base)*(.013+.39*rim+.035*film+3.714*fleck));
      base*=.016;
    }else if(type==16){
      float t=vST.w,a=vST.z*6.2831853;
      float canals=abs(sin(a*8.+sin(12.*t)*.113+sin(28.*t)*.051));
      float ribs=exp(-canals*canals*28.);
      float folds=.5+.5*cos(a*48.+2.*sin(t*16.+a*8.));
      float tissue=.5+.5*sin(a*79.+sin(t*44.))*sin(t*71.+a*17.);
      float veil=.093+.162*folds+.141*tissue+.386*smoothstep(.4,.99,t);
      float flare=.5+.5*cos(t*11.-uTime*1.15);
      float aureole=exp(-sq((t-.127)*23.))+1.64*exp(-sq(t*39.));
      float organs=pow(.5+.5*cos(a*8.+.379*sin(17.*t)),3.)*exp(-sq((t-.35)*4.3));
      float shade=.56+.44*sq(sat(.53+face.y*.55));
      emit=base*vSurface.z*(veil+.28*ribs+rim*1.41)*shade;
      emit+=sqrt(base)*(.146+.57*flare)*(ribs*(.4+1.17*rim)+.89*aureole+.493*rim);
      emit+=vec3(1.,.51,.137)*(.78*pow(tissue,8.)*(1.-t)+.175*organs*flare);
      base*=.066;
    }else{
      float drift=.75+.21*sin(pos.y*12.61+seed*3.1-uTime*1.29);
      emit=base*vSurface.z*(drift+.28*rim)*(.26+.74*sat(.5+.49*dot(n,vec3(.67,.68,.305))));
      base*=.129;
    }
    emit*=uBio;
  }
  if(led){
    float blink=seed>.56?smoothstep(.17,.18,fract(seed*757.+uTime*(.27+seed*.5))):1.;
    emit=base*vSurface.z*mix(.065,1.,blink);
  }
  // Blend samples, not texture coordinates, across curved metalwork.
  vec3 weights=pow(max(abs(n),vec3(.0001)),vec3(4.));
  weights/=weights.x+weights.y+weights.z;
  vec2 uvX=pos.zy,uvY=pos.xz,uvZ=pos.xy;
  vec2 offset=vec2(seed*1.067,seed*4.);
  vec2 uv=weights.x>weights.y&&weights.x>weights.z?uvX:weights.y>weights.z?uvY:uvZ;
  float wear=texture(uSteel,uvX*.754+offset).r*weights.x
            +texture(uSteel,uvY*.754+offset).r*weights.y
            +texture(uSteel,uvZ*.754+offset).r*weights.z;
  vec3 paint=texture(uPaint,uvX*1.08+offset).rgb*weights.x
            +texture(uPaint,uvY*1.08+offset).rgb*weights.y
            +texture(uPaint,uvZ*1.08+offset).rgb*weights.z;
  float scratches=smoothstep(.29,.571,wear);
  vec2 ends=(1.-abs(vST.zw))*abs(vST.xy);
  float edge=vST.x<0.&&vST.x!= -1.?min(ends.x,ends.y):1.;
  float chip=sat((.0064-edge)*176.)*smoothstep(.239,.35,wear);
  vec3 markings=vec3(1.);
  if(vST.x>=0.){
    vec3 graphic=texture(uArt,vST.xy).rgb;
    markings=pow(graphic,vec3(2.17));
    if(crt){
      emit=crtDisplay(markings,vST.xy,seed)*vSurface.z;
      base=vec3(.009,.013,.011);
      markings=vec3(1.);
    }
  }
  float h=(wear-.23)*.00064;
  if(type==0||type==1||type==2||type==10||type==18){
    vec3 damage=clamp(paint/vec3(.933,.884,.78),vec3(.34),vec3(1.12));
    float speck=1.-smoothstep(.55,.818,paint.g);
    float exposed=clamp(chip*1.14+speck*.67,0.,1.);
    if(type==0||type==10) {
      base*=mix(vec3(1.),damage*damage*sqrt(damage),type==10?.33:.92);
      base*=.791+.76*wear;
      base=mix(base,vec3(.114,.089,.073),exposed*.86);
      rough+=.65*(wear-.246)-.19*chip;
      metal+=.37*chip;
      h+=.00058*(paint.g-.89);
    }else{
      base*=.67+1.33*wear;
      base+=.10*scratches+.255*chip;
      rough+=.78*(wear-.235);
      h*=type==2?1.93:.82;
      if(type==2){
        float patina=texture(uSteel,uv*.368+offset).r-.254;
        float gouge=texture(uSteel,uv*vec2(1.76,.673)-offset).r-.24;
        float axis=inside(pos.xz,labLimits)||inside(pos.xz,${rect(STORE)})?pos.z-(labLimits.y+labLimits.w)*.5:pos.x;
        float polish=1.-smoothstep(.14,.83,abs(axis)+patina*.62);
        base*=clamp(.992+patina*3.87+gouge*1.96,.565,1.68);
        base+=scratches*.129;
        metal+=polish*.158;
        rough+=patina*1.597+gouge*.872-.107*polish;
        h+=patina*.0031+.00079*gouge;
      }
    }
  }
  if(type==4||type==11) {
    vec2 l=uv*2150.;
    float weave=sin(l.x)*cos(l.y);
    base*=.645+1.48*wear+.071*weave;
    h+=weave*.00005;
    rough+=.61*(wear-.24);
  }
  if(type==12) {
    float band=sin(uv.y*671.+14.*sin(uv.x*2.+seed*4.)+wear*4.);
    base*=.738+wear+.15*band;
  }
  if(type==14&&abs(face.y)>.6){
    vec2 cell=vST.zw*vec2(12.,10.);
    vec2 spacing=abs(fract(cell)-.5);
    float wire=smoothstep(.456,.503,max(spacing.x,spacing.y));
    base*=.72+.57*hash(floor(cell));
    base+=wire*vec3(.172,.135,.11);
    base+=.0147*sq(sin(cell.y*47.124));
  }
  if(type==9){
    float s=abs(vST.z*2.-1.),t=vST.w;
    float edgeRib=1.-smoothstep(.004,.061,s);
    float z=t-s*(.316-.167*t)+s*s*.066;
    float lateral=pow(.5+.5*cos(z*48.+2.*sin(t*3.)),14.);
    float tissue=texture(uPaint,vec2(z*1.72,s)+seed).g;
    float fibers=pow(.5+.5*cos(z*234.+s*18.),4.);
    float veins=(lateral*.35+.89*edgeRib)*(1.-.73*s);
    base*=.316+.43*t+.46*wear+.374*tissue+fibers*.052+.12*sin(z*48.);
    base+=vec3(.053,.081,.013)*veins;
    base*=vec3(1.,.992,1.16);
    rough=.366+.38*wear-.13*edgeRib;
    h+=.000169*veins+.000043*fibers;
  }
  base*=markings;
  if(led)emit*=markings;
  rough=clamp(rough,.106,.977);
  // Screen-space derivatives form the surface gradient of the height field.
  vec3 dpdx=dFdx(pos),dpdy=dFdy(pos);
  vec3 rx=cross(dpdy,face),ry=cross(face,dpdx);
  float det=dot(dpdx,rx);
  vec3 bump=(dFdx(h)*rx+dFdy(h)*ry)*sign(det)/max(1.e-10,abs(det));
  if(type<5||type==11||type==9||type==18)n=normalize(face-clamp(bump,vec3(-.25),vec3(.25)));
  vec3 sunDirection=uSun;
  #ifdef PATH_TRACING
    sunDirection=sampleSun();
  #endif
  float nv=sat(dot(n,v)),nl=dot(n,sunDirection);
  vec3 f0=mix(vec3(.038),base,metal);
  vec3 F=f0+(1.-f0)*pow(1.-sat(dot(v,normalize(sunDirection+v))),5.);
  vec3 color=base*gi.rgb*(1.-.52*metal);
  color+=base*(.0011+.0037*occ);
  vec3 direct=vec3(0.);
  if(nl>0.&&uDay>.001){
    #ifdef PATH_TRACING
      float s=visibleSun(pos,face,sunDirection);
    #else
      float s=shade(pos,face,max(.015,dot(face,uSun)),interleaved(gl_FragCoord.xy+uFrame*5.5882));
    #endif
    if(s>.001){
      #ifdef PATH_TRACING
      direct=s*uPower*nl;
      #else
      vec3 l=(uTreeMatrix*vec4(pos,1.)).xyz*.5+.5;
      float blocker=clamp((l.z-textureLod(uCanopy,l.xy,0.).x)*76.,0.,12.);
      float leaves=canopy(pos,1.95+blocker*.533);
      direct=s*uPower*nl*mix(vec3(.01,.021,.007),vec3(1.),leaves);
      #endif
    }
    color+=direct*((1.-metal*.92)*base+F*specBRDF(n,sunDirection,v,rough));
  } else if(type==9) {
    color+=base*max(0.,-nl)*uPower*.39*shade(pos,-face,.6,.5)*canopy(pos,3.);
  }
  vec3 fres=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  #ifdef PATH_TRACING
  if(rough<.89&&type!=6&&type!=7)
    color+=indirectSpecular(pos,face,n,v,f0,rough);
  else color+=fres*gi.rgb*.741;
  #else
  vec3 refl=gi.rgb*.741;
  if(!uCapture&&rough<.89){
    vec3 bounced=reflect(-v,n);
    vec3 env=environment(pos,bounced,rough);
    if(type==2&&face.y>.94&&pos.y<.03&&uMirrorValid&&!uReflecting){
      vec4 q=uMirror*vec4(pos,1.);
      vec2 tex=q.xy/q.w*.5+.5;
      tex+=n.xz*.106;
      float edgeFade=1.-smoothstep(.415,.496,max(abs(tex.x-.5),abs(tex.y-.5)));
      float level=clamp(.711+rough*8.15,1.45,6.3);
      vec2 blur=vec2(0.,.042*rough);
      vec3 floorRefl=textureLod(uReflection,tex,level).rgb*.5;
      floorRefl+=textureLod(uReflection,tex+blur,level).rgb*.25;
      floorRefl+=textureLod(uReflection,tex-blur,level).rgb*.25;
      env=mix(env,floorRefl*1.26,edgeFade);
    }
    if(type==18&&face.y>.94&&uBenchValid&&!uReflecting){
      vec4 q=uBenchProjection*vec4(pos,1.);
      vec2 tex=.5+.5*q.xy/q.w+n.xz*.052;
      float fade=1.-smoothstep(.434,.5,max(abs(tex.x-.5),abs(tex.y-.5)));
      float mip=clamp(.61+rough*12.7,1.05,5.);
      vec3 mirror=textureLod(uBenchMap,tex,mip).rgb;
      env=mix(env,mirror*1.162,fade);
    }
    float envOcc=smoothstep(.04,.91,occ);
    refl=mix(refl,env*(.35+.65*envOcc),sat(.96-rough*.36));
  }
  color+=fres*refl;
  #endif
  color+=emit;
  if(pos.y>3.1 && pos.z< -5.3 && pos.z> -6.5 && pos.x>3.545 && pos.x<7.475){
    int bay=clamp(int((pos.x-3.545)/1.31),0,2);
    vec3 d=pos-vec3(4.2+1.31*float(bay),4.97,-6.14);
    if(d.y<.014)color+=uGrow[bay]*vec3(.72,1.,.67)*(base+.08)*max(0.,1.-length(d.xz)*1.95)/(.026+d.y*d.y);
    if(abs(d.y+.94)<.12 && length(d.xz)<.23 && d.y<-.94+uWater[bay]*.002)
      color+=vec3(.01,.37,.63);
  }
  gl_FragColor=vec4(min(color,vec3(96.)),1.);
}
`
export const skyVert=/* glsl */`
varying vec3 ray;
void main(){
  ray=position;
  gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*ray,1.)).xyww;
}
`
export const skyFrag=/* glsl */`
${shared}
${backdrop}
varying vec3 ray;
void main(){gl_FragColor=vec4(exterior(normalize(ray)),0.);}
`
export const fullscreen=/* glsl */`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const glass=/* glsl */`
${shared}
${reflections}
varying vec3 vPos,vN;
varying vec4 vST;
void main(){
  vec3 v=normalize(cameraPosition-vPos);
  vec3 n=normalize(vN);
  float noV=sat(dot(n,v));
  vec3 d=reflect(-v,n);
  vec3 c=environment(vPos,d,.097);
  float scratch=texture(uSteel,vST.zw*.628+.21).r;
  float opacity=.073+.327*pow(1.-noV,4.)+max(0.,scratch-.29)*.29;
  float glint=pow(max(0.,dot(-v,uSun)),38.)*uDay;
  vec3 sun=vec3(1.,.693,.38)*(pow(scratch*2.7,3.)+.17)*glint*3.1;
  gl_FragColor=vec4(c+sun+vec3(.028,.036,.03)*uSky,opacity);
}
`
