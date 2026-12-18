import { UPPER } from '../scene/upper-plan.js'
import { shared } from './shaders.js'
import { rainGlass } from './weather.js'
// Integrate single scattering only inside the pressure vessel. End each ray
// at the first piece of opaque geometry or the hull bounds, whichever is nearer.
export const scatter=/* glsl */`
${shared}
varying vec2 st;
uniform mat4 uInvVP;
uniform sampler2D uDepth;
uniform vec3 uEye;
uniform int uSteps;
uniform vec4 uSpots[N_SPOTS],uCones[N_SPOTS];
uniform float uSpotPower[N_SPOTS];
float workMist(vec3 p){
  float sum=0.;
  for(int j=0;j<N_SPOTS;j++){
    vec3 q=p-uSpots[j].xyz;
    float r2=max(.00001,dot(q,q));
    float c=dot(q,uCones[j].xyz)*inversesqrt(r2);
    float beam=smoothstep(uCones[j].w-.016,uSpots[j].w,c);
    // Grille shadows broaden in the humid air.
    float slots=.774+.226*sin(89.*(q.x+q.z*.38-q.y*.297)*inversesqrt(r2+.082));
    sum+=uSpotPower[j]*beam*slots/(.097+r2);
  }
  return sum;
}
void main(){
  float depth=texture(uDepth,st).r;
  vec4 hit=uInvVP*vec4(st*2.-1.,depth*2.-1.,1.);
  vec3 ray=hit.xyz/hit.w-uEye;
  float dist=length(ray);
  vec3 dir=ray/dist;
  // A nearly horizontal ray must never flip direction at the horizon.
  vec3 positive=step(vec3(0.),dir);
  vec3 lo=vec3(hullLimits.x-.01,-.03,hullLimits.y-.03);
  vec3 hi=vec3(hullLimits.z+.01,${(UPPER.y+UPPER.clearance+.03).toFixed(4)},hullLimits.w+.03);
  vec3 travel=mix(uEye-lo,hi-uEye,positive);
  vec3 bounds=travel/max(abs(dir),vec3(1.e-8));
  float end=clamp(min(bounds.x,min(bounds.y,bounds.z)),0.,dist);
  float ds=end/float(uSteps);
  vec3 origin=(uLightMatrix*vec4(uEye,1.)).xyz*.5+.5;
  vec3 stepS=(uLightMatrix*vec4(dir*ds,0.)).xyz*.5;
  float accum=0.;
  float off=fract(interleaved(gl_FragCoord.xy)+.618034*uFrame);
  vec3 pos=origin+stepS*off;
  vec3 plantStep=(uTreeMatrix*vec4(dir*ds,0.)).xyz*.5;
  vec3 plant=(uTreeMatrix*vec4(uEye,1.)).xyz*.5+.5+plantStep*off;
  float fall=1.;
  float delta=exp(-ds*.037);
  float task=0.;
  bool nearLab=uWork>.002&&max(uEye.x,uEye.x+dir.x*end)>labLimits.x+.44;
  vec3 p=uEye+dir*ds*off;
  for(int i=0;i<80;i++){
    if(i>=uSteps)break;
    float shadow=textureLod(uShadow,pos.xy,0.).x;
    float forestSun=step(plant.z,textureLod(uCanopy,plant.xy,0.).x);
    accum+=step(pos.z-.00003,shadow)*fall*(.067+.933*forestSun);
    if(nearLab)task+=workMist(p)*fall;
    p+=ds*dir;
    pos+=stepS;
    plant+=plantStep;
    fall*=delta;
  }
  float k=dot(dir,uSun);
  float phase=.38+.82/pow(1.43-1.26*k,1.30);
  float outside=-task*ds;
  if(dist>end+.35){
    float extLength=min(13.5,dist-end);
    float extStep=extLength/24.;
    vec3 dp=(uTreeMatrix*vec4(dir*extStep,0.)).xyz*.5;
    vec3 point=(uTreeMatrix*vec4(uEye+dir*end,1.)).xyz*.5+.5+dp*off;
    for(int i=0;i<24;i++){
      float lit=step(point.z,textureLod(uCanopy,point.xy,0.).x);
      outside+=lit*exp(-extStep*float(i)*.138);
      point+=dp;
    }
    outside*=extStep*(.416+.523*phase);
  }
  gl_FragColor=vec4(accum*ds*phase,end,dist,outside);
}
`
export const composite=/* glsl */`
${shared}
varying vec2 st;
uniform sampler2D uScene,uShafts,uHistory,uDepth;
uniform vec2 uClip;
uniform vec3 uEye;
uniform mat4 uInvVP;
uniform bool uStill;
uniform float uHistoryWeight,uAir;
${rainGlass}
float rangeFromDepth(float x){return uClip.x*uClip.y/(uClip.y-x*(uClip.y-uClip.x));}
void main(){
  vec4 raw=texture(uScene,st);
  vec3 c=raw.rgb;
  float outside=1.-smoothstep(.425,.941,raw.a);
  if(outside>.01&&uWet>.001){
    vec4 farPoint=uInvVP*vec4(st*2.-1.,1.,1.);
    vec3 direction=normalize(farPoint.xyz/farPoint.w-uEye);
    c=mix(c,wetWindow(c,st,direction),outside);
  }
  vec2 step0=1./vec2(textureSize(uShafts,0));
  vec4 center=texture(uShafts,st);
  float mist=center.x*1.6;
  float weight=1.6;
  for(int j=0;j<4;j++){
    vec2 shift=vec2(j==0?-1.:j==1?1.:0.,j==2?-1.:j==3?1.:0.);
    vec3 spl=texture(uShafts,st+shift*step0).rgb;
    float k=1./(1.+40.*abs(spl.y-center.y));
    mist+=spl.x*k;
    weight+=k;
  }
  mist=mist/weight;
  float dist=rangeFromDepth(texture(uDepth,st).r);
  float ratio=sat(dist/max(.001,center.z*.78));
  c*=exp(-uAir*.014*center.y*ratio);
  vec3 ambient=vec3(.055,.058,.061)*uSky+vec3(.054,.034,.021)*uLamp;
  vec2 edge=min(uEye.xz-labLimits.xy,labLimits.zw-uEye.xz);
  float lab=smoothstep(-.15,1.09,edge.x)*smoothstep(-.14,.32,edge.y);
  ambient=mix(ambient,vec3(.012,.036,.042)*uBio+vec3(.063,.043,.027)*uWork,lab);
  c+=ambient*(1.-exp(-.027*center.y*ratio))*uAir;
  c+=uPower*vec3(1.,.92,.76)*(.0084*uAir*mist)*ratio*(1.-.674*outside);
  c+=uPower*vec3(.87,.914,.765)*(.00264*uAir*max(0.,center.w))*outside;
  c+=vec3(1.,.559,.249)*uWork*uAir*.237*max(0.,-center.w)*ratio;
  vec4 info=vec4(c,sq(luma(c)));
  // Subpixel jitter converges on static parts of the room. Keep a much
  // shorter history on wind-blown leaves and the moving tentacles in glass.
  float reactive=max(outside,smoothstep(1.13,1.44,raw.a));
  float history=uStill?uHistoryWeight:mix(uHistoryWeight,min(.461,uHistoryWeight),reactive);
  if(history>0.)info=mix(info,texture(uHistory,st),history);
  gl_FragColor=info;
}
`
// A guide made from the first two moments of the *unfiltered* samples
// distinguishes noisy highlights from fine but stable decals and CRT traces.
// Filter only the displayed estimate; keep the history unbiased.
export const denoise=/* glsl */`
${shared}
varying vec2 st;
uniform sampler2D uSource,uDepth;
uniform float uCount;
uniform vec2 uClip;
float distanceOf(vec2 p){
  return uClip.x*uClip.y/(uClip.y-texture(uDepth,p).r*(uClip.y-uClip.x));
}
float uncertainty(vec4 moment){
  return sqrt(max(0.,moment.w-1.026*sq(luma(moment.rgb)))/max(1.,uCount-1.));
}
void main(){
  vec2 texel=1./vec2(textureSize(uSource,0));
  vec4 center=texture(uSource,st);
  float y=luma(center.rgb),d=distanceOf(st),sigma=uncertainty(center);
  float strength=smoothstep(.017,.117,sigma/(.009+y));
  vec3 sum=center.rgb;
  float total=1.;
  if(strength>.001){
    for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
      if(i==0&&j==0)continue;
      vec2 off=vec2(i,j);
      vec2 p=st+texel*off;
      vec4 c=texture(uSource,p);
      float other=luma(c.rgb);
      float dd=abs(distanceOf(p)-d)/(.014+.028*d);
      float diff=length(center.rgb-c.rgb)/(.002+.081*min(y,other)+2.4*(sigma+uncertainty(c)));
      float weight=exp(-dot(off,off)*.295-dd*dd-diff*diff);
      sum+=weight*c.rgb;
      total+=weight;
    }
  }
  gl_FragColor=vec4(mix(center.rgb,sum/total,.977*strength),1.);
}
`
// Dual-filter bloom pyramid in scene-linear HDR.
export const reduce=/* glsl */`
varying vec2 st;
uniform sampler2D uSource;
uniform bool uBright;
void main(){
  vec2 t=.93/vec2(textureSize(uSource,0));
  vec3 a=texture(uSource,st+t).rgb+texture(uSource,st-t).rgb;
  vec3 b=texture(uSource,st+vec2(t.x,-t.y)).rgb+texture(uSource,st+vec2(-t.x,t.y)).rgb;
  vec3 c=.15*(a+b)+.4*texture(uSource,st).rgb;
  if(uBright){
    float y=max(max(c.r,c.g),c.b);
    c*=smoothstep(.26,1.3,y);
    c=min(c,vec3(17.));
  }
  gl_FragColor=vec4(c,1.);
}
`
export const expand=/* glsl */`
varying vec2 st;
uniform sampler2D uLow,uDetail;
void main(){
  vec2 t=.72/vec2(textureSize(uLow,0));
  vec3 a=(texture(uLow,st+t)+texture(uLow,st-t)).rgb;
  vec3 b=(texture(uLow,st+vec2(t.x,-t.y))+texture(uLow,st+vec2(-t.x,t.y))).rgb;
  vec3 blurred=.25*(a+b);
  gl_FragColor=vec4(mix(texture(uDetail,st).rgb,blurred,.75),1.);
}
`
export const finish=/* glsl */`
${shared}
varying vec2 st;
uniform sampler2D uSource,uBloom;
uniform float uExposure,uGrain,uGlow;
vec3 film(vec3 x){
  // Luminance-preserving toe and a gently desaturating shoulder.
  vec3 a=x*(2.25*x+.077);
  vec3 b=x*(2.24*x+.666)+.158;
  vec3 c=a/b;
  return clamp(c,0.,1.);
}
void main(){
  vec2 unit=1./vec2(textureSize(uSource,0));
  vec2 p=st*2.-1.;
  vec2 lens=p*unit*.41*dot(p,p);
  vec3 c=texture(uSource,st).rgb;
  c.r=texture(uSource,st+lens).r;
  c.b=texture(uSource,st-lens).b;
  vec3 bloom=texture(uBloom,st).rgb;
  vec3 scatter=bloom*vec3(1.18,.92,.75);
  vec2 dirtUV=p*vec2(unit.y/unit.x,1.)*.56;
  float dirt=texture(uSteel,dirtUV+.37).r;
  scatter*=.847+dirt*.619;
  float corners=dot(p,p);
  float vig=1.0-.328*smoothstep(.22,2.16,corners);
  c=(c+scatter*(.178*uGlow))*uExposure*vig;
  c=mix(c,vec3(luma(c)),.105);
  c=film(c);
  c=pow(c,vec3(.466,.463,.46));
  c=mix(c,vec3(luma(c)),.043);
  vec3 toe=vec3(.034,.033,.031);
  c+=toe*sq(1.-luma(c));
  c*=vec3(1.,.986,.95);
  vec2 sensor=gl_FragCoord.xy+mod(floor(uTime*24.),32.)*4.238;
  float grain=hash(sensor)+hash(sensor*vec2(.55,.53)+19.)-1.;
  c+=grain*uGrain*.039*(.55+.45*sin(luma(c)*3.14159));
  gl_FragColor=vec4(c,1.);
}
`
