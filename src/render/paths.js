import {windows,UPPER} from '../scene/upper-plan.js'
// Progressive hybrid path tracing. Rasterization gives the primary hit, then
// stochastic GGX paths are intersected against the actual triangle hierarchy.
// The diffuse term at each vertex of the path uses the baked irradiance field.
export const pathShader=/* glsl */`
uniform highp sampler2D uTree;
uniform sampler2D uFronds,uBark;
uniform int uAttributes;
uniform float uSample;
struct Hit {
  float t;
  int triangle;
  vec3 bary;
};
struct Surface {
  vec3 n;
  vec3 base;
  vec3 gi;
  vec3 emit;
  float metal;
  float rough;
};
vec4 fetchTree(int i){
  return texelFetch(uTree,ivec2(i&4095,i>>12),0);
}
vec2 leafCoords(int kind,vec2 uv){
  return (vec2(float(kind%2),float(kind/2))+.007+.986*vec2(uv.x,1.-uv.y))*.5;
}
bool plantVisible(ivec4 tri,vec3 w,vec3 p){
  if(p.x> -2.45&&p.x<2.31&&p.z> -11.321&&p.z<5.761&&p.y<3.115&&p.y>-.324)return false;
  int kind=-tri.w-32;
  if(kind<0||kind>3)return true;
  vec2 uv=fetchTree(tri.x+uAttributes).xy*w.x+fetchTree(tri.y+uAttributes).xy*w.y+
          fetchTree(tri.z+uAttributes).xy*w.z;
  return textureLod(uFronds,leafCoords(kind,uv),.5).a>=(kind==0?.504:.547);
}
vec3 unpackNormal(float code){
  vec2 p=vec2(mod(code,4096.),floor(code/4096.))*(2./4095.)-1.;
  vec3 v=vec3(p,1.-abs(p.x)-abs(p.y));
  v.xy+=mix(vec2(1.),vec2(-1.),step(vec2(0.),v.xy))*max(0.,-v.z);
  return normalize(v);
}
float lowerBlind(vec3 origin,vec3 direction){
  if(uBlinds<.0001||abs(direction.x)<.00001)return 1e4;
  float t=(-2.379-origin.x)/direction.x;
  vec3 p=origin+t*direction;
  if(t<=0.)return 1e4;
  bool bridge=abs(p.z+8.7)<1.4165;
  float z=abs(p.z+3.25);
  if(!bridge&&min(z,abs(z-1.84))>.805)return 1e4;
  float height=bridge?1.656:1.68;
  float level=p.y-(bridge?1.492:1.606)-(.5-uBlinds)*height;
  if(abs(level)<.0185)return t;
  if(level<0.||level>uBlinds*height)return 1e4;
  return fract(level*(24./height))<.72?t:1e4;
}
float blindHit(vec3 o,vec3 d){
  if(uBlinds<.0001)return 1e4;
  float best=lowerBlind(o,d);
  float bottom=${(UPPER.y+2.42).toFixed(3)}-1.82*uBlinds;
  const vec4 panes[7]=vec4[7](${windows.map(([x,z,a,w])=>'vec4('+[x+.19*Math.sin(a),z+.19*Math.cos(a),w/2+.045,Math.abs(Math.sin(a))].map(v=>v.toFixed(5)).join(',')+')').join(',')});
  for(int j=0;j<7;j++){
    vec4 pane=panes[j];
    bool side=pane.w>.5;
    float denom=side?d.x:d.z;
    if(abs(denom)<.00001)continue;
    float t=(side?pane.x-o.x:pane.y-o.z)/denom;
    if(t<=0.||t>=best)continue;
    vec3 p=o+t*d;
    if(abs(side?p.z-pane.y:p.x-pane.x)>pane.z)continue;
    float h=p.y-bottom;
    if(h>=0.&&h<=1.82*uBlinds&&(h<.042||fract(h*24./1.82)<.92))best=t;
  }
  return best;
}
Hit intersectScene(vec3 o,vec3 d,bool anyHit){
  Hit h=Hit(blindHit(o,d),-1,vec3(0.));
  if(h.t<1e3){
    h.triangle=-2;
    if(anyHit)return h;
  }
  vec3 invD=1./mix(d,vec3(.0000001),lessThan(abs(d),vec3(.0000001)));
  int stack[32],top=0,node=0;
  // Bounded in addition to the explicit stack for robust driver execution.
  for(int iteration=0;iteration<1250;iteration++){
    vec4 lo=fetchTree(node),hi=fetchTree(node+1);
    vec3 a=(lo.xyz-o)*invD,b=(hi.xyz-o)*invD;
    vec3 near3=min(a,b),far3=max(a,b);
    float t0=max(max(near3.x,near3.y),max(.0,near3.z));
    float t1=min(min(far3.x,far3.y),min(h.t,far3.z));
    if(t0<=t1){
      if(lo.w>=0.){
        int axis=int(fract(lo.w)*4.);
        bool reverse=d[axis]<0.;
        stack[top++]=reverse?int(lo.w):int(hi.w);
        node=reverse?int(hi.w):int(lo.w);
        continue;
      }
      int start=int(-lo.w);
      for(int i=0;i<int(hi.w);i++){
        ivec4 idx=ivec4(fetchTree(start+i));
        vec3 p0=fetchTree(idx.x).xyz;
        vec3 e1=fetchTree(idx.y).xyz-p0;
        vec3 e2=fetchTree(idx.z).xyz-p0;
        vec3 s=cross(d,e2);
        float det=dot(e1,s);
        if(abs(det)<1.e-11)continue;
        float inv=1./det;
        vec3 delta=o-p0;
        float u=dot(delta,s)*inv;
        if(u<0.||u>1.)continue;
        vec3 q=cross(delta,e1);
        float v=dot(d,q)*inv;
        if(v<0.||u+v>1.)continue;
        float t=dot(e2,q)*inv;
        if(t>.000078&&t<h.t){
          vec3 bary=vec3(1.-u-v,u,v);
          if(idx.w<0&&!plantVisible(idx,bary,o+d*t))continue;
          h.t=t;
          h.triangle=start+i;
          h.bary=bary;
          if(anyHit)return h;
        }
      }
    }
    if(top==0)break;
    node=stack[--top];
  }
  return h;
}
Surface readSurface(Hit h,vec3 p,vec3 dir,float lod){
  ivec4 tri=ivec4(fetchTree(h.triangle));
  vec3 w=h.bary;
  vec3 n=unpackNormal(fetchTree(tri.x).w)*w.x+
         unpackNormal(fetchTree(tri.y).w)*w.y+
         unpackNormal(fetchTree(tri.z).w)*w.z;
  n=normalize(n);
  if(dot(n,dir)>0.)n=-n;
  vec4 a=fetchTree(tri.x+uAttributes),b=fetchTree(tri.y+uAttributes),c=fetchTree(tri.z+uAttributes);
  vec4 st=a*w.x+b*w.y+c*w.z;
  if(tri.w<0){
    // At a reflected leaf the path terminates in direct + sky lighting.
    // Using its exact location keeps parallax and shadows on the deck.
    int kind=-tri.w-32;
    vec3 rgb;
    if(kind<0){
      rgb=kind==-2?vec3(.236,.286,.115):textureLod(uBark,st.xy,lod).rgb*vec3(.714,.831,.809);
    }else if(kind<4){
      rgb=textureLod(uFronds,leafCoords(kind,st.xy),lod).rgb;
      if(kind==0)rgb*=vec3(.727,.869,.621);
      if(kind==1)rgb*=vec3(1.088,1.173,.97);
      if(kind==3)rgb*=vec3(.655,.832,.771);
    }else if(kind==4)rgb=mix(vec3(.126,.261,.115),vec3(.381,.538,.194),st.w);
    else rgb=kind==5?vec3(.688,.142,.06):vec3(.984,.586,.086);
    float nl=dot(n,uSun);
    float shine=max(.0,nl)+(kind<0?0.:.57)*max(.0,-nl);
    float shade=canopy(p+uSun*.018,1.81);
    vec3 ambient=vec3(.61,.778,.716)*(.624+.374*n.y)*uSky;
    ambient+=vec3(.115,.219,.46)*(.23*(1.-uDay));
    vec3 light=pow(rgb,vec3(2.07))*st.z*(ambient+shade*shine*uPower*.637);
    return Surface(n,vec3(0.),vec3(0.),light,0.,-1.);
  }
  vec3 gi=a.x>=0.?lighting(st.xy,p).rgb:
      lighting(a.xy,p).rgb*w.x+lighting(b.xy,p).rgb*w.y+lighting(c.xy,p).rgb*w.z;
  vec4 pigment=fetchTree(tri.w),material=fetchTree(tri.w+1);
  vec3 base=pow(pigment.rgb,vec3(2.2));
  vec3 emit=vec3(0.);
  int type=int(material.y+.5);
  if(type==6)emit=base*material.z*lampPower(p);
  if(type>=15&&type<=17)emit=base*material.z*uBio;
  if(type==15)emit=pow(base,vec3(1.299))*material.z*uBio*.57;
  if(type==7){
    float seed=material.w;
    float blink=seed>.56?smoothstep(.17,.18,fract(seed*757.+uTime*(.27+seed*.5))):1.;
    emit=base*material.z*mix(.065,1.,blink);
  }
  if(st.z>=0.){
    vec3 ink=pow(textureLod(uArt,st.zw,lod).rgb,vec3(2.17));
    if(type==8){
      emit=ink*material.z;
      base=vec3(.009,.013,.011);
    }else{
      base*=ink;
      if(type==7)emit*=ink;
    }
  }
  return Surface(n,base,gi,emit,material.x,pigment.w);
}
mat3 tangentSpace(vec3 n){
  vec3 x=normalize(cross(abs(n.y)>.95?vec3(1,0,0):vec3(0,1,0),n));
  return mat3(x,cross(n,x),n);
}
vec2 sequence(float dim){
  // Cranley-Patterson rotations of a two-dimensional low-discrepancy sequence.
  vec2 seed=gl_FragCoord.xy+dim*vec2(34.393,140.993);
  return fract(vec2(hash(seed),hash(seed+vec2(2.31,73.43)))+
    (uSample+1.)*vec2(.754877666,.56984029));
}
vec2 unitDisk(vec2 u){
  float t=6.283185307*u.x;
  return vec2(cos(t),sin(t))*sqrt(u.y);
}
vec3 sampleSun(){
  return normalize(uSun+tangentSpace(uSun)*vec3(unitDisk(sequence(18.))*.00465,0.));
}
float visibleSun(vec3 p,vec3 n,vec3 direction){
  Hit h=intersectScene(p+n*.000295+direction*.000121,direction,true);
  return h.triangle==-1?1.:0.;
}
// Sample the GGX distribution of normals visible to the incident ray. The
// height-correlated masking term below is divided by the sampling density.
vec3 sampleGGX(vec3 n,vec3 v,float alpha,vec2 xi){
  mat3 basis=tangentSpace(n);
  vec3 vh=normalize((v*basis)*vec3(alpha,alpha,1.));
  float s=dot(vh.xy,vh.xy);
  vec3 t=s>1e-8?vec3(-vh.y,vh.x,0.)*inversesqrt(s):vec3(1,0,0);
  vec3 b=cross(vh,t);
  vec2 r=unitDisk(xi);
  r.y=mix(sqrt(max(0.,1.-r.x*r.x)),r.y,.5+.5*vh.z);
  vec3 h=r.x*t+r.y*b+sqrt(max(0.,1.-dot(r,r)))*vh;
  return basis*normalize(vec3(h.xy*alpha,max(.0001,h.z)));
}
vec3 indirectSpecular(vec3 position0,vec3 face,vec3 n,vec3 viewDir,vec3 f0,float rough){
  vec3 p=position0,v=viewDir,total=vec3(0.),weight=vec3(1.);
  for(int bounce=0;bounce<3;bounce++){
    float alpha=rough*rough;
    vec3 h=sampleGGX(n,v,alpha,sequence(3.+float(bounce)*1.71));
    vec3 d=reflect(-v,h);
    float nl=dot(n,d),nv=max(.0001,dot(n,v));
    if(nl<=0.||dot(d,face)<0.)break;
    float gv=sqrt(1.+alpha*alpha*(1./(nv*nv)-1.));
    float gl=sqrt(1.+alpha*alpha*(1./(nl*nl)-1.));
    weight*=(f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.))*(1.+gv)/(gl+gv);
    float peak=max(weight.x,max(weight.y,weight.z));
    if(peak<.003)break;
    vec3 origin=p+face*.000319+d*.000116;
    Hit hit=intersectScene(origin,d,false);
    if(hit.triangle==-1){
      // The solar disc is already integrated via next-event estimation.
      total+=weight*min(exterior(d),vec3(3.21));
      break;
    }
    if(hit.triangle==-2){
      total+=weight*vec3(.11,.092,.075)*(.28*uSky+.16*uLamp);
      break;
    }
    p=origin+d*hit.t;
    Surface surf=readSurface(hit,p,d,min(3.,.22+2.35*rough+float(bounce)));
    if(surf.rough<0.){
      total+=weight*min(surf.emit,vec3(4.));
      break;
    }
    vec3 l=surf.base*(surf.gi*(1.-.52*surf.metal)+.003)+surf.emit;
    n=surf.n;face=n;v=-d;
    rough=clamp(surf.rough,.15,.961);
    f0=mix(vec3(.038),surf.base,surf.metal);
    float sunCos=dot(n,uSun);
    if(sunCos>.0&&uDay>.001){
      vec3 light=(uLightMatrix*vec4(p+n*.0025,1.)).xyz*.5+.5;
      float sun=step(light.z-.000092,textureLod(uShadow,light.xy,0.).x)*canopy(p,2.);
      vec3 F=f0+(1.-f0)*pow(1.-sat(dot(v,normalize(uSun+v))),5.);
      l+=sun*sunCos*uPower*((1.-.92*surf.metal)*surf.base+F*specBRDF(n,uSun,v,rough));
    }
    // Clamp the energy of very small glints before progressive accumulation.
    total+=min(vec3(5.5),weight*min(l,vec3(15.)));
    if(peak<.145&&surf.metal<.41){
      total+=weight*f0*surf.gi;
      break;
    }
  }
  return total;
}
`
