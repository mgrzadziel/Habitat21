import {PORTS,START,roomAt} from './scene/plan.js'
import {STAIRS,UPPER,inStairLane,isUpperPose,stairBack,upperObstacles} from './scene/upper-plan.js'
const clamp=(x,low,high)=>Math.max(low,Math.min(x,high))
const approach=(a,b,k)=>Math.abs(a-b)<.00001?b:a+(b-a)*k
const R=.229
export function deckHeight(x,z){
  let d=Infinity
  for(const port of PORTS){
    const dx=Math.abs(x-port.x),dz=Math.abs(z-port.z)
    if((port.sideways?dz:dx)<.75)d=Math.min(d,port.sideways?dx:dz)
  }
  const t=clamp((.55-d)/.372,0,1)
  return .222*t*t*(3-2*t)
}
// Circle / rectangle contacts. Subdivide motion before projecting a step
// out of penetrations, including when a browser resumes after a dropped frame.
export function slide(p,vx,vz,obstacles) {
  const count=Math.max(1,Math.ceil(Math.hypot(vx,vz)/.058))
  for(let i=0;i<count;i++){
    p.x+=vx/count;p.z+=vz/count
    for(let pass=0;pass<4;pass++){
      for(const [x0,z0,x1,z1,pad=0] of obstacles){
        const radius=R+pad
        if(p.x<x0-radius||p.z<z0-radius||p.x>x1+radius||p.z>z1+radius)continue
        const x=p.x-clamp(p.x,x0,x1),z=p.z-clamp(p.z,z0,z1)
        const d=Math.hypot(x,z)
        if(d>0&&d<radius){
          p.x+=x*(radius/d-1)
          p.z+=z*(radius/d-1)
        }
      }
    }
  }
}
export class Walk {
  constructor(obstacles) {
    this.obstacles=obstacles
    this.groundObstacles=[...obstacles,stairBack]
    this.pose={...START}
    this.keys=new Set()
    this.stick={x:0,y:0}
    this.sensitivity=.0021
    this.sway=1
    this.reset()
  }
  reset(p=START){
    Object.assign(this.pose,p)
    this.vx=this.vz=this.bob=this.step=this.zoom=this.lower=0
    this.upper=isUpperPose(p)
    this.stair=false
    this.floor=this.upper?UPPER.y:deckHeight(p.x,p.z)
    this.room=roomAt(p.x,p.z)
    this.clear()
  }
  clear(){
    this.keys.clear()
    this.stick.x=this.stick.y=0
    this.focus=false
  }
  look(dx,dy,scale=1){
    const p=this.pose,k=this.sensitivity*scale*(1-this.zoom*.54)
    p.yaw-=dx*k
    p.pitch=clamp(p.pitch-dy*k,-1.491,1.491)
  }
  rotateKeys(dt){
    const held=key=>Number(this.keys.has(key))
    this.look((held('ArrowRight')-held('ArrowLeft'))*dt*730,(held('PageDown')-held('PageUp'))*dt*497)
  }
  update(dt) {
    const p=this.pose,keys=this.keys,held=key=>keys.has(key)?1:0
    const down=held('KeyC')||held('ControlLeft')
    const fast=held('ShiftLeft')||held('ShiftRight')
    const speed=down?.736:fast?3.04:1.591
    const ease=1-Math.exp(-dt*13)
    this.lower=approach(this.lower,down,ease)
    this.zoom=approach(this.zoom,held('KeyZ')||this.focus?1:0,ease)
    this.rotateKeys(dt)
    const forward=(held('KeyW')||held('ArrowUp'))-(held('KeyS')||held('ArrowDown'))-this.stick.y
    const right=held('KeyD')-held('KeyA')+this.stick.x
    const k=speed/Math.max(1,Math.hypot(forward,right))
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
    this.vx=approach(this.vx,(right*c-forward*s)*k,ease)
    this.vz=approach(this.vz,(-forward*c-right*s)*k,ease)
    const x=p.x,z=p.z
    // Change layers only at the two ends of the flight. Ground-floor
    // movement cannot enter the steps through the back or the handrails.
    const wasUpper=this.upper
    const obstacles=this.upper?upperObstacles:this.stair?this.obstacles:this.groundObstacles
    slide(p,this.vx*dt,this.vz*dt,obstacles)
    if(inStairLane(p.x)){
      if(!this.upper&&!this.stair&&z<STAIRS.z0&&p.z>=STAIRS.z0)this.stair=true
      if(this.upper&&z>=STAIRS.z1&&p.z<STAIRS.z1){
        this.upper=false
        this.stair=true
      }
    }
    if(this.stair&&p.z>=STAIRS.z1){
      this.upper=true
      this.stair=false
    }else if(this.stair&&(p.z<STAIRS.z0||!inStairLane(p.x)))this.stair=false
    if(this.upper!==wasUpper)this.onDeck?.(this.upper)
    const progress=(p.z-STAIRS.z0)/(STAIRS.z1-STAIRS.z0)
    const floor=this.upper?UPPER.y+deckHeight(p.x,p.z):this.stair?UPPER.y*(1+Math.floor(progress*STAIRS.steps))/STAIRS.steps:deckHeight(p.x,p.z)
    this.floor=approach(this.floor,floor,1-Math.exp(-dt*29))
    const d=Math.hypot(p.x-x,p.z-z)
    const was=this.step
    this.step+=d*5.31
    this.bob=approach(this.bob,d>.0004?this.sway:0,ease)
    if(Math.floor(this.step/Math.PI)>Math.floor(was/Math.PI))this.onStep?.(this.step,fast,down)
    p.y=START.y+this.floor-this.lower*.472+this.bob*.014*Math.sin(this.step*2)
    const room=roomAt(p.x,p.z)
    if(room>=0&&this.room!==room){
      this.room=room
      this.onRoom?.(this.room)
    }
    return this.zoom
  }
}
