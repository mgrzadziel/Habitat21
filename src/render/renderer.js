import * as T from 'three'
import {vertex,fragment,skyVert,skyFrag,fullscreen,glass} from './shaders.js'
import {reduce,expand,scatter,composite,finish,denoise} from './post.js'
import {SUN,ROOMS,CEIL,BOUNDS,BIO} from '../scene/plan.js'
import {UPPER} from '../scene/upper-plan.js'
import {BENCH_HEIGHT} from '../scene/materials.js'
import {driftGLSL,updateColony,POSE_SIZE} from '../scene/drift.js'
import {Lighting} from './lighting.js'
import {Blinds,particles} from './atmosphere.js'
import {Photo} from './photo.js'
import {Rainforest} from './forest.js'
import {weather} from './weather.js'
import {Fauna} from './fauna.js'
import {Glassware} from './glassware.js'
const uniform=value=>({value})
const vertexNormal=/* glsl */`
  ${driftGLSL}
  void main(){
    vec4 p=vec4(posed(position,uv.y),1.);
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }
`
const depthFrag=/* glsl */`
  void main(){gl_FragColor=vec4(0.);}
`
const buffer=(options={})=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType,...options})
const mip={minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}
const probes=ROOMS.map(r=>'uProbe'+r.id)
const jitter=(i,base)=>{
  let w=1,v=0
  for(;i>0;i=Math.floor(i/base)){
    w/=base
    v+=(i%base)*w
  }
  return v-.5
}
export class View {
  constructor(canvas,g,textures) {
    const r=this.renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
    const scene=this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(58,1,.028,48)
    this.camera.rotation.order='YXZ'
    this.camera.updateMatrixWorld()
    this.mirrorCam=this.camera.clone()
    this.quality=1
    this.pixelBudget=2304000
    this.frameTimes=[]
    this.fps=0
    this.frame=0
    this.history=0
    this.previous={}
    this.anchors=g.anchors
    const spots=g.lights.filter(l=>l[12]>0)
    const {ravine,rainwood,marsh,steel,paint,art,maps}=textures
    const u=this.uniforms={
      uRavine:uniform(ravine),uWoods:uniform(rainwood),uMarsh:uniform(marsh),
      uSteel:uniform(steel),uPaint:uniform(paint),uArt:uniform(art),
      uRain:uniform(.37),uWet:uniform(.69),uFlash:uniform(0),uStill:uniform(false),
      uCanopy:uniform(null),uTreeMatrix:uniform(new T.Matrix4()),
      uMaps:uniform(maps),uBio:uniform(1),uWork:uniform(1),
      uPose:uniform(updateColony(new Float32Array(POSE_SIZE*4),g.anchors,0)),
      uSpots:uniform(spots.map(l=>new T.Vector4(l[0],l[1],l[2],l[11]))),
      uCones:uniform(spots.map(l=>new T.Vector4(l[8],l[9],l[10],l[12]))),
      uSpotPower:uniform(new Float32Array(spots.map(l=>l[3]))),
      uGrow:uniform(new T.Vector3()),uWater:uniform(new T.Vector3()),uTime:uniform(0),uFrame:uniform(0),uBlend:uniform(0),uLamp:uniform(1),uSky:uniform(1.03),uDay:uniform(1),
      uSun:uniform(new T.Vector3(...SUN).normalize()),uPower:uniform(new T.Vector3(10,6.65,3.8)),
      uLightMatrix:uniform(new T.Matrix4()),uShadow:uniform(null),uExposure:uniform(.84),
      uReflecting:uniform(false),uMirror:uniform(new T.Matrix4()),uReflection:uniform(null),uMirrorValid:uniform(false),
      uBenchProjection:uniform(new T.Matrix4()),uBenchMap:uniform(null),uBenchValid:uniform(false),
      uCapture:uniform(true),...Object.fromEntries(probes.map(k=>[k,uniform(null)])),
      uInvVP:uniform(new T.Matrix4()),uClip:uniform(new T.Vector2(.028,48)),uEye:uniform(this.camera.position),
      uDepth:uniform(null),uSteps:uniform(48),uHistoryWeight:uniform(0),
      uAir:uniform(.385),uGrain:uniform(.79),uGlow:uniform(.9),uBlinds:uniform(0)
    }
    const opaque=this.opaque=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment})
    const clear=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:glass,transparent:true,depthWrite:false})
    this.chunks=[]
    this.windows=[]
    this.floors=[]
    for(const batch of g.parts){
      if(batch.flags.vessel)continue
      const mesh=new T.Mesh(batch.geometry(),batch.flags.glass?clear:opaque)
      mesh.name=batch.name
      mesh.geometry.userData.colony=!!batch.flags.colony
      this.chunks.push(mesh)
      if(batch.flags.glass)this.windows.push(mesh)
      if(batch.name.startsWith('Pokład'))this.floors.push(mesh)
      scene.add(mesh)
    }
    this.sky=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({
      uniforms:u,vertexShader:skyVert,fragmentShader:skyFrag,depthWrite:false,side:T.BackSide
    }))
    this.sky.frustumCulled=false
    this.sky.renderOrder=20
    scene.add(this.sky)
    this.forest=new Rainforest(scene,u,textures)
    this.weather=weather(scene,u)
    this.fauna=new Fauna(this.weather,u)
    this.blinds=new Blinds(scene,u)
    this.dust=particles(u)
    scene.add(this.dust)
    const w=4096,h=2048
    this.shadow=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)})
    this.depth=new T.ShaderMaterial({uniforms:{uPose:u.uPose},vertexShader:vertexNormal,fragmentShader:depthFrag,side:T.DoubleSide,colorWrite:false})
    this.lightCam=new T.OrthographicCamera(-8.8,8.8,4.95,-4.95,.05,30)
    this.hdr=buffer({depthBuffer:true,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
    this.mirror=buffer({depthBuffer:true,...mip})
    this.bench=buffer({depthBuffer:true,...mip})
    this.benchPlane=new T.Plane()
    this.clipPlane=new T.Vector4()
    this.corner=new T.Vector4()
    this.probes=ROOMS.map(({x,z})=>{
      const target=new T.WebGLCubeRenderTarget(256,{...mip,type:T.HalfFloatType})
      const cube=new T.CubeCamera(.038,40,target)
      cube.position.set(x,1.43,z)
      return cube
    })
    this.shafts=buffer()
    this.temporal=[buffer(),buffer()]
    this.pyramid=Array.from({length:6},()=>[buffer(),buffer()])
    this.blitCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
    const post=(frag,slots)=>new T.ShaderMaterial({
      uniforms:{...u,...Object.fromEntries(slots.map(key=>[key,uniform(null)]))},
      vertexShader:fullscreen,fragmentShader:frag,depthWrite:false,depthTest:false
    })
    this.down=post(reduce,['uSource','uBright'])
    this.up=post(expand,['uLow','uDetail'])
    this.scatter=post(scatter.replaceAll('N_SPOTS',String(spots.length)),[])
    this.comp=post(composite,['uScene','uShafts','uHistory'])
    this.cleanPhoto=post(denoise,['uSource','uCount'])
    this.final=post(finish,['uSource','uBloom'])
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.final)
    this.quad.frustumCulled=false
    this.glassware=new Glassware(this,g)
    this.lighting=new Lighting(this)
    this.photo=new Photo(this)
    this.resize()
    this.updateSun()
    this.capture()
  }
  updateSun(){
    const camera=this.lightCam,u=this.uniforms
    const center=new T.Vector3((BOUNDS.x0+BOUNDS.x1)/2,CEIL/2,(BOUNDS.z0+BOUNDS.z1)/2)
    const reach=4+.5*Math.hypot(BOUNDS.x1-BOUNDS.x0,CEIL,BOUNDS.z1-BOUNDS.z0)
    camera.position.copy(center).addScaledVector(u.uSun.value,reach)
    camera.far=reach*2
    camera.up.set(u.uSun.value.y,-u.uSun.value.x,0).normalize()
    camera.lookAt(center)
    camera.updateMatrixWorld(true)
    const bounds=new T.Box3()
    for(const {key,x0,x1,z0,z1} of ROOMS){
      const box=new T.Box3(new T.Vector3(x0-.396,-.239,z0-.425),new T.Vector3(x1+.396,(UPPER.y+UPPER.clearance)+.239,z1+.425))
      bounds.union(box.applyMatrix4(camera.matrixWorldInverse))
    }
    camera.left=bounds.min.x
    camera.right=bounds.max.x
    camera.bottom=bounds.min.y
    camera.top=bounds.max.y
    camera.updateProjectionMatrix()
    u.uLightMatrix.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const r=this.renderer
    const s=this.scene
    s.overrideMaterial=this.depth
    this.sky.visible=false
    this.forest.root.visible=false
    this.weather.visible=false
    this.dust.visible=false
    this.windows.forEach(o=>o.visible=false)
    r.setRenderTarget(this.shadow)
    r.render(s,camera)
    s.overrideMaterial=null
    this.sky.visible=true
    this.forest.root.visible=true
    this.weather.visible=true
    this.dust.visible=true
    this.windows.forEach(o=>o.visible=true)
    u.uShadow.value=this.shadow.depthTexture
    r.setRenderTarget(null)
    this.forest.update(r,true)
    this.history=0
  }
  capture(index=-1){
    const u=this.uniforms
    u.uCapture.value=true
    this.weather.visible=false
    this.dust.visible=false
    this.windows.forEach(o=>o.visible=false)
    probes.forEach(key=>u[key].value=null)
    this.probes.forEach((c,i)=>{
      if(index===-1||index===i)c.update(this.renderer,this.scene)
    })
    probes.forEach((key,i)=>u[key].value=this.probes[i].renderTarget.texture)
    u.uCapture.value=false
    this.weather.visible=true
    this.dust.visible=true
    this.windows.forEach(o=>o.visible=true)
    this.history=0
  }
  reflect(p) {
    const c=this.camera, mc=this.mirrorCam,u=this.uniforms
    mc.position.set(p.x,-p.y,p.z)
    mc.rotation.set(-p.pitch,p.yaw,0,'YXZ')
    mc.fov=c.fov;mc.aspect=c.aspect
    mc.updateProjectionMatrix()
    mc.updateMatrixWorld(true)
    u.uMirror.value.multiplyMatrices(mc.projectionMatrix,mc.matrixWorldInverse)
    u.uReflection.value=null
    u.uReflecting.value=true
    this.floors.forEach(o=>o.visible=false)
    this.renderer.setRenderTarget(this.mirror)
    this.renderer.render(this.scene,mc)
    if(p.x>BIO.x0-.601&&p.x<BIO.x1+.601&&p.z>=BIO.z0-.42&&p.z<=BIO.z1+.42&&p.y>BENCH_HEIGHT+.028)
      this.reflectBench(p)
    else u.uBenchValid.value=false
    this.floors.forEach(o=>o.visible=true)
    u.uReflection.value=this.mirror.texture
    u.uReflecting.value=false
    u.uMirrorValid.value=true
  }
  reflectBench(p) {
    // Clip away the cabinets below the steel. Replace the near plane of
    // the reflected camera, leaving the original lens for reprojection.
    const mc=this.mirrorCam,u=this.uniforms
    mc.position.y=2*BENCH_HEIGHT-p.y
    mc.updateMatrixWorld(true)
    u.uBenchProjection.value.multiplyMatrices(mc.projectionMatrix,mc.matrixWorldInverse)
    const plane=this.benchPlane.setComponents(0,1,0,-BENCH_HEIGHT-.0004)
    plane.applyMatrix4(mc.matrixWorldInverse)
    const v=this.clipPlane.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const q=this.corner.set(Math.sign(v.x),Math.sign(v.y),1,1).applyMatrix4(mc.projectionMatrixInverse)
    const d=v.dot(q)
    if(d<.0001){u.uBenchValid.value=false;return}
    v.multiplyScalar(2/d)
    const e=mc.projectionMatrix.elements
    e[2]=v.x-e[3];e[6]=v.y-e[7];e[10]=v.z-e[11];e[14]=v.w-e[15]
    mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert()
    u.uBenchMap.value=null
    this.renderer.setRenderTarget(this.bench)
    this.renderer.render(this.scene,mc)
    u.uBenchMap.value=this.bench.texture
    u.uBenchValid.value=true
  }
  resize(){
    const area=[960000,this.pixelBudget,4800000][this.quality]
    const scale=Math.min(this.quality===0?1:Math.max(1,devicePixelRatio),Math.sqrt(area/(innerHeight*innerWidth)))
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale))
    this.camera.aspect=w/h
    this.camera.fov=this.fov=Math.max(56,Math.min(87,2*Math.atan(.92*h/w)*180/Math.PI))
    this.camera.updateProjectionMatrix()
    const samples=this.quality===0?0:4
    if(this.hdr.samples!==samples){
      this.hdr.dispose()
      this.hdr=buffer({depthBuffer:true,samples,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
    }
    this.renderer.setSize(w,h,false)
    this.hdr.setSize(w,h)
    this.mirror.setSize(Math.ceil(w*.62),Math.ceil(h*.62))
    this.bench.setSize(Math.ceil(w*.62),Math.ceil(h*.62))
    this.shafts.setSize(Math.ceil(w*.5),Math.ceil(h*.5))
    this.temporal.forEach(b=>b.setSize(w,h))
    this.pyramid.forEach((pair,j)=>pair.forEach(b=>b.setSize(Math.ceil(w/2**(j+1)),Math.ceil(h/2**(j+1)))))
    this.history=0
    this.uniforms.uMirrorValid.value=false
    this.uniforms.uBenchValid.value=false
    this.uniforms.uSteps.value=[24,48,80][this.quality]
    this.frameTimes.length=0
  }
  measure(dt) {
    if(dt>.16||dt<=0||this.frame<20||this.photo.samples>0)return
    this.frameTimes.push(dt)
    if(this.frameTimes.length<50)return
    const average=this.frameTimes.reduce((a,b)=>a+b)/this.frameTimes.length
    this.frameTimes.length=0
    this.fps=Math.round(1/average)
    if(this.quality!==1||this.lighting.dirty)return
    const current=this.hdr.width*this.hdr.height
    if(average>.029&&current>910000){
      this.pixelBudget=Math.max(880000,Math.floor(current*.709))
      this.resize()
    }
  }
  pass(material,target) {
    this.quad.material=material
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.quad,this.blitCamera)
  }
  glow(input){
    let source=input
    for(const [level] of this.pyramid) {
      this.down.uniforms.uBright.value=source===input
      this.down.uniforms.uSource.value=source.texture
      this.pass(this.down,level)
      source=level
    }
    for(let i=this.pyramid.length-2;i>=0;i--){
      const [detail,out]=this.pyramid[i]
      this.up.uniforms.uDetail.value=detail.texture
      this.up.uniforms.uLow.value=source.texture
      this.pass(this.up,out)
      source=out
    }
    return source.texture
  }
  draw(p,time,zoom=0) {
    const r=this.renderer,c=this.camera,u=this.uniforms,prev=this.previous
    const moving=prev.x!==p.x||prev.z!==p.z||prev.y!==p.y||prev.yaw!==p.yaw||prev.pitch!==p.pitch||prev.zoom!==zoom
    if(moving)this.history=0
    Object.assign(prev,p,{zoom})
    c.fov=p.mag?360/Math.PI*Math.atan(Math.tan(this.fov*Math.PI/360)/p.mag):this.fov*(1-.536*zoom)
    c.updateProjectionMatrix()
    c.position.set(p.x,p.y,p.z)
    c.rotation.set(p.pitch,p.yaw,0,'YXZ')
    c.updateMatrixWorld()
    const frame=++this.frame
    const photo=this.photo,tracing=photo.available()
    u.uStill.value=!!tracing
    if(tracing&&photo.done){
      this.pass(this.final,null)
      return
    }
    u.uTime.value=time
    updateColony(u.uPose.value,this.anchors,this.forest.frozen?.time??time)
    u.uFrame.value=frame%1024
    if(tracing)photo.lens(time)
    else {
      this.forest.update(r)
      this.fauna.update()
      if(this.quality>0&&(this.history===0||frame%24===0))this.reflect(p)
      if(this.history>0)c.setViewOffset(this.hdr.width,this.hdr.height,jitter(frame%32+1,2),jitter(frame%32+1,3),this.hdr.width,this.hdr.height)
      else c.clearViewOffset()
    }
    u.uInvVP.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse)
    const image=tracing?photo.render():this.hdr
    if(!image){
      this.pass(this.final,null)
      return
    }
    if(!tracing){
      r.setRenderTarget(image)
      r.render(this.scene,c)
    }
    this.glassware.render(c,image)
    u.uDepth.value=image.depthTexture
    this.pass(this.scatter,this.shafts)
    const current=this.temporal[this.history%2],previous=this.temporal[1-this.history%2]
    u.uHistoryWeight.value=tracing?1-1/photo.samples:Math.min(.925,this.history/(this.history+1))
    this.comp.uniforms.uScene.value=image.texture
    this.comp.uniforms.uShafts.value=this.shafts.texture
    this.comp.uniforms.uHistory.value=previous.texture
    this.pass(this.comp,current)
    const result=tracing?photo.filter(current):current
    this.final.uniforms.uSource.value=result.texture
    this.final.uniforms.uBloom.value=this.glow(result)
    this.pass(this.final,null)
    this.history++
  }
}
