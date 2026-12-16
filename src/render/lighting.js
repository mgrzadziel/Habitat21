import {Vector3,MathUtils} from 'three'
import {SUN,SUN_B,SUN_C,roomAt} from '../scene/plan.js'

const vector=dir=>new Vector3(...dir).normalize()
const low=vector(SUN_C),warm=vector(SUN),high=vector(SUN_B)
export const phases=[
  {name:'Cień Ziemi',sky:.044,power:[0,0,0],angle:-1,day:0,exposure:1.75,dir:low},
  {name:'Wschód',sky:.526,power:[8.65,3.54,1.226],angle:-1,day:.665,exposure:1.09,dir:low},
  {name:'Złota godzina',sky:1.04,power:[10.7,7.22,4.38],angle:0,day:1,exposure:.84,dir:warm},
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
    this.update(0,{z:1,yaw:0},true)
  }
  set(t,instant=false){
    this.auto=false
    this.goal=MathUtils.clamp(t,0,3)
    this.start=this.phase
    this.timer=0
    this.duration=instant?0:.65+Math.abs(this.goal-this.start)*.546
    if(instant)this.phase=this.goal
  }
  apply(t){
    const u=this.view.uniforms
    const n=Math.min(2,Math.floor(t)),p=phases[n],q=phases[n+1],f=t-n
    u.uDay.value=mix(p.day,q.day,f)
    u.uSky.value=mix(p.sky,q.sky,f)
    u.uPower.value.fromArray(p.power).lerp(new Vector3(...q.power),f)
    u.uBlend.value=mix(p.angle,q.angle,f)
    if(u.uBlend.value!==this.prevAngle){
      u.uSun.value.copy(p.dir).lerp(q.dir,f).normalize()
      if(this.prevAngle!==-32)this.view.updateSun()
      this.prevAngle=u.uBlend.value
    }
    u.uLamp.value=this.bulbs
    this.view.history=0
    this.prevLights=this.bulbs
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
    if(this.phase!==this.prevPower||this.prevLights!==this.bulbs)this.apply(this.phase)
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
      // Stagger the 18 cube faces during long transitions. Give the room
      // containing the eye (and its glass) half of the updates.
      const offset=[0,1,0,2][this.probeCursor++%4]
      this.view.capture((roomAt(pose.z)+offset)%3)
      this.probeTimer=0
    }
    const i=Math.min(2,Math.floor(this.phase))
    const ev=mix(phases[i].exposure,phases[i+1].exposure,this.phase-i)
    const cabin=MathUtils.smoothstep(pose.z,0,2.95)*(.706-.294*Math.cos(pose.yaw))
    const target=ev*(1+.582*cabin)
    this.exposure=mix(this.exposure,target,1-Math.exp(-dt*3.1))
    this.view.uniforms.uExposure.value=this.exposure*2**this.ev
  }
}
