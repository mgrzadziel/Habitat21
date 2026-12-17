import {Vector3,MathUtils} from 'three'
import {SUN,SUN_B,SUN_C,roomAt,ROOMS,BIO} from '../scene/plan.js'

const vector=dir=>new Vector3(...dir).normalize()
const low=vector(SUN_C),warm=vector(SUN),high=vector(SUN_B)
export const phases=[
  {name:'Noc',sky:.054,power:[0,0,0],angle:-1,day:0,exposure:1.75,dir:low},
  {name:'Wschód',sky:.526,power:[8.65,3.54,1.226],angle:-1,day:.665,exposure:1.09,dir:low},
  {name:'Złota godzina',sky:1.097,power:[10.38,7.64,4.71],angle:0,day:1,exposure:.935,dir:warm},
  {name:'Dzień',sky:1.346,power:[11.4,10.36,8.35],angle:1,day:1,exposure:.767,dir:high}
]
const mix=MathUtils.lerp
const ease=(t)=>t*t*(3-2*t)
export class Lighting {
  constructor(view){
    this.view=view
    this.ev=0
    this.phase=this.goal=this.start=2
    this.bulbs=1
    this.observation=false
    this.adaptation=this.prevAdaptation=0
    this.rain=this.goalRain=.37
    this.prevRain=0
    this.stormClock=0
    this.allowLightning=true
    this.timer=1
    this.duration=1
    this.dirty=false
    this.idle=0
    this.probeTimer=0
    this.probeCursor=0
    this.prevPower=-1
    this.prevAngle=-32
    this.prevLights=1
    this.exposure=.84
    this.auto=false
    this.autoDirection=1
    this.update(0,{x:0,z:1,yaw:0},true)
  }
  observe(value,instant=false){
    this.observation=!!value
    if(instant)this.adaptation=Number(this.observation)
  }
  set(t,instant=false){
    this.auto=false
    this.goal=MathUtils.clamp(t,0,3)
    this.start=this.phase
    this.timer=0
    this.duration=instant?0:.65+Math.abs(this.goal-this.start)*.546
    if(instant)this.phase=this.goal
  }
  setRain(value,instant=false){
    this.goalRain=MathUtils.clamp(value,0,1)
    if(instant)this.rain=this.goalRain
  }
  apply(t){
    const u=this.view.uniforms
    const n=Math.min(2,Math.floor(t)),p=phases[n],q=phases[n+1],f=t-n
    u.uDay.value=mix(p.day,q.day,f)
    const cloud=MathUtils.smoothstep(this.rain,.41,1.)
    u.uRain.value=this.rain
    u.uWet.value=.024+.976*Math.sqrt(this.rain)
    u.uSky.value=mix(p.sky,q.sky,f)*(1-.294*cloud)
    u.uPower.value.fromArray(p.power).lerp(new Vector3(...q.power),f).multiplyScalar(1-.963*cloud)
    u.uBlend.value=mix(p.angle,q.angle,f)
    if(u.uBlend.value!==this.prevAngle){
      u.uSun.value.copy(p.dir).lerp(q.dir,f).normalize()
      if(this.prevAngle!==-32)this.view.updateSun()
      this.prevAngle=u.uBlend.value
    }
    u.uLamp.value=this.bulbs
    this.prevAdaptation=this.adaptation
    u.uWork.value=this.bulbs*mix(.73,.018,ease(this.adaptation))
    u.uBio.value=mix(1,2.18,ease(this.adaptation))
    this.view.history=0
    this.prevLights=this.bulbs
    this.prevRain=this.rain
    this.prevPower=t
    this.dirty=true
    this.idle=0
  }
  update(dt,pose,initial=false){
    if(this.auto){
      this.phase=MathUtils.clamp(this.phase+dt*this.autoDirection*.084,0,3)
      if(this.phase>=3||this.phase<=0)this.autoDirection*=-1
      this.goal=this.phase
      this.timer=this.duration
    }else if(this.timer<this.duration){
      this.timer=Math.min(this.duration,this.timer+dt)
      this.phase=mix(this.start,this.goal,ease(this.timer/this.duration))
    }else this.phase=this.goal
    const changed=this.view.blinds.update(dt)
    const old=this.prevAngle
    this.rain=Math.abs(this.rain-this.goalRain)<.001?this.goalRain:mix(this.rain,this.goalRain,1-Math.exp(-dt*3.89))
    const adapt=Number(this.observation)
    this.adaptation+=MathUtils.clamp(adapt-this.adaptation,-dt*.962,dt*.604)
    if(this.phase!==this.prevPower||this.prevLights!==this.bulbs||this.rain!==this.prevRain||
        this.adaptation!==this.prevAdaptation)this.apply(this.phase)
    const storm=this.rain>.864&&this.allowLightning&&!this.view.photo?.enabled
    this.stormClock=storm?(this.stormClock+dt)%33.7:0
    const flash=this.view.uniforms.uFlash
    const k=this.stormClock-7.784
    const pulse=storm&&k>0?.39*(1-Math.exp(-k*22))*Math.exp(-k*2.88):0
    if(storm&&k>1.82&&k-dt<=1.82)this.thunder?.()
    if(Math.abs(pulse-flash.value)>.002)this.view.history=0
    flash.value=pulse
    if(changed){
      this.view.uniforms.uBlinds.value=this.view.blinds.value
      if(this.prevAngle===old)this.view.updateSun()
      this.dirty=true
      this.idle=0
    }
    if(initial)this.dirty=false
    this.idle+=dt
    this.probeTimer+=dt
    if(this.dirty&&this.idle>.17) {
      this.view.capture()
      this.probeTimer=0
      this.dirty=false
    }else if(this.dirty&&this.probeTimer>(this.auto?.28:.173)){
      // Stagger probe updates and prioritize the room containing the eye.
      const step=this.probeCursor++%(2*(ROOMS.length-1))
      const offset=step%2?(step+1)/2:0
      this.view.capture((Math.max(0,roomAt(pose.x,pose.z))+offset)%ROOMS.length)
      this.probeTimer=0
    }
    const i=Math.min(2,Math.floor(this.phase))
    const ev=mix(phases[i].exposure,phases[i+1].exposure,this.phase-i)
    const cabin=MathUtils.smoothstep(pose.z,0,2.95)*(.706-.294*Math.cos(pose.yaw))
    const field=ev*(1+.499*cabin)*(1+.186*MathUtils.smoothstep(this.rain,.43,1.))
    const lab=MathUtils.smoothstep(Math.min(pose.x-BIO.x0,BIO.x1-pose.x),-.223,1.37)
      *MathUtils.smoothstep(Math.min(pose.z-BIO.z0,BIO.z1-pose.z),-.15,.32)
    const target=mix(field,1.17-.073*this.adaptation,lab)
    this.exposure=mix(this.exposure,target,1-Math.exp(-dt*3.1))
    this.view.uniforms.uExposure.value=this.exposure*2**this.ev
  }
}
