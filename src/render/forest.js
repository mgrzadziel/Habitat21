import * as T from 'three'
import {forestGeometry} from '../scene/exterior.js'
import {shared} from './shaders.js'

// Visible leaves and their shadows share one displacement field. The fourth
// component of growth encodes compliance relative to each blade's petiole.
const wind=/* glsl */`
attribute vec4 growth;
uniform float uWindTime,uWindRange;
varying vec2 coord;
varying vec4 life;
varying vec3 world,norm;
void main(){
  vec3 p=position;
  float t=uWindTime;
  float wave=sin(p.z*.91+p.x*.537+t*1.737)+.534*sin(t*3.771+p.y*1.118+p.z);
  float gust=.55+.47*sin(.74*t+p.z*.319+p.x*.193);
  vec3 flow=vec3(.62,-.159,.385)*(.39+wave*gust);
  flow.y+=.163*sin(t*4.99+growth.y*22.);
  p+=flow*growth.w*uWindRange;
  world=p;
  norm=normal;
  coord=uv;
  life=growth;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const silhouette=/* glsl */`
varying vec2 coord;
varying vec4 life;
varying vec3 world,norm;
uniform sampler2D uFronds,uBark;
vec4 leafAtlas(int k){
  vec2 p=vec2(float(k%2),float(k/2));
  vec2 uv=vec2(coord.x,1.-coord.y);
  vec2 st=(p+.007+.986*uv)*.5;
  return texture(uFronds,st);
}
vec3 pickSurface(int kind){
  if(world.x> -2.45&&world.x<2.31&&world.z> -11.321&&world.z<5.761&&world.y<6.2&&world.y>-.324) discard;
  if(world.x>1.9&&world.x<15.1&&world.z> -6.8&&world.z< -2.18&&world.y>2.95&&world.y<6.2) discard;
  if(kind>=0&&kind<4){
    vec4 c=leafAtlas(kind);
    if(c.a<(kind==0?.504:.547))discard;
    return c.rgb;
  }
  return vec3(1.);
}
`
const occluders=/* glsl */`
${silhouette}
void main(){
  pickSurface(int(round(life.x)));
  gl_FragColor=vec4(0.);
}
`
const leaves=/* glsl */`
${shared}
${silhouette}
void main(){
  vec3 p=world;
  vec3 v=normalize(cameraPosition-p);
  vec3 n=normalize(norm);
  if(dot(n,v)<0.)n=-n;
  int kind=int(round(life.x));
  vec3 rgb=pickSurface(kind);
  float seed=life.y;
  float relief=0.;
  float t=coord.y;
  float rim=abs(coord.x*2.-1.);
  float rough=.328;
  if(kind<0){
    vec3 bark=texture(uBark,coord).rgb;
    float height=luma(bark);
    relief=.0173*height;
    if(kind==-3) {
      rgb=bark*vec3(.64,.756,.542);
    }else if(kind==-2) {
      rgb=mix(vec3(.096,.117,.075),vec3(.367,.376,.192),.286+seed*.327+height*.261);
      relief*=.078;
    }else{
      rgb=bark*vec3(.714,.831,.809);
    }
    rough=.589;
  }else if(kind<4){
    if(kind==0)rgb*=vec3(.727,.869,.621);
    if(kind==1)rgb*=vec3(1.088,1.173,.97);
    if(kind==3)rgb*=vec3(.655,.832,.771);
    rgb=mix(rgb,vec3(luma(rgb))*(.92+.19*seed),.126);
    relief=luma(rgb)*.0019;
    rough=.229+.143*seed;
  }else{
    float vein=pow(1.-rim,23.);
    float ribs=sin(t*153.+rim*4.+seed*21.);
    rgb=mix(vec3(.126,.261,.115),vec3(.381,.538,.194),seed);
    rgb*=.687+.38*t+.41*vein+.049*ribs;
    relief=.0012*(vein+.05*ribs);
    if(kind==5||kind==6){
      vec3 pore=texture(uBark,vec2(coord.x*.254,t*.43)+seed*4.5).rgb;
      float grain=luma(pore)*1.77-.48;
      float u=t+.041*grain+.089*rim;
      float line0=sin(92.*coord.x+2.3*sin(t*4.+seed*21.));
      vec3 base=mix(vec3(.48,.043,.039),vec3(.895,.183,.034),.64*t+.35*seed);
      base=mix(base,vec3(.99,.48,.068),smoothstep(.64,.99,u));
      base=mix(base,vec3(.61,.689,.162),smoothstep(.953,1.071,u));
      rgb=kind==6?mix(vec3(.949,.613,.091),vec3(.27,.443,.141),smoothstep(.664,1.,u)):base;
      rgb*=(.937+.165*grain+.03*line0)*(.814+.178*rim+.115*t);
      relief=.00024*(.733*grain+.097*line0+.117*ribs);
      rough=.183;
    }
  }
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 rx=cross(dy,n),ry=cross(n,dx);
  float det=dot(dx,rx);
  vec3 bump=(dFdx(relief)*rx+dFdy(relief)*ry)*sign(det)/max(1.e-10,abs(det));
  n=normalize(n-clamp(bump,vec3(-.34),vec3(.34)));
  vec3 base=pow(max(vec3(.0),rgb),vec3(2.07));
  float facing=dot(n,uSun);
  float side=kind<0?.0:.49+.276*pow(max(0.,dot(-v,uSun)),4.);
  float scattering=max(.0,facing)+max(.0,-facing)*side;
  float visibility=canopy(p+uSun*.018,1.65);
  float ao=life.z*(.51+.489*smoothstep(-2.083,1.788,p.y));
  vec3 ambient=vec3(.61,.778,.716)*(.624+.374*n.y)*uSky;
  ambient+=uSky*vec3(.053,.151,.041)*max(0.,-n.y);
  ambient+=vec3(.115,.219,.46)*(.23*(1.-uDay));
  vec3 c=base*ao*(ambient+visibility*scattering*uPower*.637);
  if(kind>=0) {
    vec3 halfway=normalize(v+uSun);
    float spec=pow(max(.0,dot(n,halfway)),mix(191.,60.,rough));
    float edge=pow(1.-sat(dot(v,n)),4.);
    float backscatter=pow(sat(dot(-v,uSun)),11.);
    c+=visibility*spec*uPower*(.051+.16*uWet);
    c+=base*visibility*backscatter*uPower*.131;
    c+=edge*vec3(.099,.151,.154)*uSky*(.53+.47*uWet);
    if(kind==5||kind==6)c+=base*.028*uSky;
  }
  float dist=length(cameraPosition-p);
  float density=.021+uRain*.031;
  float mist=1.-exp(-density*max(dist-2.42,.0));
  vec3 veil=mix(vec3(.024,.068,.121)*.201,vec3(.203,.326,.277)*uSky,uDay);
  veil+=uPower*.0111*pow(sat(dot(-v,uSun)),2.);
  c=mix(c,veil,mist);
  c+=uFlash*(base*.74+vec3(.083,.127,.148))*(1.+.42*n.y);
  gl_FragColor=vec4(max(c,vec3(.0)),0.);
}
`

export class Rainforest {
  constructor(scene,u,textures) {
    this.u=u
    this.root=new T.Group()
    this.root.name='Las deszczowy'
    scene.add(this.root)
    const uniforms={...u,uBark:{value:textures.bark},uFronds:{value:textures.fronds},uWindTime:{value:0},uWindRange:{value:.043}}
    const common={uniforms,vertexShader:wind,side:T.DoubleSide}
    this.material=new T.ShaderMaterial({...common,fragmentShader:leaves})
    this.shadow=new T.ShaderMaterial({...common,fragmentShader:occluders,colorWrite:false})
    const {groups,leaves:count}=forestGeometry()
    this.leafCount=count
    for(const chunk of groups) {
      const m=new T.Mesh(chunk,this.material)
      m.name=chunk.name
      m.renderOrder=14
      this.root.add(m)
    }
    const w=2560,h=1664
    this.depth=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)})
    this.camera=new T.OrthographicCamera(-16.322,16.322,10.433,-10.433,.1,76)
    this.center=new T.Vector3(-3.17,1.564,-3.19)
    this.lastTime=-5
  }
  update(r,force=false){
    const u=this.u,t=this.frozen?.time??u.uTime.value
    const wind=this.material.uniforms
    wind.uWindTime.value=t*.84
    wind.uWindRange.value=this.frozen?.span??(.026+.047*u.uRain.value)
    if(!force&&(u.uDay.value<=0||Math.abs(this.lastTime-t)<.102))return
    this.lastTime=t
    const cam=this.camera,sun=u.uSun.value
    cam.position.copy(this.center).addScaledVector(sun,36)
    cam.up.set(sun.y,-sun.x,0).normalize()
    cam.lookAt(this.center)
    cam.updateMatrixWorld()
    u.uTreeMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    for(const m of this.root.children)m.material=this.shadow
    r.setRenderTarget(this.depth)
    r.render(this.root,cam)
    r.setRenderTarget(null)
    for(const m of this.root.children)m.material=this.material
    u.uCanopy.value=this.depth.depthTexture
  }
}
