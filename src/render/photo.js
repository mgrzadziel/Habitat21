import * as T from 'three'
import {vertex,fragment,fullscreen} from './shaders.js'
import {collectGeometry} from './hierarchy.js'

function radical(i,base) {
  let w=1,v=0
  for(;i>0;i=Math.floor(i/base)){
    w/=base
    v+=(i%base)*w
  }
  return v
}
export class Photo {
  constructor(view){
    this.view=view
    this.enabled=false
    this.busy=false
    this.error=''
    this.samples=0
    this.tile=0
    this.target=96
    this.aperture=11
    this.distance=0
    this.focus=4
    this.meshes=view.chunks.filter(m=>m.material===view.opaque)
    // Measure the same visible surface as the primary ray. Median depth
    // rejects hairline wires without focusing on the glass in front of a
    // fern or on transparent pixels of a leaf's carrier triangles.
    this.meter=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
    this.meterData=new Uint8Array(4)
    this.meterPass=new T.ShaderMaterial({
      uniforms:{depthMap:{value:null},uClip:view.uniforms.uClip},
      vertexShader:fullscreen,depthTest:false,depthWrite:false,
      fragmentShader:`
        uniform sampler2D depthMap;
        uniform vec2 uClip;
        void main(){
          float a[9];int k=0;
          vec2 offset=2./vec2(textureSize(depthMap,0));
          for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
            a[k++]=texture(depthMap,.5+offset*vec2(x,y)).x;
          }
          for(int j=0;j<5;j++)for(int i=1;i<9;i++){
            float left=a[i-1];
            a[i-1]=min(left,a[i]);a[i]=max(left,a[i]);
          }
          float z=uClip.x*uClip.y/(uClip.y-a[4]*(uClip.y-uClip.x));
          float mm=floor(clamp(z,.18,24.)*1000.+.5);
          gl_FragColor=vec4(floor(mm/256.)/255.,mod(mm,256.)/255.,0.,1.);
        }`
    })
    this.offset=new T.Vector3()
    this.buffer=new T.WebGLRenderTarget(1,1,{
      type:T.HalfFloatType,depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
    })
    this.display=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType})
    this.buffer.scissorTest=true
    this.depth=view.depth.clone()
    this.depth.uniforms.uPose=view.uniforms.uPose
    this.depth.side=T.FrontSide
  }
  reset(){
    this.samples=this.tile=0
    this.view.history=0
  }
  async set(enabled){
    this.enabled=enabled
    this.reset()
    const view=this.view,forest=view.forest
    if(!enabled){
      forest.frozen=null
      this.buffer.dispose()
      this.display.dispose()
      return
    }
    if(view.lighting.auto)view.lighting.set(view.lighting.phase,true)
    if(!this.foliage)this.foliage={time:view.uniforms.uTime.value,span:forest.material.uniforms.uWindRange.value}
    forest.frozen=this.foliage
    forest.update(view.renderer,true)
    if(this.ready||this.busy)return
    this.busy=true
    this.error=''
    try{
      const payload=await collectGeometry(this.meshes,forest,view.uniforms.uPose.value)
      if(payload.depth>=32||payload.height>view.renderer.capabilities.maxTextureSize)
        throw new Error('Zbyt duża scena dla tej karty graficznej')
      const tree=new T.DataTexture(payload.data,2048,payload.height,T.RGBAFormat,T.FloatType)
      tree.needsUpdate=true
      this.triangles=payload.triangles
      this.material=new T.ShaderMaterial({
        uniforms:{
          ...view.uniforms,
          uFronds:forest.material.uniforms.uFronds,
          uBark:forest.material.uniforms.uBark,
          uTree:{value:tree},
          uAttributes:{value:payload.vertices},
          uSample:{value:0}
        },
        defines:{PATH_TRACING:1},vertexShader:vertex,fragmentShader:fragment
      })
      // Compile without replacing the walking renderer while the driver works.
      const scene=new T.Scene()
      scene.add(new T.Mesh(this.meshes[0].geometry,this.material))
      let failure=false
      const debug=view.renderer.debug,previous=debug.onShaderError
      debug.onShaderError=(gl,program,vs,fs)=>{
        failure=true
        console.warn('Path tracing:',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs))
      }
      try{await view.renderer.compileAsync(scene,view.camera)}
      finally{debug.onShaderError=previous}
      const program=view.renderer.properties.get(this.material).currentProgram
      if(failure||program?.diagnostics?.runnable===false)throw new Error('Sterownik nie obsługuje tego modułu')
      this.ready=true
    }catch(error){
      this.enabled=false
      forest.frozen=null
      this.material?.uniforms.uTree.value.dispose()
      this.material?.dispose()
      this.error='Tryb foto jest niedostępny na tym urządzeniu.'
      console.warn('Photo mode:',error.message)
    }finally{
      this.busy=false
    }
  }
  available(){
    const view=this.view
    if(!view.history)this.samples=this.tile=0
    return this.enabled&&this.ready&&!view.lighting.dirty&&view.history>=5
  }
  get done(){return this.samples>=this.target}
  get status(){
    if(!this.enabled)return this.error
    if(this.busy)return 'Przygotowywanie geometrii'
    if(this.view.lighting.auto)return 'Zatrzymaj cykl światła'
    if(!this.samples)return 'Zatrzymaj kamerę'
    return this.done?'Kadr gotowy':this.samples+' / '+this.target+' próbek'
  }
  aim(){
    if(this.distance>0)return this.distance
    const view=this.view
    this.meterPass.uniforms.depthMap.value=view.hdr.depthTexture
    view.pass(this.meterPass,this.meter)
    view.renderer.readRenderTargetPixels(this.meter,0,0,1,1,this.meterData)
    return (this.meterData[0]*256+this.meterData[1])*.001||4
  }
  lens(time){
    const c=this.view.camera
    const {width:w,height:h}=this.view.hdr
    if(!this.samples&&!this.tile){
      c.clearViewOffset()
      this.focus=this.aim()
      this.timestamp=time
      this.view.fauna.update()
    }
    const index=this.samples+1
    this.material.uniforms.uSample.value=this.samples
    this.view.uniforms.uTime.value=this.timestamp
    this.view.uniforms.uFrame.value=index
    c.setViewOffset(w,h,radical(index,2)-.5,radical(index,3)-.5,w,h)
    // Keep every point on the focal plane fixed as the lens origin varies.
    const r=this.aperture*.0005*Math.sqrt(radical(index,5))
    const a=6.283185307*radical(index,7)
    const x=r*Math.cos(a),y=r*Math.sin(a)
    c.position.add(this.offset.set(x,y,0).applyQuaternion(c.quaternion))
    const e=c.projectionMatrix.elements
    e[8]-=x*e[0]/this.focus
    e[9]-=y*e[5]/this.focus
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.updateMatrixWorld()
  }
  render(){
    const view=this.view,r=view.renderer,s=view.scene,c=view.camera
    const w=view.hdr.width,h=view.hdr.height
    this.buffer.setSize(w,h)
    const tiles=Math.max(1,Math.ceil(w*h/258000))
    const y0=Math.floor(this.tile*h/tiles),y1=Math.floor((this.tile+1)*h/tiles)
    this.buffer.scissor.set(0,y0,w,y1-y0)
    r.setRenderTarget(this.buffer)
    // Early Z limits expensive ray queries to the visible surface.
    s.overrideMaterial=this.depth
    view.sky.visible=false;view.dust.visible=false;view.forest.root.visible=false;view.weather.visible=false
    for(const window of view.windows)window.visible=false
    r.render(s,c)
    s.overrideMaterial=null
    view.sky.visible=true;view.dust.visible=true;view.forest.root.visible=true;view.weather.visible=true
    for(const window of view.windows)window.visible=true
    for(const m of this.meshes)m.material=this.material
    r.autoClear=false
    try{r.render(s,c)}
    finally {
      r.autoClear=true
      for(const m of this.meshes)m.material=view.opaque
    }
    if(++this.tile<tiles)return null
    this.tile=0
    this.samples++
    return this.buffer
  }
  filter(current) {
    if(this.samples<2)return current
    this.display.setSize(current.width,current.height)
    const pass=this.view.cleanPhoto
    pass.uniforms.uSource.value=current.texture
    pass.uniforms.uCount.value=this.samples
    this.view.pass(pass,this.display)
    return this.display
  }
}
