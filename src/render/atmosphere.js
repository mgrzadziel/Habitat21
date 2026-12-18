import {UPPER,windows} from '../scene/upper-plan.js'
import * as T from 'three'
import {shared} from './shaders.js'
import {FRONT,REAR} from '../scene/plan.js'

// The drum retracts the blind above the window. Only the deployed slats
// enter either the colour pass or the sun's depth pass.
export class Blinds {
  constructor(scene,uniforms) {
    this.value=this.target=this.from=0
    this.elapsed=0
    this.duration=0
    this.geo=new T.BoxGeometry(1,1,1)
    this.material=new T.ShaderMaterial({
      uniforms,
      vertexShader:`
        varying vec3 norm,world;
        varying vec2 coord;
        void main(){
          vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
          norm=normalize(mat3(instanceMatrix)*normal);
          world=p.xyz;
          coord=uv;
          gl_Position=projectionMatrix*viewMatrix*p;
        }
      `,
      fragmentShader:shared+`
        varying vec3 norm,world;
        varying vec2 coord;
        void main(){
          float t=texture(uSteel,world.zy*1.433).r;
          vec3 a=vec3(.113,.097,.076)*(.7+t*1.45);
          float seam=smoothstep(.892,.969,coord.y);
          vec3 color=a*(.17*uLamp+.31*uSky+max(0.,dot(norm,uSun))*uPower)*(.69+.72*coord.y);
          color+=uPower*seam*.033;
          gl_FragColor=vec4(color,1.);
        }
      `
    })
    this.mesh=new T.InstancedMesh(this.geo,this.material,104+25*windows.length)
    this.mesh.count=0
    this.mesh.visible=false
    this.mesh.frustumCulled=false
    this.mesh.name='Przesłony'
    this.dummy=new T.Object3D()
    scene.add(this.mesh)
  }
  set(value,instant=false){
    this.from=this.value
    this.target=Math.max(0,Math.min(1,value))
    this.duration=instant?0:Math.abs(this.target-this.value)*1.8
    this.elapsed=0
  }
  update(dt){
    if(this.value===this.target)return false
    this.elapsed+=dt
    const a=this.duration?Math.min(this.elapsed/this.duration,1):1
    this.value=a===1?this.target:T.MathUtils.lerp(this.from,this.target,a*a*(3.-2.*a))
    const item=this.dummy
    item.rotation.set(0,0,0)
    let i=0
    if(this.value>.0001){
      for(const [z,y,w,h] of [[-1.41,1.606,1.61,1.68],[-3.25,1.606,1.61,1.68],[-5.09,1.606,1.61,1.68],[-8.7,1.492,2.833,1.656]]){
        const top=y+.5*h,pitch=h/24
        for(let j=0;j<24;j++){
          const level=top-h*this.value+j*pitch
          if(level>=top)break
          const height=Math.min(pitch*.72,top-level)
          item.position.set(-2.379,level+height*.5,z)
          item.rotation.z=-.162
          item.scale.set(.011,height,w)
          item.updateMatrix()
          this.mesh.setMatrixAt(i++,item.matrix)
        }
        item.position.set(-2.374,top-h*this.value,z)
        item.rotation.z=0
        item.scale.set(.033,.037,w)
        item.updateMatrix()
        this.mesh.setMatrixAt(i++,item.matrix)
      }
    }
    if(this.value>0)for(const [x,z,yaw,w] of windows){
      const top=UPPER.y+2.42,bottom=top-1.82*this.value,pitch=1.82/24
      for(let j=0;j<=24;j++){
        const rail=j===0,level=bottom+Math.max(0,j-1)*pitch
        if(level>=top)break
        const height=rail?.042:Math.min(pitch*.92,top-level)
        item.position.set(x+.19*Math.sin(yaw),level+height/2,z+.19*Math.cos(yaw))
        item.rotation.set(rail?0:.18,yaw,0,'YXZ')
        item.scale.set(w+.09,height,rail?.04:.018)
        item.updateMatrix()
        this.mesh.setMatrixAt(i++,item.matrix)
      }
    }
    this.mesh.count=i
    this.mesh.visible=i>0
    this.mesh.instanceMatrix.needsUpdate=true
    return true
  }
}
// Dust only catches direct sunlight; no permanently glowing particles in shadow.
export function particles(uniforms){
  let state=77779
  const rand=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296}
  const geom=new T.BufferGeometry(),positions=[],params=[]
  for(let i=0;i<4460;i++){
    positions.push((rand()-.5)*3.81,.16+rand()*2.57,FRONT+.25+rand()*(REAR-FRONT-.5))
    params.push(rand(),rand(),rand())
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geom.setAttribute('aPhase',new T.Float32BufferAttribute(params,3))
  const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:shared+`
      attribute vec3 aPhase;
      uniform float uAir;
      varying vec3 flux;
      void main(){
        float t=uTime*(.23+.46*aPhase.x)+aPhase.y*362.;
        vec3 p=position+.113*vec3(sin(t*.57+aPhase.z*53.),sin(t*.72),sin(t*.42+aPhase.x));
        vec3 l=(uLightMatrix*vec4(p,1.)).xyz*.5+.5;
        float test=step(l.z,textureLod(uShadow,l.xy,0.).r);
        vec3 canopyPoint=(uTreeMatrix*vec4(p,1.)).xyz*.5+.5;
        test*=step(canopyPoint.z,textureLod(uCanopy,canopyPoint.xy,0.).r);
        vec4 mv=viewMatrix*vec4(p,1.);
        float d=max(.031,-mv.z);
        float closeFade=smoothstep(.09,.47,d);
        float size=clamp(1.03+(.3+aPhase.z)*1.78/d,1.,9.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=size;
        float twinkle=.17+.83*pow(.5+.5*sin(t*3.2),3.);
        flux=uPower*.117*test*twinkle*(.24+.76*aPhase.y)*closeFade*exp(-.162*d)*uAir;
      }
    `,
    fragmentShader:`
      varying vec3 flux;
      void main(){
        vec2 xy=gl_PointCoord*2.-1.;
        float falloff=(1.-smoothstep(.04,1.,dot(xy,xy)));
        gl_FragColor=vec4(flux*falloff,1.);
      }
    `
  })
  const field=new T.Points(geom,mat)
  field.frustumCulled=false
  field.name='Pył'
  field.renderOrder=24
  return field
}
