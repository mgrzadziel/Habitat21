import * as T from 'three'
import {shared,reflections,fullscreen} from './shaders.js'

// Resolve the opaque HDR image and linear depth before sampling it through
// glass. The copy is also used after a complete set of progressive tiles.
const copy=/* glsl */`
uniform sampler2D uColor,uGeometry;
uniform vec2 uClip;
varying vec2 st;
void main(){
  float z=texture(uGeometry,st).x;
  float metres=uClip.x*uClip.y/(uClip.y-z*(uClip.y-uClip.x));
  gl_FragColor=vec4(texture(uColor,st).rgb,metres);
}
`
const vertex=/* glsl */`
attribute vec4 pigment,surface;
varying vec3 vPos,vN,vTint;
varying float vRadius,vDensity;
void main(){
  vPos=position;vN=normal;vTint=pigment.rgb;
  vRadius=surface.z;vDensity=surface.x;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`
const fragment=/* glsl */`
${shared}
${reflections}
uniform sampler2D uUnderGlass;
uniform mat4 projectionMatrix;
varying vec3 vPos,vN,vTint;
varying float vRadius,vDensity;
vec2 projectToSensor(vec3 p){
  vec4 v=projectionMatrix*viewMatrix*vec4(p,1.);
  return v.xy/v.w*.5+.5;
}
void main(){
  vec3 v=normalize(cameraPosition-vPos);
  vec3 n=normalize(vN);
  float facing=sat(dot(n,v));
  float r=clamp(vRadius,.001,.7);
  float fog=vDensity;
  bool large=fog>.6;
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(uUnderGlass,0));
  vec4 centre=texture(uUnderGlass,uv);
  float depth=-(viewMatrix*vec4(vPos,1.)).z;
  float arc=atan(n.z,n.x);
  float offset=texture(uSteel,vec2(arc*.346,vPos.y*.454)).r-.286;
  float dust=texture(uSteel,vPos.xy*.794+vPos.z*.42).r;
  float glint=smoothstep(.363,.706,dust);
  float travel=2.*r*max(facing,.085);
  // Approximate the second interface of a thin wall. In the large vessel
  // follow the entry ray partway across the fluid, capped at the first
  // opaque surface. Reject displaced samples crossing a foreground object.
  vec3 ray=refract(-v,n,large?.751:.673);
  float extent=large?min(.48*travel,max(.012,centre.a-depth)):.116*travel;
  vec2 shift=projectToSensor(vPos+ray*extent)-uv;
  vec2 sensor=uv+shift*(1.+.045*offset);
  vec4 through=texture(uUnderGlass,sensor);
  float clear=smoothstep(.0,.017,through.a-depth);
  clear*=smoothstep(.0,.034,.5-max(abs(sensor.x-.5),abs(sensor.y-.5)));
  vec3 light=mix(centre.rgb,through.rgb,clear);
  // Exponential attenuation in the bluish fluid, with reflected practical
  // lights and a scattering layer driven by the same bioluminescence field.
  vec3 reflection=environment(vPos,reflect(-v,n),.056+glint*.13);
  float fresnel=.043+.919*pow(1.-facing,4.59);
  vec3 tint=pow(vTint,vec3(2.2));
  float inner=fog*travel;
  if(large){
    float y=(vPos.y-.541)/1.632;
    float insideFluid=1.-smoothstep(.996,1.,y);
    float line=exp(-abs(y-.998)*417.);
    vec3 absorb=exp(-vec3(1.69,.41,.38)*inner*insideFluid);
    float a=sin(arc*12.+.827*sin(y*13.+uTime*.263));
    float b=sin(arc*29.+3.4*sin(y*3.-uTime*.23));
    float ripple=.71+.082*a+.078*b+.116*sin((a+b)*3.2+uTime*.43);
    float strips=pow(abs(a*b),4.);
    float shaft=(.037+.121*pow(sat(y),3.))*(.47+strips)*ripple;
    float ends=.54*exp(-abs(y-1.024)*15.)+.27*exp(-abs(y+.02)*14.);
    float intensity=(.029+shaft+ends)*insideFluid*(.58+.42*facing);
    light=light*absorb+mix(tint,vec3(.08,.38,.72),.31)*intensity*uBio;
    light+=sqrt(tint)*(.082+glint)*uBio*line;
  } else if(fog>.01) {
    float fill=sat(1.-abs(vPos.y-1.228)*3.25);
    vec3 absorb=exp(-mix(vec3(2.61),vec3(.817),tint)*travel);
    float halo=.018+.087*pow(1.-fill,2.)+.013*sq(sin(arc*12.+uTime*.24));
    light=light*absorb+tint*halo*uBio;
  } else {
    light*=vec3(.923,.979,.982)+.013*offset;
  }
  // Narrow grazing highlights on the polished surface supplement the
  // low-resolution, box-projected reflection probe.
  vec3 reflected=reflect(-v,n);
  float vertical=pow(abs(reflected.z),76.)+.58*pow(abs(reflected.x),87.);
  float spark=pow(max(0.,dot(reflected,normalize(vec3(.457,.819,.298)))),194.);
  vec3 lamps=vec3(.76,.94,.98)*uWork+vec3(.018,.19,.199)*uBio;
  vec3 rimLight=(tint*.119+lamps*.082)*smoothstep(.36,1.,1.-facing);
  vec3 result=mix(light,reflection*1.36+rimLight,fresnel);
  float curve=.025+.078*sq(1.-facing);
  result+=(.38+glint)*lamps*(vertical*curve+1.79*spark);
  result+=fresnel*(vec3(.019,.026,.027)+.371*glint*lamps);
  // Extra range in the half-float alpha channel marks moving contents.
  // Keep the outside-window mask (alpha < 1) separate from the vessels.
  gl_FragColor=vec4(result,1.5);
}
`

export class Glassware {
  constructor(view,g){
    this.view=view
    this.scene=new T.Scene()
    this.copy=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType})
    this.blit=new T.ShaderMaterial({vertexShader:fullscreen,fragmentShader:copy,depthWrite:false,depthTest:false,
      uniforms:{uColor:{value:null},uGeometry:{value:null},uClip:view.uniforms.uClip}})
    const glass=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
      uniforms:{...view.uniforms,uUnderGlass:{value:this.copy.texture}}})
    for(const batch of g.parts)if(batch.flags.vessel){
      const geo=batch.geometry()
      geo.computeBoundingBox()
      this.scene.add(new T.Mesh(geo,glass))
    }
    this.matrix=new T.Matrix4()
    this.frustum=new T.Frustum()
    this.bubbles=bubbleField(view.uniforms,g.bubbles)
    view.scene.add(this.bubbles)
    view.windows.push(this.bubbles)
  }
  render(camera,source){
    const {view,frustum,matrix,scene}=this,r=view.renderer
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(!scene.children.some(o=>frustum.intersectsBox(o.geometry.boundingBox)))return
    this.copy.setSize(source.width,source.height)
    this.blit.uniforms.uColor.value=source.texture
    this.blit.uniforms.uGeometry.value=source.depthTexture
    view.pass(this.blit,this.copy)
    const scissor=source.scissorTest
    source.scissorTest=false
    r.setRenderTarget(source)
    r.autoClear=false
    try{r.render(scene,camera)}
    finally{r.autoClear=true;source.scissorTest=scissor}
  }
}

function bubbleField(u,columns){
  const geom=new T.BufferGeometry(),pos=[],flow=[],color=[]
  let seed=41411
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(const col of columns){
    for(let i=0;i<col.count;i++){
      const angle=rand()*Math.PI*2,r=Math.sqrt(rand())*col.radius*.919
      const x=Math.cos(angle)*r,z=Math.sin(angle)*r
      pos.push(col.bottom.x+x,col.bottom.y,col.bottom.z+z)
      flow.push(col.top.y-col.bottom.y,rand(),rand(),col.radius)
      color.push(...col.color)
    }
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('flow',new T.Float32BufferAttribute(flow,4))
  geom.setAttribute('pigment',new T.Float32BufferAttribute(color,3))
  geom.computeBoundingSphere()
  geom.boundingSphere.radius+=1.75
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:shared+`
      attribute vec4 flow;
      attribute vec3 pigment;
      varying vec3 vLight;
      varying float vSize;
      void main(){
        float rate=(.046+.079*flow.z)/sqrt(flow.x);
        float t=fract(flow.y+rate*uTime);
        float a=uTime*(.427+flow.z)+flow.y*136.;
        float f=min(.013,flow.w*.055);
        vec3 p=position+vec3(f*sin(a*1.304+t*11.),flow.x*t,f*cos(a+t*7.));
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float size=(.78+7.26*pow(flow.z,4.))*min(1.,.232+flow.x*.55);
        vSize=clamp(size*projectionMatrix[1][1]*.743/max(.015,-mv.z),1.,21.);
        gl_PointSize=vSize;
        float fade=smoothstep(.02,.09,t)*(1.-smoothstep(.936,1.,t));
        float twinkle=.425+.575*sq(.5+.5*sin(a*3.1));
        vLight=(.81*pigment+.19)*fade*twinkle*(.35+.59*uBio)*(.354+.741*flow.z);
      }`,
    fragmentShader:`
      varying vec3 vLight;
      varying float vSize;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float r=length(uv);
        float edge=1.-smoothstep(.65,1.,r);
        float glint=1.-smoothstep(.031,.519,length(uv+vec2(.284,.359)));
        float ring=smoothstep(.19,.616,r)*.45;
        float alpha=mix(.485,ring+glint*1.65,smoothstep(1.7,4.4,vSize));
        gl_FragColor=vec4(vLight*alpha*edge,1.);
      }`
  })
  const field=new T.Points(geom,material)
  field.name='Pęcherzyki'
  field.renderOrder=12
  return field
}
