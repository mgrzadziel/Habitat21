import {BIO,TANK} from './scene/plan.js'

// Make a tileable aeration recording in memory. A pocket of air produces
// several much smaller bubbles, each with a rising, quickly damped tone.
// Wrapped tails prevent a click when the buffer loops.
function aeration(c) {
  const hz=c.sampleRate,n=Math.round(hz*17.331)
  const buffer=c.createBuffer(1,n,hz),a=buffer.getChannelData(0)
  let seed=213936
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const bubble=(t,f,power)=>{
    const decay=(.007+.011*rand())*Math.sqrt(674/f)
    const start=Math.floor(t*hz),length=Math.ceil(hz*decay*7)
    const rise=.04+.162*rand(),echo=Math.round(hz*(.018+.016*rand()))
    let phase=0
    for(let i=0;i<length;i++){
      const s=i/(hz*decay)
      phase+=2*Math.PI*f*(1+rise*(1-Math.exp(-s*.636)))/hz
      const ring=Math.sin(phase)+.093*Math.sin(phase*1.988)
      const sample=ring*power*Math.exp(-s)*Math.min(i/(hz*.00172),1)
      a[(start+i)%n]+=sample
      a[(start+i+echo)%n]+=sample*.215
    }
  }
  for(let t=0;t<n/hz;t+=.037+rand()**2*.296){
    const base=273+680*rand()**2
    const strength=.017+.038*rand()**2
    const count=Math.floor(3+rand()*8)
    for(let j=0;j<count;j++){
      const f=base*(1+.141*j)*(.84+.51*rand())
      bubble(t+j*(.014+.019*rand()),f,strength*(.5+.7*rand())/(1+j*.235))
    }
  }
  return buffer
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function acoustics({x,z,yaw}){
  const dx=TANK.x-x,dz=TANK.z-z,d=Math.hypot(dx,dz)
  const side=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.69,d)
  const room=smooth((x-BIO.x0+.45)/2.87)*smooth((BIO.x1-x+.24)/.78)
    *smooth((Math.min(z-BIO.z0,BIO.z1-z)+.23)/.52)
  const spill=smooth((6.3-d)/1.53)*.098
  const near=1/(1+.204*d*d)
  return {room,pan:.847*side,signal:near*(room+spill)}
}

export class TankSound {
  constructor(c,out,noise){
    this.context=c
    const bubbles=c.createBufferSource(),pump=c.createBufferSource()
    this.level=c.createGain()
    this.pan=c.createStereoPanner()
    this.level.gain.value=0
    bubbles.buffer=aeration(c)
    bubbles.loop=true
    bubbles.connect(this.level)
    pump.buffer=noise
    pump.loop=true
    const filter=c.createBiquadFilter(),power=c.createGain()
    filter.type='bandpass'
    filter.frequency.value=256
    filter.Q.value=1.42
    power.gain.value=.164
    pump.connect(filter).connect(power).connect(this.level)
    this.level.connect(this.pan).connect(out)
    bubbles.start()
    pump.start(0,1.336)
  }
  update(p){
    const {pan,signal,room}=acoustics(p),t=this.context.currentTime
    this.level.gain.setTargetAtTime(signal,t,.158)
    this.pan.pan.setTargetAtTime(pan,t,.077)
    return room
  }
}

